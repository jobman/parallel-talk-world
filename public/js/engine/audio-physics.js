// Spatial Web Audio engine for Forever Young
// Routes voice tracks and simulated bot murmurs through HRTF inverse-distance PannerNodes
// with strict hysteresis unrouting, cluster muffling, ambient crossfading, and Stage Broadcast.

const DEFAULT_AUDIO_PARAMS = Object.freeze({
  refDistance: 120,
  rolloffFactor: 1.6,
  maxDistance: 380,
  clusterDamping: 0.38,
});

const HYSTERESIS_MARGIN = 45;
const DUCK_MULTIPLIER = 0.22;
const CLEAR_LOWPASS_HZ = 18000;
const MUFFLED_LOWPASS_HZ = 1900;

// Soft vowel formant pairs (Hz) for pleasant unintelligible bot murmur bursts
const VOWEL_FORMANTS = [
  [700, 1220], // a
  [480, 920],  // o
  [520, 1780], // e
  [360, 820],  // u
  [310, 2150], // i
];

function hashSeed(seed) {
  const str = String(seed ?? 'fy');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function inverseDistanceGain(dist, refDistance, rolloffFactor) {
  const ref = Math.max(1, refDistance);
  const clamped = Math.max(dist, ref);
  const denom = ref + Math.max(0, rolloffFactor) * (clamped - ref);
  if (denom <= 0) return 0;
  return clamp(ref / denom, 0, 1);
}

export class SpatialAudioEngine {
  constructor(options = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.ambientBus = null;
    this.voiceBus = null;
    this.voiceLimiter = null;
    this.sfxBus = null;

    this.musicMuted = false;
    this.musicScale = 1.0;
    this.musicDucked = false;

    this.localMuted = false;
    this.localListener = {
      id: null,
      x: 0,
      y: 0,
      roomId: 'street',
      registered: false,
      clusterId: null,
    };

    this.ambientCache = new Map();
    this.ambientPending = new Map();
    this.activeAmbient = null; // { url, source, mediaEl, gain }
    this.currentRoomAudioUrl = null;
    this.currentRoomTargetVol = 0.35;
    this._pendingRoomAudio = null;
    this._ambientToken = 0;

    this.remoteRoutes = new Map();
    this.remoteStreams = new Map();
    this.botVoices = new Map();

    this.localMicStream = null;
    this.localMicSource = null;
    this.localMicAnalyser = null;
    this.localMicData = null;

    this.hysteresisMargin =
      typeof options.hysteresisMargin === 'number'
        ? options.hysteresisMargin
        : HYSTERESIS_MARGIN;
    this.onRouteChange =
      typeof options.onRouteChange === 'function' ? options.onRouteChange : null;

    this._sfxStep = 0;
  }

  setRouteChangeCallback(fn) {
    this.onRouteChange = typeof fn === 'function' ? fn : null;
  }

  async unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.ambientBus = this.ctx.createGain();
      this.ambientBus.gain.value = this._computeAmbientBusGain();
      this.ambientBus.connect(this.masterGain);

      this.voiceLimiter = this.ctx.createDynamicsCompressor();
      this.voiceLimiter.threshold.value = -10;
      this.voiceLimiter.knee.value = 18;
      this.voiceLimiter.ratio.value = 4;
      this.voiceLimiter.attack.value = 0.008;
      this.voiceLimiter.release.value = 0.14;
      this.voiceLimiter.connect(this.masterGain);

      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = 0.95;
      this.voiceBus.connect(this.voiceLimiter);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.42;
      this.sfxBus.connect(this.masterGain);

      this._configureListener();
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (_) {
        // Autoplay policy may keep context suspended until a user gesture.
      }
    }

    if (this._pendingRoomAudio && this.ctx.state === 'running') {
      const pending = this._pendingRoomAudio;
      this._pendingRoomAudio = null;
      this.setRoomAudio(pending.audioUrl, pending.targetVolume, pending.fadeSec);
    }

    // Re-attach any pending streams/bot speaking loops once context is live
    for (const [id, route] of this.remoteRoutes) {
      const stream = this.remoteStreams.get(id);
      if (stream && !route.source) {
        this._connectStreamToRoute(route, stream);
      }
      const botState = this.botVoices.get(id);
      if (botState && botState.speaking && !route.botTimer) {
        this._startBotMurmur(route, botState.voiceSeed);
      }
    }

    return this.ctx.state === 'running';
  }

  _configureListener() {
    if (!this.ctx || !this.ctx.listener) return;
    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;
    if (listener.positionX) {
      listener.positionX.setValueAtTime(0, now);
      listener.positionY.setValueAtTime(0, now);
      listener.positionZ.setValueAtTime(0, now);
      listener.forwardX.setValueAtTime(0, now);
      listener.forwardY.setValueAtTime(0, now);
      listener.forwardZ.setValueAtTime(-1, now);
      listener.upX.setValueAtTime(0, now);
      listener.upY.setValueAtTime(1, now);
      listener.upZ.setValueAtTime(0, now);
    } else if (listener.setPosition && listener.setOrientation) {
      listener.setPosition(0, 0, 0);
      listener.setOrientation(0, 0, -1, 0, 1, 0);
    }
  }

  _computeAmbientBusGain() {
    if (this.musicMuted) return 0.0;
    const duck = this.musicDucked ? DUCK_MULTIPLIER : 1.0;
    return clamp(this.musicScale, 0, 1) * duck;
  }

  _applyAmbientBusGain(timeConstant = 0.16) {
    if (!this.ctx || !this.ambientBus) return;
    const now = this.ctx.currentTime;
    const target = this._computeAmbientBusGain();
    this.ambientBus.gain.cancelScheduledValues(now);
    this.ambientBus.gain.setTargetAtTime(target, now, timeConstant);
  }

  async _loadAudioBuffer(audioUrl) {
    if (this.ambientCache.has(audioUrl)) {
      return this.ambientCache.get(audioUrl);
    }
    if (this.ambientPending.has(audioUrl)) {
      return this.ambientPending.get(audioUrl);
    }

    const promise = (async () => {
      try {
        const res = await fetch(audioUrl);
        if (!res.ok) return null;
        const raw = await res.arrayBuffer();
        if (!this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(raw.slice(0));
        this.ambientCache.set(audioUrl, decoded);
        return decoded;
      } catch (_) {
        return null;
      } finally {
        this.ambientPending.delete(audioUrl);
      }
    })();

    this.ambientPending.set(audioUrl, promise);
    return promise;
  }

  _fadeOutAmbient(entry, fadeSec = 0.7) {
    if (!entry || !this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = Math.max(0.05, fadeSec);
    try {
      entry.gain.gain.cancelScheduledValues(now);
      const current = Math.max(0.0001, entry.gain.gain.value);
      entry.gain.gain.setValueAtTime(current, now);
      entry.gain.gain.linearRampToValueAtTime(0.0001, now + duration);
    } catch (_) {
      // Ignore Web Audio scheduling error if node was already torn down.
    }

    window.setTimeout(() => {
      try {
        if (entry.source && typeof entry.source.stop === 'function') {
          entry.source.stop();
        }
      } catch (_) {
        // Source may already be stopped.
      }
      try {
        if (entry.source) entry.source.disconnect();
      } catch (_) {}
      try {
        entry.gain.disconnect();
      } catch (_) {}
      if (entry.mediaEl) {
        try {
          entry.mediaEl.pause();
          entry.mediaEl.src = '';
          entry.mediaEl.load();
        } catch (_) {}
      }
    }, Math.ceil((duration + 0.14) * 1000));
  }

  async setRoomAudio(audioUrl, targetVolume = 0.35, fadeSec = 0.7) {
    const safeVolume = clamp(Number(targetVolume) || 0, 0, 1);
    const safeFade = Math.max(0.05, Number(fadeSec) || 0.7);

    this.currentRoomAudioUrl = audioUrl || null;
    this.currentRoomTargetVol = safeVolume;

    if (!this.ctx || !this.ambientBus) {
      this._pendingRoomAudio = {
        audioUrl,
        targetVolume: safeVolume,
        fadeSec: safeFade,
      };
      return;
    }

    if (this.activeAmbient && this.activeAmbient.url === audioUrl) {
      const now = this.ctx.currentTime;
      this.activeAmbient.gain.gain.cancelScheduledValues(now);
      this.activeAmbient.gain.gain.setValueAtTime(
        Math.max(0.0001, this.activeAmbient.gain.gain.value),
        now
      );
      this.activeAmbient.gain.gain.linearRampToValueAtTime(
        Math.max(0.0001, safeVolume),
        now + safeFade
      );
      return;
    }

    const token = ++this._ambientToken;

    if (!audioUrl) {
      const prev = this.activeAmbient;
      this.activeAmbient = null;
      this._fadeOutAmbient(prev, safeFade);
      return;
    }

    const buffer = await this._loadAudioBuffer(audioUrl);
    if (token !== this._ambientToken || !this.ctx || !this.ambientBus) {
      return;
    }

    const prev = this.activeAmbient;
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gainNode.connect(this.ambientBus);

    let entry = null;

    if (buffer) {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gainNode);
      try {
        source.start(0);
      } catch (_) {}
      entry = { url: audioUrl, source, mediaEl: null, gain: gainNode };
    } else {
      // Fallback for codec/streaming edge cases: looped MediaElementSourceNode
      try {
        const mediaEl = new Audio(audioUrl);
        mediaEl.loop = true;
        mediaEl.crossOrigin = 'anonymous';
        mediaEl.preload = 'auto';
        const source = this.ctx.createMediaElementSource(mediaEl);
        source.connect(gainNode);
        mediaEl.play().catch(() => {});
        entry = { url: audioUrl, source, mediaEl, gain: gainNode };
      } catch (_) {
        gainNode.disconnect();
        return;
      }
    }

    this.activeAmbient = entry;
    this._fadeOutAmbient(prev, safeFade);

    const now = this.ctx.currentTime;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(
      Math.max(0.0001, safeVolume),
      now + safeFade
    );
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    this._applyAmbientBusGain(0.12);
  }

  isMusicMuted() {
    return this.musicMuted;
  }

  setMusicScale(scale0to1) {
    this.musicScale = clamp(Number(scale0to1), 0, 1);
    this._applyAmbientBusGain(0.12);
  }

  duckMusic(isDucked) {
    this.musicDucked = Boolean(isDucked);
    this._applyAmbientBusGain(this.musicDucked ? 0.14 : 0.28);
  }

  setLocalListener({ id = null, x = 0, y = 0, roomId = 'street', registered = false, clusterId = null } = {}) {
    this.localListener = {
      id: id ?? this.localListener.id,
      x: Number(x) || 0,
      y: Number(y) || 0,
      roomId: roomId || 'street',
      registered: Boolean(registered),
      clusterId: clusterId ?? null,
    };
  }

  _createRouteNodes(id, params) {
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = Math.max(1, params.refDistance);
    panner.rolloffFactor = Math.max(0, params.rolloffFactor);
    panner.maxDistance = Math.max(panner.refDistance + 1, params.maxDistance);
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;
    panner.coneOuterGain = 1;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = CLEAR_LOWPASS_HZ;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 1.0;

    gain.connect(filter);
    filter.connect(panner);
    panner.connect(this.voiceBus);

    return {
      id,
      panner,
      filter,
      gain,
      source: null,
      mediaEl: null,
      stream: null,
      botTimer: null,
      botNodes: new Set(),
      clusterMuffled: false,
      broadcast: false,
      dist: 0,
      lastGain: 0,
    };
  }

  _routeParticipant(id, params, dist) {
    if (!this.ctx || !this.voiceBus) {
      // Track lightweight placeholder when audio context isn't unlocked yet so
      // hysteresis and UI debug readouts stay accurate.
      const stub = {
        id,
        panner: null,
        filter: null,
        gain: null,
        source: null,
        mediaEl: null,
        stream: null,
        botTimer: null,
        botNodes: new Set(),
        clusterMuffled: false,
        broadcast: false,
        dist,
        lastGain: 0,
      };
      this.remoteRoutes.set(id, stub);
      if (this.onRouteChange) this.onRouteChange(id, true, dist);
      return stub;
    }

    const route = this._createRouteNodes(id, params);
    route.dist = dist;
    this.remoteRoutes.set(id, route);

    const stream = this.remoteStreams.get(id);
    if (stream) {
      this._connectStreamToRoute(route, stream);
    }

    const botState = this.botVoices.get(id);
    if (botState && botState.speaking) {
      this._startBotMurmur(route, botState.voiceSeed);
    }

    if (this.onRouteChange) this.onRouteChange(id, true, dist);
    return route;
  }

  _unrouteParticipant(id, dist = Infinity) {
    const route = this.remoteRoutes.get(id);
    if (!route) return;

    this._stopBotMurmur(route);
    this._disconnectStreamFromRoute(route);

    try {
      if (route.gain) route.gain.disconnect();
    } catch (_) {}
    try {
      if (route.filter) route.filter.disconnect();
    } catch (_) {}
    try {
      if (route.panner) route.panner.disconnect();
    } catch (_) {}

    this.remoteRoutes.delete(id);
    if (this.onRouteChange) this.onRouteChange(id, false, dist);
  }

  _connectStreamToRoute(route, mediaStream) {
    if (!this.ctx || !route || !route.gain || !mediaStream) return;
    if (route.stream === mediaStream && route.source) return;

    this._disconnectStreamFromRoute(route);

    // Chrome WebRTC quirk: attach incoming MediaStream to a hidden muted <audio>
    // element in document.body so Chromium keeps pulling audio packets while
    // Web Audio processes the actual spatial output.
    let mediaEl = null;
    try {
      mediaEl = document.createElement('audio');
      mediaEl.autoplay = true;
      mediaEl.playsInline = true;
      mediaEl.muted = true;
      mediaEl.setAttribute('data-fy-remote-audio', route.id);
      mediaEl.style.display = 'none';
      mediaEl.srcObject = mediaStream;
      document.body.appendChild(mediaEl);
      mediaEl.play().catch(() => {});
    } catch (_) {
      mediaEl = null;
    }

    try {
      const source = this.ctx.createMediaStreamSource(mediaStream);
      source.connect(route.gain);
      route.source = source;
      route.mediaEl = mediaEl;
      route.stream = mediaStream;
    } catch (_) {
      if (mediaEl) {
        try {
          mediaEl.pause();
          mediaEl.srcObject = null;
          mediaEl.remove();
        } catch (_) {}
      }
    }
  }

  _disconnectStreamFromRoute(route) {
    if (!route) return;
    if (route.source) {
      try {
        route.source.disconnect();
      } catch (_) {}
      route.source = null;
    }
    if (route.mediaEl) {
      try {
        route.mediaEl.pause();
        route.mediaEl.srcObject = null;
        route.mediaEl.remove();
      } catch (_) {}
      route.mediaEl = null;
    }
    route.stream = null;
  }

  attachRemoteStream(id, mediaStream) {
    if (!id || !mediaStream) return;
    this.remoteStreams.set(id, mediaStream);
    const route = this.remoteRoutes.get(id);
    if (route && this.ctx) {
      if (!route.panner) {
        this._upgradeStubRoute(route, DEFAULT_AUDIO_PARAMS);
      }
      this._connectStreamToRoute(route, mediaStream);
    }
  }

  detachRemoteStream(id) {
    this.remoteStreams.delete(id);
    const route = this.remoteRoutes.get(id);
    if (route) {
      this._disconnectStreamFromRoute(route);
    }
  }

  _upgradeStubRoute(route, params) {
    if (!this.ctx || !this.voiceBus || route.panner) return;
    const upgraded = this._createRouteNodes(route.id, params);
    route.panner = upgraded.panner;
    route.filter = upgraded.filter;
    route.gain = upgraded.gain;
  }

  attachBotVoice(participantId, voiceSeed = participantId) {
    if (!participantId) return;
    const existing = this.botVoices.get(participantId);
    this.botVoices.set(participantId, {
      voiceSeed: voiceSeed ?? participantId,
      speaking: existing ? existing.speaking : false,
    });
    const route = this.remoteRoutes.get(participantId);
    if (route && this.botVoices.get(participantId).speaking && this.ctx) {
      if (!route.panner) this._upgradeStubRoute(route, DEFAULT_AUDIO_PARAMS);
      this._startBotMurmur(route, voiceSeed ?? participantId);
    }
  }

  detachBotVoice(participantId) {
    this.botVoices.delete(participantId);
    const route = this.remoteRoutes.get(participantId);
    if (route) {
      this._stopBotMurmur(route);
    }
  }

  setBotSpeaking(participantId, speaking) {
    if (!participantId) return;
    const isSpeaking = Boolean(speaking);
    let entry = this.botVoices.get(participantId);
    if (!entry) {
      entry = { voiceSeed: participantId, speaking: isSpeaking };
      this.botVoices.set(participantId, entry);
    } else {
      entry.speaking = isSpeaking;
    }

    const route = this.remoteRoutes.get(participantId);
    if (!route) return;

    if (isSpeaking && this.ctx && this.ctx.state === 'running') {
      if (!route.panner) this._upgradeStubRoute(route, DEFAULT_AUDIO_PARAMS);
      if (!route.botTimer) {
        this._startBotMurmur(route, entry.voiceSeed);
      }
    } else if (!isSpeaking) {
      this._stopBotMurmur(route);
    }
  }

  _startBotMurmur(route, voiceSeed) {
    if (!this.ctx || !route || !route.gain) return;
    this._stopBotMurmur(route);

    const seedHash = hashSeed(voiceSeed);
    const isHigherVoice = seedHash % 2 === 0;
    const baseFreq = isHigherVoice
      ? 192 + (seedHash % 58) // warm alto/soprano range
      : 112 + (seedHash % 44); // warm baritone/tenor range

    let syllableIdx = 0;

    const scheduleSyllable = () => {
      if (!this.remoteRoutes.has(route.id)) {
        this._stopBotMurmur(route);
        return;
      }
      const botState = this.botVoices.get(route.id);
      if (!botState || !botState.speaking || !this.ctx || !route.gain) {
        this._stopBotMurmur(route);
        return;
      }

      if (this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const duration = 0.11 + Math.random() * 0.12;
        const vowel = VOWEL_FORMANTS[Math.floor(Math.random() * VOWEL_FORMANTS.length)];
        const pitchDrift = 0.91 + Math.random() * 0.2;
        const pitchStart = baseFreq * pitchDrift;
        const pitchEnd = pitchStart * (0.94 + Math.random() * 0.12);

        // Warm glottal-like carrier: soft sawtooth + subtle triangle
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(pitchStart, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(70, pitchEnd), now + duration);

        const subOsc = this.ctx.createOscillator();
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(pitchStart * 0.996, now);
        subOsc.frequency.exponentialRampToValueAtTime(Math.max(70, pitchEnd * 0.996), now + duration);

        // Dual vowel formant bandpass filters
        const f1 = this.ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(vowel[0] * (isHigherVoice ? 1.06 : 0.92), now);
        f1.Q.value = 5.8;

        const f2 = this.ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(vowel[1] * (isHigherVoice ? 1.05 : 0.92), now);
        f2.Q.value = 6.8;

        const warmth = this.ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.setValueAtTime(2150, now);
        warmth.Q.value = 0.6;

        const env = this.ctx.createGain();
        const peak = 0.085 + Math.random() * 0.045;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.026);
        env.gain.exponentialRampToValueAtTime(peak * 0.58, now + duration * 0.65);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        const subGain = this.ctx.createGain();
        subGain.gain.value = 0.45;

        const f1Gain = this.ctx.createGain();
        f1Gain.gain.value = 0.95;

        const f2Gain = this.ctx.createGain();
        f2Gain.gain.value = 0.55;

        osc.connect(f1);
        osc.connect(f2);
        subOsc.connect(subGain);
        subGain.connect(f1);

        f1.connect(f1Gain);
        f2.connect(f2Gain);
        f1Gain.connect(warmth);
        f2Gain.connect(warmth);
        warmth.connect(env);
        env.connect(route.gain);

        const burst = { osc, subOsc, f1, f2, warmth, env, subGain, f1Gain, f2Gain };
        route.botNodes.add(burst);

        osc.start(now);
        subOsc.start(now);
        osc.stop(now + duration + 0.03);
        subOsc.stop(now + duration + 0.03);

        osc.onended = () => {
          route.botNodes.delete(burst);
          for (const node of Object.values(burst)) {
            try {
              node.disconnect();
            } catch (_) {}
          }
        };
      }

      syllableIdx += 1;
      const breathPause = syllableIdx % (3 + (seedHash % 3)) === 0 ? 180 + Math.random() * 210 : 0;
      const nextDelayMs = 155 + Math.random() * 145 + breathPause;
      route.botTimer = window.setTimeout(scheduleSyllable, nextDelayMs);
    };

    route.botTimer = window.setTimeout(scheduleSyllable, 40 + Math.random() * 120);
  }

  _stopBotMurmur(route) {
    if (!route) return;
    if (route.botTimer != null) {
      window.clearTimeout(route.botTimer);
      route.botTimer = null;
    }
    if (route.botNodes && route.botNodes.size > 0) {
      for (const burst of route.botNodes) {
        try {
          burst.osc.stop();
        } catch (_) {}
        try {
          burst.subOsc.stop();
        } catch (_) {}
        for (const node of Object.values(burst)) {
          try {
            node.disconnect();
          } catch (_) {}
        }
      }
      route.botNodes.clear();
    }
  }

  syncRemoteParticipants(participantsArray = [], roomAudioParams = {}, stageBroadcastParticipantId = null) {
    const params = {
      refDistance: Number(roomAudioParams?.refDistance) || DEFAULT_AUDIO_PARAMS.refDistance,
      rolloffFactor:
        roomAudioParams?.rolloffFactor !== undefined
          ? Number(roomAudioParams.rolloffFactor)
          : DEFAULT_AUDIO_PARAMS.rolloffFactor,
      maxDistance: Number(roomAudioParams?.maxDistance) || DEFAULT_AUDIO_PARAMS.maxDistance,
      clusterDamping:
        roomAudioParams?.clusterDamping !== undefined
          ? Number(roomAudioParams.clusterDamping)
          : DEFAULT_AUDIO_PARAMS.clusterDamping,
    };

    const local = this.localListener;
    const list = Array.isArray(participantsArray) ? participantsArray : [];
    let totalInRoom = 0;

    for (const p of list) {
      if (!p || !p.id || p.id === local.id || p.isLocal) continue;
      if (p.roomId === local.roomId) totalInRoom += 1;
    }

    // Strict voice gate: unregistered white blobs on Вулиця hear zero voices
    if (!local.registered) {
      for (const existingId of Array.from(this.remoteRoutes.keys())) {
        this._unrouteParticipant(existingId, Infinity);
      }
      return {
        routedCount: 0,
        totalInRoom,
        activeRoutes: [],
      };
    }

    const seenIds = new Set();
    const activeRoutes = [];
    const now = this.ctx ? this.ctx.currentTime : 0;

    for (const p of list) {
      if (!p || !p.id || p.id === local.id || p.isLocal) continue;
      seenIds.add(p.id);

      const sameRoom = p.roomId === local.roomId;
      const isBroadcast = Boolean(
        stageBroadcastParticipantId && p.id === stageBroadcastParticipantId
      );
      const dx = (Number(p.x) || 0) - local.x;
      const dy = (Number(p.y) || 0) - local.y;
      const dist = Math.hypot(dx, dy);

      const eligible = isBroadcast || (sameRoom && p.registered === true);
      const alreadyRouted = this.remoteRoutes.has(p.id);
      const cutoff = alreadyRouted
        ? params.maxDistance + this.hysteresisMargin
        : params.maxDistance;
      const shouldRoute = eligible && (isBroadcast || dist <= cutoff);

      if (!shouldRoute) {
        if (alreadyRouted) {
          this._unrouteParticipant(p.id, dist);
        }
        continue;
      }

      let route = this.remoteRoutes.get(p.id);
      if (!route) {
        route = this._routeParticipant(p.id, params, dist);
      } else if (this.ctx && !route.panner) {
        this._upgradeStubRoute(route, params);
        const stream = this.remoteStreams.get(p.id);
        if (stream) this._connectStreamToRoute(route, stream);
      }

      const clusterMuffled =
        !isBroadcast &&
        sameRoom &&
        p.clusterId != null &&
        local.clusterId != null &&
        p.clusterId !== local.clusterId;

      const damping = isBroadcast ? 1.0 : clusterMuffled ? params.clusterDamping : 1.0;

      if (this.ctx && route.panner && route.gain && route.filter) {
        if (isBroadcast) {
          route.panner.refDistance = 1000;
          route.panner.rolloffFactor = 0;
          route.panner.maxDistance = 10000;
          this._setPannerPositionSmooth(route.panner, 0, 0, 0, now);
        } else {
          route.panner.refDistance = Math.max(1, params.refDistance);
          route.panner.rolloffFactor = Math.max(0, params.rolloffFactor);
          route.panner.maxDistance = Math.max(params.refDistance + 1, params.maxDistance);
          this._setPannerPositionSmooth(route.panner, dx, 0, dy, now);
        }

        route.gain.gain.setTargetAtTime(damping, now, 0.08);
        route.filter.frequency.setTargetAtTime(
          clusterMuffled ? MUFFLED_LOWPASS_HZ : CLEAR_LOWPASS_HZ,
          now,
          0.1
        );
      }

      const distGain = isBroadcast
        ? 1.0
        : inverseDistanceGain(dist, params.refDistance, params.rolloffFactor);
      const effectiveGain = clamp(distGain * damping, 0, 1);
      const panHint = isBroadcast
        ? 0
        : clamp(dx / Math.max(120, params.maxDistance * 0.5), -1, 1);

      route.dist = dist;
      route.lastGain = effectiveGain;
      route.clusterMuffled = clusterMuffled;
      route.broadcast = isBroadcast;

      // Sync bot voice configuration if participant is a bot
      if (p.isBot) {
        if (!this.botVoices.has(p.id)) {
          this.attachBotVoice(p.id, p.voiceSeed ?? p.id);
        }
        if (typeof p.isSpeaking === 'boolean') {
          this.setBotSpeaking(p.id, p.isSpeaking);
        }
      }

      activeRoutes.push({
        id: p.id,
        dist: Math.round(dist),
        gain: Number(effectiveGain.toFixed(3)),
        panHint: Number(panHint.toFixed(2)),
        clusterMuffled,
        broadcast: isBroadcast,
      });
    }

    // Unroute participants who left the array entirely
    for (const existingId of Array.from(this.remoteRoutes.keys())) {
      if (!seenIds.has(existingId)) {
        this._unrouteParticipant(existingId, Infinity);
      }
    }

    return {
      routedCount: activeRoutes.length,
      totalInRoom,
      activeRoutes,
    };
  }

  _setPannerPositionSmooth(panner, x, y, z, now) {
    if (panner.positionX) {
      panner.positionX.setTargetAtTime(x, now, 0.055);
      panner.positionY.setTargetAtTime(y, now, 0.055);
      panner.positionZ.setTargetAtTime(z, now, 0.055);
    } else if (panner.setPosition) {
      panner.setPosition(x, y, z);
    }
  }

  playVoice(id,samples) {
    const route=this.remoteRoutes.get(id);
    if(!route?.gain || this.ctx?.state!=='running') return;
    const now=this.ctx.currentTime;
    if(route.nextVoice>now+.24) return;
    const buffer=this.ctx.createBuffer(1,samples.length,16000);
    const out=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) out[i]=samples[i]/32768;
    const player=this.ctx.createBufferSource();
    player.buffer=buffer;
    player.connect(route.gain);
    const start=route.nextVoice>now ? route.nextVoice : now+.085;
    player.start(start);
    route.nextVoice=start+buffer.duration;
    player.onended=()=>player.disconnect();
  }

  async captureVoice(send) {
    if(!this.captureLoaded) {
      await this.ctx.audioWorklet.addModule(new URL('./capture.js',import.meta.url));
      this.captureLoaded=true;
    }
    const capture=new AudioWorkletNode(this.ctx,'ptw-voice');
    capture.port.onmessage=({data})=>{
      if(this.capture===capture && !this.localMuted) send(data);
    };
    this.capture=capture;
    this.localMicSource.connect(capture);
    capture.connect(this.ctx.destination);
  }

  async startLocalMic(constraints) {
    if (this.localMicStream) {
      this._applyLocalMicMute();
      return true;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    try {
      await this.unlock();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: constraints || {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.localMicStream = stream;
      this._applyLocalMicMute();

      if (this.ctx) {
        const source = this.ctx.createMediaStreamSource(stream);
        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.65;
        // Intentionally NOT connected to ctx.destination to avoid local feedback echo
        source.connect(analyser);
        this.localMicSource = source;
        this.localMicAnalyser = analyser;
        this.localMicData = new Float32Array(analyser.fftSize);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  stopLocalMic() {
    if(this.capture) {
      this.capture.port.close();
      this.capture.disconnect();
      this.capture=null;
    }
    if (this.localMicSource) {
      try {
        this.localMicSource.disconnect();
      } catch (_) {}
      this.localMicSource = null;
    }
    if (this.localMicAnalyser) {
      try {
        this.localMicAnalyser.disconnect();
      } catch (_) {}
      this.localMicAnalyser = null;
    }
    this.localMicData = null;

    if (this.localMicStream) {
      for (const track of this.localMicStream.getTracks()) {
        try {
          track.stop();
        } catch (_) {}
      }
      this.localMicStream = null;
    }
  }

  getLocalMicLevel() {
    if (this.localMuted || !this.localMicAnalyser || !this.localMicData) {
      return 0;
    }
    this.localMicAnalyser.getFloatTimeDomainData(this.localMicData);
    let sumSq = 0;
    for (let i = 0; i < this.localMicData.length; i += 1) {
      const sample = this.localMicData[i];
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / this.localMicData.length);
    return clamp(rms * 12, 0, 1);
  }

  _applyLocalMicMute() {
    if (!this.localMicStream) return;
    for (const track of this.localMicStream.getAudioTracks()) {
      track.enabled = !this.localMuted;
    }
  }

  setLocalMuted(muted) {
    this.localMuted = Boolean(muted);
    this._applyLocalMicMute();
  }

  isLocalMuted() {
    return this.localMuted;
  }

  playSfx(name) {
    if (!this.ctx || !this.sfxBus || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const tone = (freq, startOffset, duration, type = 'sine', peak = 0.22, endFreq = null) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + startOffset + duration);
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (_) {}
      };
    };

    switch (name) {
      case 'door':
        tone(175, 0, 0.14, 'triangle', 0.22, 92);
        tone(520, 0.04, 0.12, 'sine', 0.09, 640);
        break;
      case 'hit': {
        const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
        const freq = scale[this._sfxStep % scale.length];
        this._sfxStep += 1;
        tone(freq, 0, 0.16, 'triangle', 0.2);
        tone(freq * 2, 0.01, 0.11, 'sine', 0.07);
        break;
      }
      case 'miss':
        tone(196, 0, 0.13, 'triangle', 0.18, 128);
        break;
      case 'win':
        tone(523.25, 0, 0.2, 'triangle', 0.22);
        tone(659.25, 0.09, 0.22, 'triangle', 0.22);
        tone(783.99, 0.18, 0.25, 'triangle', 0.24);
        tone(1046.5, 0.28, 0.42, 'sine', 0.26);
        break;
      case 'lose':
        tone(349.23, 0, 0.22, 'sine', 0.18);
        tone(311.13, 0.14, 0.24, 'sine', 0.16);
        tone(261.63, 0.28, 0.36, 'triangle', 0.15);
        break;
      case 'emoji':
        tone(460, 0, 0.09, 'sine', 0.16, 860);
        tone(760, 0.04, 0.08, 'sine', 0.07, 1020);
        break;
      case 'unlock':
        tone(587.33, 0, 0.18, 'triangle', 0.2);
        tone(739.99, 0.08, 0.2, 'triangle', 0.18);
        tone(880.0, 0.16, 0.26, 'sine', 0.2);
        tone(1174.66, 0.24, 0.38, 'sine', 0.22);
        break;
      case 'register':
        tone(392.0, 0, 0.2, 'triangle', 0.2);
        tone(493.88, 0.09, 0.22, 'triangle', 0.2);
        tone(587.33, 0.18, 0.24, 'triangle', 0.22);
        tone(783.99, 0.28, 0.42, 'sine', 0.26);
        break;
      case 'map_open':
      case 'map_close': {
        const isOpen = name === 'map_open';
        const dur = isOpen ? 0.26 : 0.19;
        const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const noiseBuf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < sampleCount; i += 1) {
          data[i] = (Math.random() * 2 - 1) * (1 - Math.abs((i / sampleCount) * 2 - 1) * 0.45);
        }
        const noiseSrc = this.ctx.createBufferSource();
        noiseSrc.buffer = noiseBuf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1.15, now);
        filter.frequency.setValueAtTime(isOpen ? 900 : 2000, now);
        filter.frequency.exponentialRampToValueAtTime(isOpen ? 2200 : 750, now + dur);
        const gain = this.ctx.createGain();
        const peak = isOpen ? 0.14 : 0.11;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        noiseSrc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxBus);
        noiseSrc.start(now);
        noiseSrc.stop(now + dur + 0.02);
        noiseSrc.onended = () => {
          try {
            noiseSrc.disconnect();
            filter.disconnect();
            gain.disconnect();
          } catch (_) {}
        };
        if (isOpen) {
          tone(240, 0.02, 0.08, 'triangle', 0.08, 160);
        } else {
          tone(190, 0.14, 0.07, 'triangle', 0.07, 130);
        }
        break;
      }
      default:
        tone(523.25, 0, 0.12, 'sine', 0.14);
        break;
    }
  }
}

// Multiplayer transport layer for Forever Young
// Provides SimulatedCrowdTransport (zero-backend prototype with 7 Ukrainian classmate bots)
// and LiveKitTransport (optional real SFU transport with autoSubscribe: false proximity gating).

const LEADERBOARD_KEY = 'fy_qte_leaderboard_v1';
const LIVEKIT_ESM_URL =
  'https://cdn.jsdelivr.net/npm/livekit-client@2.9.2/dist/livekit-client.esm.mjs';

const DEFAULT_ROOMS = Object.freeze({
  ...Object.fromEntries(['gym','library','physics'].map(id => [id, {
    id, width:1600, height:900, defaultLocked:false,
    safeBounds:{ minX:340, maxX:1280, minY:560, maxY:780 },
  }])),
  restroom: {
    id: 'restroom', width: 1600, height: 900, defaultLocked: false,
    safeBounds: { minX: 350, maxX: 1200, minY: 590, maxY: 780 },
  },
  smoking: {
    id: 'smoking', width: 1600, height: 900, defaultLocked: false,
    safeBounds: { minX: 350, maxX: 1250, minY: 520, maxY: 780 },
  },
  street: {
    id: 'street',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 340, maxX: 1380, minY: 420, maxY: 790 },
  },
  lobby: {
    id: 'lobby',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 200, maxX: 1400, minY: 360, maxY: 760 },
  },
  concert_hall: {
    id: 'concert_hall',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 200, maxX: 1400, minY: 340, maxY: 720 },
  },
  choreography: {
    id: 'choreography',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 240, maxX: 1360, minY: 310, maxY: 720 },
  },
  classroom_11b: {
    id: 'classroom_11b',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 260, maxX: 1320, minY: 480, maxY: 780 },
  },
  divanchiki: {
    id: 'divanchiki',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 220, maxX: 1380, minY: 300, maxY: 730 },
  },
  campfire: {
    id: 'campfire',
    width: 1600,
    height: 900,
    defaultLocked: false,
    safeBounds: { minX: 400, maxX: 1200, minY: 400, maxY: 760 },
  },
});

const BOT_EMOJIS = ['👏', '😂', '🥂'];

const BOT_TEMPLATES = [
  {
    id: 'bot_iryna',
    name: 'Ірина',
    city: 'Варшава',
    roomId: 'choreography',
    altRooms: ['choreography'],
    x: 680,
    y: 495,
    uniformId: 'cream_retro',
    memeId: 'prolisok_star',
    portraitId: 'iryna_braid',
    gender: 'girl',
    girlHair: 'braid',
    boyAccessory: 'tie',
    footwear: 'black_cheshky',
    voiceSeed: 'iryna_303',
    clusterId: null,
    skill: 0.89,
  },
  {
    id: 'bot_andriy',
    name: 'Андрій',
    city: 'Прага',
    roomId: 'divanchiki',
    altRooms: ['divanchiki'],
    x: 640,
    y: 490,
    uniformId: 'navy_classic',
    memeId: 'pelmeni_today',
    portraitId: 'andrii_wave',
    gender: 'boy',
    girlHair: 'braid',
    boyAccessory: 'bowtie',
    footwear: 'skis',
    voiceSeed: 'andriy_606',
    clusterId: 'sofa_mint',
    skill: 0.78,
  },
  {
    id: 'bot_olena',
    name: 'Олена',
    city: 'Київ',
    roomId: 'lobby',
    altRooms: ['lobby', 'divanchiki'],
    x: 820,
    y: 520,
    uniformId: 'navy_classic',
    memeId: 'on_chill',
    portraitId: 'olena_bob',
    gender: 'girl',
    girlHair: 'bun',
    boyAccessory: 'tie',
    footwear: 'red_boots',
    voiceSeed: 'olena_101',
    clusterId: null,
    skill: 0.84,
  },
  {
    id: 'bot_maksym',
    name: 'Максим',
    city: 'Львів',
    roomId: 'concert_hall',
    altRooms: ['concert_hall'],
    x: 810,
    y: 540,
    uniformId: 'burgundy_lyceum',
    memeId: 'go_cs',
    portraitId: 'taras_glasses',
    gender: 'boy',
    girlHair: 'braid',
    boyAccessory: 'bowtie',
    footwear: 'red_boots',
    voiceSeed: 'maksym_202',
    clusterId: null,
    skill: 0.8,
  },
  {
    id: 'bot_dmytro',
    name: 'Дмитро',
    city: 'Кропивницький',
    roomId: 'choreography',
    altRooms: ['choreography'],
    x: 920,
    y: 510,
    uniformId: 'forest_vintage',
    memeId: 'duty_student',
    portraitId: 'dmytro_curly',
    gender: 'boy',
    girlHair: 'braid',
    boyAccessory: 'tie',
    footwear: 'black_cheshky',
    voiceSeed: 'dmytro_404',
    clusterId: null,
    skill: 0.82,
  },
  {
    id: 'bot_sofiya',
    name: 'Софія',
    city: 'Берлін',
    roomId: 'classroom_11b',
    altRooms: ['classroom_11b'],
    x: 760,
    y: 620,
    uniformId: 'burgundy_lyceum',
    memeId: 'zno_prep',
    portraitId: 'sofia_bun',
    gender: 'girl',
    girlHair: 'bun',
    boyAccessory: 'tie',
    footwear: 'black_cheshky',
    voiceSeed: 'sofiya_505',
    clusterId: 'desk_1',
    skill: 0.87,
  },
  {
    id: 'bot_taras',
    name: 'Тарас',
    city: 'Одеса',
    roomId: 'campfire',
    altRooms: ['campfire'],
    x: 980,
    y: 640,
    uniformId: 'forest_vintage',
    memeId: 'fish_cutlets',
    portraitId: 'taras_glasses',
    gender: 'boy',
    girlHair: 'braid',
    boyAccessory: 'tie',
    footwear: 'skis',
    voiceSeed: 'taras_707',
    clusterId: 'fire_circle',
    skill: 0.81,
  },
];

function resolveBotCount() {
  try {
    if (typeof window === 'undefined' || !window.location) return 0;
    const params = new URLSearchParams(window.location.search || '');
    const raw = params.get('bots');
    if (raw !== null && raw.trim() !== '') {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isInteger(parsed)) {
        return Math.max(0, Math.min(BOT_TEMPLATES.length, parsed));
      }
    }
    const host = window.location.hostname || '';
    const isLocal =
      window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]';
    return isLocal ? 2 : 0;
  } catch (_) {
    return 0;
  }
}

function mulberry32(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeRoomsMap(roomsInput) {
  const result = {};
  for (const [key, def] of Object.entries(DEFAULT_ROOMS)) {
    result[key] = { ...def, safeBounds: { ...def.safeBounds } };
  }
  if (!roomsInput) return result;

  const entries = Array.isArray(roomsInput)
    ? roomsInput.map((r) => [r?.id, r])
    : Object.entries(roomsInput);

  for (const [id, room] of entries) {
    if (!id || !room) continue;
    const base = result[id] || {
      id,
      width: 1200,
      height: 720,
      defaultLocked: true,
      safeBounds: { minX: 180, maxX: 1020, minY: 220, maxY: 600 },
    };

    let safeBounds = { ...base.safeBounds };
    const b = room.walkBounds || room.bounds || room.safeBounds;
    if (b) {
      if (typeof b.minX === 'number' && typeof b.maxX === 'number') {
        safeBounds = {
          minX: b.minX,
          maxX: b.maxX,
          minY: b.minY ?? base.safeBounds.minY,
          maxY: b.maxY ?? base.safeBounds.maxY,
        };
      } else if (typeof b.xMin === 'number' && typeof b.xMax === 'number') {
        safeBounds = {
          minX: b.xMin,
          maxX: b.xMax,
          minY: b.yMin ?? base.safeBounds.minY,
          maxY: b.yMax ?? base.safeBounds.maxY,
        };
      } else if (typeof b.x === 'number' && typeof b.w === 'number') {
        safeBounds = {
          minX: b.x + 28,
          maxX: b.x + b.w - 28,
          minY: (b.y ?? 160) + 28,
          maxY: (b.y ?? 160) + (b.h ?? 420) - 28,
        };
      }
    } else if (typeof room.width === 'number' && typeof room.height === 'number') {
      safeBounds = {
        minX: Math.round(room.width * 0.14),
        maxX: Math.round(room.width * 0.86),
        minY: Math.round(room.height * 0.28),
        maxY: Math.round(room.height * 0.84),
      };
    }

    result[id] = {
      ...base,
      ...room,
      id,
      defaultLocked:
        room.defaultLocked !== undefined ? Boolean(room.defaultLocked) : base.defaultLocked,
      safeBounds,
    };
  }
  return result;
}

function buildWaves(seed, mode) {
  const rng = mulberry32(seed);
  const specs =
    mode === 'battle'
      ? [
          { index: 1, label: 'Хвиля 1 · Розминка', bpm: 96, count: 6 },
          { index: 2, label: 'Хвиля 2 · Ритм', bpm: 114, count: 8 },
          { index: 3, label: 'Хвиля 3 · Алегро', bpm: 132, count: 10 },
          { index: 4, label: 'Хвиля 4 · Дуель', bpm: 148, count: 12 },
        ]
      : [
          { index: 1, label: 'Хвиля 1 · Позиція', bpm: 92, count: 5 },
          { index: 2, label: 'Хвиля 2 · Релеве', bpm: 108, count: 7 },
          { index: 3, label: 'Хвиля 3 · Пірует', bpm: 124, count: 9 },
          { index: 4, label: 'Хвиля 4 · Фінал', bpm: 140, count: 10 },
        ];
  const keys = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
  return specs.map((spec) => ({
    ...spec,
    notes: Array.from({ length: spec.count }, () => keys[Math.floor(rng() * keys.length)]),
  }));
}

function loadLeaderboard() {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveLeaderboard(entries) {
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch (_) {
    // Ignore storage quota / privacy mode errors.
  }
}

function mergeLeaderboardEntry(existing, entry) {
  const list = Array.isArray(existing) ? [...existing] : [];
  const idx = list.findIndex((item) => item.id === entry.id);
  if (idx >= 0) {
    if (entry.score > list[idx].score) {
      list[idx] = { ...list[idx], ...entry };
    } else if (entry.maxCombo > (list[idx].maxCombo || 0)) {
      list[idx] = { ...list[idx], maxCombo: entry.maxCombo, updatedAt: entry.updatedAt };
    }
  } else {
    list.push(entry);
  }
  list.sort((a, b) => b.score - a.score || (b.maxCombo || 0) - (a.maxCombo || 0));
  return list.slice(0, 20);
}

function pickInitialRoomLocks(roomsMap) {
  const locks = {};
  for (const [id, room] of Object.entries(roomsMap)) {
    locks[id] = Boolean(room.defaultLocked);
  }
  return locks;
}

function randomBetween(min, max) {
  return min + Math.random() * Math.max(1, max - min);
}

function createId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cloneParticipant(p) {
  return { ...p };
}

export class SimulatedCrowdTransport extends EventTarget {
  constructor(roomsConfig = null) {
    super();
    this.rooms = normalizeRoomsMap(roomsConfig);
    this.localId = 'local_player';
    this.connected = false;

    this.localParticipant = {
      id: this.localId,
      name: 'Гість',
      city: 'Кропивницький',
      roomId: 'street',
      x: 600,
      y: 520,
      facing: 'down',
      uniformId: null,
      memeId: null,
      portraitId: null,
      gender: 'girl',
      girlHair: 'braid',
      boyAccessory: 'tie',
      footwear: 'black_cheshky',
      customPhotoDataUrl: null,
      registered: false,
      isBot: false,
      isSpeaking: false,
      micMuted: false,
      camOn: false,
      voiceSeed: 'local',
      seatedId: null,
      clusterId: null,
      moving: false,
    };

    this.roomLocks = pickInitialRoomLocks(this.rooms);
    this.videoState = {
      playing: false,
      currentTimeSec: 0,
      durationSec: 0,
      startedAt: null,
      updatedAt: Date.now(),
      src: 'assets/media/concert_reel.mp4',
    };
    this.stageBroadcast = { active: false, speakerId: null };
    this.leaderboard = loadLeaderboard();

    this.bots = [];
    this._botBrains = new Map();
    this._tickTimer = null;
    this._qteSessions = new Map();
    this._qteTimers = new Map();
    this._qteDanceSlots = new Map();
    this._lastEmitAt = 0;

    this._initBots();
  }

  setQteDancers(botIds = [], slotsMap = null) {
    const nextIds = new Set(Array.isArray(botIds) ? botIds : []);
    // Release bots no longer dancing
    for (const bot of this.bots) {
      if (!nextIds.has(bot.id) && (this._qteDanceSlots.has(bot.id) || bot.dancing)) {
        this._qteDanceSlots.delete(bot.id);
        bot.dancing = false;
        bot.danceMove = null;
      }
    }
    // Pin active dancers to barre slots facing the mirror
    for (const id of nextIds) {
      const bot = this.bots.find((b) => b.id === id);
      if (!bot) continue;
      const slot =
        slotsMap && typeof slotsMap === 'object'
          ? slotsMap instanceof Map
            ? slotsMap.get(id)
            : slotsMap[id]
          : null;
      if (slot && Number.isFinite(slot.x) && Number.isFinite(slot.y)) {
        this._qteDanceSlots.set(id, { x: slot.x, y: slot.y });
        bot.roomId = 'choreography';
        bot.x = slot.x;
        bot.y = slot.y;
      } else {
        this._qteDanceSlots.set(id, { x: bot.x, y: bot.y });
      }
      bot.seatedId = null;
      bot.moving = false;
      bot.facing = 'up';
      bot.dancing = true;
    }
    if (this.connected) {
      this._emit('participants', this.getParticipants());
    }
  }

  _initBots() {
    const activeTemplates = BOT_TEMPLATES.slice(0, resolveBotCount());
    this.bots = activeTemplates.map((tpl) => {
      const room = this.rooms[tpl.roomId];
      const safe = room?.safeBounds || DEFAULT_ROOMS.lobby.safeBounds;
      const clampedX = Math.max(safe.minX, Math.min(safe.maxX, tpl.x));
      const clampedY = Math.max(safe.minY, Math.min(safe.maxY, tpl.y));
      return {
        id: tpl.id,
        name: tpl.name,
        city: tpl.city,
        roomId: tpl.roomId,
        x: clampedX,
        y: clampedY,
        facing: 'down',
        uniformId: tpl.uniformId,
        memeId: tpl.memeId,
        portraitId: tpl.portraitId,
        gender: tpl.gender || 'boy',
        girlHair: tpl.girlHair || 'braid',
        boyAccessory: tpl.boyAccessory || 'tie',
        footwear: tpl.footwear || 'black_cheshky',
        customPhotoDataUrl: null,
        registered: true,
        isBot: true,
        isSpeaking: false,
        micMuted: false,
        camOn: false,
        voiceSeed: tpl.voiceSeed,
        seatedId: null,
        clusterId: tpl.clusterId ?? null,
        moving: false,
      };
    });

    const now = Date.now();
    this._botBrains.clear();
    activeTemplates.forEach((tpl, idx) => {
      this._botBrains.set(tpl.id, {
        altRooms: tpl.altRooms,
        skill: tpl.skill,
        targetX: this.bots[idx].x,
        targetY: this.bots[idx].y,
        speed: 68 + (idx % 3) * 14,
        nextMoveAt: now + 1800 + idx * 900,
        nextSpeakAt: now + 1400 + idx * 1200,
        speakUntil: 0,
        nextEmojiAt: now + 8000 + idx * 3400,
        nextRoomSwapAt: now + 26000 + idx * 11000,
      });
    });
  }

  _emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  async connect(profile = {}) {
    if (profile.id) {
      this.localId = profile.id;
      this.localParticipant.id = profile.id;
    }
    this.updateLocalState(profile);
    this.connected = true;

    if (!this._tickTimer) {
      this._lastEmitAt = 0;
      this._tickTimer = window.setInterval(() => this._tick(), 50); // ~20 Hz AI interpolation
    }

    this._emit('roomLocks', this.getRoomLocks());
    this._emit('videoState', this.getVideoState());
    this._emit('stageBroadcast', this.getStageBroadcast());
    this._emit('leaderboard', this.getLeaderboard());
    this._emit('participants', this.getParticipants());
    return { ok: true, id: this.localId };
  }

  disconnect() {
    this.connected = false;
    if (this._tickTimer != null) {
      window.clearInterval(this._tickTimer);
      this._tickTimer = null;
    }
    for (const timer of this._qteTimers.values()) {
      window.clearInterval(timer);
    }
    this._qteTimers.clear();
  }

  updateLocalState(state = {}) {
    if (!state || typeof state !== 'object') return;
    const prevId = this.localParticipant.id;
    this.localParticipant = {
      ...this.localParticipant,
      ...state,
      id: state.id || prevId,
      isBot: false,
    };
    this.localId = this.localParticipant.id;
    if (this.connected) {
      this._emit('participants', this.getParticipants());
    }
  }

  sendEmoji(emoji) {
    if (!emoji) return;
    const payload = {
      id: createId('emoji'),
      participantId: this.localId,
      emoji: String(emoji),
      roomId: this.localParticipant.roomId,
      x: this.localParticipant.x,
      y: this.localParticipant.y,
      timestamp: Date.now(),
    };
    this._emit('emoji', payload);
  }

  setRoomLock(roomId, locked) {
    if (!roomId) return;
    this.roomLocks = { ...this.roomLocks, [roomId]: Boolean(locked) };
    this._emit('roomLocks', this.getRoomLocks());
  }

  unlockAllRooms() {
    const next = {};
    for (const roomId of Object.keys(this.roomLocks)) {
      next[roomId] = false;
    }
    this.roomLocks = next;
    this._emit('roomLocks', this.getRoomLocks());
  }

  setVideoState(state = {}) {
    this.videoState = {
      ...this.videoState,
      ...state,
      updatedAt: Date.now(),
    };
    this._emit('videoState', this.getVideoState());
  }

  setStageBroadcast(active, speakerId = null) {
    const isActive = Boolean(active);
    this.stageBroadcast = {
      active: isActive,
      speakerId: isActive ? speakerId || this.localId : null,
    };
    this._emit('stageBroadcast', this.getStageBroadcast());
  }

  _pickSafeTarget(roomId) {
    const room = this.rooms[roomId] || DEFAULT_ROOMS.lobby;
    const seats = Array.isArray(room.seats) ? room.seats : null;
    if (seats && seats.length > 0 && Math.random() < 0.35) {
      const seat = seats[Math.floor(Math.random() * seats.length)];
      return {
        x: seat.x,
        y: seat.y,
        seatedId: seat.id ?? null,
        clusterId: seat.clusterId ?? null,
      };
    }

    const safe = room.safeBounds || DEFAULT_ROOMS.lobby.safeBounds;
    const x = randomBetween(safe.minX, safe.maxX);
    const y = randomBetween(safe.minY, safe.maxY);

    let clusterId = null;
    if (roomId === 'divanchiki') {
      clusterId = x < 600 ? 'sofa_left' : 'sofa_right';
    } else if (roomId === 'campfire') {
      clusterId = 'fire_circle';
    } else if (roomId === 'classroom_11b') {
      clusterId = x < 600 ? 'desk_1' : 'desk_2';
    }

    return { x, y, seatedId: null, clusterId };
  }

  _tick() {
    const now = Date.now();
    const dt = 0.05;
    let changed = false;

    for (const bot of this.bots) {
      const brain = this._botBrains.get(bot.id);
      if (!brain) continue;

      // Keep QTE dancers lined up along the choreography barre
      const danceSlot = this._qteDanceSlots.get(bot.id);
      if (danceSlot) {
        bot.roomId = 'choreography';
        const ddx = danceSlot.x - bot.x;
        const ddy = danceSlot.y - bot.y;
        if (Math.hypot(ddx, ddy) > 2) {
          bot.x += ddx * 0.25;
          bot.y += ddy * 0.25;
          changed = true;
        }
        bot.moving = false;
        bot.seatedId = null;
        bot.facing = 'up';
        bot.dancing = true;
        continue;
      }

      // Occasional room transitions for wandering bots (only if target room unlocked)
      if (
        brain.altRooms.length > 1 &&
        now >= brain.nextRoomSwapAt
      ) {
        const candidates = brain.altRooms.filter(
          (r) => r !== bot.roomId && !this.roomLocks[r]
        );
        if (candidates.length > 0) {
          const nextRoom = candidates[Math.floor(Math.random() * candidates.length)];
          const dest = this._pickSafeTarget(nextRoom);
          bot.roomId = nextRoom;
          bot.x = dest.x;
          bot.y = dest.y;
          bot.seatedId = dest.seatedId;
          bot.clusterId = dest.clusterId;
          brain.targetX = dest.x;
          brain.targetY = dest.y;
          changed = true;
        }
        brain.nextRoomSwapAt = now + randomBetween(28000, 52000);
      }

      // Smooth strolling inside safe room bounds
      if (now >= brain.nextMoveAt) {
        const dest = this._pickSafeTarget(bot.roomId);
        brain.targetX = dest.x;
        brain.targetY = dest.y;
        brain.pendingSeat = dest.seatedId;
        brain.pendingCluster = dest.clusterId;
        brain.nextMoveAt = now + randomBetween(4500, 10500);
      }

      const dx = brain.targetX - bot.x;
      const dy = brain.targetY - bot.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 4) {
        const step = Math.min(dist, brain.speed * dt);
        bot.x += (dx / dist) * step;
        bot.y += (dy / dist) * step;
        bot.moving = true;
        bot.seatedId = null;
        if (Math.abs(dx) >= Math.abs(dy)) {
          bot.facing = dx >= 0 ? 'right' : 'left';
        } else {
          bot.facing = dy >= 0 ? 'down' : 'up';
        }
        changed = true;
      } else {
        if (bot.moving) {
          bot.moving = false;
          if (brain.pendingSeat !== undefined) bot.seatedId = brain.pendingSeat;
          if (brain.pendingCluster !== undefined) bot.clusterId = brain.pendingCluster;
          changed = true;
        }
      }

      // Natural brief speaking turns (~2.5-5s with pauses)
      if (!bot.isSpeaking && now >= brain.nextSpeakAt) {
        bot.isSpeaking = true;
        brain.speakUntil = now + randomBetween(2500, 5000);
        changed = true;
      } else if (bot.isSpeaking && now >= brain.speakUntil) {
        bot.isSpeaking = false;
        brain.nextSpeakAt = now + randomBetween(3800, 9500);
        changed = true;
      }

      // Occasional playful emoji reactions
      if (now >= brain.nextEmojiAt) {
        brain.nextEmojiAt = now + randomBetween(14000, 28000);
        const emoji = BOT_EMOJIS[Math.floor(Math.random() * BOT_EMOJIS.length)];
        this._emit('emoji', {
          id: createId('emoji'),
          participantId: bot.id,
          emoji,
          roomId: bot.roomId,
          x: bot.x,
          y: bot.y,
          timestamp: now,
        });
      }
    }

    if (changed || now - this._lastEmitAt >= 200) {
      this._lastEmitAt = now;
      this._emit('participants', this.getParticipants());
    }
  }

  startGroupQte(seed = Date.now(), roomId = 'choreography') {
    const roomBotIds = this.bots
      .filter((b) => b.roomId === roomId)
      .map((b) => b.id);
    const participants = [this.localId, ...roomBotIds];
    const waves = buildWaves(seed, 'group');
    const sessionId = createId('qte_group');
    const startedAt = Date.now();
    const durationMs = 28000;

    const scores = {};
    for (const id of participants) {
      const p = id === this.localId
        ? this.localParticipant
        : this.bots.find((b) => b.id === id);
      scores[id] = {
        id,
        name: p?.name || id,
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      };
    }

    const session = {
      sessionId,
      mode: 'group',
      seed,
      roomId,
      participants,
      challengers: participants,
      startedAt,
      durationMs,
      waveCount: waves.length,
      waves,
      scores,
      ended: false,
    };

    this._qteSessions.set(sessionId, session);
    this._emit('qteEvent', { type: 'session_start', session });
    this._startSimulatedQteBots(session, roomBotIds);
    return session;
  }

  startBattleQte(opponentId, seed = Date.now()) {
    const opponent =
      this.bots.find((b) => b.id === opponentId) ||
      this.bots.find((b) => b.roomId === this.localParticipant.roomId) ||
      this.bots.find((b) => b.id === 'bot_iryna') ||
      this.bots[0];

    if (!opponent) return null;

    const challengers = [this.localId, opponent.id];
    const waves = buildWaves(seed, 'battle');
    const sessionId = createId('qte_battle');
    const startedAt = Date.now();
    const durationMs = 32000;

    const scores = {
      [this.localId]: {
        id: this.localId,
        name: this.localParticipant.name || 'Гість',
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      },
      [opponent.id]: {
        id: opponent.id,
        name: opponent.name,
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      },
    };

    const session = {
      sessionId,
      mode: 'battle',
      seed,
      roomId: opponent.roomId || this.localParticipant.roomId,
      participants: challengers,
      challengers,
      opponentId: opponent.id,
      opponentName: opponent.name,
      startedAt,
      durationMs,
      waveCount: waves.length,
      waves,
      scores,
      ended: false,
    };

    this._qteSessions.set(sessionId, session);
    this._emit('qteEvent', { type: 'session_start', session });
    this._startSimulatedQteBots(session, [opponent.id]);
    return session;
  }

  _startSimulatedQteBots(session, botIds) {
    const existing = this._qteTimers.get(session.sessionId);
    if (existing) window.clearInterval(existing);

    const rng = mulberry32(session.seed ^ 0x9e3779b9);

    const timer = window.setInterval(() => {
      if (session.ended) {
        window.clearInterval(timer);
        this._qteTimers.delete(session.sessionId);
        return;
      }

      const elapsed = Date.now() - session.startedAt;
      const progress = Math.min(1, elapsed / session.durationMs);
      const waveIdx = Math.min(
        session.waveCount - 1,
        Math.floor(progress * session.waveCount)
      );
      const wavePenalty = waveIdx * 0.04; // progressively tighter waves

      let anyUpdate = false;
      const danceMoves = ['left', 'up', 'jump', 'down', 'right'];
      for (const botId of botIds) {
        const entry = session.scores[botId];
        if (!entry || entry.finished) continue;

        const brain = this._botBrains.get(botId);
        const baseSkill = brain ? brain.skill : 0.8;
        const hitChance = Math.max(0.55, Math.min(0.95, baseSkill - wavePenalty));
        const roll = rng();

        if (roll <= hitChance) {
          const isPerfect = roll <= hitChance * 0.52;
          entry.combo += 1;
          entry.maxCombo = Math.max(entry.maxCombo, entry.combo);
          const mult = 1 + Math.min(2.0, entry.combo * 0.08);
          entry.score += Math.round((isPerfect ? 120 : 80) * mult);
          const mv = danceMoves[Math.floor(rng() * danceMoves.length)];
          this._emit('qteEvent', {
            type: 'dance_hit',
            sessionId: session.sessionId,
            participantId: botId,
            move: mv,
          });
        } else {
          entry.combo = 0;
        }

        if (elapsed >= session.durationMs) {
          entry.finished = true;
        }
        anyUpdate = true;
      }

      if (anyUpdate) {
        this._emit('qteEvent', {
          type: 'score_update',
          sessionId: session.sessionId,
          mode: session.mode,
          challengers: session.challengers,
          scores: this._cloneScores(session.scores),
        });
      }

      if (elapsed >= session.durationMs) {
        window.clearInterval(timer);
        this._qteTimers.delete(session.sessionId);
      }
    }, 650);

    this._qteTimers.set(session.sessionId, timer);
  }

  _cloneScores(scores) {
    const out = {};
    for (const [id, entry] of Object.entries(scores || {})) {
      out[id] = { ...entry };
    }
    return out;
  }

  reportQteScore(sessionId, score = 0, combo = 0, finished = false, maxCombo = 0) {
    const session = this._qteSessions.get(sessionId);
    if (!session || session.ended) return null;

    const safeScore = Math.max(0, Math.round(Number(score) || 0));
    const safeCombo = Math.max(0, Math.round(Number(combo) || 0));
    const safeMax = Math.max(safeCombo, Math.round(Number(maxCombo) || 0));

    const prev = session.scores[this.localId] || {
      id: this.localId,
      name: this.localParticipant.name || 'Гість',
      score: 0,
      combo: 0,
      maxCombo: 0,
      finished: false,
    };

    session.scores[this.localId] = {
      ...prev,
      name: this.localParticipant.name || prev.name,
      score: safeScore,
      combo: safeCombo,
      maxCombo: Math.max(prev.maxCombo || 0, safeMax),
      finished: Boolean(finished),
    };

    const now = Date.now();
    if (safeScore > 0 || finished) {
      this.leaderboard = mergeLeaderboardEntry(this.leaderboard, {
        id: this.localId,
        name: this.localParticipant.name || 'Гість',
        city: this.localParticipant.city || '',
        score: safeScore,
        maxCombo: session.scores[this.localId].maxCombo,
        mode: session.mode,
        updatedAt: now,
      });
      saveLeaderboard(this.leaderboard);
    }

    this._emit('qteEvent', {
      type: 'score_update',
      sessionId,
      mode: session.mode,
      challengers: session.challengers,
      scores: this._cloneScores(session.scores),
    });

    if (finished) {
      session.ended = true;
      const timer = this._qteTimers.get(sessionId);
      if (timer) {
        window.clearInterval(timer);
        this._qteTimers.delete(sessionId);
      }

      // Persist top bots in this session for a lively reunion leaderboard
      let winnerId = this.localId;
      let bestScore = -1;
      let bestCombo = -1;

      for (const participantId of session.participants) {
        const entry = session.scores[participantId];
        if (!entry) continue;
        if (participantId !== this.localId) {
          const bot = this.bots.find((b) => b.id === participantId);
          this.leaderboard = mergeLeaderboardEntry(this.leaderboard, {
            id: participantId,
            name: bot?.name || entry.name,
            city: bot?.city || '',
            score: entry.score,
            maxCombo: entry.maxCombo || 0,
            mode: session.mode,
            updatedAt: now,
          });
        }
        if (
          entry.score > bestScore ||
          (entry.score === bestScore && (entry.maxCombo || 0) > bestCombo) ||
          (entry.score === bestScore &&
            (entry.maxCombo || 0) === bestCombo &&
            participantId === this.localId)
        ) {
          bestScore = entry.score;
          bestCombo = entry.maxCombo || 0;
          winnerId = participantId;
        }
      }

      saveLeaderboard(this.leaderboard);
      const leaderboardSnapshot = this.getLeaderboard();

      const endPayload = {
        type: 'session_end',
        sessionId,
        winnerId,
        scores: this._cloneScores(session.scores),
        challengers: [...session.challengers],
        mode: session.mode,
        leaderboard: leaderboardSnapshot,
      };
      this._emit('qteEvent', endPayload);
      this._emit('leaderboard', leaderboardSnapshot);
      return endPayload;
    }

    return null;
  }

  updateSubscriptionProximity() {
    // No-op in simulated mode; SpatialAudioEngine handles bot route gating directly.
    return [];
  }

  getParticipants() {
    return [
      cloneParticipant(this.localParticipant),
      ...this.bots.map(cloneParticipant),
    ];
  }

  getRoomLocks() {
    return { ...this.roomLocks };
  }

  getVideoState() {
    return { ...this.videoState };
  }

  getStageBroadcast() {
    return { ...this.stageBroadcast };
  }

  getLeaderboard() {
    return this.leaderboard.map((entry) => ({ ...entry }));
  }

  getLocalId() {
    return this.localId;
  }
}

export class LiveKitTransport extends EventTarget {
  constructor(config = {}, roomsConfig = null) {
    super();
    this.config = {
      livekitUrl: config.livekitUrl || '',
      tokenEndpoint: config.tokenEndpoint || '',
      roomName: config.roomName || 'forever-young-reunion',
    };
    this.rooms = normalizeRoomsMap(roomsConfig);
    this.room = null;
    this.lkModule = null;
    this.localId = config.identity || createId('guest');
    this.encoder = new TextEncoder();
    this.decoder = new TextDecoder();

    this.localParticipant = {
      id: this.localId,
      name: 'Гість',
      city: 'Кропивницький',
      roomId: 'street',
      x: 600,
      y: 520,
      facing: 'down',
      uniformId: null,
      memeId: null,
      portraitId: null,
      gender: 'girl',
      girlHair: 'braid',
      boyAccessory: 'tie',
      footwear: 'black_cheshky',
      customPhotoDataUrl: null,
      registered: false,
      isBot: false,
      isSpeaking: false,
      micMuted: false,
      camOn: false,
      voiceSeed: this.localId,
      seatedId: null,
      clusterId: null,
      moving: false,
    };

    this.remoteParticipants = new Map();
    this.subscribedState = new Set();
    this.roomLocks = pickInitialRoomLocks(this.rooms);
    this.videoState = {
      playing: false,
      currentTimeSec: 0,
      durationSec: 0,
      startedAt: null,
      updatedAt: Date.now(),
      src: 'assets/media/concert_reel.mp4',
    };
    this.stageBroadcast = { active: false, speakerId: null };
    this.leaderboard = loadLeaderboard();
    this._qteSessions = new Map();
  }

  _emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  async connect(profile = {}) {
    if (!this.config.livekitUrl || !this.config.tokenEndpoint) {
      const err = new Error(
        'Не вказано адресу LiveKit або endpoint для отримання токена.'
      );
      this._emit('error', { message: err.message });
      throw err;
    }

    if (profile.id) {
      this.localId = profile.id;
    }
    this.localParticipant = {
      ...this.localParticipant,
      ...profile,
      id: this.localId,
      isBot: false,
    };

    let token;
    try {
      const res = await fetch(this.config.tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: this.config.roomName,
          identity: this.localId,
          name: this.localParticipant.name,
          metadata: JSON.stringify({
            city: this.localParticipant.city,
            uniformId: this.localParticipant.uniformId,
            memeId: this.localParticipant.memeId,
            portraitId: this.localParticipant.portraitId,
            registered: this.localParticipant.registered,
          }),
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      token = data.token || data.accessToken;
      if (!token) {
        throw new Error('Сервер не повернув токен доступу.');
      }
    } catch (error) {
      const msg = `Не вдалося отримати токен LiveKit: ${error?.message || 'помилка мережі'}`;
      this._emit('error', { message: msg });
      throw new Error(msg);
    }

    try {
      this.lkModule = await import(LIVEKIT_ESM_URL);
    } catch (_) {
      const msg = 'Не вдалося завантажити бібліотеку LiveKit із CDN.';
      this._emit('error', { message: msg });
      throw new Error(msg);
    }

    const { Room, RoomEvent } = this.lkModule;
    this.room = new Room({
      autoSubscribe: false,
      adaptiveStream: true,
      dynacast: true,
    });

    this.room.on(RoomEvent.DataReceived, (payload, participant) => {
      this._handleDataPacket(payload, participant);
    });

    this.room.on(RoomEvent.ParticipantConnected, (participant) => {
      this._upsertRemoteFromLiveKit(participant);
      this._emit('participants', this.getParticipants());
    });

    this.room.on(RoomEvent.ParticipantDisconnected, (participant) => {
      const id = participant.identity;
      this.remoteParticipants.delete(id);
      this.subscribedState.delete(id);
      this._emit('remoteTrack', {
        participantId: id,
        track: null,
        mediaStream: null,
        kind: 'audio',
        subscribed: false,
      });
      this._emit('participants', this.getParticipants());
    });

    this.room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      const speakingIds = new Set(speakers.map((s) => s.identity));
      this.localParticipant.isSpeaking = speakingIds.has(this.localId);
      for (const [id, remote] of this.remoteParticipants) {
        remote.isSpeaking = speakingIds.has(id);
      }
      this._emit('participants', this.getParticipants());
    });

    this.room.on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
      const mediaStream =
        track && track.mediaStreamTrack
          ? new MediaStream([track.mediaStreamTrack])
          : null;
      this._emit('remoteTrack', {
        participantId: participant.identity,
        track,
        mediaStream,
        kind: track.kind,
        subscribed: true,
      });
    });

    this.room.on(RoomEvent.TrackUnsubscribed, (track, _pub, participant) => {
      this._emit('remoteTrack', {
        participantId: participant.identity,
        track,
        mediaStream: null,
        kind: track?.kind || 'audio',
        subscribed: false,
      });
    });

    try {
      await this.room.connect(this.config.livekitUrl, token, {
        autoSubscribe: false,
      });
    } catch (error) {
      const msg = `Не вдалося підключитися до сервера голосу LiveKit: ${
        error?.message || 'невідома помилка'
      }`;
      this._emit('error', { message: msg });
      throw new Error(msg);
    }

    for (const remote of this.room.remoteParticipants.values()) {
      this._upsertRemoteFromLiveKit(remote);
    }

    this._sendPacket('pos', this.localParticipant, true);
    this._emit('roomLocks', this.getRoomLocks());
    this._emit('videoState', this.getVideoState());
    this._emit('stageBroadcast', this.getStageBroadcast());
    this._emit('leaderboard', this.getLeaderboard());
    this._emit('participants', this.getParticipants());
    return { ok: true, id: this.localId };
  }

  disconnect() {
    if (this.room) {
      try {
        this.room.disconnect();
      } catch (_) {}
      this.room = null;
    }
    this.remoteParticipants.clear();
    this.subscribedState.clear();
  }

  _upsertRemoteFromLiveKit(participant) {
    if (!participant || !participant.identity) return;
    let meta = {};
    try {
      if (participant.metadata) meta = JSON.parse(participant.metadata);
    } catch (_) {}

    const prev = this.remoteParticipants.get(participant.identity) || {};
    this.remoteParticipants.set(participant.identity, {
      id: participant.identity,
      name: participant.name || prev.name || 'Учасник',
      city: meta.city || prev.city || '',
      roomId: prev.roomId || 'street',
      x: prev.x ?? 600,
      y: prev.y ?? 520,
      facing: prev.facing || 'down',
      uniformId: meta.uniformId ?? prev.uniformId ?? null,
      memeId: meta.memeId ?? prev.memeId ?? null,
      portraitId: meta.portraitId ?? prev.portraitId ?? null,
      customPhotoDataUrl: prev.customPhotoDataUrl || null,
      registered: Boolean(meta.registered ?? prev.registered ?? false),
      isBot: false,
      isSpeaking: Boolean(participant.isSpeaking),
      micMuted: prev.micMuted ?? false,
      camOn: prev.camOn ?? false,
      voiceSeed: participant.identity,
      seatedId: prev.seatedId ?? null,
      clusterId: prev.clusterId ?? null,
      moving: prev.moving ?? false,
    });
  }

  _sendPacket(type, payload, reliable = true) {
    if (!this.room || !this.room.localParticipant) return;
    try {
      const encoded = this.encoder.encode(JSON.stringify({ type, payload }));
      this.room.localParticipant.publishData(encoded, { reliable });
    } catch (_) {
      // Ignore transient disconnected sends.
    }
  }

  _handleDataPacket(rawBytes, participant) {
    let msg;
    try {
      msg = JSON.parse(this.decoder.decode(rawBytes));
    } catch (_) {
      return;
    }
    if (!msg || !msg.type) return;
    const senderId = participant?.identity || msg.payload?.id;

    switch (msg.type) {
      case 'pos': {
        if (!senderId || senderId === this.localId) return;
        const prev = this.remoteParticipants.get(senderId) || { id: senderId };
        this.remoteParticipants.set(senderId, {
          ...prev,
          ...msg.payload,
          id: senderId,
          isBot: false,
        });
        this._emit('participants', this.getParticipants());
        break;
      }
      case 'lock':
        if (msg.payload && typeof msg.payload === 'object') {
          this.roomLocks = { ...this.roomLocks, ...msg.payload };
          this._emit('roomLocks', this.getRoomLocks());
        }
        break;
      case 'video':
        if (msg.payload && typeof msg.payload === 'object') {
          this.videoState = { ...this.videoState, ...msg.payload };
          this._emit('videoState', this.getVideoState());
        }
        break;
      case 'broadcast':
        if (msg.payload && typeof msg.payload === 'object') {
          this.stageBroadcast = {
            active: Boolean(msg.payload.active),
            speakerId: msg.payload.speakerId || null,
          };
          this._emit('stageBroadcast', this.getStageBroadcast());
        }
        break;
      case 'emoji':
        if (msg.payload) {
          this._emit('emoji', msg.payload);
        }
        break;
      case 'qte':
        if (msg.payload) {
          if (msg.payload.type === 'session_start' && msg.payload.session) {
            this._qteSessions.set(msg.payload.session.sessionId, msg.payload.session);
          } else if (
            msg.payload.type === 'score_update' &&
            msg.payload.scores &&
            this._qteSessions.has(msg.payload.sessionId)
          ) {
            const session = this._qteSessions.get(msg.payload.sessionId);
            for (const [id, entry] of Object.entries(msg.payload.scores)) {
              const prev = session.scores[id];
              if (!prev || entry.score >= prev.score || entry.finished) {
                session.scores[id] = { ...prev, ...entry };
              }
            }
            msg.payload = { ...msg.payload, scores: { ...session.scores } };
          } else if (
            msg.payload.type === 'session_end' &&
            this._qteSessions.has(msg.payload.sessionId)
          ) {
            const session = this._qteSessions.get(msg.payload.sessionId);
            session.ended = true;
          }
          if (msg.payload.leaderboard && Array.isArray(msg.payload.leaderboard)) {
            this.leaderboard = msg.payload.leaderboard;
            saveLeaderboard(this.leaderboard);
            this._emit('leaderboard', this.getLeaderboard());
          }
          this._emit('qteEvent', msg.payload);
        }
        break;
      default:
        break;
    }
  }

  updateSubscriptionProximity(localPos, maxDistance = 380, hysteresisMargin = 65) {
    if (!this.room) return [];
    const pos = localPos || this.localParticipant;
    const isLocalRegistered = Boolean(pos.registered);
    const localRoomId = pos.roomId;
    const lx = Number(pos.x) || 0;
    const ly = Number(pos.y) || 0;
    const activeBroadcastId = this.stageBroadcast.active
      ? this.stageBroadcast.speakerId
      : null;

    const subscribedIds = [];

    for (const remoteLk of this.room.remoteParticipants.values()) {
      const id = remoteLk.identity;
      const state = this.remoteParticipants.get(id);
      const isBroadcast = Boolean(activeBroadcastId && id === activeBroadcastId);
      const sameRoom = state && state.roomId === localRoomId;
      const dist = state ? Math.hypot((state.x || 0) - lx, (state.y || 0) - ly) : Infinity;
      const already = this.subscribedState.has(id);
      const cutoff = already ? maxDistance + hysteresisMargin : maxDistance;

      const shouldSub =
        isLocalRegistered &&
        (isBroadcast || (sameRoom && state.registered && dist <= cutoff));

      if (shouldSub) {
        this.subscribedState.add(id);
        subscribedIds.push(id);
      } else {
        this.subscribedState.delete(id);
      }

      for (const pub of remoteLk.trackPublications.values()) {
        if (pub && typeof pub.setSubscribed === 'function') {
          const desired = pub.kind === 'video' ? shouldSub && dist <= cutoff : shouldSub;
          if (pub.isSubscribed !== desired) {
            try {
              pub.setSubscribed(desired);
            } catch (_) {}
          }
        }
      }
    }

    return subscribedIds;
  }

  updateLocalState(state = {}) {
    if (!state || typeof state !== 'object') return;
    this.localParticipant = {
      ...this.localParticipant,
      ...state,
      id: this.localId,
      isBot: false,
    };
    this._sendPacket('pos', this.localParticipant, false);
    this._emit('participants', this.getParticipants());
  }

  sendEmoji(emoji) {
    if (!emoji) return;
    const payload = {
      id: createId('emoji'),
      participantId: this.localId,
      emoji: String(emoji),
      roomId: this.localParticipant.roomId,
      x: this.localParticipant.x,
      y: this.localParticipant.y,
      timestamp: Date.now(),
    };
    this._sendPacket('emoji', payload, true);
    this._emit('emoji', payload);
  }

  setRoomLock(roomId, locked) {
    if (!roomId) return;
    this.roomLocks = { ...this.roomLocks, [roomId]: Boolean(locked) };
    this._sendPacket('lock', { [roomId]: Boolean(locked) }, true);
    this._emit('roomLocks', this.getRoomLocks());
  }

  unlockAllRooms() {
    const next = {};
    for (const roomId of Object.keys(this.roomLocks)) {
      next[roomId] = false;
    }
    this.roomLocks = next;
    this._sendPacket('lock', next, true);
    this._emit('roomLocks', this.getRoomLocks());
  }

  setVideoState(state = {}) {
    this.videoState = {
      ...this.videoState,
      ...state,
      updatedAt: Date.now(),
    };
    this._sendPacket('video', this.videoState, true);
    this._emit('videoState', this.getVideoState());
  }

  setStageBroadcast(active, speakerId = null) {
    const isActive = Boolean(active);
    this.stageBroadcast = {
      active: isActive,
      speakerId: isActive ? speakerId || this.localId : null,
    };
    this._sendPacket('broadcast', this.stageBroadcast, true);
    this._emit('stageBroadcast', this.getStageBroadcast());
  }

  startGroupQte(seed = Date.now(), roomId = 'choreography') {
    const roomIds = Array.from(this.remoteParticipants.values())
      .filter((p) => p.roomId === roomId)
      .map((p) => p.id);
    const participants = [this.localId, ...roomIds];
    const waves = buildWaves(seed, 'group');
    const sessionId = createId('qte_group');
    const scores = {};
    for (const id of participants) {
      const p =
        id === this.localId
          ? this.localParticipant
          : this.remoteParticipants.get(id);
      scores[id] = {
        id,
        name: p?.name || id,
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      };
    }

    const session = {
      sessionId,
      mode: 'group',
      seed,
      roomId,
      participants,
      challengers: participants,
      startedAt: Date.now(),
      durationMs: 28000,
      waveCount: waves.length,
      waves,
      scores,
      ended: false,
    };
    this._qteSessions.set(sessionId, session);
    const payload = { type: 'session_start', session };
    this._sendPacket('qte', payload, true);
    this._emit('qteEvent', payload);
    return session;
  }

  startBattleQte(opponentId, seed = Date.now()) {
    const opponent = this.remoteParticipants.get(opponentId);
    const targetId = opponent?.id || opponentId;
    const challengers = [this.localId, targetId];
    const waves = buildWaves(seed, 'battle');
    const sessionId = createId('qte_battle');
    const scores = {
      [this.localId]: {
        id: this.localId,
        name: this.localParticipant.name || 'Гість',
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      },
      [targetId]: {
        id: targetId,
        name: opponent?.name || 'Суперник',
        score: 0,
        combo: 0,
        maxCombo: 0,
        finished: false,
      },
    };

    const session = {
      sessionId,
      mode: 'battle',
      seed,
      roomId: this.localParticipant.roomId,
      participants: challengers,
      challengers,
      opponentId: targetId,
      opponentName: opponent?.name || 'Суперник',
      startedAt: Date.now(),
      durationMs: 32000,
      waveCount: waves.length,
      waves,
      scores,
      ended: false,
    };
    this._qteSessions.set(sessionId, session);
    const payload = { type: 'session_start', session };
    this._sendPacket('qte', payload, true);
    this._emit('qteEvent', payload);
    return session;
  }

  reportQteScore(sessionId, score = 0, combo = 0, finished = false, maxCombo = 0) {
    const session = this._qteSessions.get(sessionId);
    const safeScore = Math.max(0, Math.round(Number(score) || 0));
    const safeCombo = Math.max(0, Math.round(Number(combo) || 0));
    const safeMax = Math.max(safeCombo, Math.round(Number(maxCombo) || 0));

    if (session) {
      session.scores[this.localId] = {
        id: this.localId,
        name: this.localParticipant.name || 'Гість',
        score: safeScore,
        combo: safeCombo,
        maxCombo: Math.max(session.scores[this.localId]?.maxCombo || 0, safeMax),
        finished: Boolean(finished),
      };
    }

    if (safeScore > 0 || finished) {
      this.leaderboard = mergeLeaderboardEntry(this.leaderboard, {
        id: this.localId,
        name: this.localParticipant.name || 'Гість',
        city: this.localParticipant.city || '',
        score: safeScore,
        maxCombo: safeMax,
        mode: session?.mode || 'group',
        updatedAt: Date.now(),
      });
      saveLeaderboard(this.leaderboard);
    }

    const localScoreEntry = {
      id: this.localId,
      name: this.localParticipant.name || 'Гість',
      score: safeScore,
      combo: safeCombo,
      maxCombo: session?.scores[this.localId]?.maxCombo || safeMax,
      finished: Boolean(finished),
    };
    const updatePayload = {
      type: 'score_update',
      sessionId,
      mode: session?.mode || 'group',
      challengers: session?.challengers || [this.localId],
      scores: { [this.localId]: localScoreEntry },
    };
    this._sendPacket('qte', updatePayload, true);
    this._emit('qteEvent', {
      ...updatePayload,
      scores: session ? { ...session.scores } : updatePayload.scores,
    });

    if (finished && session) {
      session.ended = true;
      let winnerId = this.localId;
      let best = -1;
      for (const [id, entry] of Object.entries(session.scores)) {
        if (entry.score > best) {
          best = entry.score;
          winnerId = id;
        }
      }
      const endPayload = {
        type: 'session_end',
        sessionId,
        winnerId,
        scores: { ...session.scores },
        challengers: [...session.challengers],
        mode: session.mode,
        leaderboard: this.getLeaderboard(),
      };
      this._sendPacket('qte', endPayload, true);
      this._emit('qteEvent', endPayload);
      this._emit('leaderboard', this.getLeaderboard());
      return endPayload;
    }

    return null;
  }

  getParticipants() {
    return [
      cloneParticipant(this.localParticipant),
      ...Array.from(this.remoteParticipants.values(), cloneParticipant),
    ];
  }

  getRoomLocks() {
    return { ...this.roomLocks };
  }

  getVideoState() {
    return { ...this.videoState };
  }

  getStageBroadcast() {
    return { ...this.stageBroadcast };
  }

  getLeaderboard() {
    return this.leaderboard.map((entry) => ({ ...entry }));
  }

  getLocalId() {
    return this.localId;
  }
}

const LANES = [
  { key: 'ArrowLeft', alt: ['a', 'A', 'ф', 'Ф'], label: '←', sub: 'A / ←', idx: 0 },
  { key: 'ArrowUp', alt: ['w', 'W', 'ц', 'Ц'], label: '↑', sub: 'W / ↑', idx: 1 },
  { key: 'Space', alt: [' '], label: '●', sub: 'ПРОБІЛ', idx: 2 },
  { key: 'ArrowDown', alt: ['s', 'S', 'і', 'І'], label: '↓', sub: 'S / ↓', idx: 3 },
  { key: 'ArrowRight', alt: ['d', 'D', 'в', 'В'], label: '→', sub: 'D / →', idx: 4 },
];

const WAVE_CONFIGS = [
  { name: 'Хвиля 1: Розминка', travelMs: 1850, stepBeats: 1.5, noteCount: 7, chordChance: 0.0, spaceChance: 0.14 },
  { name: 'Хвиля 2: Темп', travelMs: 1500, stepBeats: 1.0, noteCount: 10, chordChance: 0.14, spaceChance: 0.18 },
  { name: 'Хвиля 3: Драйв', travelMs: 1220, stepBeats: 0.85, noteCount: 12, chordChance: 0.24, spaceChance: 0.2 },
  { name: 'Хвиля 4: Фінал!', travelMs: 980, stepBeats: 0.65, noteCount: 14, chordChance: 0.34, spaceChance: 0.22 },
];

const BPM = 128;
const BEAT_MS = 60000 / BPM;
const PERFECT_WINDOW_MS = 115;
const GOOD_WINDOW_MS = 235;
const MISS_AFTER_MS = 265;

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

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function mapEventToLane(event) {
  const k = event.key;
  const code = event.code;
  if (code === 'Space' || k === ' ') return 'Space';
  for (const lane of LANES) {
    if (k === lane.key || lane.alt.includes(k)) return lane.key;
  }
  return null;
}

function buildDeterministicNotes(seed) {
  const rng = mulberry32(seed);
  const arrowKeys = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
  const notes = [];
  let cursorMs = 1350;
  let idCounter = 1;

  WAVE_CONFIGS.forEach((wave, waveIndex) => {
    for (let i = 0; i < wave.noteCount; i += 1) {
      const roll = rng();
      if (roll < wave.spaceChance) {
        notes.push({
          id: idCounter++,
          key: 'Space',
          laneIdx: 2,
          hitTimeMs: cursorMs,
          travelMs: wave.travelMs,
          waveIndex,
          isChord: false,
          state: 'pending',
        });
      } else {
        const primary = arrowKeys[Math.floor(rng() * arrowKeys.length)];
        const primaryLane = LANES.find((l) => l.key === primary);
        const makeChord = rng() < wave.chordChance;
        notes.push({
          id: idCounter++,
          key: primary,
          laneIdx: primaryLane.idx,
          hitTimeMs: cursorMs,
          travelMs: wave.travelMs,
          waveIndex,
          isChord: makeChord,
          state: 'pending',
        });
        if (makeChord) {
          const otherArrows = arrowKeys.filter((k) => k !== primary);
          const second = otherArrows[Math.floor(rng() * otherArrows.length)];
          const secondLane = LANES.find((l) => l.key === second);
          notes.push({
            id: idCounter++,
            key: second,
            laneIdx: secondLane.idx,
            hitTimeMs: cursorMs,
            travelMs: wave.travelMs,
            waveIndex,
            isChord: true,
            state: 'pending',
          });
        }
      }
      cursorMs += wave.stepBeats * BEAT_MS;
    }
    cursorMs += 850; // brief breath between waves
  });

  return { notes, totalDurationMs: cursorMs + 950 };
}

export class ChoreographyQteActivity {
  constructor({
    transport = null,
    audioEngine = null,
    movement = null,
    getParticipants = () => [],
    getLocalId = () => 'local_player',
    portraits = [],
    uniforms = [],
  } = {}) {
    this.transport = transport;
    this.audioEngine = audioEngine;
    this.movement = movement;
    this.getParticipants = getParticipants;
    this.getLocalId = getLocalId;
    this.portraits = portraits;
    this.uniforms = uniforms;

    this.backdrop = null;
    this.activeTab = 'group'; // 'group' | 'battle' | 'leaderboard'
    this.isPlaying = false;
    this.session = null;
    this.notes = [];
    this.totalDurationMs = 0;
    this.startPerfMs = 0;
    this.rafId = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.opponentScore = 0;
    this.opponentCombo = 0;
    this.opponentName = 'Суперник';
    this.opponentId = null;
    this.lastWaveIdx = -1;
    this.lastReportAt = 0;
    this.privateResult = null;
    this.confettiRaf = 0;
    this.leaderboard = [];
    this.pendingInvite = null;
    this.pendingInviteTimer = 0;
    this.waitingFinish = false;
    this.activeGroupSessions = new Map();
    this.syncStartAtEpochMs = 0;
    this._lastCountdownLabel = '';
    this.onCloseCallback = null;
    this.onActivityChecked = null;
    this.onParticipantsDancingChange = null;
    this.onDanceHit = null;
    this.onIncomingInvite = null;
    this.onInviteDismissed = null;
    this.onToast = null;
    this.getCurrentRoomId = () => 'choreography';

    this._onKeyDown = (event) => this._handleKeyDown(event);
    this._onQteEvent = (event) => this._handleQteEvent(event.detail);
    this._onLeaderboard = (event) => {
      this.leaderboard = Array.isArray(event.detail) ? event.detail : [];
      if (this.backdrop && this.activeTab === 'leaderboard' && !this.isPlaying) {
        this._render();
      }
    };

    this.transport = null;
    this.setTransport(transport);
  }

  setTransport(nextTransport) {
    if (this.transport) {
      this.transport.removeEventListener('qteEvent', this._onQteEvent);
      this.transport.removeEventListener('leaderboard', this._onLeaderboard);
    }
    this.transport = nextTransport || null;
    if (this.transport) {
      this.transport.addEventListener('qteEvent', this._onQteEvent);
      this.transport.addEventListener('leaderboard', this._onLeaderboard);
      this.leaderboard = this.transport.getLeaderboard?.() || this.leaderboard;
    }
  }

  onParticipantsUpdated() {
    if (
      this.backdrop &&
      !this.isPlaying &&
      !this.privateResult &&
      !this.pendingInvite &&
      (this.activeTab === 'battle' || this.activeTab === 'group')
    ) {
      this._render();
    }
  }

  _clearPendingInvite(cancelRemote = false) {
    if (this.pendingInviteTimer) {
      window.clearTimeout(this.pendingInviteTimer);
      this.pendingInviteTimer = 0;
    }
    if (cancelRemote && this.pendingInvite?.inviteId) {
      this.transport?.cancelBattleInvite?.(this.pendingInvite.inviteId);
    }
    this.pendingInvite = null;
  }

  open({ tab = 'group', challengeOpponentId = null, onClose = null } = {}) {
    this.close({ keepSession: false });
    this.activeTab = challengeOpponentId ? 'battle' : tab;
    this.onCloseCallback = onClose;
    this.privateResult = null;
    this.waitingFinish = false;
    this.leaderboard = this.transport?.getLeaderboard?.() || [];

    if (this.movement && typeof this.movement.setInputLocked === 'function') {
      this.movement.setInputLocked(true);
    }

    const modalRoot = document.getElementById('modal-root') || document.body;
    this.backdrop = document.createElement('section');
    this.backdrop.className = 'qte-docked-panel';
    this.backdrop.setAttribute('role', 'region');
    this.backdrop.setAttribute('aria-label', 'Хореографічна зала — Ритм-панель');

    document.addEventListener('keydown', this._onKeyDown);

    this._render();
    modalRoot.appendChild(this.backdrop);

    if (challengeOpponentId) {
      this.challengeOpponent(challengeOpponentId);
    }
  }

  close({ keepSession = false } = {}) {
    this._stopLoop();
    this._stopConfetti();
    document.removeEventListener('keydown', this._onKeyDown);
    if (!keepSession) {
      this._clearPendingInvite(true);
      if (this.isPlaying && this.session?.sessionId) {
        this.transport?.leaveQteSession?.(this.session.sessionId);
      }
    }
    if (this.movement && typeof this.movement.setInputLocked === 'function') {
      this.movement.setInputLocked(false);
    }
    if (this.backdrop) {
      this.backdrop.remove();
      this.backdrop = null;
    }
    this.isPlaying = false;
    this.waitingFinish = false;
    if (!keepSession) {
      this.session = null;
    }
    this.privateResult = null;
    if (typeof this.onParticipantsDancingChange === 'function') {
      this.onParticipantsDancingChange(null);
    }
    const cb = this.onCloseCallback;
    this.onCloseCallback = null;
    if (typeof cb === 'function') cb();
  }

  _stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _stopConfetti() {
    if (this.confettiRaf) {
      cancelAnimationFrame(this.confettiRaf);
      this.confettiRaf = 0;
    }
  }

  startGroupSession() {
    this._clearPendingInvite(true);
    const seed = Math.floor(Math.random() * 900000) + 100000;
    const session = this.transport?.startGroupQte
      ? this.transport.startGroupQte(seed, 'choreography')
      : { sessionId: `local_${seed}`, mode: 'group', seed, challengers: [this.getLocalId()], participants: [this.getLocalId()] };
    this._beginRun(session, 'group', null, 'Група');
    if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
  }

  joinGroupSession(sessionOrId) {
    const sessionId = typeof sessionOrId === 'string' ? sessionOrId : sessionOrId?.sessionId;
    if (!sessionId) return;
    const joined = this.transport?.joinGroupQte?.(sessionId) || (typeof sessionOrId === 'object' ? sessionOrId : null);
    if (!joined) {
      this.activeGroupSessions.delete(sessionId);
      this.onToast?.('Ця групова сесія вже завершилась.', 'normal', 2200);
      if (this.backdrop) this._render();
      return;
    }
    this.activeGroupSessions.delete(sessionId);
    if (!this.backdrop) {
      this.open({ tab: 'group' });
    }
    this._beginRun(joined, 'group', null, 'Група');
    if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
  }

  challengeOpponent(opponentId) {
    this._clearPendingInvite(true);
    const seed = Math.floor(Math.random() * 900000) + 100000;
    const opponent = this._getRoomClassmates().find((p) => p.id === opponentId);
    const targetId = opponent?.id || opponentId;

    if (this.transport?.sendBattleInvite) {
      const result = this.transport.sendBattleInvite(targetId, seed);
      if (!result) return;
      if (result.instant && result.session) {
        this._beginRun(
          result.session,
          'battle',
          result.session.opponentId || targetId,
          result.session.opponentName || opponent?.name || 'Суперник'
        );
        if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
        return;
      }
      if (result.invite) {
        this.pendingInvite = result.invite;
        this.activeTab = 'battle';
        this.pendingInviteTimer = window.setTimeout(() => {
          const targetName = this.pendingInvite?.toName || 'суперник';
          this._clearPendingInvite(true);
          this.onToast?.(`${targetName} не відповів(ла) на виклик.`, 'normal', 2400);
          if (this.backdrop) this._render();
        }, 20000);
        if (this.backdrop) this._render();
        return;
      }
    }

    this.startBattle(opponentId);
  }

  acceptBattleInvite(invite) {
    if (!invite?.inviteId) return;
    const session = this.transport?.respondBattleInvite?.(invite.inviteId, true);
    if (!session) {
      this.onToast?.('Виклик уже неактивний.', 'normal', 2000);
      return;
    }
    this.onInviteDismissed?.(invite.inviteId);
    const localId = this.getLocalId();
    const oppId = (session.challengers || []).find((id) => id !== localId) || invite.fromId;
    const oppName = session.scores?.[oppId]?.name || invite.fromName || 'Суперник';
    if (!this.backdrop) {
      this.open({ tab: 'battle' });
    }
    this._beginRun(session, 'battle', oppId, oppName);
    if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
  }

  declineBattleInvite(inviteId) {
    if (!inviteId) return;
    this.transport?.respondBattleInvite?.(inviteId, false);
    this.onInviteDismissed?.(inviteId);
  }

  startBattle(opponentId) {
    const seed = Math.floor(Math.random() * 900000) + 100000;
    const opponent = this._getRoomClassmates().find((p) => p.id === opponentId);
    const targetId = opponent?.id || opponentId;
    const session = this.transport?.startBattleQte
      ? this.transport.startBattleQte(targetId, seed)
      : {
          sessionId: `battle_${seed}`,
          mode: 'battle',
          seed,
          challengers: [this.getLocalId(), targetId],
          participants: [this.getLocalId(), targetId],
          opponentId: targetId,
          opponentName: opponent?.name || 'Суперник',
        };
    if (!session) return;
    this._beginRun(session, 'battle', session.opponentId || targetId, session.opponentName || opponent?.name || 'Суперник');
    if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
  }

  _beginRun(session, mode, opponentId, opponentName) {
    this._stopLoop();
    this._stopConfetti();
    this._clearPendingInvite(false);
    this.session = session;
    this.activeTab = mode;
    this.isPlaying = true;
    this.waitingFinish = false;
    this.privateResult = null;
    this.opponentId = opponentId;
    this.opponentName = opponentName;

    const built = buildDeterministicNotes(session.seed || Date.now());
    this.notes = built.notes;
    this.totalDurationMs = built.totalDurationMs;

    const leadMs = session.startAtEpochMs ? session.startAtEpochMs - Date.now() : 0;
    this.syncStartAtEpochMs = session.startAtEpochMs || Date.now();
    this.startPerfMs = performance.now() + leadMs;
    this._lastCountdownLabel = '';

    // Fast-forward already-passed notes for late group joiners so they hit on the live beat
    if (leadMs < 0) {
      const alreadyElapsed = -leadMs;
      for (const note of this.notes) {
        if (alreadyElapsed - note.hitTimeMs > MISS_AFTER_MS) {
          note.state = 'skipped';
        }
      }
    }

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.opponentScore = 0;
    this.opponentCombo = 0;
    this.lastWaveIdx = 0;
    this.lastReportAt = 0;

    if (typeof this.onParticipantsDancingChange === 'function') {
      const localId = this.getLocalId();
      const dancerIds = Array.isArray(session.participants) && session.participants.length > 0
        ? session.participants
        : opponentId
          ? [localId, opponentId]
          : [localId];
      this.onParticipantsDancingChange({
        mode,
        dancerIds,
        opponentId: opponentId || null,
      });
    }

    this._render();
    this.rafId = requestAnimationFrame(() => this._tick());
  }

  _handleQteEvent(event) {
    if (!event) return;
    const localId = this.getLocalId();

    // Live spectator & participant dance animations
    if (event.type === 'dance_hit') {
      if (
        (this.session && event.sessionId === this.session.sessionId) ||
        (!this.session && this.getCurrentRoomId() === 'choreography')
      ) {
        if (typeof this.onDanceHit === 'function' && event.participantId && event.participantId !== localId) {
          this.onDanceHit(event.participantId, event.move || 'jump');
        }
      }
      return;
    }

    if (event.type === 'battle_invite') {
      if (event.invite?.toId === localId) {
        this.onIncomingInvite?.({ kind: 'battle', invite: event.invite });
      }
      return;
    }

    if (event.type === 'battle_cancel') {
      if (event.inviteId) {
        this.onInviteDismissed?.(event.inviteId);
      }
      return;
    }

    if (event.type === 'battle_decline') {
      if (this.pendingInvite?.inviteId === event.inviteId) {
        this._clearPendingInvite(false);
        this.onToast?.(`${event.fromName || 'Однокласник'} відхилив(ла) виклик.`, 'normal', 2400);
        if (this.backdrop) this._render();
      }
      return;
    }

    if (event.type === 'battle_accept') {
      const sess = event.session;
      if (sess?.challengers?.includes(localId)) {
        this._clearPendingInvite(false);
        if (event.inviteId) this.onInviteDismissed?.(event.inviteId);
        // If we are the inviter (we didn't call acceptBattleInvite), start our side now
        if (!this.isPlaying || this.session?.sessionId !== sess.sessionId) {
          const oppId = sess.challengers.find((id) => id !== localId);
          const oppName = sess.scores?.[oppId]?.name || 'Суперник';
          if (!this.backdrop) this.open({ tab: 'battle' });
          this._beginRun(sess, 'battle', oppId, oppName);
          if (typeof this.onActivityChecked === 'function') this.onActivityChecked('qte_barre');
        }
      }
      return;
    }

    if (event.type === 'session_start' && event.session?.mode === 'group') {
      if (event.session.hostId !== localId) {
        this.activeGroupSessions.set(event.session.sessionId, event.session);
        if (this.getCurrentRoomId() === 'choreography' && !this.isPlaying) {
          this.onIncomingInvite?.({ kind: 'group', session: event.session });
        }
        if (this.backdrop && !this.isPlaying && this.activeTab === 'group') {
          this._render();
        }
      }
      return;
    }

    if (event.type === 'session_join') {
      if (this.session && event.sessionId === this.session.sessionId && event.session) {
        this.session = event.session;
        if (typeof this.onParticipantsDancingChange === 'function') {
          this.onParticipantsDancingChange({
            mode: this.session.mode,
            dancerIds: this.session.participants || [localId],
            opponentId: this.opponentId || null,
          });
        }
        this._updateHudCounters();
      } else if (event.session && this.activeGroupSessions.has(event.sessionId)) {
        this.activeGroupSessions.set(event.sessionId, event.session);
        if (this.backdrop && !this.isPlaying && this.activeTab === 'group') this._render();
      }
      return;
    }

    if (event.type === 'session_leave' && this.session && event.sessionId === this.session.sessionId) {
      if (event.participantId && event.participantId !== localId) {
        const leaverName = this.session.scores?.[event.participantId]?.name || this.opponentName || 'Однокласник';
        this.onToast?.(
          `${leaverName} залишив(ла) ${this.session.mode === 'battle' ? 'батл' : 'танець'}.`,
          'normal',
          2400
        );
      }
      return;
    }

    if (event.type === 'score_update' && this.session && event.sessionId === this.session.sessionId) {
      if (this.opponentId && event.scores?.[this.opponentId]) {
        const opp = event.scores[this.opponentId];
        this.opponentScore = opp.score || 0;
        this.opponentCombo = opp.combo || 0;
        this._updateHudCounters();
      } else if (this.session.mode === 'group' && event.scores) {
        let topName = 'Група';
        let topScore = 0;
        for (const [id, entry] of Object.entries(event.scores)) {
          if (id === localId) continue;
          if ((entry.score || 0) >= topScore) {
            topScore = entry.score || 0;
            topName = entry.name || 'Однокласник';
          }
        }
        this.opponentName = topName;
        this.opponentScore = topScore;
        this._updateHudCounters();
      }
      return;
    }

    if (event.type === 'session_end') {
      this.activeGroupSessions.delete(event.sessionId);
      if (this.backdrop && !this.isPlaying && this.activeTab === 'group') {
        this._render();
      }
    }

    if (event.type === 'session_end' && this.session && event.sessionId === this.session.sessionId) {
      if (Array.isArray(event.leaderboard)) {
        this.leaderboard = event.leaderboard;
      }
      this.waitingFinish = false;

      // CRITICAL: Private Win/Lose overlay ONLY for the two challengers in a 1v1 battle.
      const challengers = Array.isArray(event.challengers) ? event.challengers : [];
      if (event.mode === 'battle' && challengers.includes(localId)) {
        const myEntry = event.scores?.[localId] || { score: this.score, maxCombo: this.maxCombo };
        const oppId = challengers.find((id) => id !== localId);
        const oppEntry = (oppId && event.scores?.[oppId]) || {
          name: this.opponentName,
          score: this.opponentScore,
          maxCombo: 0,
        };

        let outcome = 'draw';
        if ((myEntry.score || 0) > (oppEntry.score || 0)) outcome = 'win';
        else if ((myEntry.score || 0) < (oppEntry.score || 0)) outcome = 'lose';

        this.privateResult = {
          outcome,
          myScore: myEntry.score || 0,
          myMaxCombo: myEntry.maxCombo || this.maxCombo,
          oppName: oppEntry.name || this.opponentName,
          oppScore: oppEntry.score || 0,
          oppId: oppId || this.opponentId,
        };

        if (this.audioEngine && typeof this.audioEngine.playSfx === 'function') {
          if (outcome === 'win') this.audioEngine.playSfx('win');
          else if (outcome === 'lose') this.audioEngine.playSfx('lose');
          else this.audioEngine.playSfx('unlock');
        }

        this.isPlaying = false;
        this._stopLoop();
        if (typeof this.onParticipantsDancingChange === 'function') {
          this.onParticipantsDancingChange(null);
        }
        this._render();
        if (outcome === 'win') {
          this._startConfetti();
        }
      } else if (event.mode === 'group') {
        this.isPlaying = false;
        this._stopLoop();
        if (typeof this.onParticipantsDancingChange === 'function') {
          this.onParticipantsDancingChange(null);
        }
        this.activeTab = 'leaderboard';
        this._render();
      }
    }
  }

  _tick() {
    if (!this.isPlaying || !this.backdrop) return;
    const elapsed = performance.now() - this.startPerfMs;

    // Synchronized countdown before notes start dropping
    if (elapsed < 0) {
      const label = String(Math.max(1, Math.min(3, Math.ceil(-elapsed / 400))));
      if (label !== this._lastCountdownLabel) {
        this._lastCountdownLabel = label;
        this._showJudgment(label, 'good');
      }
      this._updateHudCounters();
      this.rafId = requestAnimationFrame(() => this._tick());
      return;
    } else if (this._lastCountdownLabel && this._lastCountdownLabel !== 'GO') {
      this._lastCountdownLabel = 'GO';
      this._showJudgment('ПОЇХАЛИ!', 'perfect');
    }

    if (this.waitingFinish) {
      this._updateHudCounters();
      return;
    }

    // Determine current wave
    let activeWaveIdx = 0;
    for (const note of this.notes) {
      if (note.state === 'pending') {
        activeWaveIdx = note.waveIndex;
        break;
      }
      activeWaveIdx = note.waveIndex;
    }
    if (activeWaveIdx !== this.lastWaveIdx) {
      this.lastWaveIdx = activeWaveIdx;
      const badge = this.backdrop.querySelector('#qte-wave-badge');
      if (badge) badge.textContent = WAVE_CONFIGS[activeWaveIdx].name;
    }

    // Expire missed notes
    for (const note of this.notes) {
      if (note.state === 'pending' && elapsed - note.hitTimeMs > MISS_AFTER_MS) {
        note.state = 'miss';
        this.misses += 1;
        this.combo = 0;
        this._showJudgment('МІМО!', 'miss');
        this._triggerShake();
        if (this.audioEngine && typeof this.audioEngine.playSfx === 'function') {
          this.audioEngine.playSfx('miss');
        }
      }
    }

    // Render falling note positions inside lanes
    const trackWrap = this.backdrop.querySelector('#qte-track-wrap');
    if (trackWrap) {
      const trackHeight = trackWrap.clientHeight || 148;
      const targetY = trackHeight - 28;

      for (let laneIdx = 0; laneIdx < LANES.length; laneIdx += 1) {
        const laneEl = this.backdrop.querySelector(`#qte-lane-${laneIdx}`);
        if (!laneEl) continue;

        const visible = this.notes.filter(
          (n) =>
            n.laneIdx === laneIdx &&
            n.state !== 'hit' &&
            n.state !== 'skipped' &&
            elapsed >= n.hitTimeMs - n.travelMs - 100 &&
            elapsed <= n.hitTimeMs + 340
        );

        const existingMap = new Map();
        laneEl.querySelectorAll('.qte-note').forEach((el) => {
          existingMap.set(Number(el.dataset.noteId), el);
        });

        const keepIds = new Set();
        for (const note of visible) {
          keepIds.add(note.id);
          let el = existingMap.get(note.id);
          if (!el) {
            el = document.createElement('div');
            el.className = 'qte-note';
            if (note.isChord) el.classList.add('is-chord');
            if (note.key === 'Space') el.classList.add('is-space');
            el.dataset.noteId = String(note.id);
            el.textContent = note.key === 'Space' ? 'ПРОБІЛ' : LANES[note.laneIdx].label;
            laneEl.appendChild(el);
          }
          el.classList.toggle('is-miss', note.state === 'miss');
          const progress = 1 - (note.hitTimeMs - elapsed) / note.travelMs;
          const y = Math.max(-48, progress * targetY);
          el.style.top = `${y}px`;
        }

        for (const [id, el] of existingMap.entries()) {
          if (!keepIds.has(id)) el.remove();
        }
      }
    }

    const progressPct = Math.min(100, (elapsed / this.totalDurationMs) * 100);
    const progEl = this.backdrop.querySelector('#qte-wave-progress-fill');
    if (progEl) progEl.style.width = `${progressPct.toFixed(1)}%`;

    this._updateHudCounters();

    const now = performance.now();
    if (this.session && now - this.lastReportAt >= 450) {
      this.lastReportAt = now;
      this.transport?.reportQteScore?.(this.session.sessionId, this.score, this.combo, false, this.maxCombo);
    }

    if (elapsed >= this.totalDurationMs) {
      this.waitingFinish = true;
      this._stopLoop();
      if (this.session && this.transport?.reportQteScore) {
        const res = this.transport.reportQteScore(this.session.sessionId, this.score, this.combo, true, this.maxCombo);
        if (!res && this.isPlaying) {
          this._showJudgment('Фініш! Чекаємо результат суперника…', 'good');
        }
      } else {
        this.isPlaying = false;
        this.waitingFinish = false;
        this.activeTab = 'leaderboard';
        this._render();
      }
      return;
    }

    this.rafId = requestAnimationFrame(() => this._tick());
  }

  _handleKeyDown(event) {
    if (!this.backdrop) return;
    if (event.key === 'Escape') {
      if (this.isPlaying) {
        this.isPlaying = false;
        this._stopLoop();
        if (typeof this.onParticipantsDancingChange === 'function') {
          this.onParticipantsDancingChange(null);
        }
        this._render();
      } else {
        this.close();
      }
      return;
    }

    if (!this.isPlaying) return;
    const laneKey = mapEventToLane(event);
    if (!laneKey) return;
    event.preventDefault();
    this._triggerLaneInput(laneKey);
  }

  _triggerLaneInput(laneKey) {
    if (!this.isPlaying) return;
    const elapsed = performance.now() - this.startPerfMs;

    const btn = this.backdrop?.querySelector(`[data-lane-key="${laneKey}"]`);
    if (btn) {
      btn.classList.add('is-flash');
      window.setTimeout(() => btn.classList.remove('is-flash'), 110);
    }

    // Closest pending note in this lane within hit window
    let bestNote = null;
    let bestDelta = Infinity;
    for (const note of this.notes) {
      if (note.state !== 'pending' || note.key !== laneKey) continue;
      const delta = Math.abs(elapsed - note.hitTimeMs);
      if (delta <= GOOD_WINDOW_MS && delta < bestDelta) {
        bestDelta = delta;
        bestNote = note;
      }
    }

    if (bestNote) {
      bestNote.state = 'hit';
      this.hits += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const isPerfect = bestDelta <= PERFECT_WINDOW_MS;
      const multiplier = Math.min(4, 1 + Math.floor(this.combo / 4));
      this.score += (isPerfect ? 120 : 80) * multiplier;

      this._showJudgment(isPerfect ? 'ІДЕАЛЬНО!' : 'ДОБРЕ!', isPerfect ? 'perfect' : 'good');
      this._triggerBounce();
      if (typeof this.onDanceHit === 'function') {
        const moveMap = {
          ArrowLeft: 'left',
          ArrowUp: 'up',
          Space: 'jump',
          ArrowDown: 'down',
          ArrowRight: 'right',
        };
        const move = moveMap[laneKey] || 'jump';
        this.onDanceHit(this.getLocalId(), move);
        if (this.session?.sessionId) {
          this.transport?.sendQteDanceHit?.(this.session.sessionId, move);
        }
      }
      if (this.audioEngine && typeof this.audioEngine.playSfx === 'function') {
        this.audioEngine.playSfx('hit');
      }
    } else {
      this.combo = 0;
      this.misses += 1;
      this._showJudgment('МІМО!', 'miss');
      this._triggerShake();
      if (this.audioEngine && typeof this.audioEngine.playSfx === 'function') {
        this.audioEngine.playSfx('miss');
      }
    }
    this._updateHudCounters();
  }

  _showJudgment(text, kind) {
    const el = this.backdrop?.querySelector('#qte-hit-feedback');
    if (!el) return;
    el.textContent = text;
    el.className = 'qte-hit-feedback';
    void el.offsetWidth;
    el.classList.add(`show-${kind}`);
  }

  _triggerBounce() {
    const studio = this.backdrop?.querySelector('#qte-studio');
    if (!studio) return;
    studio.classList.remove('is-bounce');
    void studio.offsetWidth;
    studio.classList.add('is-bounce');
  }

  _triggerShake() {
    const studio = this.backdrop?.querySelector('#qte-studio');
    if (!studio) return;
    studio.classList.remove('is-shake');
    void studio.offsetWidth;
    studio.classList.add('is-shake');
  }

  _updateHudCounters() {
    if (!this.backdrop) return;
    const myScoreEl = this.backdrop.querySelector('#qte-my-score');
    const myComboEl = this.backdrop.querySelector('#qte-my-combo');
    const oppScoreEl = this.backdrop.querySelector('#qte-opp-score');
    const oppNameEl = this.backdrop.querySelector('#qte-opp-name');

    if (myScoreEl) myScoreEl.textContent = String(this.score);
    if (myComboEl) {
      const mult = Math.min(4, 1 + Math.floor(this.combo / 4));
      myComboEl.textContent = this.combo >= 2 ? `🔥 ×${mult} (${this.combo})` : `Серія: ${this.combo}`;
    }
    if (oppScoreEl) oppScoreEl.textContent = String(this.opponentScore);
    if (oppNameEl) oppNameEl.textContent = this.opponentName;
  }

  _getRoomClassmates() {
    const localId = this.getLocalId();
    const list = this.getParticipants() || [];
    return list.filter((p) => p && p.id !== localId && !p.isLocal && p.roomId === 'choreography');
  }

  _renderAvatarThumb(p) {
    const portrait = this.portraits.find((item) => item.id === p.portraitId);
    const uniform = this.uniforms.find((item) => item.id === p.uniformId);
    const bg = uniform?.jacket || uniform?.color || uniform?.primaryColor || '#8c6d53';
    if (p.customPhotoDataUrl) {
      return `<div class="opponent-card-avatar" style="background:${escapeHtml(bg)}"><img src="${escapeHtml(p.customPhotoDataUrl)}" alt="${escapeHtml(p.name)}"></div>`;
    }
    if (portrait?.svg) {
      return `<div class="opponent-card-avatar" style="background:${escapeHtml(portrait.bg || bg)}">${portrait.svg}</div>`;
    }
    if (portrait?.src || portrait?.url || portrait?.dataUrl) {
      const src = portrait.src || portrait.url || portrait.dataUrl;
      return `<div class="opponent-card-avatar" style="background:${escapeHtml(bg)}"><img src="${escapeHtml(src)}" alt="${escapeHtml(p.name)}"></div>`;
    }
    return `<div class="opponent-card-avatar" style="background:${escapeHtml(bg)}">${escapeHtml((p.name || 'У').slice(0, 1).toUpperCase())}</div>`;
  }

  _startConfetti() {
    this._stopConfetti();
    const canvas = this.backdrop?.querySelector('#qte-confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = canvas.clientWidth || 720;
      canvas.height = canvas.clientHeight || 480;
    };
    resize();

    const colors = ['#f3b562', '#d99b44', '#b6684b', '#5f8266', '#ffe49e', '#fff6dc'];
    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.6,
      vx: (Math.random() - 0.5) * 2.8,
      vy: 2.2 + Math.random() * 3.4,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.16,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const draw = () => {
      if (!canvas.isConnected) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > canvas.height + 24) {
          p.y = -18;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        ctx.restore();
      }
      this.confettiRaf = requestAnimationFrame(draw);
    };
    this.confettiRaf = requestAnimationFrame(draw);
  }

  _renderPlayingView() {
    const waveName = WAVE_CONFIGS[this.lastWaveIdx >= 0 ? this.lastWaveIdx : 0].name;
    const isBattle = this.session?.mode === 'battle';
    return `
      <div id="qte-studio" class="qte-studio">
        <div class="qte-duel-bar">
          <div class="duel-side">
            <div class="duel-name-row">
              <span>ТИ</span>
              <span id="qte-my-combo" class="duel-combo">Серія: 0</span>
            </div>
            <div id="qte-my-score" class="duel-score">${this.score}</div>
          </div>

          <div class="duel-center">
            <div id="qte-wave-badge" class="wave-badge">${escapeHtml(waveName)}</div>
            <div class="duel-vs">${isBattle ? '⚔️ БАТЛ 1×1 • 128 BPM' : `🎶 ГРУПА (${(this.session?.participants || [this.getLocalId()]).length}) • 128 BPM`}</div>
          </div>

          <div class="duel-side is-right">
            <div class="duel-name-row">
              <span id="qte-opp-name">${escapeHtml(this.opponentName)}</span>
            </div>
            <div id="qte-opp-score" class="duel-score">${this.opponentScore}</div>
          </div>
        </div>

        <div class="qte-wave-progress">
          <div id="qte-wave-progress-fill" class="qte-wave-progress-fill"></div>
        </div>

        <div id="qte-track-wrap" class="qte-track-wrap">
          <div class="qte-lanes">
            ${LANES.map((lane) => `<div id="qte-lane-${lane.idx}" class="qte-lane"></div>`).join('')}
          </div>
          <div class="qte-target-line" aria-hidden="true"></div>
          <div id="qte-hit-feedback" class="qte-hit-feedback" aria-live="polite"></div>
        </div>

        <div class="qte-touch-pad">
          ${LANES.map((lane) => `
            <button type="button" class="qte-key-btn" data-lane-key="${lane.key}">
              <span>${lane.label}</span>
              <small>${lane.sub}</small>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  _renderIdleTab() {
    if (this.activeTab === 'group') {
      const activeGroup = Array.from(this.activeGroupSessions.values()).find((s) => s && !s.ended);
      return `
        <div class="paper-card" style="padding:16px;text-align:center">
          <div style="font-size:38px;margin-bottom:6px">🩰</div>
          <h3 style="font-family:var(--font-serif);font-size:20px;margin:0 0 6px">Групова ритм-сесія біля станка</h3>
          <p style="max-width:520px;margin:0 auto 12px;color:var(--ink-muted);font-size:13px">
            Танцюйте разом з однокласниками на спільному ритмі <strong>128 BPM</strong>!
            Ловіть ноти клавішами <strong>WASD</strong>, стрілками або <strong>Пробілом</strong> (можна натискати кнопки на екрані).
          </p>
          ${activeGroup ? `
            <button type="button" class="btn btn-amber btn-lg" style="margin-bottom:8px;width:100%" data-join-group="${escapeHtml(activeGroup.sessionId)}">
              🩰 Триває груповий танець (${(activeGroup.participants || []).length}) — Приєднатися!
            </button>
          ` : ''}
          <button type="button" class="btn btn-primary btn-lg" data-action="start-group">
            ▶ Почати ${activeGroup ? 'нову ' : ''}групову сесію
          </button>
        </div>
      `;
    }

    if (this.activeTab === 'battle') {
      if (this.pendingInvite) {
        return `
          <div class="paper-card" style="padding:18px;text-align:center">
            <div style="font-size:36px;margin-bottom:6px">⚔️</div>
            <h3 style="font-family:var(--font-serif);font-size:19px;margin:0 0 6px">Виклик надіслано</h3>
            <p style="margin:0 0 12px;color:var(--ink-muted);font-size:13.5px">
              Чекаємо відповідь від <strong>${escapeHtml(this.pendingInvite.toName)}</strong>…
            </p>
            <button type="button" class="btn btn-soft btn-sm" data-action="cancel-invite">Скасувати</button>
          </div>
        `;
      }
      const classmates = this._getRoomClassmates();
      return `
        <div>
          <p style="margin:0 0 8px;color:var(--ink-muted);font-size:13px">
            Оберіть однокласника у <strong>«Хореографічній залі»</strong> для дуелі 1×1!
            Обидва отримують однакову послідовність у 4 хвилі; фінал показується <strong>приватно лише вам двом</strong>.
          </p>
          ${classmates.length === 0
            ? `<div class="callout-card"><span>🩰</span><div><strong>Поки тут тихо</strong><p>Відкрийте другу вкладку або запросіть однокласника у «Танцзал» для живого батлу 1×1.</p></div></div>`
            : `
              <div class="qte-opponents-grid">
                ${classmates.map((p) => `
                  <div class="opponent-card">
                    ${this._renderAvatarThumb(p)}
                    <strong style="font-family:var(--font-serif);font-size:16px">${escapeHtml(p.name)}</strong>
                    <span style="font-size:11px;color:${p.isBot ? 'var(--ink-muted)' : '#2f7a4d'};font-weight:700">
                      ${p.isBot ? '🤖 Бот' : '🟢 Онлайн'} · ${escapeHtml(p.city || '11-Б')}
                    </span>
                    <button type="button" class="btn btn-amber btn-sm btn-block" data-challenge-id="${escapeHtml(p.id)}">
                      ⚔️ Викликати на батл
                    </button>
                  </div>
                `).join('')}
              </div>
            `
          }
        </div>
      `;
    }

    const entries = this.leaderboard.length ? this.leaderboard : this.transport?.getLeaderboard?.() || [];
    return `
      <div>
        <p style="margin:0 0 10px;color:var(--ink-muted);font-size:13px">
          Найкращі результати хореографічної зали (зберігаються локально у вашому браузері).
        </p>
        ${entries.length === 0
          ? `<div class="paper-card" style="padding:18px;text-align:center;color:var(--ink-muted)">Поки що рекордів немає. Зіграйте першу сесію, щоб очолити таблицю!</div>`
          : `
            <table class="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Учасник</th>
                  <th>Режим</th>
                  <th>Макс. серія</th>
                  <th>Очки</th>
                </tr>
              </thead>
              <tbody>
                ${entries.slice(0, 12).map((row, idx) => `
                  <tr>
                    <td><strong>${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</strong></td>
                    <td><strong>${escapeHtml(row.name)}</strong>${row.city ? `<br><small style="color:var(--ink-muted)">${escapeHtml(row.city)}</small>` : ''}</td>
                    <td>${row.mode === 'battle' ? '⚔️ Батл' : '🎶 Група'}</td>
                    <td>${row.maxCombo || 0}</td>
                    <td><strong style="color:var(--accent)">${row.score}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `
        }
      </div>
    `;
  }

  _renderPrivateResultOverlay() {
    if (!this.privateResult) return '';
    const r = this.privateResult;
    const isWin = r.outcome === 'win';
    const isLose = r.outcome === 'lose';
    const icon = isWin ? '🏆' : isLose ? '😅' : '🤝';
    const title = isWin ? 'ПЕРЕМОГА!' : isLose ? 'ПОРАЗКА — МАЙЖЕ!' : 'НІЧИЯ!';
    const message = isWin
      ? 'Блискуче відчуття ритму! Увесь 11-Б аплодує стоячи.'
      : isLose
        ? 'Класний драйв! Спробуй ще раз — наступного разу корона точно твоя!'
        : 'Неймовірний синхрон! Ідеальна рівновага сил.';

    return `
      <div class="qte-result-overlay">
        ${isWin ? '<canvas id="qte-confetti-canvas" class="qte-confetti-canvas"></canvas>' : ''}
        <div class="qte-result-card ${isLose ? 'is-lose' : ''}">
          <div class="qte-result-icon">${icon}</div>
          <h3 class="qte-result-title">${title}</h3>
          <p style="margin:0 0 8px;font-size:13.5px;color:var(--ink-muted)">${message}</p>
          <div class="qte-result-scores">
            <div class="result-score-box">
              <span style="font-size:11.5px;color:var(--ink-muted)">ТИ (серія ${r.myMaxCombo})</span>
              <strong>${r.myScore}</strong>
            </div>
            <div class="result-score-box">
              <span style="font-size:11.5px;color:var(--ink-muted)">${escapeHtml(r.oppName)}</span>
              <strong>${r.oppScore}</strong>
            </div>
          </div>
          <div style="font-size:11px;color:var(--ink-soft);margin-bottom:12px">
            Цей підсумок видно приватно лише вам двом.
          </div>
          <div style="display:flex;gap:10px;justify-content:center">
            <button type="button" class="btn btn-primary" data-action="rematch">🔄 Реванш</button>
            <button type="button" class="btn btn-soft" data-action="dismiss-result">Закрити</button>
          </div>
        </div>
      </div>
    `;
  }

  _render() {
    if (!this.backdrop) return;

    this.backdrop.innerHTML = `
      <div class="qte-panel-header">
        <div class="qte-panel-title">
          <h2>🩰 Хореографічна зала</h2>
          <p>128 BPM • Танцюють біля станка</p>
        </div>
        <button type="button" class="qte-panel-close" data-action="close" aria-label="Закрити">&times;</button>
      </div>

      <div class="qte-panel-body">
        ${!this.isPlaying ? `
          <div class="modal-subtabs" role="tablist">
            <button type="button" class="subtab-btn ${this.activeTab === 'group' ? 'active' : ''}" data-tab="group">
              🎶 Група
            </button>
            <button type="button" class="subtab-btn ${this.activeTab === 'battle' ? 'active' : ''}" data-tab="battle">
              ⚔️ Батл 1×1
            </button>
            <button type="button" class="subtab-btn ${this.activeTab === 'leaderboard' ? 'active' : ''}" data-tab="leaderboard">
              🏆 Рекорди
            </button>
          </div>
        ` : ''}

        ${this.isPlaying ? this._renderPlayingView() : this._renderIdleTab()}
      </div>

      <div class="qte-panel-footer">
        <span style="font-size:10.5px;color:var(--ink-muted)">
          ${this.isPlaying ? 'Esc — стоп • WASD / Пробіл' : 'Станок поруч — оберіть режим'}
        </span>
        <button type="button" class="btn btn-soft btn-sm" data-action="${this.isPlaying ? 'stop-run' : 'close'}">
          ${this.isPlaying ? 'Зупинити' : 'Закрити'}
        </button>
      </div>

      ${this._renderPrivateResultOverlay()}
    `;

    this.backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });

    this.backdrop.querySelector('[data-action="stop-run"]')?.addEventListener('click', () => {
      if (this.isPlaying && this.session?.sessionId) {
        this.transport?.leaveQteSession?.(this.session.sessionId);
      }
      this.isPlaying = false;
      this.waitingFinish = false;
      this._stopLoop();
      if (typeof this.onParticipantsDancingChange === 'function') {
        this.onParticipantsDancingChange(null);
      }
      this._render();
    });

    this.backdrop.querySelector('[data-action="cancel-invite"]')?.addEventListener('click', () => {
      this._clearPendingInvite(true);
      this._render();
    });

    this.backdrop.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.pendingInvite && btn.dataset.tab !== 'battle') {
          this._clearPendingInvite(true);
        }
        this.activeTab = btn.dataset.tab;
        this._render();
      });
    });

    this.backdrop.querySelector('[data-action="start-group"]')?.addEventListener('click', () => {
      this.startGroupSession();
    });

    this.backdrop.querySelector('[data-join-group]')?.addEventListener('click', (e) => {
      this.joinGroupSession(e.currentTarget.dataset.joinGroup);
    });

    this.backdrop.querySelectorAll('[data-challenge-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.challengeOpponent(btn.dataset.challengeId);
      });
    });

    this.backdrop.querySelectorAll('[data-lane-key]').forEach((btn) => {
      btn.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        this._triggerLaneInput(btn.dataset.laneKey);
      });
    });

    this.backdrop.querySelector('[data-action="rematch"]')?.addEventListener('click', () => {
      const oppId = this.privateResult?.oppId || this.opponentId;
      this.privateResult = null;
      this._stopConfetti();
      if (oppId) this.challengeOpponent(oppId);
    });

    this.backdrop.querySelector('[data-action="dismiss-result"]')?.addEventListener('click', () => {
      this.privateResult = null;
      this._stopConfetti();
      this.activeTab = 'leaderboard';
      this._render();
    });
  }
}

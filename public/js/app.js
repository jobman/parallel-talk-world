import {
  WORLD_W,
  WORLD_H,
  ROOM_ORDER,
  ROOMS,
  UNIFORMS,
  MEME_BADGES,
  PORTRAIT_HEADS,
  SOUND_RADIUS_PRESETS,
} from './config/rooms.js';
import { SpatialAudioEngine } from './engine/audio-physics.js';
import { SimulatedCrowdTransport, LiveKitTransport } from './engine/transport.js';
import { WorldTransport } from './engine/world.js';
import { constraints, setupMicrophone } from './engine/microphone.js';
import { MovementController } from './engine/movement.js';
import { AvatarLayer } from './engine/avatar-renderer.js';
import { openRegistrationModal, loadSavedProfile } from './activities/onboarding.js';
import { play } from './activities/games.js';
import { ConcertHallActivity } from './activities/concert-hall.js';
import { ChoreographyQteActivity } from './activities/choreography-qte.js';
import { openBookGalleryModal } from './activities/classroom-11b.js';
import { TreasureMapActivity } from './activities/treasure-map.js';

const ACTIVITY_PROGRESS_KEY = 'fy_activity_progress_v1';
const SOUND_RADIUS_KEY = 'fy_audio_radius_v1';
const SHOW_RING_KEY = 'fy_show_ring_v1';

const ROOM_CONTEXT_ACTIONS = {
  restroom: { icon: '↩', label: 'У фойє', action: 'leave_side_room' },
  smoking: { icon: '↩', label: 'На вулицю', action: 'leave_side_room' },
  street: { icon: '🏓', label: 'Настільний теніс', action: 'ping' },
  gym: { icon:'🏋️', label:'Жим лежачи', action:'bench' },
  library: { icon:'♟', label:'Шахи', action:'chess' },
  physics: { icon:'⚛', label:'Вікторина', action:'quiz' },
  lobby: { icon: '📝', label: 'Реєстрація', action: 'onboarding' },
  corridor: { icon: '📌', label: 'Дошка оголошень', action: 'corridor_board' },
  concert_hall: { icon: '🎤', label: 'Сцена', action: 'concert_speech' },
  choreography: { icon: '⚔️', label: 'QTE / Батл', action: 'choreo_qte' },
  classroom_11b: { icon: '📚', label: 'Книги 11-Б', action: 'books' },
  divanchiki: { icon: '👏', label: 'Хей!', action: 'wave' },
  campfire: { icon: '🥂', label: 'Тост', action: 'toast' },
  canteen: { icon: '🥟', label: 'Меню їдальні', action: 'canteen_menu' },
};

function loadCheckedActivities() {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_PROGRESS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch (_) {
    return new Set();
  }
}

function saveCheckedActivities(set) {
  try {
    window.localStorage.setItem(ACTIVITY_PROGRESS_KEY, JSON.stringify([...set]));
  } catch (_) {}
}

function loadSoundRadiusId() {
  try {
    const val = window.localStorage.getItem(SOUND_RADIUS_KEY);
    return SOUND_RADIUS_PRESETS.some((p) => p.id === val) ? val : 'medium';
  } catch (_) {
    return 'medium';
  }
}

function loadShowHearingRing() {
  try {
    const val = window.localStorage.getItem(SHOW_RING_KEY);
    if (val === null) return true;
    return val === '1' || val === 'true';
  } catch (_) {
    return true;
  }
}

function getAllTrackedActivities() {
  const list = [];
  for (const roomId of ROOM_ORDER) {
    const room = ROOMS[roomId];
    for (const hs of room?.hotspots || []) {
      if (hs.trackable === false) continue;
      list.push({ roomId, id: hs.id, labelUa: hs.labelUa });
    }
  }
  return list;
}

const ALL_ACTIVITIES = getAllTrackedActivities();

const el = {
  topRoomIcon: document.getElementById('top-room-icon'),
  topRoomName: document.getElementById('top-room-name'),
  topRoomProgress: document.getElementById('top-room-progress'),
  topRoomBadge: document.getElementById('top-room-badge'),
  mapToggleBtn: document.getElementById('map-toggle-btn'),
  audioStatusPill: document.getElementById('audio-status-pill'),
  modalRoot: document.getElementById('modal-root'),
  audioStatusText: document.getElementById('audio-status-text'),
  sidebarToggleBtn: document.getElementById('sidebar-toggle-btn'),
  sidebarToggleIcon: document.getElementById('sidebar-toggle-icon'),
  sidebarToggleLabel: document.getElementById('sidebar-toggle-label'),
  sidebar: document.getElementById('sidebar'),
  railExpandBtn: document.getElementById('rail-expand-btn'),
  railExpandIcon: document.getElementById('rail-expand-icon'),
  roomRail: document.getElementById('room-rail'),
  railRosterBtn: document.getElementById('rail-roster-btn'),
  railTotalCount: document.getElementById('rail-total-count'),
  rosterTotalCount: document.getElementById('roster-total-count'),
  rosterList: document.getElementById('roster-list'),
  checklistTotalCount: document.getElementById('checklist-total-count'),
  agendaLockedNote: document.getElementById('agenda-locked-note'),
  checklistList: document.getElementById('checklist-list'),
  livekitForm: document.getElementById('livekit-form'),
  livekitUrl: document.getElementById('livekit-url'),
  livekitTokenEndpoint: document.getElementById('livekit-token-endpoint'),
  livekitStatus: document.getElementById('livekit-status'),
  stageViewport: document.getElementById('stage-viewport'),
  stageWorld: document.getElementById('stage-world'),
  roomBg: document.getElementById('room-bg'),
  roomAtmosphere: document.getElementById('room-atmosphere'),
  avatarLayer: document.getElementById('avatar-layer'),
  interactPrompt: document.getElementById('interact-prompt'),
  interactPromptText: document.getElementById('interact-prompt-text'),
  roomTransition: document.getElementById('room-transition'),
  roomTransitionName: document.getElementById('room-transition-name'),
  enterOverlay: document.getElementById('enter-overlay'),
  enterBtn: document.getElementById('enter-btn'),
  quickReenterBtn: document.getElementById('quick-reenter-btn'),
  returningProfileBox: document.getElementById('returning-profile-box'),
  returningAvatarPreview: document.getElementById('returning-avatar-preview'),
  returningName: document.getElementById('returning-name'),
  returningCity: document.getElementById('returning-city'),
  editProfileBtn: document.getElementById('edit-profile-btn'),
  micBtn: document.getElementById('mic-btn'),
  micIcon: document.getElementById('mic-icon'),
  micLabel: document.getElementById('mic-label'),
  micMeterFill: document.getElementById('mic-meter-fill'),
  camBtn: document.getElementById('cam-btn'),
  camLabel: document.getElementById('cam-label'),
  radiusControl: document.getElementById('radius-control'),
  ringVisibleCheckbox: document.getElementById('ring-visible-checkbox'),
  musicBtn: document.getElementById('music-btn'),
  musicIcon: document.getElementById('music-icon'),
  musicVolume: document.getElementById('music-volume'),
  activityBtn: document.getElementById('activity-btn'),
  activityBtnIcon: document.getElementById('activity-btn-icon'),
  activityBtnLabel: document.getElementById('activity-btn-label'),
  toastContainer: document.getElementById('toast-container'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getRoom(roomId) {
  return ROOMS[roomId] || ROOMS[ROOM_ORDER[0]];
}

function getUniformColor(uniformId) {
  const u = UNIFORMS.find((item) => item.id === uniformId);
  return u?.jacket || '#7d6955';
}

function getSoundRadiusPreset() {
  return SOUND_RADIUS_PRESETS.find((p) => p.id === state.soundRadiusId) || SOUND_RADIUS_PRESETS[1];
}

function showToast(message, variant = 'normal', durationMs = 2400) {
  if (!el.toastContainer) return;
  const node = document.createElement('div');
  node.className = `toast ${variant === 'warn' ? 'is-warn' : variant === 'good' ? 'is-good' : ''}`;
  node.textContent = message;
  el.toastContainer.appendChild(node);
  window.setTimeout(() => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(-8px)';
    node.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    window.setTimeout(() => node.remove(), 220);
  }, durationMs);
}

// Floating Multiplayer Invite Banners
const activeInviteTimers = new Map();
function ensureInviteStack() {
  let stack = document.getElementById('mp-invite-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'mp-invite-stack';
    stack.className = 'mp-invite-stack';
    stack.setAttribute('aria-live', 'assertive');
    document.body.appendChild(stack);
  }
  return stack;
}

function dismissInviteBanner(id) {
  if (!id) return;
  const timer = activeInviteTimers.get(id);
  if (timer) {
    window.clearTimeout(timer);
    activeInviteTimers.delete(id);
  }
  const existing = document.querySelector(`[data-invite-banner-id="${CSS.escape(String(id))}"]`);
  if (existing) existing.remove();
}

function showInviteBanner({
  id,
  icon = '🎮',
  title = '',
  subtitle = '',
  acceptLabel = 'Прийняти',
  declineLabel = 'Відхилити',
  onAccept = null,
  onDecline = null,
  timeoutMs = 20000,
}) {
  if (!id) return;
  dismissInviteBanner(id);
  const stack = ensureInviteStack();
  const card = document.createElement('div');
  card.className = 'mp-invite-card';
  card.dataset.inviteBannerId = String(id);

  const iconEl = document.createElement('div');
  iconEl.className = 'mp-invite-icon';
  iconEl.setAttribute('aria-hidden', 'true');
  iconEl.textContent = icon;

  const body = document.createElement('div');
  body.className = 'mp-invite-body';
  const titleEl = document.createElement('strong');
  titleEl.textContent = title;
  body.append(titleEl);
  if (subtitle) {
    const subEl = document.createElement('span');
    subEl.textContent = subtitle;
    body.append(subEl);
  }

  const actions = document.createElement('div');
  actions.className = 'mp-invite-actions';
  const acceptBtn = document.createElement('button');
  acceptBtn.type = 'button';
  acceptBtn.className = 'btn btn-primary btn-sm';
  acceptBtn.textContent = acceptLabel;
  acceptBtn.onclick = () => {
    dismissInviteBanner(id);
    if (typeof onAccept === 'function') onAccept();
  };

  const declineBtn = document.createElement('button');
  declineBtn.type = 'button';
  declineBtn.className = 'btn btn-soft btn-sm';
  declineBtn.textContent = declineLabel;
  declineBtn.onclick = () => {
    dismissInviteBanner(id);
    if (typeof onDecline === 'function') onDecline();
  };

  actions.append(acceptBtn, declineBtn);
  card.append(iconEl, body, actions);
  stack.appendChild(card);

  try { audioEngine.playSfx('unlock'); } catch (_) {}

  if (timeoutMs > 0) {
    const timer = window.setTimeout(() => dismissInviteBanner(id), timeoutMs);
    activeInviteTimers.set(id, timer);
  }
}

// Application State
const savedProfile = loadSavedProfile();
const state = {
  entered: false,
  currentRoomId: ROOM_ORDER[0],
  visitedRooms: new Set([ROOM_ORDER[0]]),
  checkedActivities: loadCheckedActivities(),
  soundRadiusId: loadSoundRadiusId(),
  showHearingRing: loadShowHearingRing(),
  qteDancingIds: new Set(),
  qteDanceMoves: new Map(), // participantId -> { move, until }
  stageScale: 1,
  stageTx: 0,
  stageTy: 0,
  participants: [],
  roomLocks: {},
  localProfile: savedProfile
    ? {
        name: savedProfile.name || 'Гість',
        city: savedProfile.city || '',
        uniformId: UNIFORMS.some((u) => u.id === savedProfile.uniformId) ? savedProfile.uniformId : UNIFORMS[0].id,
        memeId: MEME_BADGES.some((m) => m.id === savedProfile.memeId) ? savedProfile.memeId : MEME_BADGES[0].id,
        portraitId: PORTRAIT_HEADS.some((p) => p.id === savedProfile.portraitId) ? savedProfile.portraitId : PORTRAIT_HEADS[0].id,
        gender: savedProfile.gender === 'boy' ? 'boy' : 'girl',
        girlHair: savedProfile.girlHair === 'bun' ? 'bun' : 'braid',
        boyAccessory: savedProfile.boyAccessory === 'bowtie' ? 'bowtie' : 'tie',
        footwear: ['skis', 'red_boots', 'black_cheshky'].includes(savedProfile.footwear) ? savedProfile.footwear : 'black_cheshky',
        customPhotoDataUrl: savedProfile.customPhotoDataUrl || null,
        design: savedProfile.design,
        registered: Boolean(savedProfile.registered),
        camOn: Boolean(savedProfile.camOn),
      }
    : {
        name: 'Гість',
        city: '',
        uniformId: UNIFORMS[0].id,
        memeId: MEME_BADGES[0].id,
        portraitId: PORTRAIT_HEADS[0].id,
        gender: 'girl',
        girlHair: 'braid',
        boyAccessory: 'tie',
        footwear: 'black_cheshky',
        customPhotoDataUrl: null,
        registered: false,
        camOn: false,
      },
  localMicStarted: false,
  localMicMuted: false,
  localCamStream: null,
  musicMuted: false,
  musicScale: 0.7,
  sidebarMinimized: true,
  nearbyHotspot: null,
  lastPinsKey: '',
  lastAudioSummary: { routedCount: 0, totalInRoom: 0, activeRoutes: [] },
  lastPosSentAt: 0,
  lastSentPosKey: '',
  isTransitioning: false,
  livekitMode: false,
  mapOpen: false,
  pingWaitingPeers: new Map(),
};

function markActivityChecked(activityId) {
  if (!activityId) return;
  if (state.checkedActivities.has(activityId)) return;
  state.checkedActivities.add(activityId);
  saveCheckedActivities(state.checkedActivities);
  refreshStagePins(true);
  renderRoomRail();
  renderChecklist();
  updateTopProgress();
}

function getRoomProgress(roomId) {
  const hotspots = (ROOMS[roomId]?.hotspots || []).filter((hs) => hs.trackable !== false);
  const total = hotspots.length;
  const done = hotspots.filter((hs) => state.checkedActivities.has(hs.id)).length;
  return { done, total };
}

function updateTopProgress() {
  const total = ALL_ACTIVITIES.length;
  const done = ALL_ACTIVITIES.filter((a) => state.checkedActivities.has(a.id)).length;
  const room = getRoom(state.currentRoomId);
  if (el.topRoomIcon) el.topRoomIcon.textContent = room.icon || '🏫';
  if (el.topRoomName) el.topRoomName.textContent = room.shortUa;
  if (el.topRoomProgress) el.topRoomProgress.textContent = `${done}/${total} ✓`;
  if (el.checklistTotalCount) el.checklistTotalCount.textContent = `${done}/${total}`;
}

// Core Engine Instances
const audioEngine = new SpatialAudioEngine();
audioEngine.setMusicScale(state.musicScale);

const offlineDemo = ['localhost','127.0.0.1'].includes(location.hostname) && !location.search.includes('online=1');
let transport = offlineDemo ? new SimulatedCrowdTransport(ROOMS) : new WorldTransport(ROOMS);
transport.onVoice=(id,samples)=>audioEngine.playVoice(id,samples);
transport.onOffline=()=>{ if(state.localMicStarted) stopVoice(); };
window.addEventListener('pagehide',()=>stopVoice());
const avatarLayer = new AvatarLayer(el.avatarLayer);
const treasureMap = new TreasureMapActivity({
  modalRoot: el.modalRoot || document.getElementById('modal-root'),
  audioEngine,
});

function setMapButtonState(open) {
  if (!el.mapToggleBtn) return;
  el.mapToggleBtn.classList.toggle('active', Boolean(open));
  el.mapToggleBtn.setAttribute('aria-expanded', String(Boolean(open)));
}

function toggleTreasureMap(forceOpen) {
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !treasureMap.isOpen();
  if (!shouldOpen) {
    treasureMap.close();
    return;
  }
  if (!state.entered || state.isTransitioning) return;
  if (document.querySelector('.modal-backdrop') || choreographyQte.isPlaying) return;

  movement.setClickTarget?.(null);
  movement.setInputLocked(true);
  state.mapOpen = true;
  setMapButtonState(true);

  const originPoint = avatarLayer.getLocalAvatarScreenPoint?.() || null;
  treasureMap.open({
    currentRoomId: state.currentRoomId,
    participants: state.participants,
    localId: transport.getLocalId(),
    localProfile: state.localProfile,
    checkedActivities: state.checkedActivities,
    originPoint,
    onSelectRoom: (targetRoomId) => {
      if (targetRoomId === state.currentRoomId) {
        treasureMap.close();
        return;
      }
      if (!state.localProfile.registered && targetRoomId !== 'street' && targetRoomId !== 'lobby') {
        showToast('Спочатку зареєструйтеся у «Фойє»!', 'warn', 2400);
        return;
      }
      treasureMap.close();
      window.setTimeout(() => {
        enterRoom(targetRoomId);
      }, 220);
    },
    onClose: () => {
      state.mapOpen = false;
      setMapButtonState(false);
      movement.setInputLocked(
        !state.entered || Boolean(document.querySelector('.modal-backdrop')) || Boolean(choreographyQte.isPlaying)
      );
      el.stageViewport?.focus();
    },
  }).catch(() => {
    state.mapOpen = false;
    setMapButtonState(false);
    movement.setInputLocked(!state.entered);
    showToast('Не вдалося відкрити мапу ліцею', 'warn', 2400);
  });
}

const concertHall = new ConcertHallActivity({
  transport,
  audioEngine,
  getLocalId: () => transport.getLocalId(),
  onSendApplause: () => {
    showToast('Оплески! 👏', 'good', 1600);
  },
  onActivityChecked: (id) => markActivityChecked(id),
  getCheckedActivities: () => state.checkedActivities,
});

const choreographyQte = new ChoreographyQteActivity({
  transport,
  audioEngine,
  movement: null,
  getParticipants: () => state.participants,
  getLocalId: () => transport.getLocalId(),
  portraits: PORTRAIT_HEADS,
  uniforms: UNIFORMS,
});
choreographyQte.onActivityChecked = (id) => markActivityChecked(id);
choreographyQte.getCurrentRoomId = () => state.currentRoomId;
choreographyQte.onToast = (msg, variant = 'normal', duration = 2400) => showToast(msg, variant, duration);
choreographyQte.onInviteDismissed = (id) => dismissInviteBanner(id);
choreographyQte.onIncomingInvite = ({ kind, invite, session }) => {
  if (kind === 'battle' && invite) {
    showInviteBanner({
      id: invite.inviteId,
      icon: '⚔️',
      title: `${invite.fromName} викликає на батл 1×1!`,
      subtitle: 'Хореографічна зала • 128 BPM',
      acceptLabel: 'Прийняти',
      declineLabel: 'Відхилити',
      onAccept: async () => {
        if (state.currentRoomId !== 'choreography') {
          await enterRoom('choreography');
        }
        choreographyQte.acceptBattleInvite(invite);
      },
      onDecline: () => choreographyQte.declineBattleInvite(invite.inviteId),
    });
  } else if (kind === 'group' && session) {
    const hostName = session.scores?.[session.hostId]?.name || 'Однокласник';
    showInviteBanner({
      id: session.sessionId,
      icon: '🩰',
      title: `${hostName} почав(ла) груповий танець!`,
      subtitle: 'Приєднуйтеся біля станка у Танцзалі',
      acceptLabel: 'Приєднатися',
      declineLabel: 'Сховати',
      onAccept: async () => {
        if (state.currentRoomId !== 'choreography') {
          await enterRoom('choreography');
        }
        choreographyQte.joinGroupSession(session);
      },
    });
  }
};

choreographyQte.onParticipantsDancingChange = (info) => {
  state.qteDancingIds.clear();
  state.qteDanceMoves.clear();

  if (!info || !Array.isArray(info.dancerIds) || info.dancerIds.length === 0) {
    transport.setQteDancers?.([], null);
    el.stageWorld?.classList.remove('is-qte-active');
    syncTransportLocalState(true);
    updateInteractPrompt();
    return;
  }

  const localId = transport.getLocalId();
  const slots = ROOMS.choreography?.barreSlots || [];
  const botIds = [];
  const botSlots = {};

  // Deterministic barre slot assignment across all tabs so dancers never overlap
  info.dancerIds.forEach((rawId, idx) => {
    const id = String(rawId);
    state.qteDancingIds.add(id);
    const slot = slots.length ? slots[idx % slots.length] : null;
    if (id === localId) {
      if (slot) movement.setPosition(slot.x, slot.y, 'up');
    } else {
      const p = state.participants.find((item) => item && String(item.id) === id);
      if (p?.isBot) {
        botIds.push(id);
        if (slot) botSlots[id] = slot;
      }
    }
  });

  transport.setQteDancers?.(botIds, botSlots);
  el.stageWorld?.classList.add('is-qte-active');
  syncTransportLocalState(true);
  updateInteractPrompt();
};

choreographyQte.onDanceHit = (participantId, move) => {
  if (!participantId) return;
  state.qteDanceMoves.set(String(participantId), {
    move: move || 'jump',
    until: performance.now() + 420,
  });
  avatarLayer.spawnDanceNote(participantId);
};

function handleDoorAttempt(door) {
  if (!door) return;
  if (door.requiresRegistered && !state.localProfile.registered) {
    showToast('Спочатку пройдіть реєстрацію за столом у Фойє!', 'warn', 2600);
    if (state.currentRoomId !== 'lobby') {
      enterRoom('lobby');
    } else {
      openOnboarding();
    }
    return;
  }
  enterRoom(door.targetRoom, door.targetSpawn || null);
}

function handleHotspotTrigger(hs) {
  if (!hs) return;
  switch (hs.type) {
    case 'ping': case 'bench': case 'quiz': case 'chess':
      triggerContextAction(hs.type);
      break;
    case 'registration':
      openOnboarding();
      break;
    case 'principal_speech':
      concertHall.open('speech');
      break;
    case 'video_screen':
      concertHall.open('video');
      break;
    case 'photo_frame':
      concertHall.open('photos', null, hs.payload?.photoIndex ?? 0);
      break;
    case 'qte_barre':
      choreographyQte.open({ tab: 'group' });
      break;
    case 'music_info':
      markActivityChecked('music_info');
      showToast('Лунає шкільна платівка «Проліску» 🎵', 'normal', 2400);
      audioEngine.playSfx('emoji');
      break;
    case 'book_gallery':
      markActivityChecked('bookshelf');
      openBookGalleryModal();
      break;
    case 'cheers':
      markActivityChecked('campfire_cheers');
      sendEmoji('🥂');
      showToast('Тост біля вогнища! За 11-Б! 🥂🔥', 'good', 2400);
      break;
    case 'uniform_hooks':
      openOnboarding();
      break;
    case 'chalkboard_joke':
      showToast('Дошка 11-Б: «Доведіть, що шкільні роки найкращі» 📐', 'normal', 2600);
      break;
    case 'lounge_bookcase':
      showToast('Затишна поличка на «Диванчиках» — скоро додамо записки класу 📚', 'normal', 2400);
      break;
    case 'studio_gear':
      showToast('Килимки, вода і змінні чешки для танцюристів «Проліску» 🩰', 'normal', 2200);
      break;
    case 'nostalgia_bike':
      showToast('Той самий велосипед, на якому приїжджали на перші уроки 🚲', 'normal', 2400);
      break;
    case 'school_info':
      showToast('Центральноукраїнський науковий ліцей • 15 років випуску 11-Б 🏫', 'good', 2600);
      break;
    case 'gym_rower':
      markActivityChecked('gym_rower');
      sendEmoji('🔥');
      showToast('500 м на гребному тренажері! Гарна форма через 15 років 💪', 'good', 2600);
      break;
    case 'canteen_counter':
      markActivityChecked('canteen_counter');
      sendEmoji('🥟');
      showToast('Сьогодні пельмєні, борщ і на жаль рибні котлєти :( Смачного!', 'good', 2800);
      break;
    case 'canteen_menu':
      showToast('Меню дня: 1) Борщ зі сметаною · 2) Пельмєні · 3) Рибні котлєти · 4) Компот із сухофруктів', 'normal', 3200);
      break;
    case 'canteen_samovar':
      markActivityChecked('canteen_samovar');
      sendEmoji('🥂');
      showToast('Теплий чай із самовара і булочка з повидлом! За 11-Б!', 'good', 2600);
      break;
    case 'corridor_board':
      showToast('Дошка оголошень 2-го поверху: «Увага! 11-Б — олімпіада з фізики та фізкультура після 4-го уроку» 📌', 'normal', 3200);
      break;
    default:
      triggerContextAction(ROOM_CONTEXT_ACTIONS[state.currentRoomId]?.action);
      break;
  }
}

const movement = new MovementController({
  onDoorway: (door) => handleDoorAttempt(door),
  onHotspotChange: (hs) => {
    state.nearbyHotspot = hs || null;
    refreshStagePins(true);
    updateInteractPrompt();
  },
  onSeatChange: (seat) => {
    if (seat) {
      showToast(`Ви присіли: ${seat.labelUa}`, 'normal', 1600);
    }
    syncTransportLocalState(true);
  },
});
choreographyQte.movement = movement;

function refreshStagePins(force = false) {
  const room = getRoom(state.currentRoomId);
  const nearbyId = state.nearbyHotspot?.id || '';
  const checkedSig = [...state.checkedActivities].sort().join(',');
  const key = `${room.id}|${nearbyId}|${checkedSig}`;
  if (!force && key === state.lastPinsKey) return;
  state.lastPinsKey = key;

  avatarLayer.renderHotspotPins(
    room,
    nearbyId || null,
    {}, // free roaming — no locked doors after registration
    (hs) => handleHotspotTrigger(hs),
    (door) => handleDoorAttempt(door),
    state.checkedActivities
  );
}

function updateInteractPrompt() {
  const hs = state.nearbyHotspot;
  if (hs && state.entered && !document.querySelector('.modal-backdrop') && !choreographyQte.backdrop) {
    const done = state.checkedActivities.has(hs.id);
    el.interactPrompt.classList.remove('hidden');
    el.interactPromptText.textContent = `${hs.labelUa}${done ? ' ✓' : ''}`;
  } else {
    el.interactPrompt.classList.add('hidden');
  }
}

function getRoomCropZoom(roomId) {
  if (roomId === 'classroom_11b') return 1.02;
  return 1.015;
}

function updateStageCamera(pos) {
  if (!el.stageViewport || !el.stageWorld) return;
  const vw = el.stageViewport.clientWidth;
  const vh = el.stageViewport.clientHeight;
  if (vw <= 0 || vh <= 0) return;

  const coverScale = Math.max(vw / WORLD_W, vh / WORLD_H);
  const scale = coverScale * getRoomCropZoom(state.currentRoomId);
  const worldW = WORLD_W * scale;
  const worldH = WORLD_H * scale;

  const focusX = Number.isFinite(pos?.x) ? pos.x : WORLD_W / 2;
  const focusY = Number.isFinite(pos?.y) ? pos.y : WORLD_H / 2;

  const desiredTx = vw / 2 - focusX * scale;
  const desiredTy = vh / 2 - focusY * scale;

  const minTx = Math.min(0, vw - worldW);
  const minTy = Math.min(0, vh - worldH);
  const tx = Math.max(minTx, Math.min(0, desiredTx));
  const ty = Math.max(minTy, Math.min(0, desiredTy));

  state.stageScale = scale;
  state.stageTx = tx;
  state.stageTy = ty;
  el.stageWorld.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
}

function syncTransportLocalState(force = false) {
  const pos = movement.getState();
  const micLevel = audioEngine.getLocalMicLevel();
  const isSpeaking = Boolean(state.localMicStarted && !state.localMicMuted && micLevel > 0.08);
  const isDancing = state.qteDancingIds.has(transport.getLocalId());
  const key = `${state.currentRoomId}:${Math.round(pos.x)}:${Math.round(pos.y)}:${pos.moving ? 1 : 0}:${pos.seatedId || ''}:${isSpeaking ? 1 : 0}:${state.localProfile.registered ? 1 : 0}:${isDancing ? 1 : 0}`;
  const now = performance.now();
  if (!force && key === state.lastSentPosKey) return;
  if (!force && now - state.lastPosSentAt < 83) return;
  state.lastPosSentAt = now;
  state.lastSentPosKey = key;

  transport.updateLocalState({
    name: state.localProfile.name || 'Гість',
    city: state.localProfile.city || '',
    uniformId: state.localProfile.uniformId,
    memeId: state.localProfile.memeId,
    portraitId: state.localProfile.portraitId,
    gender: state.localProfile.gender || 'girl',
    girlHair: state.localProfile.girlHair || 'braid',
    boyAccessory: state.localProfile.boyAccessory || 'tie',
    footwear: state.localProfile.footwear || 'black_cheshky',
    customPhotoDataUrl: state.localProfile.customPhotoDataUrl,
    registered: Boolean(state.localProfile.registered),
    camOn: Boolean(state.localCamStream),
    micMuted: !state.localMicStarted || state.localMicMuted,
    radiusId: state.soundRadiusId,
    isSpeaking,
    roomId: state.currentRoomId,
    x: pos.x,
    y: pos.y,
    facing: pos.facing,
    moving: Boolean(pos.moving),
    seatedId: pos.seatedId || null,
    clusterId: pos.clusterId || null,
    dancing: isDancing,
  });
}

function setSidebarMinimized(minimized, openTab = null) {
  state.sidebarMinimized = Boolean(minimized);
  el.sidebar.classList.toggle('is-minimized', state.sidebarMinimized);
  const expanded = !state.sidebarMinimized;
  el.sidebarToggleBtn?.setAttribute('aria-expanded', String(expanded));
  if (el.sidebarToggleIcon) el.sidebarToggleIcon.textContent = expanded ? '▶' : '◀';
  if (el.railExpandIcon) el.railExpandIcon.textContent = expanded ? '▶' : '◀';
  if (el.sidebarToggleLabel) el.sidebarToggleLabel.textContent = expanded ? 'Згорнути' : 'Меню';
  if (openTab) {
    document.querySelectorAll('.sidebar-tab').forEach((t) => {
      const active = t.dataset.tab === openTab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${openTab}`);
    });
  }
}

// Render Slim Room-Icon Rail (live people count + green check/amber dot)
function renderRoomRail() {
  if (!el.roomRail) return;
  const counts = {};
  for (const p of state.participants) {
    if (!p?.roomId) continue;
    counts[p.roomId] = (counts[p.roomId] || 0) + 1;
  }

  el.roomRail.innerHTML = ROOM_ORDER.map((roomId) => {
    const room = getRoom(roomId);
    const active = roomId === state.currentRoomId;
    const count = counts[roomId] || 0;
    const prog = getRoomProgress(roomId);
    const hasActivities = prog.total > 0;
    const allDone = hasActivities && prog.done === prog.total;
    const statusText = hasActivities ? ` · ${prog.done}/${prog.total} ✓` : '';
    const title = `${room.shortUa} · ${count} ос.${statusText}`;

    return `
      <button
        type="button"
        class="rail-btn ${active ? 'active' : ''}"
        data-rail-room="${escapeHtml(roomId)}"
        title="${escapeHtml(title)}"
        aria-label="${escapeHtml(title)}"
      >
        <span aria-hidden="true">${escapeHtml(room.icon || '🏫')}</span>
        <span class="rail-count-badge">${count}</span>
        ${hasActivities
          ? `<span class="rail-status-dot ${allDone ? 'is-done' : 'is-todo'}">${allDone ? '✓' : '•'}</span>`
          : ''}
      </button>
    `;
  }).join('');

  el.roomRail.querySelectorAll('[data-rail-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.railRoom;
      if (!state.localProfile.registered && targetId !== 'street' && targetId !== 'lobby') {
        showToast('Спочатку зареєструйтеся у «Фойє»!', 'warn', 2400);
        enterRoom('lobby');
        return;
      }
      enterRoom(targetId);
    });
  });

  if (el.railTotalCount) el.railTotalCount.textContent = String(state.participants.length);
  if (el.rosterTotalCount) el.rosterTotalCount.textContent = String(state.participants.length);
}

// Render Right Sidebar: Roster
function renderRoster() {
  if (!el.rosterList) return;
  const localId = transport.getLocalId();

  const grouped = new Map();
  for (const roomId of ROOM_ORDER) {
    grouped.set(roomId, []);
  }
  for (const p of state.participants) {
    const rid = p.roomId && grouped.has(p.roomId) ? p.roomId : ROOM_ORDER[0];
    grouped.get(rid).push(p);
  }

  el.rosterList.innerHTML = ROOM_ORDER.map((roomId) => {
    const list = grouped.get(roomId) || [];
    if (list.length === 0) return '';
    const room = getRoom(roomId);
    return `
      <div class="roster-room-group">
        <div class="roster-room-header">
          <span>${escapeHtml(room.icon || '')} ${escapeHtml(room.shortUa)}</span>
          <span>${list.length}</span>
        </div>
        ${list.map((p) => {
          const isLocal = p.id === localId;
          const portrait = PORTRAIT_HEADS.find((h) => h.id === p.portraitId);
          const avatarHtml = p.customPhotoDataUrl
            ? `<img src="${escapeHtml(p.customPhotoDataUrl)}" alt="${escapeHtml(p.name)}">`
            : portrait?.svg
              ? portrait.svg
              : escapeHtml((p.name || '?').slice(0, 1).toUpperCase());
          const canBattle = !isLocal && p.roomId === 'choreography';
          return `
            <div class="roster-item ${isLocal ? 'is-local' : ''}">
              <div class="roster-avatar" style="background:${escapeHtml(getUniformColor(p.uniformId))}">
                ${avatarHtml}
                <span class="roster-speaking-dot ${p.isSpeaking ? 'is-speaking' : ''}" aria-hidden="true"></span>
              </div>
              <div class="roster-info">
                <div class="roster-name">${escapeHtml(p.name || 'Гість')}${isLocal ? ' (ви)' : ''}</div>
                <div class="roster-city">${escapeHtml(p.city || '11-Б')}</div>
              </div>
              ${isLocal ? '' : `
                <div class="roster-actions">
                  <button type="button" class="mini-btn" data-jump-id="${escapeHtml(p.id)}">Перейти</button>
                  ${canBattle ? `<button type="button" class="mini-btn is-battle" data-battle-id="${escapeHtml(p.id)}">Батл</button>` : ''}
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  el.rosterList.querySelectorAll('[data-jump-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.participants.find((p) => p.id === btn.dataset.jumpId);
      if (!target) return;
      if (!state.localProfile.registered && target.roomId !== 'street' && target.roomId !== 'lobby') {
        showToast('Спочатку зареєструйтеся у «Фойє»!', 'warn');
        enterRoom('lobby');
        return;
      }
      enterRoom(target.roomId, {
        x: Math.max(180, Math.min(WORLD_W - 180, (target.x || WORLD_W / 2) - 52)),
        y: Math.max(200, Math.min(WORLD_H - 60, (target.y || WORLD_H / 2) + 12)),
      });
    });
  });

  el.rosterList.querySelectorAll('[data-battle-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.battleId;
      if (state.currentRoomId !== 'choreography') {
        await enterRoom('choreography');
      }
      choreographyQte.open({ tab: 'battle', challengeOpponentId: targetId });
    });
  });
}

// Render Right Sidebar: Activity Checklist
function renderChecklist() {
  if (!el.checklistList) return;
  const registered = Boolean(state.localProfile.registered);
  el.agendaLockedNote?.classList.toggle('hidden', registered);

  el.checklistList.innerHTML = ROOM_ORDER.map((roomId) => {
    const room = getRoom(roomId);
    const hotspots = (room.hotspots || []).filter((hs) => hs.trackable !== false);
    const prog = getRoomProgress(roomId);
    return `
      <div class="checklist-room-card">
        <div class="checklist-room-head" data-checklist-room="${escapeHtml(roomId)}">
          <span>${escapeHtml(room.icon || '')} ${escapeHtml(room.shortUa)}</span>
          <span style="color:${prog.total > 0 && prog.done === prog.total ? '#3f6a46' : 'var(--ink-muted)'}">
            ${prog.total > 0 ? `${prog.done}/${prog.total} ✓` : (state.visitedRooms.has(roomId) ? '✓' : '→')}
          </span>
        </div>
        ${hotspots.length > 0 ? `
          <ul class="checklist-items">
            ${hotspots.map((hs) => {
              const done = state.checkedActivities.has(hs.id);
              return `
                <li class="checklist-item ${done ? 'is-done' : ''}">
                  <span class="check-pill">${done ? '✓' : '•'}</span>
                  <span>${escapeHtml(hs.labelUa)}</span>
                </li>
              `;
            }).join('')}
          </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  el.checklistList.querySelectorAll('[data-checklist-room]').forEach((head) => {
    head.addEventListener('click', () => {
      const roomId = head.dataset.checklistRoom;
      if (!registered && roomId !== 'street' && roomId !== 'lobby') {
        showToast('Спочатку зареєструйтеся у «Фойє»!', 'warn');
        enterRoom('lobby');
        return;
      }
      enterRoom(roomId);
    });
  });
}

function updateContextActivityButton() {
  const cfg = ROOM_CONTEXT_ACTIONS[state.currentRoomId] || { icon: '✨', label: 'Дія', action: 'none' };
  el.activityBtnIcon.textContent = cfg.icon;
  el.activityBtnLabel.textContent = cfg.label;
  el.activityBtn.dataset.contextAction = cfg.action;
}

function triggerContextAction(action, extraOptions = null) {
  switch (action) {
    case 'ping': case 'bench': case 'quiz': case 'chess':
      movement.setInputLocked(true);
      play(action, markActivityChecked, () => movement.setInputLocked(false), {
        transport,
        audioEngine,
        getParticipants: () => state.participants,
        getLocalId: () => transport.getLocalId(),
        pingWaitingPeers: state.pingWaitingPeers,
        ...(extraOptions || {}),
      });
      break;
    case 'leave_side_room':
      handleDoorAttempt(getRoom(state.currentRoomId).doorways[0]);
      break;
    case 'go_lobby':
      enterRoom('lobby');
      break;
    case 'onboarding':
      openOnboarding();
      break;
    case 'concert_speech':
      concertHall.open('speech');
      break;
    case 'choreo_qte':
      choreographyQte.open({ tab: 'group' });
      break;
    case 'books':
      markActivityChecked('bookshelf');
      openBookGalleryModal();
      break;
    case 'wave':
      sendEmoji('👏');
      break;
    case 'toast':
      markActivityChecked('campfire_cheers');
      sendEmoji('🥂');
      showToast('За 15 років нашої дружби! 🥂', 'good', 2200);
      break;
    case 'canteen_menu':
      showToast('Меню дня: 1) Борщ зі сметаною · 2) Пельмєні · 3) Рибні котлєти · 4) Компот із сухофруктів', 'normal', 3200);
      break;
    case 'corridor_board':
      showToast('Дошка оголошень 2-го поверху: «Увага! 11-Б — олімпіада з фізики та фізкультура після 4-го уроку» 📌', 'normal', 3200);
      break;
    default:
      break;
  }
}

function openOnboarding() {
  movement.setInputLocked(true);
  openRegistrationModal({
    startStudio: !state.entered,
    initialProfile: state.localProfile,
    portraits: PORTRAIT_HEADS,
    uniforms: UNIFORMS,
    memes: MEME_BADGES,
    audioEngine,
    onComplete: (profile, camStream) => {
      movement.setInputLocked(false);
      state.localProfile = { ...profile, registered: true };
      state.entered = true;
      el.enterOverlay.classList.add('hidden');
      markActivityChecked('registration_desk');
      if (camStream) {
        stopLocalCamera();
        state.localCamStream = camStream;
        updateCameraButton();
      }
      audioEngine.playSfx('register');
      syncTransportLocalState(true);
      transport.open?.();
      renderChecklist();
      renderRoster();
      renderRoomRail();
      showToast(`Вітаємо, ${profile.name}! Усі кімнати відкрито 🎉`, 'good', 2800);
    },
    onCancel: () => {
      movement.setInputLocked(!state.entered);
      if (!state.entered) el.enterOverlay.classList.remove('hidden');
    },
  });
}

async function enterRoom(targetRoomId, spawnOverride = null, { skipFade = false } = {}) {
  const room = getRoom(targetRoomId);
  if (!room) return false;
  if (state.isTransitioning) return false;
  state.isTransitioning = true;

  if (!skipFade && el.roomTransition) {
    el.roomTransitionName.textContent = room.shortUa;
    el.roomTransition.classList.add('is-active');
    audioEngine.playSfx('door');
    await new Promise((resolve) => window.setTimeout(resolve, 180));
  }

  state.currentRoomId = room.id;
  state.visitedRooms.add(room.id);

  el.roomBg.src = room.bg;
  el.roomBg.alt = room.titleUa;

  el.roomAtmosphere.className = 'room-atmosphere';
  if (room.id === 'campfire') {
    el.roomAtmosphere.classList.add('is-campfire');
  } else if (room.id === 'choreography') {
    el.roomAtmosphere.classList.add('is-choreography');
  }

  movement.setRoom(room, spawnOverride || room.spawn);
  audioEngine.setRoomAudio(room.audio, room.audioVolume ?? 0.35, 0.7);
  updateStageCamera(movement.getState());

  refreshStagePins(true);
  updateInteractPrompt();
  updateContextActivityButton();
  updateTopProgress();
  renderRoomRail();
  renderChecklist();
  syncTransportLocalState(true);

  if (!skipFade && el.roomTransition) {
    await new Promise((resolve) => window.setTimeout(resolve, 120));
    el.roomTransition.classList.remove('is-active');
  }

  state.isTransitioning = false;
  return true;
}

function sendEmoji(emoji) {
  transport.sendEmoji(emoji);
  audioEngine.playSfx('emoji');
}

function updateMicButton() {
  const active = state.localMicStarted && !state.localMicMuted;
  el.micBtn.classList.toggle('active', active);
  el.micBtn.classList.toggle('is-muted', state.localMicStarted && state.localMicMuted);
  el.micBtn.setAttribute('aria-pressed', String(active));
  el.micIcon.textContent = state.localMicMuted ? '🔇' : '🎙️';
  el.micLabel.textContent = active ? 'В ефірі' : 'Мікрофон';
}

function updateCameraButton() {
  const on = Boolean(state.localCamStream);
  el.camBtn.classList.toggle('active', on);
  el.camBtn.setAttribute('aria-pressed', String(on));
  el.camLabel.textContent = on ? 'Камера ✓' : 'Камера';
}

function updateRadiusButtons() {
  document.querySelectorAll('[data-radius-id]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.radiusId === state.soundRadiusId);
  });
  if (el.ringVisibleCheckbox) {
    el.ringVisibleCheckbox.checked = Boolean(state.showHearingRing);
  }
}

function stopLocalCamera() {
  if (state.localCamStream) {
    for (const track of state.localCamStream.getTracks()) {
      try { track.stop(); } catch (_) {}
    }
    state.localCamStream = null;
  }
}

function stopVoice() {
  audioEngine.setLocalMuted(true);
  audioEngine.stopLocalMic();
  state.localMicStarted=false;
  state.localMicMuted=true;
  updateMicButton();
  syncTransportLocalState(true);
}

async function toggleMic() {
  if(!state.entered || el.micBtn.disabled) return;
  if(state.localMicStarted) return stopVoice();
  if(!transport.voiceReady) return showToast('Голос недоступний. Перевірте з’єднання та оновіть сторінку.', 'warn', 3500);
  el.micBtn.disabled=true;
  try {
    await audioEngine.unlock();
    transport.report=null;
    const ok = await audioEngine.startLocalMic(constraints());
    if (!ok) {
      stopVoice();
      showToast('Не вдалося отримати доступ до мікрофона', 'warn', 2800);
      return;
    }
    await audioEngine.captureVoice(frame=>transport.sendVoice(frame));
    if(!transport.voiceReady) return stopVoice();
    audioEngine.localMicStream.getAudioTracks()[0].onended=stopVoice;
    state.localMicStarted = true;
    state.localMicMuted = false;
    audioEngine.setLocalMuted(false);
    const input=audioEngine.localMicStream.getAudioTracks()[0];
    showToast('Мікрофон: '+input.label, 'good', 3000);
    setTimeout(()=>{
      if(audioEngine.localMicStream?.getAudioTracks()[0]!==input) return;
      if(!transport.report) showToast('Немає сигналу? Перевірте вхід у ⚙ Мікр.', 'warn', 4500);
      else if(!transport.report.listeners) showToast('Немає слухачів поруч. Підійдіть ближче або оберіть «Зал».','warn',4500);
    },6000);
    updateMicButton();
    syncTransportLocalState(true);
  } catch {
    stopVoice();
    showToast('Не вдалося запустити голос. Перевірте доступ до мікрофона у браузері.', 'warn', 3500);
  } finally {
    el.micBtn.disabled=false;
  }
}

async function toggleCamera() {
  if (state.localCamStream) {
    stopLocalCamera();
    updateCameraButton();
    syncTransportLocalState(true);
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Браузер не підтримує веб-камеру', 'warn');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 320 }, height: { ideal: 320 }, facingMode: 'user' },
      audio: false,
    });
    state.localCamStream = stream;
    updateCameraButton();
    syncTransportLocalState(true);
    showToast('Камера увімкнена!', 'good', 2000);
  } catch (_) {
    showToast('Не вдалося відкрити камеру', 'warn', 2800);
  }
}

function wireTransportEvents(t) {
  t.addEventListener('participants', (event) => {
    state.participants = Array.isArray(event.detail) ? event.detail : [];
    renderRoomRail();
    renderRoster();
    choreographyQte.onParticipantsUpdated?.();
  });

  t.addEventListener('peerLeft', (event) => {
    const peerId = event.detail?.participantId;
    if (peerId) state.pingWaitingPeers.delete(peerId);
  });

  t.addEventListener('pingEvent', (event) => {
    const ev = event.detail;
    if (!ev || !ev.type) return;
    const localId = t.getLocalId();

    if (ev.type === 'table_join' && ev.fromId && ev.fromId !== localId) {
      state.pingWaitingPeers.set(ev.fromId, {
        id: ev.fromId,
        name: ev.name || 'Однокласник',
        joinedAt: Date.now(),
      });
      return;
    }
    if (ev.type === 'table_leave' && ev.fromId) {
      state.pingWaitingPeers.delete(ev.fromId);
      return;
    }
    if (ev.type === 'cancel' && ev.inviteId) {
      dismissInviteBanner(ev.inviteId);
      return;
    }
    if (ev.type === 'invite' && ev.toId === localId && ev.inviteId) {
      showInviteBanner({
        id: ev.inviteId,
        icon: '🏓',
        title: `${ev.fromName || 'Однокласник'} запрошує на настільний теніс!`,
        subtitle: 'Вулиця · Гра до 5 очок',
        acceptLabel: 'Грати',
        declineLabel: 'Відхилити',
        onAccept: async () => {
          const match = {
            matchId: ev.inviteId,
            hostId: ev.fromId,
            guestId: localId,
            hostName: ev.fromName || 'Суперник',
            guestName: state.localProfile.name || 'Ви',
          };
          t.sendPingEvent?.({
            type: 'accept',
            inviteId: ev.inviteId,
            toId: ev.fromId,
            match,
          });
          if (state.currentRoomId !== 'street') {
            await enterRoom('street');
          }
          const openDialog = document.querySelector('dialog.workshop[open]');
          if (openDialog) openDialog.close();
          triggerContextAction('ping', {
            initialPingMatch: { ...match, isHost: false },
          });
        },
        onDecline: () => {
          t.sendPingEvent?.({
            type: 'decline',
            inviteId: ev.inviteId,
            toId: ev.fromId,
            fromName: state.localProfile.name || 'Однокласник',
          });
        },
      });
    }
  });

  t.addEventListener('roomLocks', (event) => {
    state.roomLocks = event.detail || {};
  });

  t.addEventListener('emoji', (event) => {
    const payload = event.detail;
    if (!payload) return;
    if (payload.roomId === state.currentRoomId) {
      avatarLayer.spawnEmoji(payload.participantId, payload.emoji);
    }
  });

  t.addEventListener('remoteTrack', (event) => {
    const detail = event.detail;
    if (!detail) return;
    if (detail.kind === 'audio') {
      if (detail.subscribed && detail.mediaStream) {
        audioEngine.attachRemoteStream(detail.participantId, detail.mediaStream);
      } else {
        audioEngine.detachRemoteStream(detail.participantId);
      }
    }
  });

  t.addEventListener('error', (event) => {
    if (event.detail?.message) {
      showToast(event.detail.message, 'warn', 3200);
    }
  });
}

function setupUiBindings() {
  setupMicrophone(audioEngine,stopVoice,transport);
  if (savedProfile && savedProfile.registered) {
    el.returningProfileBox?.classList.remove('hidden');
    el.quickReenterBtn?.classList.remove('hidden');
    el.returningName.textContent = savedProfile.name || 'Випускник';
    el.returningCity.textContent = savedProfile.city || '11-Б';
    const portrait = PORTRAIT_HEADS.find((p) => p.id === savedProfile.portraitId);
    el.returningAvatarPreview.innerHTML = savedProfile.customPhotoDataUrl
      ? `<img src="${escapeHtml(savedProfile.customPhotoDataUrl)}" alt="${escapeHtml(savedProfile.name)}">`
      : portrait?.svg
        ? portrait.svg
        : escapeHtml((savedProfile.name || 'В').slice(0, 1).toUpperCase());
  }

  el.enterBtn?.addEventListener('click', async () => {
    await audioEngine.unlock();
    openOnboarding();
    const room = getRoom(state.currentRoomId);
    audioEngine.setRoomAudio(room.audio, room.audioVolume ?? 0.35, 0.8);
    audioEngine.playSfx('unlock');
    updateInteractPrompt();
  });

  el.quickReenterBtn?.addEventListener('click', async () => {
    await audioEngine.unlock();
    movement.setInputLocked(false);
    state.entered = true;
    state.localProfile.registered = true;
    el.enterOverlay.classList.add('hidden');
    await enterRoom('lobby', null, { skipFade: false });
    transport.open?.();
    audioEngine.playSfx('register');
    showToast(`З поверненням, ${state.localProfile.name}!`, 'good', 2400);
    el.stageViewport.focus();
  });

  el.editProfileBtn?.addEventListener('click', async () => {
    await audioEngine.unlock();
    openOnboarding();
  });

  el.stageViewport?.addEventListener('pointerdown', (event) => {
    if (!state.entered || state.mapOpen || event.button !== 0) return;
    if (event.target.closest('.fy-pin-btn, .fy-zone-door, .fy-zone-object, .fy-avatar.is-remote, .enter-overlay, .interact-prompt, .tmap-backdrop')) return;
    if (document.querySelector('.modal-backdrop') || choreographyQte.isPlaying) return;

    const rect = (el.stageWorld || el.stageViewport).getBoundingClientRect();
    const wx = ((event.clientX - rect.left) / rect.width) * WORLD_W;
    const wy = ((event.clientY - rect.top) / rect.height) * WORLD_H;

    avatarLayer.showClickRipple(wx, wy);
    const seat = movement.getNearestSeat(wx, wy, 42);
    if (seat) {
      movement.walkToSeat(seat);
    } else {
      movement.setClickTarget(wx, wy);
    }
    el.stageViewport.focus();
  });

  el.mapToggleBtn?.addEventListener('click', () => {
    toggleTreasureMap();
  });

  el.topRoomBadge?.addEventListener('click', () => {
    toggleTreasureMap();
  });

  el.sidebarToggleBtn?.addEventListener('click', () => {
    setSidebarMinimized(!state.sidebarMinimized);
  });

  el.railExpandBtn?.addEventListener('click', () => {
    setSidebarMinimized(!state.sidebarMinimized);
  });

  el.railRosterBtn?.addEventListener('click', () => {
    setSidebarMinimized(false, 'participants');
  });

  document.querySelectorAll('.sidebar-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      setSidebarMinimized(false, tab);
    });
  });

  document.querySelectorAll('[data-radius-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.soundRadiusId = btn.dataset.radiusId;
      try {
        window.localStorage.setItem(SOUND_RADIUS_KEY, state.soundRadiusId);
      } catch (_) {}
      updateRadiusButtons();
      syncTransportLocalState(true);
      const preset = getSoundRadiusPreset();
      showToast(`Радіус звуку: ${preset.labelUa}`, 'normal', 1400);
    });
  });

  el.ringVisibleCheckbox?.addEventListener('change', () => {
    state.showHearingRing = Boolean(el.ringVisibleCheckbox.checked);
    try {
      window.localStorage.setItem(SHOW_RING_KEY, state.showHearingRing ? '1' : '0');
    } catch (_) {}
  });

  el.livekitForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const livekitUrl = el.livekitUrl.value.trim();
    const tokenEndpoint = el.livekitTokenEndpoint.value.trim();
    if (!livekitUrl || !tokenEndpoint) {
      el.livekitStatus.textContent = 'Вкажіть обидва поля: URL та Token Endpoint.';
      return;
    }
    el.livekitStatus.textContent = 'Підключення до LiveKit…';
    try {
      const nextTransport = new LiveKitTransport({ livekitUrl, tokenEndpoint }, ROOMS);
      await nextTransport.connect({
        ...state.localProfile,
        roomId: state.currentRoomId,
        ...movement.getState(),
      });
      transport.disconnect();
      transport = nextTransport;
      state.livekitMode = true;
      wireTransportEvents(transport);
      concertHall.transport = transport;
      choreographyQte.setTransport(transport);
      el.livekitStatus.textContent = 'Підключено до LiveKit!';
      showToast('LiveKit підключено!', 'good');
    } catch (err) {
      el.livekitStatus.textContent = err?.message || 'Помилка підключення до LiveKit.';
    }
  });

  el.micBtn?.addEventListener('click', toggleMic);
  el.camBtn?.addEventListener('click', toggleCamera);

  el.musicBtn?.addEventListener('click', async () => {
    await audioEngine.unlock();
    state.musicMuted = !state.musicMuted;
    audioEngine.setMusicMuted(state.musicMuted);
    el.musicBtn.classList.toggle('is-muted', state.musicMuted);
    el.musicBtn.setAttribute('aria-pressed', String(!state.musicMuted));
    el.musicIcon.textContent = state.musicMuted ? '🔇' : '🎵';
  });

  el.musicVolume?.addEventListener('input', () => {
    state.musicScale = Number(el.musicVolume.value);
    audioEngine.setMusicScale(state.musicScale);
    if (state.musicScale > 0 && state.musicMuted) {
      state.musicMuted = false;
      audioEngine.setMusicMuted(false);
      el.musicBtn.classList.remove('is-muted');
      el.musicIcon.textContent = '🎵';
    }
  });

  document.querySelectorAll('.reaction-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sendEmoji(btn.dataset.emoji);
    });
  });

  el.activityBtn?.addEventListener('click', () => {
    triggerContextAction(el.activityBtn.dataset.contextAction);
  });

  el.interactPrompt?.addEventListener('click', () => {
    if (state.nearbyHotspot) {
      handleHotspotTrigger(state.nearbyHotspot);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!state.entered || document.querySelector('dialog[open]')) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.code === 'Escape' && state.mapOpen) {
      event.preventDefault();
      treasureMap.close();
      return;
    }
    if (event.code === 'KeyK') {
      if (state.mapOpen || (!document.querySelector('.modal-backdrop') && !choreographyQte.isPlaying)) {
        event.preventDefault();
        toggleTreasureMap();
      }
      return;
    }
    if (state.mapOpen || document.querySelector('.modal-backdrop') || choreographyQte.isPlaying) return;

    if (event.code === 'KeyE') {
      if (state.nearbyHotspot) {
        event.preventDefault();
        handleHotspotTrigger(state.nearbyHotspot);
      }
    } else if (event.code === 'KeyM' && !event.repeat) {
      event.preventDefault();
      toggleMic();
    }
  });
}

// Main Animation Loop
let lastFrameMs = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
  lastFrameMs = now;

  const localId = transport.getLocalId();
  const roomPeers = state.participants.filter(
    (p) => p && p.roomId === state.currentRoomId && p.id !== localId
  );

  const pos = movement.step(dt, roomPeers, localId);
  const room = getRoom(state.currentRoomId);
  const baseAudio = room.audioParams || { refDistance: 120, rolloffFactor: 1.6, maxDistance: 260 };
  const radiusScale = getSoundRadiusPreset().scale;
  const audioParams = {
    ...baseAudio,
    refDistance: Math.round(baseAudio.refDistance * radiusScale),
    maxDistance: Math.round(baseAudio.maxDistance * radiusScale),
  };

  const micLevel = audioEngine.getLocalMicLevel();
  if (el.micMeterFill) {
    el.micMeterFill.style.width = `${Math.round(Math.min(1, micLevel) * 100)}%`;
  }

  syncTransportLocalState(false);

  audioEngine.setLocalListener({
    id: localId,
    x: pos.x,
    y: pos.y,
    roomId: state.currentRoomId,
    registered: Boolean(state.localProfile.registered),
    clusterId: pos.clusterId || null,
  });

  const audioSummary = audioEngine.syncRemoteParticipants(
    state.participants,
    audioParams,
    null
  );
  state.lastAudioSummary = audioSummary;

  if (state.livekitMode) {
    transport.updateSubscriptionProximity(
      { ...pos, roomId: state.currentRoomId, registered: state.localProfile.registered },
      audioParams.maxDistance
    );
  }

  const heardCount = audioSummary.routedCount || 0;
  el.audioStatusText.textContent = `Поруч: ${heardCount}`;
  el.audioStatusPill.classList.toggle('is-silent', heardCount === 0);

  const nearbyAudioMap = new Map();
  for (const route of audioSummary.activeRoutes || []) {
    nearbyAudioMap.set(route.id, route.gain);
  }

  const visibleParticipants = state.participants
    .filter((p) => p && p.roomId === state.currentRoomId)
    .map((p) => {
      const id = String(p.id);
      const isDancing = Boolean(p.dancing || state.qteDancingIds.has(id));
      if (!isDancing) return p;
      const moveRec = state.qteDanceMoves.get(id);
      const activeMove = moveRec && moveRec.until > now ? moveRec.move : null;
      return {
        ...p,
        dancing: true,
        danceMove: activeMove || 'idle',
        facing: 'up',
      };
    });

  updateStageCamera(pos);

  avatarLayer.render(visibleParticipants, localId, {
    showHearingRing: Boolean(state.localProfile.registered && state.showHearingRing),
    hearingRadiusPx: audioParams.maxDistance,
    localStream: state.localCamStream,
    nearbyAudioMap,
    readingMap: Boolean(state.mapOpen),
    onAvatarClick: (peer) => {
      if (state.currentRoomId === 'choreography') {
        choreographyQte.open({ tab: 'battle', challengeOpponentId: peer.id });
      } else {
        showToast(`${peer.name}${peer.city ? ` • ${peer.city}` : ''}`, 'normal', 1600);
      }
    },
  });

  requestAnimationFrame(frame);
}

// Read-only debug helper
window.__FY_DEBUG__ = {
  getRoom: () => state.currentRoomId,
  getPosition: () => movement.getState(),
  getParticipantCount: () => state.participants.length,
  getActiveAudioRoutes: () => state.lastAudioSummary,
  getSoundRadius: () => getSoundRadiusPreset(),
  isRingVisible: () => Boolean(state.showHearingRing),
  isQteOpen: () => Boolean(choreographyQte.backdrop),
  getCheckedActivities: () => [...state.checkedActivities],
  isRegistered: () => Boolean(state.localProfile.registered),
  isSidebarMinimized: () => Boolean(state.sidebarMinimized),
  isMapOpen: () => treasureMap.isOpen(),
  openMap: () => toggleTreasureMap(true),
  closeMap: () => toggleTreasureMap(false),
  getLocalId: () => transport.getLocalId(),
  getParticipants: () => state.participants,
  isDancing: () => state.qteDancingIds.has(transport.getLocalId()),
};

async function bootstrap() {
  document.addEventListener('click', event => {
    if (!state.entered && event.target.closest('#app') && !event.target.closest('#enter-overlay')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
  wireTransportEvents(transport);
  setupUiBindings();
  updateMicButton();
  updateCameraButton();
  updateRadiusButtons();
  setSidebarMinimized(true);

  await transport.connect({
    ...state.localProfile,
    roomId: state.currentRoomId,
  });

  state.participants = transport.getParticipants();
  state.roomLocks = transport.getRoomLocks();

  await enterRoom(state.currentRoomId, null, { skipFade: true });
  movement.setInputLocked(!state.entered);
  if (typeof ResizeObserver !== 'undefined' && el.stageViewport) {
    const ro = new ResizeObserver(() => updateStageCamera(movement.getState()));
    ro.observe(el.stageViewport);
  }
  renderChecklist();
  renderRoster();
  renderRoomRail();
  updateTopProgress();

  lastFrameMs = performance.now();
  requestAnimationFrame(frame);
}

bootstrap();

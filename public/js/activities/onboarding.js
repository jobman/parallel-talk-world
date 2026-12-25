import {
  GENDERS,
  GIRL_HAIRSTYLES,
  BOY_ACCESSORIES,
  FOOTWEAR,
} from '../config/rooms.js';
import {
  buildUniformBodySvg,
  buildGirlHairSvg,
} from '../engine/avatar-renderer.js';

const PROFILE_STORAGE_KEY = 'fy_profile_v1';
const MAX_MIC_TEST_MS = 10000;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getUniformColor(u) {
  return u?.jacket || u?.color || u?.primaryColor || u?.torsoColor || '#3c4a66';
}

function getUniformLabel(u) {
  return u?.nameUa || u?.labelUa || u?.label || u?.name || u?.id || 'Форма';
}

function getMemeLabel(m) {
  return m?.labelUa || m?.label || m?.nameUa || m?.name || m?.id || 'Бейдж';
}

function getMemeIcon(m) {
  return m?.icon || m?.emoji || '✨';
}

function renderPortraitThumb(portrait) {
  if (!portrait) return '<span>🙂</span>';
  if (portrait.src || portrait.url || portrait.dataUrl) {
    const src = portrait.src || portrait.url || portrait.dataUrl;
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(portrait.label || portrait.name || 'Портрет')}">`;
  }
  if (portrait.svg) {
    return `<span class="portrait-svg-wrap">${portrait.svg}</span>`;
  }
  return `<span style="font-size:24px">${escapeHtml(portrait.emoji || '🙂')}</span>`;
}

export function loadSavedProfile() {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

export function saveProfile(profile) {
  try {
    const copy = { ...profile };
    if (copy.customPhotoDataUrl && copy.customPhotoDataUrl.length > 180000) {
      copy.customPhotoDataUrl = null;
    }
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(copy));
  } catch (_) {
    try {
      const stripped = { ...profile, customPhotoDataUrl: null };
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stripped));
    } catch (__) {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }
}

function resizeImageFileToDataUrl(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не вдалося прочитати файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Файл не є коректним зображенням'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
}

import { studio } from './studio.js';
export function openRegistrationModal({
  startStudio = false,
  initialProfile = null,
  portraits = [],
  uniforms = [],
  memes = [],
  audioEngine = null,
  onComplete = () => {},
  onCancel = () => {},
} = {}) {
  const modalRoot = document.getElementById('modal-root') || document.body;

  const validMemeId = memes.some((m) => m.id === initialProfile?.memeId)
    ? initialProfile.memeId
    : memes[0]?.id || 'go_cs';

  const state = {
    name: initialProfile?.name === 'Гість' ? '' : (initialProfile?.name || ''),
    city: initialProfile?.city || '',
    uniformId: uniforms.some((u) => u.id === initialProfile?.uniformId)
      ? initialProfile.uniformId
      : uniforms[0]?.id || 'navy_classic',
    memeId: validMemeId,
    gender: initialProfile?.gender === 'boy' ? 'boy' : 'girl',
    girlHair: initialProfile?.girlHair === 'bun' ? 'bun' : 'braid',
    boyAccessory: initialProfile?.boyAccessory === 'bowtie' ? 'bowtie' : 'tie',
    footwear: FOOTWEAR.some((f) => f.id === initialProfile?.footwear)
      ? initialProfile.footwear
      : 'black_cheshky',
    headMode: initialProfile?.camOn
      ? 'camera'
      : initialProfile?.customPhotoDataUrl
        ? 'photo'
        : 'portrait',
    portraitId: portraits.some((p) => p.id === initialProfile?.portraitId)
      ? initialProfile.portraitId
      : portraits[0]?.id || 'olena_bob',
    customPhotoDataUrl: initialProfile?.customPhotoDataUrl || null,
    design: initialProfile?.design,
    camStream: null,
    camError: '',
    photoError: '',
    nameError: '',
    // 10-second mic record & playback state
    micPhase: 'idle', // 'idle' | 'recording' | 'ready' | 'playing'
    micElapsedSec: 0,
    micRecordedSec: 0,
    micError: '',
    micBlobUrl: null,
    micAudioEl: null,
    micRecorder: null,
    micStream: null,
    micChunks: [],
    micTimerId: 0,
    micRaf: 0,
    micCtx: null,
    micAnalyser: null,
    micStartedAt: 0,
    micDidRecord: false,
  };

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Реєстрація випускника');

  function stopCameraPreview() {
    if (state.camStream) {
      for (const track of state.camStream.getTracks()) {
        try { track.stop(); } catch (_) {}
      }
      state.camStream = null;
    }
  }

  function stopMicStreamAndMeter() {
    if (state.micRaf) {
      cancelAnimationFrame(state.micRaf);
      state.micRaf = 0;
    }
    if (state.micTimerId) {
      window.clearInterval(state.micTimerId);
      state.micTimerId = 0;
    }
    if (state.micStream) {
      for (const track of state.micStream.getTracks()) {
        try { track.stop(); } catch (_) {}
      }
      state.micStream = null;
    }
    if (state.micCtx) {
      try { state.micCtx.close(); } catch (_) {}
      state.micCtx = null;
      state.micAnalyser = null;
    }
  }

  function stopPlayback() {
    if (state.micAudioEl) {
      try {
        state.micAudioEl.pause();
        state.micAudioEl.currentTime = 0;
      } catch (_) {}
    }
    if (state.micPhase === 'playing') {
      state.micPhase = state.micBlobUrl ? 'ready' : 'idle';
    }
  }

  function cleanupMicAll() {
    stopPlayback();
    if (state.micRecorder && state.micRecorder.state !== 'inactive') {
      try {
        state.micRecorder.onstop = null;
        state.micRecorder.stop();
      } catch (_) {}
    }
    state.micRecorder = null;
    stopMicStreamAndMeter();
    if (state.micBlobUrl) {
      try { URL.revokeObjectURL(state.micBlobUrl); } catch (_) {}
      state.micBlobUrl = null;
    }
    state.micAudioEl = null;
    state.micChunks = [];
  }

  function close(cancel = true) {
    cleanupMicAll();
    document.removeEventListener('keydown', onKeyDown);
    if (cancel) stopCameraPreview();
    backdrop.remove();
    if (cancel && typeof onCancel === 'function') onCancel();
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      close(true);
    }
  }

  function updateMicBarOnly() {
    const fill = backdrop.querySelector('#onb-mic-fill');
    if (!fill) return;
    if (state.micPhase === 'recording' && state.micAnalyser) {
      const data = new Uint8Array(state.micAnalyser.fftSize);
      state.micAnalyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      fill.style.width = `${Math.min(100, Math.round(rms * 320))}%`;
    } else if (state.micPhase === 'playing' && state.micAudioEl && state.micRecordedSec > 0) {
      const pct = Math.min(100, (state.micAudioEl.currentTime / state.micRecordedSec) * 100);
      fill.style.width = `${Math.round(pct)}%`;
    } else {
      fill.style.width = '0%';
    }
  }

  function startMeterLoop() {
    if (state.micRaf) cancelAnimationFrame(state.micRaf);
    const loop = () => {
      if (!backdrop.isConnected) return;
      updateMicBarOnly();
      if (state.micPhase === 'recording' || state.micPhase === 'playing') {
        state.micRaf = requestAnimationFrame(loop);
      }
    };
    state.micRaf = requestAnimationFrame(loop);
  }

  function stopMicRecording() {
    if (state.micPhase !== 'recording') return;
    state.micRecordedSec = Math.max(0.2, Math.min(10, (Date.now() - state.micStartedAt) / 1000));
    if (state.micTimerId) {
      window.clearInterval(state.micTimerId);
      state.micTimerId = 0;
    }
    const rec = state.micRecorder;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch (_) {
        stopMicStreamAndMeter();
        state.micPhase = 'idle';
        render();
      }
    } else {
      stopMicStreamAndMeter();
      state.micPhase = state.micBlobUrl ? 'ready' : 'idle';
      render();
    }
  }

  function playRecordedClip() {
    if (!state.micBlobUrl) return;
    stopPlayback();
    const audio = new Audio(state.micBlobUrl);
    state.micAudioEl = audio;
    state.micPhase = 'playing';
    audio.onended = () => {
      state.micPhase = 'ready';
      if (backdrop.isConnected) render();
    };
    audio.onerror = () => {
      state.micError = 'Не вдалося відтворити запис.';
      state.micPhase = 'ready';
      if (backdrop.isConnected) render();
    };
    audio.play().catch(() => {
      state.micPhase = 'ready';
      if (backdrop.isConnected) render();
    });
    render();
    startMeterLoop();
  }

  async function startMicRecording() {
    state.micError = '';
    stopPlayback();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      state.micError = 'Ваш браузер не підтримує запис аудіо для перевірки.';
      render();
      return;
    }
    if (state.micBlobUrl) {
      try { URL.revokeObjectURL(state.micBlobUrl); } catch (_) {}
      state.micBlobUrl = null;
    }
    try {
      stopMicStreamAndMeter();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      state.micStream = stream;
      state.micChunks = [];
      state.micElapsedSec = 0;
      state.micStartedAt = Date.now();
      state.micPhase = 'recording';
      state.micDidRecord = true;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        state.micCtx = new AudioCtx();
        const src = state.micCtx.createMediaStreamSource(stream);
        const analyser = state.micCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        state.micAnalyser = analyser;
      }

      const mimeType = pickRecorderMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      state.micRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          state.micChunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stopMicStreamAndMeter();
        state.micRecorder = null;
        if (!backdrop.isConnected) return;
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(state.micChunks, { type });
        state.micChunks = [];
        if (blob.size > 0) {
          state.micBlobUrl = URL.createObjectURL(blob);
          playRecordedClip();
        } else {
          state.micPhase = 'idle';
          state.micError = 'Запис виявився порожнім — спробуйте ще раз.';
          render();
        }
      };

      recorder.start(200);
      render();
      startMeterLoop();

      state.micTimerId = window.setInterval(() => {
        if (!backdrop.isConnected || state.micPhase !== 'recording') {
          window.clearInterval(state.micTimerId);
          state.micTimerId = 0;
          return;
        }
        const elapsedMs = Date.now() - state.micStartedAt;
        state.micElapsedSec = Math.min(10, elapsedMs / 1000);
        const timerEl = backdrop.querySelector('#onb-mic-timer');
        if (timerEl) {
          timerEl.textContent = `Запис: ${state.micElapsedSec.toFixed(1)} / 10.0 с`;
        }
        if (elapsedMs >= MAX_MIC_TEST_MS) {
          stopMicRecording();
        }
      }, 100);
    } catch (_) {
      stopMicStreamAndMeter();
      state.micPhase = 'idle';
      state.micError = 'Не вдалося увімкнути мікрофон (перевірте дозвіл у браузері).';
      render();
    }
  }

  function updatePreviewOnly() {
    const uniform = uniforms.find((u) => u.id === state.uniformId) || uniforms[0];
    const meme = memes.find((m) => m.id === state.memeId) || memes[0];
    const portrait = portraits.find((p) => p.id === state.portraitId) || portraits[0];

    const bodyWrap = backdrop.querySelector('#onb-preview-body-wrap');
    if (bodyWrap) {
      bodyWrap.innerHTML = buildUniformBodySvg(uniform, {
        gender: state.gender,
        boyAccessory: state.boyAccessory,
        footwear: state.footwear,
      });
    }

    const hairWrap = backdrop.querySelector('#onb-preview-hair');
    if (hairWrap) {
      if (state.gender === 'girl') {
        hairWrap.innerHTML = buildGirlHairSvg(state.girlHair);
        hairWrap.style.display = 'block';
      } else {
        hairWrap.innerHTML = '';
        hairWrap.style.display = 'none';
      }
    }

    const badgeEl = backdrop.querySelector('#onb-preview-badge');
    if (badgeEl) {
      badgeEl.textContent = meme ? `${getMemeIcon(meme)} ${getMemeLabel(meme)}` : '';
    }

    const nameEl = backdrop.querySelector('#onb-preview-name');
    if (nameEl) {
      nameEl.textContent = state.name.trim() || "Ваше ім'я";
    }

    const cityEl = backdrop.querySelector('#onb-preview-city');
    if (cityEl) {
      cityEl.textContent = state.city.trim() || '11-Б • Випускник';
    }

    const headEl = backdrop.querySelector('#onb-preview-head');
    if (!headEl) return;

    if (state.headMode === 'camera' && state.camStream) {
      let video = headEl.querySelector('video');
      if (!video) {
        headEl.innerHTML = '';
        video = document.createElement('video');
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        headEl.appendChild(video);
      }
      if (video.srcObject !== state.camStream) {
        video.srcObject = state.camStream;
        video.play().catch(() => {});
      }
    } else if (state.headMode === 'photo' && state.customPhotoDataUrl) {
      headEl.innerHTML = `<img src="${escapeHtml(state.customPhotoDataUrl)}" alt="Ваше фото">`;
    } else {
      headEl.innerHTML = renderPortraitThumb(portrait);
    }
  }

  async function requestCamera() {
    state.camError = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.camError = 'Ваш браузер не підтримує доступ до веб-камери. Оберіть портрет або фото.';
      render();
      return;
    }
    try {
      stopCameraPreview();
      state.camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 320 }, facingMode: 'user' },
        audio: false,
      });
      state.headMode = 'camera';
      render();
    } catch (_) {
      state.camError = 'Не вдалося відкрити веб-камеру (перевірте дозвіл у браузері). Ви можете обрати портрет.';
      state.headMode = 'portrait';
      render();
    }
  }

  function render() {
    const meme = memes.find((m) => m.id === state.memeId) || memes[0];

    const micControlsHtml = (() => {
      if (state.micPhase === 'recording') {
        return `
          <div class="mic-actions-row">
            <button type="button" class="btn btn-primary btn-sm" data-action="mic-stop">⏹️ Зупинити</button>
            <span id="onb-mic-timer" class="mic-timer-pill">Запис: ${state.micElapsedSec.toFixed(1)} / 10.0 с</span>
          </div>`;
      }
      if (state.micPhase === 'playing') {
        return `
          <div class="mic-actions-row">
            <button type="button" class="btn btn-soft btn-sm" data-action="mic-stop-play">⏹️ Зупинити відтворення</button>
            <button type="button" class="btn btn-sage btn-sm" data-action="mic-record">🔄 Записати ще</button>
            <span class="mic-timer-pill is-ready">▶️ Програється (${state.micRecordedSec.toFixed(1)} с)</span>
          </div>`;
      }
      if (state.micPhase === 'ready' && state.micBlobUrl) {
        return `
          <div class="mic-actions-row">
            <button type="button" class="btn btn-sage btn-sm" data-action="mic-play">▶️ Прослухати (${state.micRecordedSec.toFixed(1)} с)</button>
            <button type="button" class="btn btn-soft btn-sm" data-action="mic-record">🔄 Записати ще</button>
            <span class="mic-timer-pill is-ready">Готово до перевірки</span>
          </div>`;
      }
      return `
        <div class="mic-actions-row">
          <button type="button" class="btn btn-sage btn-sm" data-action="mic-record">🎙️ Записати тест (до 10 с)</button>
          <span class="mic-timer-pill">Зупиниться сам через 10 с і відтворить запис</span>
        </div>`;
    })();

    backdrop.innerHTML = `
      <div class="modal-card modal-wide">
        <div class="clipboard-clip" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <h2>Аватар випускника 11-Б</h2>
            <button type="button" class="btn btn-soft" data-studio>🎨 Портрет, пензель та агент</button>
            <p>Оберіть шкільну форму, аксесуар за правилами гімназії, взуття та бейдж-мем.</p>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Закрити">&times;</button>
        </div>

        <div class="modal-body">
          <div class="onboarding-grid">
            <div class="preview-card">
              <div class="avatar-preview-stage">
                <div class="preview-head-wrap">
                  <div id="onb-preview-head" class="preview-head"></div>
                  <div id="onb-preview-hair" class="preview-hair-overlay"></div>
                </div>
                <div id="onb-preview-body-wrap" class="preview-body-svg-wrap"></div>
              </div>
              <div class="preview-meme-row">
                <div id="onb-preview-badge" class="preview-badge-pin">
                  ${meme ? `${escapeHtml(getMemeIcon(meme))} ${escapeHtml(getMemeLabel(meme))}` : ''}
                </div>
              </div>
              <div id="onb-preview-name" class="preview-name">${escapeHtml(state.name.trim() || "Ваше ім'я")}</div>
              <div id="onb-preview-city" class="preview-city">${escapeHtml(state.city.trim() || '11-Б • Випускник')}</div>
              <div style="margin-top:10px;font-size:11.5px;color:var(--ink-muted)">
                Усі деталі (форма, зачіска/краватка та взуття) видно просто на мапі.
              </div>
            </div>

            <div class="onboarding-fields">
              <div class="fields-row-2">
                <label class="field-label">
                  <span>Ім'я *</span>
                  <input id="onb-name-input" type="text" class="text-input" maxlength="28" placeholder="Наприклад: Оксана" value="${escapeHtml(state.name)}" required>
                  ${state.nameError ? `<span class="form-error">${escapeHtml(state.nameError)}</span>` : ''}
                </label>
                <label class="field-label">
                  <span>Місто / статус</span>
                  <input id="onb-city-input" type="text" class="text-input" maxlength="38" placeholder="Київ • працюю в ІТ" value="${escapeHtml(state.city)}">
                </label>
              </div>

              <div class="fields-row-2">
                <div>
                  <span class="section-label">Стать</span>
                  <div class="meme-grid">
                    ${GENDERS.map((g) => `
                      <button type="button" class="meme-chip ${g.id === state.gender ? 'selected' : ''}" data-gender-id="${escapeHtml(g.id)}">
                        <span>${escapeHtml(g.icon)}</span>
                        <span>${escapeHtml(g.labelUa)}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>

                ${state.gender === 'girl' ? `
                  <div>
                    <span class="section-label">Зачіска</span>
                    <div class="meme-grid">
                      ${GIRL_HAIRSTYLES.map((h) => `
                        <button type="button" class="meme-chip ${h.id === state.girlHair ? 'selected' : ''}" data-hair-id="${escapeHtml(h.id)}">
                          <span>${escapeHtml(h.icon)}</span>
                          <span>${escapeHtml(h.labelUa)}</span>
                        </button>
                      `).join('')}
                      <button type="button" class="meme-chip is-forbidden" disabled title="З розпущеними не можна!!! Такі правила гімназії">
                        <span>🚫</span>
                        <span>Розпущене</span>
                      </button>
                    </div>
                    <div class="rule-note">З розпущеними не можна!!! Такі правила гімназії</div>
                  </div>
                ` : `
                  <div>
                    <span class="section-label">Аксесуар</span>
                    <div class="meme-grid">
                      ${BOY_ACCESSORIES.map((a) => `
                        <button type="button" class="meme-chip ${a.id === state.boyAccessory ? 'selected' : ''}" data-boy-acc="${escapeHtml(a.id)}">
                          <span>${escapeHtml(a.icon)}</span>
                          <span>${escapeHtml(a.labelUa)}</span>
                        </button>
                      `).join('')}
                    </div>
                  </div>
                `}
              </div>

              <div>
                <span class="section-label">Шкільна форма</span>
                <div class="swatch-grid">
                  ${uniforms.map((u) => `
                    <button type="button" class="uniform-swatch ${u.id === state.uniformId ? 'selected' : ''}" data-uniform-id="${escapeHtml(u.id)}">
                      <span class="swatch-dot" style="background:${escapeHtml(getUniformColor(u))}"></span>
                      <span>${escapeHtml(getUniformLabel(u))}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <div>
                <span class="section-label">Взуття</span>
                <div class="meme-grid">
                  ${FOOTWEAR.map((f) => `
                    <button type="button" class="meme-chip ${f.id === state.footwear ? 'selected' : ''}" data-footwear-id="${escapeHtml(f.id)}">
                      <span>${escapeHtml(f.icon)}</span>
                      <span>${escapeHtml(f.labelUa)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <div>
                <span class="section-label">Бейдж-мем</span>
                <div class="meme-grid">
                  ${memes.map((m) => `
                    <button type="button" class="meme-chip ${m.id === state.memeId ? 'selected' : ''}" data-meme-id="${escapeHtml(m.id)}">
                      <span>${escapeHtml(getMemeIcon(m))}</span>
                      <span>${escapeHtml(getMemeLabel(m))}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <div>
                <span class="section-label">Зображення у портреті аватара</span>
                <div class="head-tabs">
                  <button type="button" class="head-tab ${state.headMode === 'portrait' ? 'active' : ''}" data-head-mode="portrait">Портрет</button>
                  <button type="button" class="head-tab ${state.headMode === 'camera' ? 'active' : ''}" data-head-mode="camera">Веб-камера</button>
                  <button type="button" class="head-tab ${state.headMode === 'photo' ? 'active' : ''}" data-head-mode="photo">Фото</button>
                </div>

                ${state.headMode === 'portrait' ? `
                  <div class="portrait-picker">
                    ${portraits.map((p) => `
                      <button type="button" class="portrait-option ${p.id === state.portraitId ? 'selected' : ''}" data-portrait-id="${escapeHtml(p.id)}" title="${escapeHtml(p.nameUa || p.label || p.name || '')}">
                        ${renderPortraitThumb(p)}
                        <span>${escapeHtml(p.nameUa || p.label || p.name || p.id)}</span>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}

                ${state.headMode === 'camera' ? `
                  <div style="padding:10px 12px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border);font-size:12.5px">
                    ${state.camStream
                      ? '<strong style="color:var(--sage)">Камера активна!</strong> Ви бачите живе відображення на прев\'ю ліворуч.'
                      : 'Натисніть кнопку нижче, щоб дозволити браузеру доступ до камери.'}
                    <div style="margin-top:8px">
                      <button type="button" class="btn btn-soft btn-sm" data-action="enable-camera">
                        ${state.camStream ? 'Оновити камеру' : 'Увімкнути веб-камеру'}
                      </button>
                    </div>
                  </div>
                ` : ''}

                ${state.headMode === 'photo' ? `
                  <div style="padding:10px 12px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border);font-size:12.5px">
                    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
                      <span class="btn btn-soft btn-sm">Обрати файл фото</span>
                      <input id="onb-photo-input" type="file" accept="image/*" style="display:none">
                      <span style="color:var(--ink-muted)">Стискається до 160×160 JPEG у вашому браузері</span>
                    </label>
                    ${state.photoError ? `<div class="form-error" style="margin-top:6px">${escapeHtml(state.photoError)}</div>` : ''}
                  </div>
                ` : ''}

                ${state.camError ? `<div class="form-error" style="margin-top:6px">${escapeHtml(state.camError)}</div>` : ''}
              </div>

              <div class="mic-check-box">
                ${micControlsHtml}
                <div class="mic-check-meter" aria-label="Рівень мікрофона" style="width:100%">
                  <div id="onb-mic-fill" class="mic-check-fill"></div>
                </div>
                <div style="width:100%;font-size:12px;color:var(--ink-muted)">
                  🎧 <strong>Одягніть навушники, щоб не було луни!</strong>
                  ${state.micError ? `<span class="form-error" style="display:block;margin-top:3px">${escapeHtml(state.micError)}</span>` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-soft" data-action="close">Скасувати</button>
          <button type="button" class="btn btn-primary btn-lg" data-action="submit">
            Готово — зайти у школу!
          </button>
        </div>
      </div>
    `;

    updatePreviewOnly();

    backdrop.querySelector('[data-studio]').onclick = editPortrait;
    backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
      btn.addEventListener('click', () => close(true));
    });

    backdrop.querySelector('#onb-name-input')?.addEventListener('input', (event) => {
      state.name = event.target.value;
      state.nameError = '';
      updatePreviewOnly();
    });

    backdrop.querySelector('#onb-city-input')?.addEventListener('input', (event) => {
      state.city = event.target.value;
      updatePreviewOnly();
    });

    backdrop.querySelectorAll('[data-gender-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gender = btn.dataset.genderId;
        render();
      });
    });

    backdrop.querySelectorAll('[data-hair-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.girlHair = btn.dataset.hairId;
        render();
      });
    });

    backdrop.querySelectorAll('[data-boy-acc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.boyAccessory = btn.dataset.boyAcc;
        render();
      });
    });

    backdrop.querySelectorAll('[data-footwear-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.footwear = btn.dataset.footwearId;
        render();
      });
    });

    backdrop.querySelectorAll('[data-uniform-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.uniformId = btn.dataset.uniformId;
        render();
      });
    });

    backdrop.querySelectorAll('[data-meme-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.memeId = btn.dataset.memeId;
        render();
      });
    });

    backdrop.querySelectorAll('[data-head-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.headMode;
        state.headMode = mode;
        if (mode === 'camera' && !state.camStream) {
          requestCamera();
          return;
        }
        render();
      });
    });

    backdrop.querySelectorAll('[data-portrait-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.portraitId = btn.dataset.portraitId;
        state.headMode = 'portrait';
        render();
      });
    });

    backdrop.querySelector('[data-action="enable-camera"]')?.addEventListener('click', () => {
      requestCamera();
    });

    backdrop.querySelector('#onb-photo-input')?.addEventListener('change', async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      state.photoError = '';
      try {
        state.customPhotoDataUrl = await resizeImageFileToDataUrl(file, 160);
        state.headMode = 'photo';
        render();
      } catch (err) {
        state.photoError = err?.message || 'Не вдалося обробити зображення.';
        render();
      }
    });

    backdrop.querySelector('[data-action="mic-record"]')?.addEventListener('click', () => {
      startMicRecording();
    });

    backdrop.querySelector('[data-action="mic-stop"]')?.addEventListener('click', () => {
      stopMicRecording();
    });

    backdrop.querySelector('[data-action="mic-play"]')?.addEventListener('click', () => {
      playRecordedClip();
    });

    backdrop.querySelector('[data-action="mic-stop-play"]')?.addEventListener('click', () => {
      stopPlayback();
      render();
    });

    backdrop.querySelector('[data-action="submit"]')?.addEventListener('click', () => {
      const cleanName = state.name.trim();
      if (!cleanName) {
        state.nameError = "Будь ласка, введіть ваше ім'я для бейджа.";
        render();
        backdrop.querySelector('#onb-name-input')?.focus();
        return;
      }

      const profile = {
        name: cleanName,
        city: state.city.trim(),
        uniformId: state.uniformId,
        memeId: state.memeId,
        portraitId: state.portraitId,
        gender: state.gender,
        girlHair: state.girlHair,
        boyAccessory: state.boyAccessory,
        footwear: state.footwear,
        customPhotoDataUrl: state.headMode === 'photo' ? state.customPhotoDataUrl : null,
        design: state.design,
        camOn: state.headMode === 'camera' && Boolean(state.camStream),
        registered: true,
        updatedAt: Date.now(),
      };

      saveProfile(profile);
      const handedOverStream = profile.camOn ? state.camStream : null;
      if (!handedOverStream) {
        stopCameraPreview();
      } else {
        state.camStream = null;
      }
      close(false);
      if (typeof onComplete === 'function') {
        onComplete(profile, handedOverStream);
      }
    });
  }

  document.addEventListener('keydown', onKeyDown);
  render();
  modalRoot.appendChild(backdrop);
  function editPortrait() {
    studio(state.design, (design, photo, outfit) => {
      Object.assign(state, outfit);
      stopCameraPreview();
      state.design = design;
      state.customPhotoDataUrl = photo;
      state.headMode = 'photo';
      render();
    });
  }
  if (startStudio) editPortrait();

  window.setTimeout(() => {
    backdrop.querySelector('#onb-name-input')?.focus();
  }, 40);

  return { close: () => close(true) };
}

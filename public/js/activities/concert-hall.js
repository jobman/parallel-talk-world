const SPEECH_CARDS = [
  {
    speaker: 'Директор ліцею (уявний)',
    emoji: '🎓',
    text: '«Дорогий 11-Б! Поки світ винайшов смартфони, відеодзвінки й робочі збори без перерв, ви довели головне: найміцніший Wi-Fi у житті — це ваша шкільна дружба!»',
    note: 'У залі чути перші оплески й теплий сміх.'
  },
  {
    speaker: 'Директор ліцею (уявний)',
    emoji: '📚',
    text: '«Я й досі пам\'ятаю, як ви просили перенести контрольну з алгебри, бо "у нас генеральна репетиція". І знаєте що? Сьогодні контрольну точно скасовано!»',
    note: 'Задні ряди підтримують бурхливими оваціями.'
  },
  {
    speaker: 'Директор ліцею (уявний)',
    emoji: '🌟',
    text: '«Хтось зараз у Києві, хтось у Львові, хтось за тисячі кілометрів. Але коли ви заходите в ці двері — всім знову по сімнадцять, і дзвоник ще не продзвенів на урок.»',
    note: 'Кілька однокласників таємно шукають серветки.'
  },
  {
    speaker: 'Директор ліцею (уявний)',
    emoji: '🥂',
    text: '«Будьте сміливими, смійтеся голосно й тримайтеся разом! Оголошую вечір спогадів 11-Б відкритим — переходьте до відеохроніки, танців і теплих обіймів!»',
    note: 'Салют оплесків! Час переходити до наступних локацій.'
  }
];

const GALLERY_PHOTOS = [
  {
    src: './assets/media/photo_1.jpg',
    title: 'Останній дзвоник • травень 2011',
    caption: 'Усі такі серйозні перед об\'єктивом, а через п\'ять хвилин вже сміялися біля фонтану.'
  },
  {
    src: './assets/media/photo_2.jpg',
    title: 'Перерва біля кабінету 11-Б',
    caption: 'Той легендарний день, коли пиріжки в їдальні закінчилися ще на третій перерві.'
  },
  {
    src: './assets/media/photo_3.jpg',
    title: 'Репетиція випускного вальсу',
    caption: 'Рахували «раз-два-три» у хореографічній залі та наступали одне одному на туфлі.'
  },
  {
    src: './assets/media/photo_4.jpg',
    title: 'Шкільна екскурсія',
    caption: 'Гітара в автобусі, термоси з чаєм і суперечки, яку пісню співати наступною.'
  },
  {
    src: './assets/media/photo_5.jpg',
    title: 'Загальне фото на ґанку',
    caption: '15 років минуло, а ці усмішки нітрохи не змінилися!'
  }
];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class ConcertHallActivity {
  constructor({
    transport = null,
    audioEngine = null,
    getLocalId = () => 'local_player',
    onSendApplause = null,
    onActivityChecked = null,
    getCheckedActivities = null,
  } = {}) {
    this.transport = transport;
    this.audioEngine = audioEngine;
    this.getLocalId = getLocalId;
    this.onSendApplause = onSendApplause;
    this.onActivityChecked = onActivityChecked;
    this.getCheckedActivities = getCheckedActivities;

    this.backdrop = null;
    this.activeTab = 'speech'; // 'speech' | 'video' | 'photos'
    this.speechIndex = 0;
    this.photoIndex = 0;
    this.autoPlayTimer = null;
    this.videoProgress = 0;
    this.ignoreVideoEventsUntil = 0;
    this.onCloseCallback = null;
    this.missingPhotos = new Set();

    this._onKeyDown = (event) => {
      if (!this.backdrop) return;
      if (event.key === 'Escape') {
        this.close();
      } else if (this.activeTab === 'photos' && event.key === 'ArrowRight') {
        this.photoIndex = (this.photoIndex + 1) % GALLERY_PHOTOS.length;
        this._markTabChecked();
        this._render();
      } else if (this.activeTab === 'photos' && event.key === 'ArrowLeft') {
        this.photoIndex = (this.photoIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
        this._markTabChecked();
        this._render();
      }
    };

    this._onVideoStateEvent = (event) => {
      if (!this.backdrop || this.activeTab !== 'video') return;
      this._applyRemoteVideoState(event.detail);
    };

    this._onBroadcastEvent = () => {
      if (!this.backdrop) return;
      this._updateBroadcastButton();
    };
  }

  open(initialTab = 'speech', onClose = null, initialPhotoIndex = null) {
    this.close();
    this.activeTab = initialTab;
    if (typeof initialPhotoIndex === 'number' && initialPhotoIndex >= 0 && initialPhotoIndex < GALLERY_PHOTOS.length) {
      this.photoIndex = initialPhotoIndex;
    }
    this.onCloseCallback = onClose;

    const modalRoot = document.getElementById('modal-root') || document.body;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'modal-backdrop';
    this.backdrop.setAttribute('role', 'dialog');
    this.backdrop.setAttribute('aria-modal', 'true');
    this.backdrop.setAttribute('aria-label', 'Актовий зал');

    this.backdrop.addEventListener('click', (event) => {
      if (event.target === this.backdrop) this.close();
    });

    document.addEventListener('keydown', this._onKeyDown);
    if (this.transport) {
      this.transport.addEventListener('videoState', this._onVideoStateEvent);
      this.transport.addEventListener('stageBroadcast', this._onBroadcastEvent);
    }

    if (this.audioEngine && typeof this.audioEngine.duckMusic === 'function') {
      this.audioEngine.duckMusic(true);
    }

    this._markTabChecked();
    this._render();
    modalRoot.appendChild(this.backdrop);
  }

  _markTabChecked() {
    if (typeof this.onActivityChecked !== 'function') return;
    if (this.activeTab === 'speech') {
      this.onActivityChecked('principal_podium');
    } else if (this.activeTab === 'video') {
      this.onActivityChecked('stage_screen');
    } else if (this.activeTab === 'photos') {
      this.onActivityChecked(`photo_frame_${this.photoIndex}`);
    }
  }

  close() {
    this._stopAutoPlay();
    document.removeEventListener('keydown', this._onKeyDown);
    if (this.transport) {
      this.transport.removeEventListener('videoState', this._onVideoStateEvent);
      this.transport.removeEventListener('stageBroadcast', this._onBroadcastEvent);
    }
    if (this.audioEngine && typeof this.audioEngine.duckMusic === 'function') {
      this.audioEngine.duckMusic(false);
    }
    if (this.backdrop) {
      this.backdrop.remove();
      this.backdrop = null;
    }
    const cb = this.onCloseCallback;
    this.onCloseCallback = null;
    if (typeof cb === 'function') cb();
  }

  _stopAutoPlay() {
    if (this.autoPlayTimer != null) {
      window.clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
  }

  _getProgressPercent() {
    if (this.activeTab === 'speech') {
      return Math.round(((this.speechIndex + 1) / SPEECH_CARDS.length) * 100);
    }
    if (this.activeTab === 'video') {
      return Math.round(Math.max(0, Math.min(100, this.videoProgress)));
    }
    return Math.round(((this.photoIndex + 1) / GALLERY_PHOTOS.length) * 100);
  }

  _isBroadcastActive() {
    const state = this.transport?.getStageBroadcast?.();
    return Boolean(state?.active);
  }

  _updateBroadcastButton() {
    const btn = this.backdrop?.querySelector('[data-action="toggle-broadcast"]');
    if (!btn) return;
    const active = this._isBroadcastActive();
    btn.classList.toggle('btn-primary', active);
    btn.classList.toggle('btn-soft', !active);
    btn.textContent = active ? '📣 Мегафон: УВІМКНЕНО' : '📣 Мегафон сцени';
  }

  _applyRemoteVideoState(state) {
    const video = this.backdrop?.querySelector('#concert-video-player');
    if (!video || !state) return;

    this.ignoreVideoEventsUntil = Date.now() + 450;
    if (typeof state.currentTimeSec === 'number' && Math.abs(video.currentTime - state.currentTimeSec) > 1.5) {
      try {
        video.currentTime = Math.max(0, state.currentTimeSec);
      } catch (_) {}
    }

    if (state.playing && video.paused) {
      video.play().catch(() => {});
    } else if (!state.playing && !video.paused) {
      video.pause();
    }
  }

  _renderProgressBar(label) {
    const pct = this._getProgressPercent();
    return `
      <div class="progress-wrap">
        <div class="progress-label-row">
          <span>${escapeHtml(label)}</span>
          <span id="concert-progress-pct">${pct}%</span>
        </div>
        <div class="progress-track">
          <div id="concert-progress-fill" class="progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }

  _renderSpeech() {
    const card = SPEECH_CARDS[this.speechIndex];
    return `
      ${this._renderProgressBar(`Промова директора • Слайд ${this.speechIndex + 1} з ${SPEECH_CARDS.length}`)}
      <div class="principal-card">
        <div class="principal-avatar" aria-hidden="true">${card.emoji}</div>
        <div>
          <div class="principal-meta">${escapeHtml(card.speaker)}</div>
          <blockquote class="principal-quote">${escapeHtml(card.text)}</blockquote>
          <p style="margin:0;font-size:12.5px;color:var(--ink-muted)">${escapeHtml(card.note)}</p>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-top:14px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-soft" data-action="speech-prev" ${this.speechIndex === 0 ? 'disabled' : ''}>
            ← Попередня
          </button>
          <button type="button" class="btn btn-primary" data-action="speech-next">
            ${this.speechIndex < SPEECH_CARDS.length - 1 ? 'Далі →' : 'Почати спочатку ↻'}
          </button>
          <button type="button" class="btn btn-soft" data-action="speech-auto">
            ${this.autoPlayTimer ? '⏸ Пауза автопоказу' : '▶ Автопоказ'}
          </button>
        </div>
        <button type="button" class="btn btn-amber" data-action="applause">
          👏 Оплески залу!
        </button>
      </div>
    `;
  }

  _renderVideo() {
    return `
      ${this._renderProgressBar('Синхронний перегляд відеохроніки 11-Б')}
      <div class="video-stage-wrap">
        <video id="concert-video-player" controls playsinline preload="metadata">
          <source src="./assets/media/concert_reel.mp4" type="video/mp4">
          Ваш браузер не підтримує відтворення відео.
        </video>
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;color:var(--ink-muted)">
        <span>Запуск, пауза та перемотування синхронізуються для всієї зали. Фонова музика автоматично приглушується.</span>
        <button type="button" class="btn btn-amber btn-sm" data-action="applause">👏 Оплески</button>
      </div>
    `;
  }

  _renderPhotos() {
    const photo = GALLERY_PHOTOS[this.photoIndex];
    const isMissing = this.missingPhotos.has(photo.src);
    return `
      ${this._renderProgressBar(`Фото на стінах • Знімок ${this.photoIndex + 1} з ${GALLERY_PHOTOS.length}`)}
      <div class="photo-lightbox-stage">
        ${isMissing
          ? `
            <div class="photo-fallback-card">
              <div style="font-size:48px">🖼️</div>
              <strong style="font-family:var(--font-serif);font-size:22px">${escapeHtml(photo.title)}</strong>
              <span style="max-width:420px;color:var(--ink-muted)">${escapeHtml(photo.caption)}</span>
              <span style="font-size:11.5px;color:var(--ink-soft)">Архівна картка спогадів 11-Б</span>
            </div>
          `
          : `<img id="concert-photo-img" src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.title)}">`
        }
      </div>

      <div class="photo-caption-bar">
        <div>
          <strong style="font-family:var(--font-serif);font-size:17px;display:block">${escapeHtml(photo.title)}</strong>
          <span style="font-size:13px;color:var(--ink-muted)">${escapeHtml(photo.caption)}</span>
        </div>
        <div style="display:flex;gap:8px;flex-shrink:0">
          <button type="button" class="btn btn-soft btn-sm" data-action="photo-prev">← Назад</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="photo-next">Далі →</button>
        </div>
      </div>

      <div class="photo-thumbs">
        ${GALLERY_PHOTOS.map((item, idx) => {
          const checkedSet = this.getCheckedActivities?.();
          const done = Boolean(checkedSet && checkedSet.has(`photo_frame_${idx}`));
          return `
          <button type="button" class="photo-thumb ${idx === this.photoIndex ? 'active' : ''} ${done ? 'is-done' : ''}" data-photo-index="${idx}">
            <span>📷 #${idx + 1}${done ? ' <strong style="color:var(--sage)">✓</strong>' : ''}</span>
            <span style="font-size:10px;color:var(--ink-muted);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              ${escapeHtml(item.title.split('•')[0].trim())}
            </span>
          </button>`;
        }).join('')}
      </div>
    `;
  }

  _render() {
    if (!this.backdrop) return;
    const content =
      this.activeTab === 'speech'
        ? this._renderSpeech()
        : this.activeTab === 'video'
          ? this._renderVideo()
          : this._renderPhotos();

    const broadcastActive = this._isBroadcastActive();

    this.backdrop.innerHTML = `
      <div class="modal-card modal-wide">
        <div class="modal-header">
          <div class="modal-title-group">
            <h2>Актовий зал</h2>
            <p>Промова директора, спільне відео та фотохроніка нашого випуску.</p>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Закрити">&times;</button>
        </div>

        <div class="modal-body">
          <div class="modal-subtabs" role="tablist">
            <button type="button" class="subtab-btn ${this.activeTab === 'speech' ? 'active' : ''}" data-tab="speech">
              🎤 Промова директора
            </button>
            <button type="button" class="subtab-btn ${this.activeTab === 'video' ? 'active' : ''}" data-tab="video">
              🎬 Спільне відео
            </button>
            <button type="button" class="subtab-btn ${this.activeTab === 'photos' ? 'active' : ''}" data-tab="photos">
              🖼️ Фото на стінах
            </button>
          </div>
          ${content}
        </div>

        <div class="modal-footer">
          <span style="font-size:12px;color:var(--ink-muted)">
            Фонова музика автоматично притишена, поки ви в актовому залі.
          </span>
          <button type="button" class="btn btn-soft" data-action="close">Закрити</button>
        </div>
      </div>
    `;

    this.backdrop.querySelectorAll('[data-action="close"]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });

    this.backdrop.querySelector('[data-action="toggle-broadcast"]')?.addEventListener('click', () => {
      if (!this.transport) return;
      const next = !this._isBroadcastActive();
      this.transport.setStageBroadcast(next, this.getLocalId());
      this._updateBroadcastButton();
    });

    this.backdrop.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._stopAutoPlay();
        this.activeTab = btn.dataset.tab;
        this._markTabChecked();
        this._render();
      });
    });

    this.backdrop.querySelector('[data-action="speech-prev"]')?.addEventListener('click', () => {
      this._stopAutoPlay();
      this.speechIndex = Math.max(0, this.speechIndex - 1);
      this._render();
    });

    this.backdrop.querySelector('[data-action="speech-next"]')?.addEventListener('click', () => {
      this._stopAutoPlay();
      this.speechIndex = (this.speechIndex + 1) % SPEECH_CARDS.length;
      this._render();
    });

    this.backdrop.querySelector('[data-action="speech-auto"]')?.addEventListener('click', () => {
      if (this.autoPlayTimer) {
        this._stopAutoPlay();
      } else {
        this.autoPlayTimer = window.setInterval(() => {
          this.speechIndex = (this.speechIndex + 1) % SPEECH_CARDS.length;
          this._render();
        }, 4200);
      }
      this._render();
    });

    this.backdrop.querySelector('[data-action="applause"]')?.addEventListener('click', () => {
      if (this.transport && typeof this.transport.sendEmoji === 'function') {
        this.transport.sendEmoji('👏');
      }
      if (this.audioEngine && typeof this.audioEngine.playSfx === 'function') {
        this.audioEngine.playSfx('emoji');
      }
      if (typeof this.onSendApplause === 'function') {
        this.onSendApplause();
      }
    });

    this.backdrop.querySelector('[data-action="photo-prev"]')?.addEventListener('click', () => {
      this.photoIndex = (this.photoIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
      this._markTabChecked();
      this._render();
    });

    this.backdrop.querySelector('[data-action="photo-next"]')?.addEventListener('click', () => {
      this.photoIndex = (this.photoIndex + 1) % GALLERY_PHOTOS.length;
      this._markTabChecked();
      this._render();
    });

    this.backdrop.querySelectorAll('[data-photo-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.photoIndex = Number(btn.dataset.photoIndex) || 0;
        this._markTabChecked();
        this._render();
      });
    });

    const imgEl = this.backdrop.querySelector('#concert-photo-img');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        const currentPhoto = GALLERY_PHOTOS[this.photoIndex];
        if (currentPhoto) {
          this.missingPhotos.add(currentPhoto.src);
          this._render();
        }
      });
    }

    const videoEl = this.backdrop.querySelector('#concert-video-player');
    if (videoEl) {
      const savedState = this.transport?.getVideoState?.();
      if (savedState && savedState.currentTimeSec > 0) {
        videoEl.addEventListener('loadedmetadata', () => {
          this._applyRemoteVideoState(savedState);
        }, { once: true });
      }

      const emitVideo = (playing) => {
        if (!this.transport || Date.now() < this.ignoreVideoEventsUntil) return;
        this.transport.setVideoState({
          playing,
          currentTimeSec: videoEl.currentTime || 0,
          durationSec: videoEl.duration || 0,
          startedAt: playing ? Date.now() : null,
        });
      };

      videoEl.addEventListener('play', () => emitVideo(true));
      videoEl.addEventListener('pause', () => emitVideo(false));
      videoEl.addEventListener('seeked', () => emitVideo(!videoEl.paused));
      videoEl.addEventListener('timeupdate', () => {
        if (videoEl.duration > 0) {
          this.videoProgress = (videoEl.currentTime / videoEl.duration) * 100;
          const pct = Math.round(this.videoProgress);
          const pctEl = this.backdrop?.querySelector('#concert-progress-pct');
          const fillEl = this.backdrop?.querySelector('#concert-progress-fill');
          if (pctEl) pctEl.textContent = `${pct}%`;
          if (fillEl) fillEl.style.width = `${pct}%`;
        }
      });
    }
  }
}

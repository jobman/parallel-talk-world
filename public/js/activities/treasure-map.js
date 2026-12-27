/**
 * Forever Young — 3rd-person Interactive Treasure Map Activity.
 * Fetches ./assets/campus-map.svg once, mounts it inside a 3D-tilted parchment
 * scroll with turned oak rollers that unfurls outward from the local avatar's
 * hands, displays a live "Ви тут" marker + classmate counts + completion stamps,
 * and traces shortest walking routes (BFS) in crimson dashes on hover.
 */

import { ROOMS, ROOM_ORDER, PORTRAIT_HEADS } from '../config/rooms.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAP_URL = './assets/campus-map.svg';

function buildAdjacency() {
  const adj = new Map();
  for (const id of ROOM_ORDER) adj.set(id, new Set());
  for (const id of ROOM_ORDER) {
    const room = ROOMS[id];
    if (!room) continue;
    for (const door of room.doorways || []) {
      if (!door.targetRoom || !ROOMS[door.targetRoom]) continue;
      if (!adj.has(id)) adj.set(id, new Set());
      if (!adj.has(door.targetRoom)) adj.set(door.targetRoom, new Set());
      adj.get(id).add(door.targetRoom);
      adj.get(door.targetRoom).add(id);
    }
  }
  return adj;
}

function findShortestPath(adj, startId, goalId) {
  if (!startId || !goalId) return [];
  if (startId === goalId) return [startId];
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const next of adj.get(last) || []) {
      if (visited.has(next)) continue;
      const nextPath = [...path, next];
      if (next === goalId) return nextPath;
      visited.add(next);
      queue.push(nextPath);
    }
  }
  return [];
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function isSafeImageSrc(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('/')
  );
}

export class TreasureMapActivity {
  constructor({ modalRoot, audioEngine = null }) {
    this.modalRoot = modalRoot;
    this.audioEngine = audioEngine;
    this.adj = buildAdjacency();
    this._cachedSvgText = null;
    this._backdrop = null;
    this._closing = false;
    this._closeTimer = null;
    this._onCloseCb = null;
  }

  isOpen() {
    return Boolean(this._backdrop && !this._closing);
  }

  async _loadSvgText() {
    if (this._cachedSvgText) return this._cachedSvgText;
    const res = await fetch(MAP_URL);
    if (!res.ok) throw new Error(`Не вдалося завантажити мапу (${res.status})`);
    const text = await res.text();
    this._cachedSvgText = text;
    return text;
  }

  async open({
    currentRoomId = 'lobby',
    participants = [],
    localId = null,
    localProfile = null,
    checkedActivities = new Set(),
    originPoint = null,
    onSelectRoom = null,
    onClose = null,
  } = {}) {
    if (this._backdrop) {
      if (this._closing) {
        this._cleanupDom();
      } else {
        this.close();
        return;
      }
    }

    this._onCloseCb = typeof onClose === 'function' ? onClose : null;
    this._closing = false;

    let svgText = '';
    try {
      svgText = await this._loadSvgText();
    } catch (err) {
      this._onCloseCb?.();
      this._onCloseCb = null;
      throw err;
    }

    // Parse SVG safely via DOMParser
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const parsedSvg = doc.documentElement;
    if (!parsedSvg || parsedSvg.nodeName.toLowerCase() !== 'svg') {
      this._onCloseCb?.();
      this._onCloseCb = null;
      throw new Error('Пошкоджений SVG-файл мапи');
    }
    const svgNode = document.importNode(parsedSvg, true);
    svgNode.classList.add('tmap-svg');
    svgNode.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svgNode.removeAttribute('width');
    svgNode.removeAttribute('height');

    // Compute origin offset from viewport center to the local avatar's hands
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const originX = originPoint && Number.isFinite(originPoint.x) ? originPoint.x : vw * 0.5;
    const originY = originPoint && Number.isFinite(originPoint.y) ? originPoint.y : vh * 0.62;
    const dx = Math.round(originX - vw * 0.5);
    const dy = Math.round(originY - vh * 0.5);

    const backdrop = document.createElement('div');
    backdrop.className = 'tmap-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Мапа школи Forever Young');
    backdrop.style.setProperty('--origin-dx', `${dx}px`);
    backdrop.style.setProperty('--origin-dy', `${dy}px`);

    const perspective = document.createElement('div');
    perspective.className = 'tmap-perspective';

    const stage = document.createElement('div');
    stage.className = 'tmap-stage';

    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'tmap-scroll-wrap';

    const leftRoller = document.createElement('div');
    leftRoller.className = 'tmap-roller tmap-roller-left';
    leftRoller.setAttribute('aria-hidden', 'true');
    leftRoller.innerHTML = '<span class="tmap-finial is-top"></span><span class="tmap-ferrule is-top"></span><span class="tmap-ferrule is-bottom"></span><span class="tmap-finial is-bottom"></span>';

    const rightRoller = document.createElement('div');
    rightRoller.className = 'tmap-roller tmap-roller-right';
    rightRoller.setAttribute('aria-hidden', 'true');
    rightRoller.innerHTML = '<span class="tmap-finial is-top"></span><span class="tmap-ferrule is-top"></span><span class="tmap-ferrule is-bottom"></span><span class="tmap-finial is-bottom"></span>';

    const parchmentClip = document.createElement('div');
    parchmentClip.className = 'tmap-parchment-clip';

    const frame = document.createElement('div');
    frame.className = 'tmap-parchment-frame';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tmap-wax-close';
    closeBtn.setAttribute('aria-label', 'Згорнути мапу');
    closeBtn.title = 'Згорнути мапу (Esc або K)';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });

    const routeBar = document.createElement('div');
    routeBar.className = 'tmap-route-bar';
    const currentRoomName = ROOMS[currentRoomId]?.shortUa || currentRoomId;
    const defaultHintText = `📍 Ви зараз у: ${currentRoomName} · Наведіть на кімнату, щоб прокласти маршрут · K або Esc — згорнути`;
    routeBar.textContent = defaultHintText;

    frame.appendChild(svgNode);
    frame.appendChild(closeBtn);
    frame.appendChild(routeBar);
    parchmentClip.appendChild(frame);

    scrollWrap.appendChild(leftRoller);
    scrollWrap.appendChild(parchmentClip);
    scrollWrap.appendChild(rightRoller);
    stage.appendChild(scrollWrap);
    perspective.appendChild(stage);
    backdrop.appendChild(perspective);

    // Click outside scroll closes map
    backdrop.addEventListener('pointerdown', (e) => {
      if (e.target === backdrop || e.target === perspective || e.target === stage) {
        this.close();
      }
    });

    this.modalRoot.appendChild(backdrop);
    this._backdrop = backdrop;

    // Populate live markers & wire interactive BFS route preview
    this._populateMarkers(svgNode, { currentRoomId, participants, localId, localProfile, checkedActivities });
    this._wireInteractivity(svgNode, { currentRoomId, routeBar, defaultHintText, onSelectRoom });

    // Double rAF ensures initial transform is painted before transition triggers
    this.audioEngine?.playSfx('map_open');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (this._backdrop === backdrop && !this._closing) {
          backdrop.classList.add('is-open');
          closeBtn.focus({ preventScroll: true });
        }
      });
    });
  }

  _populateMarkers(svgNode, { currentRoomId, participants, localId, localProfile, checkedActivities }) {
    const markersLayer = svgNode.querySelector('#tmap-markers-layer');
    if (!markersLayer) return;
    markersLayer.innerHTML = '';

    // Index room centers from SVG
    const roomCenters = new Map();
    const roomRects = new Map();
    svgNode.querySelectorAll('.tmap-room[data-room-id]').forEach((g) => {
      const id = g.getAttribute('data-room-id');
      const cx = Number(g.getAttribute('data-cx'));
      const cy = Number(g.getAttribute('data-cy'));
      const rect = g.querySelector('.tmap-room-bg');
      if (id && Number.isFinite(cx) && Number.isFinite(cy)) {
        roomCenters.set(id, { cx, cy });
      }
      if (id && rect) {
        roomRects.set(id, {
          x: Number(rect.getAttribute('x')),
          y: Number(rect.getAttribute('y')),
          w: Number(rect.getAttribute('width')),
          h: Number(rect.getAttribute('height')),
        });
      }
    });

    // Mark current room visually
    const currentGroup = svgNode.querySelector(`.tmap-room[data-room-id="${currentRoomId}"]`);
    currentGroup?.classList.add('is-current');

    // Count other classmates per room
    const peerCounts = new Map();
    for (const p of participants || []) {
      if (!p || (localId !== null && String(p.id) === String(localId))) continue;
      const rid = p.roomId;
      if (!rid) continue;
      peerCounts.set(rid, (peerCounts.get(rid) || 0) + 1);
    }

    // Completed room stamps + classmate badges
    const checkedSet = checkedActivities instanceof Set ? checkedActivities : new Set();
    for (const roomId of ROOM_ORDER) {
      const box = roomRects.get(roomId);
      if (!box) continue;

      const count = peerCounts.get(roomId) || 0;
      if (count > 0) {
        const bx = box.x + box.w - 36;
        const by = box.y + 24;
        const badge = svgEl('g', { class: 'tmap-peer-badge' });
        badge.appendChild(svgEl('rect', {
          x: bx - 26, y: by - 14, width: 52, height: 28, rx: 14,
          fill: '#3d5a42', stroke: '#fdf6e5', 'stroke-width': 2.2,
        }));
        const label = svgEl('text', {
          x: bx, y: by + 5, 'text-anchor': 'middle',
          'font-family': 'system-ui, sans-serif', 'font-size': 13.5, 'font-weight': 800,
          fill: '#fdf6e5',
        });
        label.textContent = `👥 ${count}`;
        badge.appendChild(label);
        markersLayer.appendChild(badge);
      }

      const hotspots = (ROOMS[roomId]?.hotspots || []).filter((h) => h.trackable !== false);
      if (hotspots.length > 0 && hotspots.every((h) => checkedSet.has(h.id))) {
        const sx = box.x + 28;
        const sy = box.y + 24;
        const stamp = svgEl('g', { class: 'tmap-done-stamp' });
        stamp.appendChild(svgEl('circle', {
          cx: sx, cy: sy, r: 13.5,
          fill: '#4b7e51', stroke: '#fdf6e5', 'stroke-width': 2.2,
        }));
        const check = svgEl('text', {
          x: sx, y: sy + 5, 'text-anchor': 'middle',
          'font-family': 'system-ui, sans-serif', 'font-size': 14.5, 'font-weight': 900,
          fill: '#fdf6e5',
        });
        check.textContent = '✓';
        stamp.appendChild(check);
        markersLayer.appendChild(stamp);
      }
    }

    // Live "Ви тут" pulsing avatar pin in current room
    const curBox = roomRects.get(currentRoomId);
    const curCenter = roomCenters.get(currentRoomId);
    if (curCenter) {
      const isShort = curBox && curBox.h <= 170;
      const px = curBox ? curBox.x + 56 : curCenter.cx - 88;
      const py = isShort ? curCenter.cy : (curBox ? curBox.y + curBox.h - 46 : curCenter.cy + 40);

      const pin = svgEl('g', { class: 'tmap-you-pin', transform: `translate(${px}, ${py})` });

      // Pulsing crimson aura rings
      pin.appendChild(svgEl('circle', {
        class: 'tmap-you-pulse', cx: 0, cy: 0, r: 28,
        fill: 'rgba(181, 52, 42, 0.24)', stroke: '#b5342a', 'stroke-width': 2.4,
      }));
      pin.appendChild(svgEl('circle', {
        cx: 0, cy: 0, r: 23,
        fill: '#fdf6e5', stroke: '#a8281e', 'stroke-width': 3.5,
      }));

      // ClipPath for circular portrait inside pin
      const clipId = 'tmap-you-clip';
      const clip = svgEl('clipPath', { id: clipId });
      clip.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 19 }));
      pin.appendChild(clip);

      if (localProfile && isSafeImageSrc(localProfile.customPhotoDataUrl)) {
        const img = svgEl('image', {
          x: -19, y: -19, width: 38, height: 38,
          href: localProfile.customPhotoDataUrl,
          preserveAspectRatio: 'xMidYMid slice',
          'clip-path': `url(#${clipId})`,
        });
        pin.appendChild(img);
      } else {
        const head = PORTRAIT_HEADS.find((h) => h.id === localProfile?.portraitId) || PORTRAIT_HEADS[0];
        if (head?.svg) {
          const parser = new DOMParser();
          const hDoc = parser.parseFromString(head.svg, 'image/svg+xml');
          const inner = svgEl('g', { transform: 'translate(-20, -20) scale(0.4)', 'clip-path': `url(#${clipId})` });
          for (const child of Array.from(hDoc.documentElement.childNodes)) {
            inner.appendChild(document.importNode(child, true));
          }
          pin.appendChild(inner);
        } else {
          const initial = svgEl('text', {
            x: 0, y: 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, fill: '#3e2723',
          });
          initial.textContent = (localProfile?.name || 'В').slice(0, 1).toUpperCase();
          pin.appendChild(initial);
        }
      }

      // Crimson "Ви тут" ribbon badge
      pin.appendChild(svgEl('rect', {
        x: -36, y: 20, width: 72, height: 22, rx: 11,
        fill: '#a8281e', stroke: '#fdf6e5', 'stroke-width': 2,
      }));
      const txt = svgEl('text', {
        x: 0, y: 35, 'text-anchor': 'middle',
        'font-family': 'Georgia, serif', 'font-size': 12.2, 'font-weight': 700,
        fill: '#fff9ef',
      });
      txt.textContent = 'Ви тут';
      pin.appendChild(txt);

      markersLayer.appendChild(pin);
    }
  }

  _wireInteractivity(svgNode, { currentRoomId, routeBar, defaultHintText, onSelectRoom }) {
    const routeLayer = svgNode.querySelector('#tmap-route-layer');

    // Index SVG link groups by undirected room pair key
    const linkMap = new Map();
    svgNode.querySelectorAll('.tmap-link[data-from][data-to]').forEach((g) => {
      const a = g.getAttribute('data-from');
      const b = g.getAttribute('data-to');
      linkMap.set(`${a}|${b}`, g);
      linkMap.set(`${b}|${a}`, g);
    });

    const roomCenters = new Map();
    svgNode.querySelectorAll('.tmap-room[data-room-id]').forEach((g) => {
      roomCenters.set(g.getAttribute('data-room-id'), {
        cx: Number(g.getAttribute('data-cx')),
        cy: Number(g.getAttribute('data-cy')),
      });
    });

    const clearRoute = () => {
      if (routeLayer) routeLayer.innerHTML = '';
      svgNode.querySelectorAll('.tmap-link.is-route').forEach((g) => g.classList.remove('is-route'));
      svgNode.querySelectorAll('.tmap-room.is-hovered, .tmap-room.is-route-stop').forEach((g) => {
        g.classList.remove('is-hovered', 'is-route-stop');
      });
      routeBar.textContent = defaultHintText;
    };

    const showRouteTo = (targetId) => {
      clearRoute();
      const targetGroup = svgNode.querySelector(`.tmap-room[data-room-id="${targetId}"]`);
      targetGroup?.classList.add('is-hovered');

      const targetName = ROOMS[targetId]?.shortUa || targetId;
      if (targetId === currentRoomId) {
        routeBar.textContent = `📍 Ви зараз тут · ${targetName}`;
        return;
      }

      const path = findShortestPath(this.adj, currentRoomId, targetId);
      if (path.length < 2) {
        routeBar.textContent = `📍 ${targetName} · Натисніть, щоб перейти`;
        return;
      }

      for (let i = 0; i < path.length - 1; i += 1) {
        const fromId = path[i];
        const toId = path[i + 1];
        if (i > 0) {
          svgNode.querySelector(`.tmap-room[data-room-id="${fromId}"]`)?.classList.add('is-route-stop');
        }
        const linkGroup = linkMap.get(`${fromId}|${toId}`);
        if (linkGroup) {
          linkGroup.classList.add('is-route');
          const origPath = linkGroup.querySelector('.tmap-link-path');
          if (origPath && routeLayer) {
            const d = origPath.getAttribute('d');
            if (d) {
              routeLayer.appendChild(svgEl('path', {
                d,
                fill: 'none',
                stroke: 'rgba(255, 246, 224, 0.85)',
                'stroke-width': 13,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
              }));
              routeLayer.appendChild(svgEl('path', {
                class: 'tmap-route-dash',
                d,
                fill: 'none',
                stroke: '#b52a20',
                'stroke-width': 6.5,
                'stroke-dasharray': '14 10',
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
              }));
            }
          }
        }
      }

      // Draw hand-drawn red treasure-map "X" on target room
      const tc = roomCenters.get(targetId);
      const targetRect = svgNode.querySelector(`.tmap-room[data-room-id="${targetId}"] .tmap-room-bg`);
      const targetH = targetRect ? Number(targetRect.getAttribute('height')) : 240;
      const targetW = targetRect ? Number(targetRect.getAttribute('width')) : 320;
      if (tc && routeLayer) {
        const dx = targetW <= 260 ? 0 : 76;
        const dy = targetH <= 170 ? -50 : (targetW <= 260 ? -68 : -54);
        const xg = svgEl('g', { class: 'tmap-dest-x', transform: `translate(${tc.cx + dx}, ${tc.cy + dy})` });
        xg.appendChild(svgEl('circle', {
          cx: 0, cy: 0, r: 22,
          fill: 'rgba(253,246,229,0.9)', stroke: '#b52a20', 'stroke-width': 2.5,
        }));
        xg.appendChild(svgEl('path', {
          d: 'M-10,-10 L10,10 M10,-10 L-10,10',
          stroke: '#b52a20', 'stroke-width': 5, 'stroke-linecap': 'round',
        }));
        routeLayer.appendChild(xg);
      }

      const steps = path.length - 1;
      const stepWord = steps === 1 ? 'перехід' : steps < 5 ? 'переходи' : 'переходів';
      const trail = path.map((id) => ROOMS[id]?.shortUa || id).join(' → ');
      routeBar.textContent = `🧭 Маршрут: ${trail} (${steps} ${stepWord}) · Натисніть, щоб перейти`;
    };

    svgNode.querySelectorAll('.tmap-room[data-room-id]').forEach((roomGroup) => {
      const targetId = roomGroup.getAttribute('data-room-id');
      roomGroup.addEventListener('mouseenter', () => showRouteTo(targetId));
      roomGroup.addEventListener('mouseleave', clearRoute);
      roomGroup.addEventListener('focus', () => showRouteTo(targetId));
      roomGroup.addEventListener('blur', clearRoute);
      roomGroup.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof onSelectRoom === 'function') {
          onSelectRoom(targetId);
        }
      });
      roomGroup.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          if (typeof onSelectRoom === 'function') {
            onSelectRoom(targetId);
          }
        }
      });
    });
  }

  close() {
    if (!this._backdrop || this._closing) return;
    this._closing = true;
    const backdrop = this._backdrop;
    backdrop.classList.remove('is-open');
    backdrop.classList.add('is-closing');
    this.audioEngine?.playSfx('map_close');

    if (this._closeTimer) window.clearTimeout(this._closeTimer);
    this._closeTimer = window.setTimeout(() => {
      this._cleanupDom();
      const cb = this._onCloseCb;
      this._onCloseCb = null;
      cb?.();
    }, 380);
  }

  _cleanupDom() {
    if (this._closeTimer) {
      window.clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
    if (this._backdrop) {
      this._backdrop.remove();
      this._backdrop = null;
    }
    this._closing = false;
  }
}

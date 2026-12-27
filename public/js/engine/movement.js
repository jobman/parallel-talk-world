/**
 * Forever Young — Movement, polygon containment, wall-sliding,
 * seating, doorway detection, and hotspot proximity controller.
 *
 * Uses event.code (KeyW/A/S/D, ArrowUp/Down/Left/Right) so Ukrainian,
 * English, and any other keyboard layout all work seamlessly.
 */

export function pointInPoly(x, y, poly) {
  if (!Array.isArray(poly) || poly.length < 3) return true;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-9) return { x: ax, y: ay, distSq: (px - ax) ** 2 + (py - ay) ** 2 };
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx, y: cy, distSq: dx * dx + dy * dy };
}

export function clampToPoly(x, y, poly) {
  if (!Array.isArray(poly) || poly.length < 3 || pointInPoly(x, y, poly)) {
    return { x, y };
  }
  let best = { x: poly[0].x, y: poly[0].y, distSq: Infinity };
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const cand = closestPointOnSegment(x, y, a.x, a.y, b.x, b.y);
    if (cand.distSq < best.distSq) {
      best = cand;
    }
  }
  return { x: best.x, y: best.y };
}

function pushOutOfObstacles(x, y, obstacles) {
  if (!Array.isArray(obstacles) || obstacles.length === 0) return { x, y };
  let nx = x;
  let ny = y;
  for (const obs of obstacles) {
    if (obs.rect) {
      const r = obs.rect;
      const pad = 12;
      const left = r.x - pad;
      const right = r.x + r.w + pad;
      const top = r.y - pad;
      const bottom = r.y + r.h + pad;
      if (nx > left && nx < right && ny > top && ny < bottom) {
        const dLeft = nx - left;
        const dRight = right - nx;
        const dTop = ny - top;
        const dBottom = bottom - ny;
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dBottom) ny = bottom;
        else if (m === dTop) ny = top;
        else if (m === dLeft) nx = left;
        else nx = right;
      }
      continue;
    }
    const dx = nx - obs.x;
    const dy = ny - obs.y;
    const dist = Math.hypot(dx, dy);
    if (dist < obs.radius) {
      if (dist < 1e-4) {
        nx += obs.radius;
      } else {
        const scale = obs.radius / dist;
        nx = obs.x + dx * scale;
        ny = obs.y + dy * scale;
      }
    }
  }
  return { x: nx, y: ny };
}

const KEY_CODES = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(target.isContentEditable)
  );
}

export class MovementController {
  constructor({ onDoorway, onHotspotChange, onSeatChange, onMove } = {}) {
    this._onDoorway = typeof onDoorway === 'function' ? onDoorway : null;
    this._onHotspotChange = typeof onHotspotChange === 'function' ? onHotspotChange : null;
    this._onSeatChange = typeof onSeatChange === 'function' ? onSeatChange : null;
    this._onMove = typeof onMove === 'function' ? onMove : null;

    this._room = null;
    this._poly = [];
    this._doorways = [];
    this._seats = [];
    this._hotspots = [];
    this._obstacles = [];

    this._x = 500;
    this._y = 320;
    this._vx = 0;
    this._vy = 0;
    this._moving = false;
    this._facing = 'down';
    this._seatedId = null;
    this._clusterId = null;

    this._clickTarget = null;
    this._pendingSeat = null;
    this._nearbyHotspot = null;

    this._inputLocked = false;
    this._doorCooldownMs = 0;
    this._doorLatchId = null;
    this._speed = 295; // world units / second (1600x900 scale)

    this._pressed = new Set();
    this._boundKeyDown = (e) => this._handleKeyDown(e);
    this._boundKeyUp = (e) => this._handleKeyUp(e);
    this._boundBlur = () => this._pressed.clear();

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._boundKeyDown, { passive: false });
      window.addEventListener('keyup', this._boundKeyUp);
      window.addEventListener('blur', this._boundBlur);
    }
  }

  _handleKeyDown(e) {
    if (!KEY_CODES.has(e.code)) return;
    if (this._inputLocked || isEditableTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    this._pressed.add(e.code);
  }

  _handleKeyUp(e) {
    if (KEY_CODES.has(e.code)) {
      this._pressed.delete(e.code);
    }
  }

  setRoom(roomConfig, spawnPoint = null) {
    this._room = roomConfig || null;
    this._poly = roomConfig?.walkablePoly || [];
    this._doorways = roomConfig?.doorways || [];
    this._seats = roomConfig?.seats || [];
    this._hotspots = roomConfig?.hotspots || [];
    this._obstacles = roomConfig?.obstacles || [];

    this._clickTarget = null;
    this._pendingSeat = null;
    this._vx = 0;
    this._vy = 0;
    this._moving = false;
    this._doorCooldownMs = 700;
    this._doorLatchId = null;
    this._pressed.clear();

    const hadSeat = this._seatedId !== null || this._clusterId !== null;
    this._seatedId = null;
    this._clusterId = null;
    if (hadSeat && this._onSeatChange) {
      this._onSeatChange(null);
    }

    const rawSpawn = spawnPoint || roomConfig?.spawn || { x: 500, y: 320 };
    let safe = clampToPoly(rawSpawn.x, rawSpawn.y, this._poly);
    safe = pushOutOfObstacles(safe.x, safe.y, this._obstacles);
    safe = clampToPoly(safe.x, safe.y, this._poly);
    this._x = safe.x;
    this._y = safe.y;
    this._facing = 'down';

    // If spawn happens to overlap a doorway or its doormat, latch it so leaving requires exiting first
    for (const door of this._doorways) {
      const m = door.doormatRect;
      const inMat =
        m &&
        this._x >= m.x - 16 &&
        this._x <= m.x + m.w + 16 &&
        this._y >= m.y - 16 &&
        this._y <= m.y + m.h + 16;
      if (inMat || Math.hypot(this._x - door.x, this._y - door.y) <= (door.radius ?? 64) + 18) {
        this._doorLatchId = door.id;
        break;
      }
    }

    this._updateNearbyHotspot(true);
    if (this._onMove) {
      this._onMove(this.getState());
    }
  }

  setPosition(x, y, facing) {
    let safe = clampToPoly(x, y, this._poly);
    safe = pushOutOfObstacles(safe.x, safe.y, this._obstacles);
    safe = clampToPoly(safe.x, safe.y, this._poly);
    this._x = safe.x;
    this._y = safe.y;
    if (facing) this._facing = facing;
    this._clickTarget = null;
    this._pendingSeat = null;
    this._updateNearbyHotspot(false);
  }

  setClickTarget(x, y) {
    if (x == null || y == null) {
      this._clickTarget = null;
      this._pendingSeat = null;
      return;
    }
    if (this._inputLocked) return;
    let safe = clampToPoly(x, y, this._poly);
    safe = pushOutOfObstacles(safe.x, safe.y, this._obstacles);
    safe = clampToPoly(safe.x, safe.y, this._poly);
    this._clickTarget = { x: safe.x, y: safe.y };
    this._pendingSeat = null;
    if (this._seatedId !== null) {
      this.clearSeat();
    }
  }

  walkToSeat(seat) {
    if (!seat || this._inputLocked) return;
    const safe = clampToPoly(seat.x, seat.y, this._poly);
    this._pendingSeat = { ...seat, x: safe.x, y: safe.y };
    this._clickTarget = { x: safe.x, y: safe.y };
    if (this._seatedId && this._seatedId !== seat.id) {
      this.clearSeat();
    }
  }

  clearSeat() {
    if (this._seatedId === null && this._clusterId === null) return;
    this._seatedId = null;
    this._clusterId = null;
    this._pendingSeat = null;
    if (this._onSeatChange) {
      this._onSeatChange(null);
    }
  }

  setInputLocked(locked) {
    this._inputLocked = Boolean(locked);
    if (this._inputLocked) {
      this._pressed.clear();
      this._vx = 0;
      this._vy = 0;
      this._moving = false;
    }
  }

  _updateFacing(dx, dy) {
    if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      this._facing = dx > 0 ? 'right' : 'left';
    } else {
      this._facing = dy > 0 ? 'down' : 'up';
    }
  }

  _updateNearbyHotspot(forceNotify) {
    let best = null;
    let bestDist = Infinity;
    for (const hs of this._hotspots) {
      const dist = Math.hypot(this._x - hs.x, this._y - hs.y);
      const r = hs.radius ?? 90;
      if (dist <= r && dist < bestDist) {
        best = hs;
        bestDist = dist;
      }
    }
    const prevId = this._nearbyHotspot ? this._nearbyHotspot.id : null;
    const nextId = best ? best.id : null;
    this._nearbyHotspot = best;
    if ((forceNotify || prevId !== nextId) && this._onHotspotChange) {
      this._onHotspotChange(best);
    }
  }

  step(dtSec, otherParticipants = [], localId = '') {
    const dt = Math.min(Math.max(dtSec || 0, 0), 0.08);
    if (this._doorCooldownMs > 0) {
      this._doorCooldownMs = Math.max(0, this._doorCooldownMs - dt * 1000);
    }

    const prevX = this._x;
    const prevY = this._y;
    let moveX = 0;
    let moveY = 0;

    if (!this._inputLocked) {
      if (this._pressed.has('KeyA') || this._pressed.has('ArrowLeft')) moveX -= 1;
      if (this._pressed.has('KeyD') || this._pressed.has('ArrowRight')) moveX += 1;
      if (this._pressed.has('KeyW') || this._pressed.has('ArrowUp')) moveY -= 1;
      if (this._pressed.has('KeyS') || this._pressed.has('ArrowDown')) moveY += 1;

      if (moveX !== 0 || moveY !== 0) {
        // Manual keyboard overrides click-to-move and stands up from seat
        this._clickTarget = null;
        this._pendingSeat = null;
        if (this._seatedId !== null) {
          this.clearSeat();
        }
        const mag = Math.hypot(moveX, moveY);
        moveX = (moveX / mag) * this._speed;
        moveY = (moveY / mag) * this._speed;
      } else if (this._clickTarget) {
        const dx = this._clickTarget.x - this._x;
        const dy = this._clickTarget.y - this._y;
        const dist = Math.hypot(dx, dy);
        const stepDist = this._speed * dt;
        if (dist <= Math.max(5, stepDist)) {
          this._x = this._clickTarget.x;
          this._y = this._clickTarget.y;
          const arrivedSeat = this._pendingSeat;
          this._clickTarget = null;
          this._pendingSeat = null;
          if (arrivedSeat) {
            this._seatedId = arrivedSeat.id;
            this._clusterId = arrivedSeat.clusterId || null;
            this._facing = arrivedSeat.facing || this._facing;
            if (this._onSeatChange) {
              this._onSeatChange(arrivedSeat);
            }
          }
        } else {
          moveX = (dx / dist) * this._speed;
          moveY = (dy / dist) * this._speed;
        }
      }
    }

    if (moveX !== 0 || moveY !== 0) {
      const targetX = this._x + moveX * dt;
      const targetY = this._y + moveY * dt;
      let nx = targetX;
      let ny = targetY;

      if (this._poly.length >= 3 && !pointInPoly(nx, ny, this._poly)) {
        // Smooth wall-sliding: try sliding along X, then Y, else project onto polygon boundary
        if (pointInPoly(targetX, this._y, this._poly)) {
          nx = targetX;
          ny = this._y;
        } else if (pointInPoly(this._x, targetY, this._poly)) {
          nx = this._x;
          ny = targetY;
        } else {
          const clamped = clampToPoly(targetX, targetY, this._poly);
          nx = clamped.x;
          ny = clamped.y;
        }
      }

      const pushed = pushOutOfObstacles(nx, ny, this._obstacles);
      const finalPt = clampToPoly(pushed.x, pushed.y, this._poly);
      this._x = finalPt.x;
      this._y = finalPt.y;
      this._updateFacing(moveX, moveY);
    }

    // Gentle avatar separation when standing (desk/sofa mates stay seated peacefully)
    if (this._seatedId === null && Array.isArray(otherParticipants) && otherParticipants.length > 0) {
      const minSep = 54;
      let sepX = 0;
      let sepY = 0;
      for (const peer of otherParticipants) {
        if (!peer || !Number.isFinite(peer.x) || !Number.isFinite(peer.y)) continue;
        const dx = this._x - peer.x;
        const dy = this._y - peer.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.5 && localId) {
          sepX += localId < peer.id ? -2 : 2;
        } else if (dist > 0.5 && dist < minSep) {
          const push = ((minSep - dist) / minSep) * 62 * dt;
          sepX += (dx / dist) * push;
          sepY += (dy / dist) * push;
        }
      }
      if (sepX !== 0 || sepY !== 0) {
        let sx = this._x + sepX;
        let sy = this._y + sepY;
        const pushed = pushOutOfObstacles(sx, sy, this._obstacles);
        const clamped = clampToPoly(pushed.x, pushed.y, this._poly);
        this._x = clamped.x;
        this._y = clamped.y;
      }
    }

    const wasMoving = this._moving;
    this._vx = dt > 1e-4 ? (this._x - prevX) / dt : 0;
    this._vy = dt > 1e-4 ? (this._y - prevY) / dt : 0;
    this._moving = Math.hypot(this._vx, this._vy) > 6;

    // Release doorway latch once player moves outside its radius & doormat
    if (this._doorLatchId) {
      const latched = this._doorways.find((d) => d.id === this._doorLatchId);
      const inMat =
        latched?.doormatRect &&
        this._x >= latched.doormatRect.x - 16 &&
        this._x <= latched.doormatRect.x + latched.doormatRect.w + 16 &&
        this._y >= latched.doormatRect.y - 16 &&
        this._y <= latched.doormatRect.y + latched.doormatRect.h + 16;
      if (!latched || (!inMat && Math.hypot(this._x - latched.x, this._y - latched.y) > (latched.radius ?? 64) + 18)) {
        this._doorLatchId = null;
      }
    }

    // Doorway trigger check (skip while seated or locked)
    if (this._doorCooldownMs <= 0 && !this._inputLocked && this._seatedId === null) {
      for (const door of this._doorways) {
        if (door.id === this._doorLatchId) continue;
        const m = door.doormatRect;
        const onMat =
          m &&
          this._x >= m.x &&
          this._x <= m.x + m.w &&
          this._y >= m.y &&
          this._y <= m.y + m.h;
        const dist = Math.hypot(this._x - door.x, this._y - door.y);
        if (onMat || dist <= (door.radius ?? 64)) {
          this._doorCooldownMs = 700;
          this._doorLatchId = door.id;
          this._clickTarget = null;
          this._pendingSeat = null;
          if (this._onDoorway) {
            this._onDoorway(door);
          }
          break;
        }
      }
    }

    this._updateNearbyHotspot(false);

    const state = this.getState();
    if ((this._moving || wasMoving) && this._onMove) {
      this._onMove(state);
    }
    return state;
  }

  getState() {
    return {
      x: this._x,
      y: this._y,
      vx: this._vx,
      vy: this._vy,
      moving: this._moving,
      facing: this._facing,
      seatedId: this._seatedId,
      clusterId: this._clusterId,
    };
  }

  getNearbyHotspot() {
    return this._nearbyHotspot;
  }

  getNearestSeat(x, y, maxDist = 42) {
    let best = null;
    let bestDist = maxDist;
    for (const seat of this._seats) {
      const d = Math.hypot(x - seat.x, y - seat.y);
      if (d <= bestDist) {
        best = seat;
        bestDist = d;
      }
    }
    return best;
  }

  getClickTarget() {
    return this._clickTarget ? { ...this._clickTarget } : null;
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._boundKeyDown);
      window.removeEventListener('keyup', this._boundKeyUp);
      window.removeEventListener('blur', this._boundBlur);
    }
    this._pressed.clear();
  }
}

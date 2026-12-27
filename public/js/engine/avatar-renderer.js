/**
 * Forever Young — Option B colored-pencil & watercolor AvatarLayer renderer.
 * Renders avatars (white blobs & registered classmates with circular head slots),
 * speaking halos, class-meme lapel stickers, local hearing-reach ring,
 * floating emoji bursts, interactive doorway arrows, hotspot pins, and click ripples.
 */

import {
  WORLD_W,
  WORLD_H,
  ROOMS,
  UNIFORMS,
  MEME_BADGES,
  PORTRAIT_HEADS,
} from '../config/rooms.js';

const STYLE_ID = 'fy-avatar-layer-styles';

const UNIFORM_MAP = new Map(UNIFORMS.map((u) => [u.id, u]));
const MEME_MAP = new Map(MEME_BADGES.map((m) => [m.id, m]));
const PORTRAIT_MAP = new Map(PORTRAIT_HEADS.map((p) => [p.id, p]));

const HOTSPOT_ICON_MAP = {
  registration: '📋',
  principal_speech: '🎤',
  video_screen: '🎬',
  ping: '🏓',
  photo_frame: '🖼️',
  qte_barre: '🩰',
  music_info: '🎵',
  book_gallery: '📚',
  cheers: '🥂',
};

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

function pctX(x) {
  return `${((x / WORLD_W) * 100).toFixed(3)}%`;
}

function pctY(y) {
  return `${((y / WORLD_H) * 100).toFixed(3)}%`;
}

function injectStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .fy-overlay-root {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      user-select: none;
      font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif;
    }
    .fy-ring-layer,
    .fy-marker-layer,
    .fy-avatar-layer,
    .fy-fx-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .fy-ring-layer { z-index: 2; }
    .fy-marker-layer { z-index: 4; }
    .fy-avatar-layer { z-index: 10; }
    .fy-fx-layer { z-index: 2000; }

    .fy-hearing-ring {
      position: absolute;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      border: 2.5px dashed rgba(164, 78, 46, 0.88);
      background: radial-gradient(ellipse at center, rgba(247, 206, 128, 0.14) 0%, rgba(247, 206, 128, 0.06) 62%, rgba(247, 206, 128, 0) 100%);
      box-shadow:
        0 0 0 2px rgba(255, 250, 238, 0.58),
        inset 0 0 18px rgba(186, 108, 62, 0.14);
      pointer-events: none;
      transition: left 0.08s linear, top 0.08s linear, width 0.18s ease, height 0.18s ease;
    }

    .fy-avatar {
      position: absolute;
      width: 6%;
      min-width: 64px;
      max-width: 112px;
      transform: translate(-50%, -88%);
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
      will-change: left, top;
      transition: transform 0.16s ease;
    }
    .fy-avatar.is-remote {
      pointer-events: auto;
      cursor: pointer;
    }
    .fy-avatar.is-remote:hover .fy-avatar-figure {
      transform: translateY(-2px) scale(1.04);
    }

    .fy-avatar-figure {
      position: relative;
      width: 100%;
      aspect-ratio: 64 / 88;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      transition: transform 0.16s ease;
    }
    .fy-avatar.is-facing-left .fy-uniform-svg,
    .fy-avatar.is-facing-left .fy-blob-svg {
      transform: scaleX(-1);
    }
    .fy-avatar.is-seated .fy-avatar-figure {
      transform: translateY(8%);
    }

    .fy-shadow {
      position: absolute;
      bottom: 4%;
      left: 50%;
      width: 68%;
      height: 12%;
      transform: translateX(-50%);
      border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(78, 52, 34, 0.34) 0%, rgba(78, 52, 34, 0) 74%);
      z-index: 0;
    }

    /* Unregistered cream-white watercolor blob */
    .fy-blob-svg {
      width: 84%;
      height: auto;
      position: relative;
      z-index: 1;
      filter: drop-shadow(0 2px 3px rgba(84, 60, 40, 0.18));
      animation: fy-blob-float 2.6s ease-in-out infinite;
    }
    .fy-avatar.is-moving .fy-blob-svg {
      animation: fy-blob-hop 0.42s ease-in-out infinite;
    }
    .fy-blob-q {
      position: absolute;
      top: -12%;
      left: 50%;
      transform: translateX(-50%);
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(255, 250, 238, 0.94);
      border: 1.5px solid #6b503e;
      color: #6b503e;
      font-size: 11px;
      font-weight: 800;
      line-height: 1.3;
      box-shadow: 0 2px 6px rgba(68, 45, 28, 0.15);
      animation: fy-blob-float 2.2s ease-in-out infinite reverse;
    }

    /* Registered classmate */
    .fy-head-wrap {
      position: absolute;
      top: 8%;
      left: 50%;
      width: 68%;
      aspect-ratio: 1 / 1;
      transform: translateX(-50%);
      z-index: 3;
      border-radius: 50%;
    }
    .fy-avatar.is-moving .fy-head-wrap {
      animation: fy-walk-bob 0.36s ease-in-out infinite;
    }
    .fy-avatar.is-seated .fy-head-wrap {
      top: 16%;
    }
    .fy-head-slot {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      overflow: hidden;
      background: #f9efe0;
      border: 2.5px solid #5c4232;
      box-shadow:
        inset 0 0 0 1.5px rgba(255, 250, 240, 0.92),
        0 3px 8px rgba(68, 45, 28, 0.24);
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .fy-head-slot svg,
    .fy-head-slot img,
    .fy-head-slot video {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }
    .fy-head-slot video {
      transform: scaleX(-1);
    }

    .fy-avatar.is-speaking .fy-head-wrap::before {
      content: "";
      position: absolute;
      inset: -6px;
      border-radius: 50%;
      border: 2.5px solid rgba(72, 169, 114, 0.85);
      box-shadow:
        0 0 0 4px rgba(240, 198, 92, 0.38),
        0 0 16px rgba(72, 169, 114, 0.45);
      animation: fy-speak-pulse 1.1s ease-in-out infinite;
      pointer-events: none;
    }

    .fy-uniform-svg {
      position: relative;
      width: 122%;
      height: auto;
      z-index: 2;
      margin-bottom: 1%;
      overflow: visible;
      filter: drop-shadow(0 2px 3px rgba(78, 52, 34, 0.16));
      transform-origin: 50% 85%;
    }
    .fy-girl-hair-overlay {
      position: absolute;
      inset: -26% -22% -16% -22%;
      pointer-events: none;
      z-index: 4;
      overflow: visible;
    }
    .fy-girl-hair-overlay svg {
      width: 100%;
      height: 100%;
      display: block;
      overflow: visible;
    }
    .fy-avatar.is-moving .fy-arm-left {
      animation: fy-arm-swing-l 0.38s ease-in-out infinite alternate;
      transform-origin: 18px 16px;
    }
    .fy-avatar.is-moving .fy-arm-right {
      animation: fy-arm-swing-r 0.38s ease-in-out infinite alternate;
      transform-origin: 46px 16px;
    }
    .fy-avatar.is-moving .fy-leg-left {
      animation: fy-leg-step-l 0.38s ease-in-out infinite alternate;
      transform-origin: 25px 40px;
    }
    .fy-avatar.is-moving .fy-leg-right {
      animation: fy-leg-step-r 0.38s ease-in-out infinite alternate;
      transform-origin: 39px 40px;
    }
    .fy-avatar.is-seated .fy-legs-group {
      transform: translateY(-6px) scaleY(0.62);
      transform-origin: 32px 42px;
    }

    /* 3rd-person map-reading pose + miniature unrolled parchment prop */
    .fy-held-map {
      position: absolute;
      left: 50%;
      bottom: 24%;
      width: 92%;
      transform: translateX(-50%) scaleX(0.15) scaleY(0.75);
      transform-origin: center center;
      opacity: 0;
      pointer-events: none;
      z-index: 6;
      filter: drop-shadow(0 3px 5px rgba(59, 38, 22, 0.34));
      transition: opacity 0.2s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .fy-held-map svg {
      display: block;
      width: 100%;
      height: auto;
    }
    .fy-avatar.is-reading-map .fy-held-map {
      opacity: 1;
      transform: translateX(-50%) scaleX(1) scaleY(1);
    }
    .fy-avatar.is-reading-map .fy-arm-left {
      transform: rotate(-34deg) translate(3px, -2px);
      transform-origin: 18px 16px;
      transition: transform 0.26s ease;
    }
    .fy-avatar.is-reading-map .fy-arm-right {
      transform: rotate(34deg) translate(-3px, -2px);
      transform-origin: 46px 16px;
      transition: transform 0.26s ease;
    }
    .fy-avatar.is-reading-map .fy-head-wrap {
      transform: translateX(-50%) translateY(4%) rotate(-3deg);
      transition: transform 0.26s ease;
    }
    .fy-avatar.is-reading-map .fy-avatar-figure {
      z-index: 8;
    }

    /* Live Choreography dance moves (128 BPM = 0.468s/beat) */
    .fy-avatar.is-dancing .fy-avatar-figure {
      animation: fy-dance-bounce 0.468s ease-in-out infinite;
    }
    .fy-avatar.is-dancing .fy-arm-left {
      animation: fy-dance-arm-l 0.468s ease-in-out infinite alternate;
      transform-origin: 18px 16px;
    }
    .fy-avatar.is-dancing .fy-arm-right {
      animation: fy-dance-arm-r 0.468s ease-in-out infinite alternate;
      transform-origin: 46px 16px;
    }
    .fy-avatar.is-dancing .fy-leg-left {
      animation: fy-dance-leg-l 0.468s ease-in-out infinite alternate;
      transform-origin: 25px 40px;
    }
    .fy-avatar.is-dancing .fy-leg-right {
      animation: fy-dance-leg-r 0.468s ease-in-out infinite alternate;
      transform-origin: 39px 40px;
    }
    .fy-avatar.is-dancing.dance-left .fy-avatar-figure {
      animation: fy-dance-sway-left 0.36s ease-out;
    }
    .fy-avatar.is-dancing.dance-right .fy-avatar-figure {
      animation: fy-dance-sway-right 0.36s ease-out;
    }
    .fy-avatar.is-dancing.dance-up .fy-avatar-figure {
      animation: fy-dance-up 0.34s ease-out;
    }
    .fy-avatar.is-dancing.dance-up .fy-arm-left {
      transform: rotate(-115deg);
    }
    .fy-avatar.is-dancing.dance-up .fy-arm-right {
      transform: rotate(115deg);
    }
    .fy-avatar.is-dancing.dance-down .fy-avatar-figure {
      animation: fy-dance-dip 0.34s ease-out;
    }
    .fy-avatar.is-dancing.dance-jump .fy-avatar-figure {
      animation: fy-dance-hop 0.38s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .fy-dance-note {
      position: absolute;
      transform: translate(-50%, -50%);
      font-size: 18px;
      font-weight: 800;
      color: #b6684b;
      text-shadow: 0 1px 0 rgba(255, 250, 238, 0.95), 0 2px 5px rgba(72, 46, 28, 0.28);
      pointer-events: none;
      animation: fy-note-float 1.1s ease-out forwards;
    }

    .fy-meme-badge {
      position: absolute;
      right: -2%;
      bottom: 29%;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #fff9ed;
      border: 1.5px solid #6b4e3c;
      box-shadow: 0 2px 5px rgba(72, 46, 28, 0.22);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      line-height: 1;
      z-index: 4;
    }
    .fy-mute-badge {
      position: absolute;
      left: -4%;
      top: 0%;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #fdf0ec;
      border: 1.5px solid #a94c42;
      color: #a94c42;
      box-shadow: 0 2px 5px rgba(72, 46, 28, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      z-index: 5;
    }

    .fy-name-pill {
      margin-top: 2px;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255, 250, 239, 0.94);
      border: 1.5px solid rgba(98, 71, 52, 0.72);
      box-shadow: 0 2px 7px rgba(68, 45, 28, 0.16);
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.1;
      white-space: nowrap;
      max-width: 175px;
      overflow: hidden;
      z-index: 5;
    }
    .fy-avatar.is-local .fy-name-pill {
      background: rgba(255, 246, 222, 0.97);
      border-color: #b47838;
    }
    .fy-avatar.is-audible .fy-name-pill {
      box-shadow: 0 0 0 2px rgba(93, 174, 122, 0.35), 0 2px 7px rgba(68, 45, 28, 0.16);
    }
    .fy-name-main {
      font-size: 13px;
      font-weight: 700;
      color: #3f2b1f;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 156px;
    }
    .fy-name-city {
      font-size: 10.5px;
      font-weight: 600;
      color: #7d624f;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 156px;
    }

    /* Compact circular hotspot medallions + tiny doorway chips */
    .fy-pin-btn {
      position: absolute;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      font-family: inherit;
      font-weight: 700;
      line-height: 1.1;
      white-space: nowrap;
      transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
    }
    .fy-pin-hotspot {
      width: 28px;
      height: 28px;
      padding: 0;
      border-radius: 50%;
      background: rgba(255, 250, 236, 0.92);
      border: 1.8px solid #c99238;
      color: #463022;
      box-shadow: 0 2px 7px rgba(72, 48, 30, 0.22);
    }
    .fy-pin-hotspot:hover,
    .fy-pin-hotspot.is-nearby {
      transform: translate(-50%, -54%) scale(1.12);
      background: #fff8e2;
      z-index: 40;
      box-shadow: 0 0 0 3px rgba(242, 194, 88, 0.38), 0 4px 12px rgba(72, 48, 30, 0.26);
    }
    .fy-pin-hotspot.is-checked {
      background: rgba(235, 246, 234, 0.92);
      border-color: #4f8558;
    }
    .fy-pin-hotspot.is-checked:hover,
    .fy-pin-hotspot.is-checked.is-nearby {
      box-shadow: 0 0 0 3px rgba(79, 133, 88, 0.32), 0 4px 12px rgba(48, 72, 52, 0.24);
    }
    .fy-pin-state-dot {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      font-weight: 900;
      line-height: 1;
      border: 1.3px solid #fffbf2;
      box-shadow: 0 1px 3px rgba(59, 48, 38, 0.25);
    }
    .fy-pin-hotspot.is-unchecked .fy-pin-state-dot {
      background: #d98c2b;
      color: #fffbf2;
      animation: fy-dot-pulse 1.9s ease-in-out infinite;
    }
    .fy-pin-hotspot.is-checked .fy-pin-state-dot {
      background: #4f8558;
      color: #fffbf2;
    }
    .fy-pin-tooltip {
      position: absolute;
      bottom: calc(100% + 6px);
      left: 50%;
      transform: translateX(-50%);
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(59, 48, 38, 0.92);
      color: #fffbf2;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.14s ease;
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2);
    }
    .fy-pin-hotspot:hover .fy-pin-tooltip,
    .fy-pin-hotspot.is-nearby .fy-pin-tooltip {
      opacity: 1;
    }
    /* Painted background object & door hit-zones (no floating icon clutter!) */
    .fy-zone-door {
      position: absolute;
      pointer-events: auto;
      cursor: pointer;
      border: 2px solid transparent;
      border-radius: 10px;
      background: transparent;
      padding: 0;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transition: background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .fy-zone-door:hover,
    .fy-zone-door.is-tablet-hovered {
      background: rgba(255, 232, 168, 0.16);
      border-color: rgba(217, 155, 68, 0.85);
      box-shadow: 0 0 18px rgba(242, 194, 88, 0.42), inset 0 0 16px rgba(255, 232, 168, 0.24);
      z-index: 35;
    }
    .fy-zone-door.is-locked:hover,
    .fy-zone-door.is-locked.is-tablet-hovered {
      border-color: rgba(160, 100, 88, 0.85);
      background: rgba(160, 100, 88, 0.12);
    }
    /* Dynamic hovering wooden room-name tablets (editable text/font in rooms.js) */
    .fy-zone-door-label,
    .fy-door-label,
    .fy-wooden-tablet {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      padding: 2.5px 10px;
      border-radius: 4px;
      background:
        repeating-linear-gradient(
          92deg,
          rgba(125, 84, 50, 0.065) 0px,
          rgba(125, 84, 50, 0.065) 2px,
          transparent 2px,
          transparent 8px
        ),
        linear-gradient(180deg, #f0d8b2 0%, #dfbe93 52%, #cda26f 100%);
      border: 1.5px solid #6e4728;
      color: #3a2315;
      font-family: Georgia, 'Times New Roman', 'Palatino Linotype', serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.015em;
      line-height: 1.15;
      white-space: nowrap;
      text-shadow: 0 1px 0 rgba(255, 246, 228, 0.65);
      box-shadow:
        inset 0 1px 0 rgba(255, 246, 228, 0.78),
        inset 0 -1px 0 rgba(109, 72, 42, 0.35),
        0 2px 5px rgba(42, 24, 10, 0.36);
      pointer-events: none;
      opacity: 0.97;
      transition: transform 0.16s ease, opacity 0.16s ease, box-shadow 0.16s ease, filter 0.16s ease;
    }
    .fy-zone-door-label::before,
    .fy-zone-door-label::after,
    .fy-door-label::before,
    .fy-door-label::after,
    .fy-wooden-tablet::before,
    .fy-wooden-tablet::after {
      content: '';
      position: absolute;
      top: 50%;
      width: 2.6px;
      height: 2.6px;
      border-radius: 50%;
      transform: translateY(-50%);
      background: radial-gradient(circle at 35% 35%, #f5dfb0, #6d4c30);
      box-shadow: 0 0.5px 1px rgba(42, 24, 10, 0.55);
    }
    .fy-zone-door-label::before,
    .fy-door-label::before,
    .fy-wooden-tablet::before { left: 3.5px; }
    .fy-zone-door-label::after,
    .fy-door-label::after,
    .fy-wooden-tablet::after { right: 3.5px; }
    .fy-zone-door-label {
      margin-bottom: 4px;
    }
    .fy-wooden-tablet {
      position: absolute;
      transform-origin: center center;
      transform:
        translate(-50%, -50%)
        perspective(360px)
        rotateX(var(--t-rx, 0deg))
        rotateY(var(--t-ry, 0deg))
        rotate(var(--t-rz, 0deg))
        skewX(var(--t-sx, 0deg))
        skewY(var(--t-sy, 0deg))
        scale(var(--t-scale, 1));
      pointer-events: auto;
      cursor: pointer;
      z-index: 36;
      padding: 3px 11px;
      font-size: 11px;
      backface-visibility: hidden;
    }
    .fy-zone-door:hover .fy-zone-door-label,
    .fy-wooden-tablet:hover,
    .fy-wooden-tablet.is-door-hovered {
      opacity: 1;
      filter: brightness(1.06);
      box-shadow:
        inset 0 1px 0 rgba(255, 249, 236, 0.9),
        inset 0 -1px 0 rgba(109, 72, 42, 0.35),
        0 0 10px rgba(242, 194, 88, 0.65),
        0 4px 10px rgba(42, 24, 10, 0.38);
    }
    .fy-zone-door:hover .fy-zone-door-label {
      transform: translateY(-2px) scale(1.05);
    }
    .fy-wooden-tablet:hover,
    .fy-wooden-tablet.is-door-hovered {
      transform:
        translate(-50%, -50%)
        perspective(360px)
        rotateX(var(--t-rx, 0deg))
        rotateY(var(--t-ry, 0deg))
        rotate(var(--t-rz, 0deg))
        skewX(var(--t-sx, 0deg))
        skewY(var(--t-sy, 0deg))
        scale(calc(var(--t-scale, 1) * 1.07));
      z-index: 46;
    }
    .fy-zone-door.is-outdoor .fy-zone-door-label,
    .fy-wooden-tablet.is-outdoor {
      background:
        repeating-linear-gradient(
          92deg,
          rgba(70, 96, 60, 0.07) 0px,
          rgba(70, 96, 60, 0.07) 2px,
          transparent 2px,
          transparent 9px
        ),
        linear-gradient(180deg, #e7e3c4 0%, #d4d3ac 55%, #b9bc8f 100%);
      border-color: #556e48;
      color: #293c28;
    }
    .fy-zone-door.is-locked .fy-zone-door-label,
    .fy-wooden-tablet.is-locked {
      background: linear-gradient(180deg, #e2d8cc 0%, #cbbca8 100%);
      border-color: #846f5c;
      color: #5b493c;
      opacity: 0.88;
    }
    .fy-zone-object {
      position: absolute;
      pointer-events: auto;
      cursor: pointer;
      border: 2px solid transparent;
      border-radius: 10px;
      background: transparent;
      padding: 0;
      transition: background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .fy-zone-object:hover,
    .fy-zone-object.is-nearby {
      background: rgba(255, 232, 168, 0.14);
      border-color: rgba(201, 146, 56, 0.88);
      box-shadow: 0 0 18px rgba(242, 194, 88, 0.42), inset 0 0 14px rgba(255, 232, 168, 0.2);
      z-index: 38;
    }
    .fy-zone-object.is-checked:hover,
    .fy-zone-object.is-checked.is-nearby {
      border-color: rgba(79, 133, 88, 0.82);
      background: rgba(200, 235, 200, 0.14);
      box-shadow: 0 0 16px rgba(79, 133, 88, 0.35);
    }
    .fy-zone-object .fy-pin-state-dot {
      top: 4px;
      right: 4px;
      width: 16px;
      height: 16px;
      font-size: 9.5px;
    }
    .fy-zone-object.is-unchecked .fy-pin-state-dot {
      background: #d98c2b;
      color: #fffbf2;
      animation: fy-dot-pulse 1.9s ease-in-out infinite;
    }
    .fy-zone-object.is-checked .fy-pin-state-dot {
      background: #4f8558;
      color: #fffbf2;
    }
    .fy-zone-object .fy-pin-tooltip {
      bottom: calc(100% + 5px);
      left: 50%;
      transform: translateX(-50%);
    }
    .fy-zone-object:hover .fy-pin-tooltip,
    .fy-zone-object.is-nearby .fy-pin-tooltip {
      opacity: 1;
    }
    .fy-pin-door {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      gap: 2px;
      padding: 0;
      border: 0;
      background: transparent;
      box-shadow: none;
      transform: translate(-50%, -78%);
    }
    .fy-pin-door:hover {
      transform: translate(-50%, -83%) scale(1.06);
      z-index: 45;
    }
    .fy-door-svg-wrap {
      width: 30px;
      height: 38px;
      display: block;
      filter: drop-shadow(0 3px 5px rgba(59, 40, 24, 0.28));
      transition: filter 0.14s ease;
    }
    .fy-pin-door:hover .fy-door-svg-wrap {
      filter: drop-shadow(0 0 6px rgba(242, 194, 88, 0.72)) drop-shadow(0 4px 8px rgba(59, 40, 24, 0.34));
    }
    .fy-door-svg-wrap svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    .fy-door-label {
      padding: 1.5px 6px;
      border-radius: 999px;
      background: rgba(255, 250, 238, 0.94);
      border: 1.4px solid rgba(92, 64, 44, 0.72);
      color: #3f2b1f;
      font-size: 9.5px;
      font-weight: 800;
      line-height: 1.2;
      white-space: nowrap;
      box-shadow: 0 2px 5px rgba(59, 40, 24, 0.18);
    }
    .fy-pin-door.is-outdoor .fy-door-label {
      background: rgba(242, 249, 239, 0.94);
      border-color: rgba(74, 114, 72, 0.78);
      color: #2f4b32;
    }
    .fy-pin-door.is-locked {
      opacity: 0.78;
    }
    .fy-pin-door.is-locked .fy-door-label {
      background: rgba(244, 236, 230, 0.94);
      border-color: #8f7264;
      color: #6f5448;
    }
    .fy-pin-icon {
      font-size: 13px;
      line-height: 1;
    }
    @keyframes fy-dot-pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.24); opacity: 0.75; }
    }

    /* Click-to-move watercolor ripple */
    .fy-ripple {
      position: absolute;
      width: 28px;
      height: 18px;
      border-radius: 50%;
      border: 2px solid rgba(176, 120, 56, 0.78);
      background: rgba(248, 219, 152, 0.22);
      transform: translate(-50%, -50%) scale(0.35);
      animation: fy-ripple-out 0.65s ease-out forwards;
      pointer-events: none;
    }

    /* Floating emoji burst */
    .fy-emoji-burst {
      position: absolute;
      transform: translate(-50%, -50%);
      font-size: 26px;
      line-height: 1;
      pointer-events: none;
      filter: drop-shadow(0 2px 4px rgba(68, 45, 28, 0.28));
      animation: fy-emoji-float 1.8s cubic-bezier(0.22, 0.85, 0.36, 1) forwards;
    }

    @keyframes fy-blob-float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
    @keyframes fy-blob-hop {
      0%, 100% { transform: translateY(0) scaleY(1); }
      50% { transform: translateY(-6px) scaleY(1.04); }
    }
    @keyframes fy-walk-bob {
      0%, 100% { transform: translateX(-50%) translateY(0); }
      50% { transform: translateX(-50%) translateY(-2.5px); }
    }
    @keyframes fy-arm-swing-l {
      from { transform: rotate(-14deg); }
      to { transform: rotate(12deg); }
    }
    @keyframes fy-arm-swing-r {
      from { transform: rotate(14deg); }
      to { transform: rotate(-12deg); }
    }
    @keyframes fy-leg-step-l {
      from { transform: rotate(-10deg); }
      to { transform: rotate(10deg); }
    }
    @keyframes fy-leg-step-r {
      from { transform: rotate(10deg); }
      to { transform: rotate(-10deg); }
    }
    @keyframes fy-speak-pulse {
      0%, 100% { transform: scale(1); opacity: 0.92; }
      50% { transform: scale(1.08); opacity: 0.55; }
    }
    @keyframes fy-sparkle-bob {
      0%, 100% { transform: translate(-50%, -50%); }
      50% { transform: translate(-50%, -55%); }
    }
    @keyframes fy-pin-halo {
      0% { opacity: 0.7; transform: scale(0.95); }
      100% { opacity: 0; transform: scale(1.22); }
    }
    @keyframes fy-ripple-out {
      0% { opacity: 0.95; transform: translate(-50%, -50%) scale(0.35); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(1.9); }
    }
    @keyframes fy-emoji-float {
      0% { opacity: 0; transform: translate(-50%, 0) scale(0.55); }
      18% { opacity: 1; transform: translate(-50%, -18px) scale(1.18); }
      75% { opacity: 1; transform: translate(-50%, -62px) scale(1.02); }
      100% { opacity: 0; transform: translate(-50%, -88px) scale(0.9); }
    }
    @keyframes fy-dance-bounce {
      0%, 100% { transform: translateY(0) rotate(-3deg); }
      50% { transform: translateY(-7px) rotate(3deg); }
    }
    @keyframes fy-dance-arm-l {
      from { transform: rotate(-28deg); }
      to { transform: rotate(-92deg); }
    }
    @keyframes fy-dance-arm-r {
      from { transform: rotate(92deg); }
      to { transform: rotate(28deg); }
    }
    @keyframes fy-dance-leg-l {
      from { transform: rotate(-14deg); }
      to { transform: rotate(12deg); }
    }
    @keyframes fy-dance-leg-r {
      from { transform: rotate(14deg); }
      to { transform: rotate(-12deg); }
    }
    @keyframes fy-dance-sway-left {
      0% { transform: translateX(0) rotate(0); }
      40% { transform: translateX(-8px) translateY(-4px) rotate(-11deg); }
      100% { transform: translateX(0) rotate(0); }
    }
    @keyframes fy-dance-sway-right {
      0% { transform: translateX(0) rotate(0); }
      40% { transform: translateX(8px) translateY(-4px) rotate(11deg); }
      100% { transform: translateX(0) rotate(0); }
    }
    @keyframes fy-dance-up {
      0% { transform: translateY(0) scaleY(1); }
      35% { transform: translateY(-10px) scaleY(1.06); }
      100% { transform: translateY(0) scaleY(1); }
    }
    @keyframes fy-dance-dip {
      0% { transform: translateY(0) scaleY(1); }
      35% { transform: translateY(6px) scaleY(0.88); }
      100% { transform: translateY(0) scaleY(1); }
    }
    @keyframes fy-dance-hop {
      0% { transform: translateY(0) rotate(0); }
      40% { transform: translateY(-18px) rotate(8deg) scale(1.05); }
      75% { transform: translateY(-4px) rotate(-4deg); }
      100% { transform: translateY(0) rotate(0); }
    }
    @keyframes fy-note-float {
      0% { opacity: 0; transform: translate(-50%, 0) scale(0.7); }
      20% { opacity: 1; transform: translate(-50%, -14px) scale(1.1); }
      100% { opacity: 0; transform: translate(-50%, -46px) rotate(14deg) scale(0.95); }
    }
  `;
  document.head.appendChild(style);
}

function buildDoorSvg(isOutdoor = false, isLocked = false) {
  if (isOutdoor) {
    // Rustic wooden trail archway / garden gate with greenery (colored-pencil style)
    return `<svg viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="20" cy="46.5" rx="16" ry="2.8" fill="rgba(59,42,26,0.28)"/>
      <path d="M5 46 L5 19 Q20 2 35 19 L35 46" fill="none" stroke="#5a3f2a" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M5 46 L5 19 Q20 2 35 19 L35 46" fill="none" stroke="#9e6d43" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M8.5 46 L8.5 21 Q20 7.5 31.5 21 L31.5 46 Z" fill="rgba(138, 174, 128, 0.35)" stroke="#62815c" stroke-width="1.2"/>
      <path d="M8 29 L19 29 L19 45 L8 45 Z" fill="#a8764a" stroke="#573d28" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M21 29 L32 29 L32 45 L21 45 Z" fill="#9a6b42" stroke="#573d28" stroke-width="1.6" stroke-linejoin="round"/>
      <line x1="8" y1="35" x2="19" y2="35" stroke="#573d28" stroke-width="1.1"/>
      <line x1="21" y1="35" x2="32" y2="35" stroke="#573d28" stroke-width="1.1"/>
      <line x1="11.5" y1="29" x2="11.5" y2="45" stroke="#7d5331" stroke-width="1"/>
      <line x1="15.5" y1="29" x2="15.5" y2="45" stroke="#7d5331" stroke-width="1"/>
      <line x1="24.5" y1="29" x2="24.5" y2="45" stroke="#7d5331" stroke-width="1"/>
      <line x1="28.5" y1="29" x2="28.5" y2="45" stroke="#7d5331" stroke-width="1"/>
      <circle cx="9" cy="18" r="4" fill="#6f9c63" stroke="#3f5d38" stroke-width="1.2"/>
      <circle cx="15" cy="11.5" r="3.5" fill="#7fae6f" stroke="#3f5d38" stroke-width="1.1"/>
      <circle cx="25" cy="11.5" r="3.6" fill="#6a955f" stroke="#3f5d38" stroke-width="1.1"/>
      <circle cx="31" cy="18" r="4" fill="#7da96d" stroke="#3f5d38" stroke-width="1.2"/>
      <circle cx="20" cy="8.5" r="3.2" fill="#e9b95c" stroke="#7a5324" stroke-width="1"/>
      ${isLocked ? '<circle cx="20" cy="36" r="6" fill="#fdf1ec" stroke="#7d5144" stroke-width="1.4"/><text x="20" y="39" text-anchor="middle" font-size="8">🔒</text>' : ''}
    </svg>`;
  }

  // Arched warm wooden school door with cream lintel and brass knob
  return `<svg viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="20" cy="46.5" rx="16.5" ry="2.8" fill="rgba(59,42,26,0.3)"/>
    <path d="M4.5 46 L4.5 18 Q20 3 35.5 18 L35.5 46 Z" fill="#f7efe0" stroke="#5c402c" stroke-width="2" stroke-linejoin="round"/>
    <path d="M8.5 46 L8.5 19.5 Q20 8.5 31.5 19.5 L31.5 46 Z" fill="#b98352" stroke="#5c402c" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12.5 24 L27.5 24 L27.5 43 L12.5 43 Z" fill="none" stroke="#855834" stroke-width="1.2" opacity="0.65"/>
    <path d="M12.5 18.5 Q20 12 27.5 18.5 Z" fill="#f4e6c8" stroke="#6d4b31" stroke-width="1.2"/>
    <line x1="20" y1="14" x2="20" y2="18.5" stroke="#6d4b31" stroke-width="1"/>
    <rect x="13.5" y="26.5" width="13" height="6.5" rx="1" fill="#c99361" stroke="#7d5331" stroke-width="1.1"/>
    <rect x="13.5" y="35.5" width="13" height="6.5" rx="1" fill="#a87446" stroke="#7d5331" stroke-width="1.1"/>
    <circle cx="27.2" cy="34.2" r="2.2" fill="#e8bf68" stroke="#5c402c" stroke-width="1"/>
    <rect x="2.5" y="45" width="35" height="2.6" rx="1.2" fill="#e2d4bc" stroke="#5c402c" stroke-width="1.2"/>
    ${isLocked ? '<circle cx="20" cy="31" r="6.2" fill="#fdf1ec" stroke="#7d5144" stroke-width="1.4"/><text x="20" y="34" text-anchor="middle" font-size="8">🔒</text>' : ''}
  </svg>`;
}

function buildHeldMapSvg() {
  return `<svg viewBox="0 0 64 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="6" y="7" width="52" height="28" rx="2.5" fill="#f3e3bf" stroke="#7c5432" stroke-width="2"/>
    <line x1="16" y1="8" x2="16" y2="34" stroke="rgba(124,84,50,0.22)" stroke-width="1"/>
    <line x1="48" y1="8" x2="48" y2="34" stroke="rgba(124,84,50,0.22)" stroke-width="1"/>
    <path d="M16 25 Q26 14 34 22 T46 16" fill="none" stroke="#b3392e" stroke-width="2" stroke-dasharray="3.5 2.5" stroke-linecap="round"/>
    <path d="M44 13 L50 19 M50 13 L44 19" stroke="#a8281e" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="2.5" y="4" width="6" height="34" rx="3" fill="#9c6a3e" stroke="#4f331d" stroke-width="1.6"/>
    <rect x="55.5" y="4" width="6" height="34" rx="3" fill="#9c6a3e" stroke="#4f331d" stroke-width="1.6"/>
  </svg>`;
}

function buildBlobSvg() {
  return `<svg class="fy-blob-svg" viewBox="0 0 64 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M32 6 C46 6, 55 17, 56 33 C57 46, 58 59, 52 66 C48 70, 42 66, 39 69 C35 72, 29 72, 25 69 C22 66, 16 70, 12 66 C6 59, 7 46, 8 33 C9 17, 18 6, 32 6 Z"
      fill="#fffaf0" stroke="#6c5240" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 18 C22 12, 29 10, 36 11" fill="none" stroke="#efe2cd" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
    <ellipse cx="22" cy="36" rx="4" ry="2.2" fill="#e9b2a4" opacity="0.45"/>
    <ellipse cx="42" cy="36" rx="4" ry="2.2" fill="#e9b2a4" opacity="0.45"/>
    <path d="M21 31 Q24.5 29.2 28 31" fill="none" stroke="#5b4333" stroke-width="2" stroke-linecap="round"/>
    <path d="M36 31 Q39.5 29.2 43 31" fill="none" stroke="#5b4333" stroke-width="2" stroke-linecap="round"/>
    <circle cx="24.5" cy="33.2" r="1.4" fill="#4f392c"/>
    <circle cx="39.5" cy="33.2" r="1.4" fill="#4f392c"/>
    <path d="M29 38.5 Q32 40.6 35 38.5" fill="none" stroke="#7d5c49" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M16 56 C22 61, 42 61, 48 56" fill="none" stroke="#e4d6be" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
  </svg>`;
}

export function buildGirlHairSvg(girlHair = 'braid') {
  if (girlHair === 'bun') {
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="18" r="13.5" fill="#7c4e36" stroke="#4a2e20" stroke-width="2.4"/>
      <path d="M40 16 C44 10, 53 9, 58 14" fill="none" stroke="#a66f50" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
      <path d="M36 27 Q50 32 64 27" fill="none" stroke="#d4635a" stroke-width="4" stroke-linecap="round"/>
      <path d="M37 26 Q32 22 30 29 Q35 30 38 28 Z" fill="#d4635a" stroke="#6c2c27" stroke-width="1.3"/>
      <path d="M63 26 Q68 22 70 29 Q65 30 62 28 Z" fill="#d4635a" stroke="#6c2c27" stroke-width="1.3"/>
      <circle cx="50" cy="28" r="2.8" fill="#f0c46c" stroke="#6c2c27" stroke-width="1.1"/>
    </svg>`;
  }
  // braid (коса)
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g stroke="#4a2e20" stroke-width="2" stroke-linejoin="round">
      <path d="M74 44 C82 47, 84 56, 80 62 C75 63, 71 57, 74 44 Z" fill="#8b593c"/>
      <ellipse cx="77" cy="59" rx="5.8" ry="6.2" transform="rotate(14 77 59)" fill="#7d4f35"/>
      <ellipse cx="76" cy="69" rx="5.5" ry="6.2" transform="rotate(-10 76 69)" fill="#8d5d40"/>
      <ellipse cx="75" cy="79" rx="5.0" ry="5.6" transform="rotate(10 75 79)" fill="#7d4f35"/>
      <ellipse cx="74.5" cy="88" rx="4.2" ry="4.5" fill="#8d5d40"/>
      <path d="M70 86 Q75 88 79 86" fill="none" stroke="#d4635a" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M73 87 L67 93 Q70 95 73 91 Z" fill="#d4635a" stroke="#6c2c27" stroke-width="1.1"/>
      <path d="M76 87 L82 93 Q79 95 76 91 Z" fill="#d4635a" stroke="#6c2c27" stroke-width="1.1"/>
      <path d="M72 91 C71 97, 78 97, 77 91 Z" fill="#7d4f35"/>
    </g>
    <path d="M75 56 Q77 58 76 62" fill="none" stroke="#b57d5b" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>
    <path d="M74 66 Q76 69 75 72" fill="none" stroke="#b57d5b" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>
  </svg>`;
}

function buildFootwearSvg(footwear = 'black_cheshky') {
  if (footwear === 'skis') {
    return `
      <g class="fy-skis-layer">
        <path d="M-8 54.5 L67 54.5 C73 54.5, 76 50.5, 77.5 46.5" fill="none" stroke="#6c4223" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M-8 54.5 L67 54.5 C73 54.5, 76 50.5, 77.5 46.5" fill="none" stroke="#c98d4b" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M2 54.2 L59 54.2" fill="none" stroke="#b95852" stroke-width="1.2"/>
        <path d="M-11 58.2 L70 58.2 C76 58.2, 79 54.2, 80.5 50.2" fill="none" stroke="#6c4223" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M-11 58.2 L70 58.2 C76 58.2, 79 54.2, 80.5 50.2" fill="none" stroke="#d99f5c" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M0 57.9 L62 57.9" fill="none" stroke="#b95852" stroke-width="1.2"/>
      </g>
      <g class="fy-leg-left">
        <rect x="20.5" y="47" width="10" height="6.2" rx="2.2" fill="#463932" stroke="#2c221d" stroke-width="1.3"/>
      </g>
      <g class="fy-leg-right">
        <rect x="33.5" y="49.5" width="10" height="6.2" rx="2.2" fill="#463932" stroke="#2c221d" stroke-width="1.3"/>
      </g>
    `;
  }
  if (footwear === 'red_boots') {
    return `
      <g class="fy-leg-left">
        <path d="M20.5 42.5 L29.5 42.5 L30.2 51.5 Q32 54.8 25.5 55 L19.8 54.2 Q19.2 51 20.5 42.5 Z" fill="#c93d3a" stroke="#6b1f1e" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="19.6" y="41.8" width="10.6" height="3.2" rx="1.4" fill="#df5b56" stroke="#6b1f1e" stroke-width="1.2"/>
        <path d="M20 53.6 L30.6 53.6" fill="none" stroke="#4e1817" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="fy-leg-right">
        <path d="M34.5 42.5 L43.5 42.5 L44.2 54.2 Q38.5 55.2 33.8 52 Z" fill="#c93d3a" stroke="#6b1f1e" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="33.8" y="41.8" width="10.6" height="3.2" rx="1.4" fill="#df5b56" stroke="#6b1f1e" stroke-width="1.2"/>
        <path d="M33.6 53.6 L44.4 53.6" fill="none" stroke="#4e1817" stroke-width="2" stroke-linecap="round"/>
      </g>
    `;
  }
  // black_cheshky (чорні танцювальні чешки)
  return `
    <g class="fy-leg-left">
      <rect x="21.5" y="46.5" width="7.5" height="5" rx="1.5" fill="#fffaf0" stroke="#6d5c4e" stroke-width="1"/>
      <ellipse cx="25.2" cy="52.6" rx="6.2" ry="2.8" fill="#262221" stroke="#120f0e" stroke-width="1.3"/>
      <path d="M22.2 51.3 Q25.2 53 28.4 51.2" fill="none" stroke="#4d4644" stroke-width="1.1"/>
    </g>
    <g class="fy-leg-right">
      <rect x="35" y="46.5" width="7.5" height="5" rx="1.5" fill="#fffaf0" stroke="#6d5c4e" stroke-width="1"/>
      <ellipse cx="38.8" cy="52.6" rx="6.2" ry="2.8" fill="#262221" stroke="#120f0e" stroke-width="1.3"/>
      <path d="M35.6 51.3 Q38.8 53 41.8 51.2" fill="none" stroke="#4d4644" stroke-width="1.1"/>
    </g>
  `;
}

export function buildUniformBodySvg(uniform, options = {}) {
  const u = uniform || UNIFORMS[0];
  const gender = options.gender || 'boy';
  const boyAccessory = options.boyAccessory || 'tie';
  const footwear = options.footwear || 'black_cheshky';

  const legsMarkup =
    gender === 'girl'
      ? `
        <rect x="22" y="38" width="6.8" height="10" rx="2.5" fill="#f3d2b6" stroke="#4e382b" stroke-width="1.4"/>
        <rect x="35.2" y="38" width="6.8" height="10" rx="2.5" fill="#f3d2b6" stroke="#4e382b" stroke-width="1.4"/>
        ${buildFootwearSvg(footwear)}
      `
      : `
        <rect x="21" y="36" width="9" height="12" rx="3" fill="${u.skirtOrPants}" stroke="#4e382b" stroke-width="1.6"/>
        <rect x="34" y="36" width="9" height="12" rx="3" fill="${u.skirtOrPants}" stroke="#4e382b" stroke-width="1.6"/>
        ${buildFootwearSvg(footwear)}
      `;

  const torsoMarkup =
    gender === 'girl'
      ? `
        <path d="M18 13 Q32 8 46 13 L44 30 L20 30 Z" fill="${u.jacket}" stroke="#4e382b" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M20 29 L44 29 L50.5 42.5 Q32 46 13.5 42.5 Z" fill="${u.skirtOrPants}" stroke="#4e382b" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="25" y1="30" x2="21.5" y2="43.5" stroke="#2d2018" stroke-width="1.1" opacity="0.45"/>
        <line x1="32" y1="30" x2="32" y2="44.8" stroke="#2d2018" stroke-width="1.1" opacity="0.45"/>
        <line x1="39" y1="30" x2="42.5" y2="43.5" stroke="#2d2018" stroke-width="1.1" opacity="0.45"/>
        <path d="M22 11.5 Q27 20 32 16 Q37 20 42 11.5 Z" fill="${u.collar}" stroke="#4e382b" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="32" cy="21" r="1.8" fill="${u.accent}" stroke="#4e382b" stroke-width="0.9"/>
        <path d="M19 29 Q32 32 45 29" fill="none" stroke="${u.accent}" stroke-width="1.7" stroke-linecap="round"/>
      `
      : `
        <path d="M17 13 Q32 8 47 13 L48 38 Q32 42 16 38 Z" fill="${u.jacket}" stroke="#4e382b" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M23 11 L32 23 L41 11 Z" fill="${u.collar}" stroke="#4e382b" stroke-width="1.4" stroke-linejoin="round"/>
        ${
          boyAccessory === 'bowtie'
            ? `
              <path d="M32 16.5 L25.5 13.5 Q24.2 16.5 25.5 19.5 Z" fill="${u.tie}" stroke="#4e382b" stroke-width="1.2" stroke-linejoin="round"/>
              <path d="M32 16.5 L38.5 13.5 Q39.8 16.5 38.5 19.5 Z" fill="${u.tie}" stroke="#4e382b" stroke-width="1.2" stroke-linejoin="round"/>
              <circle cx="32" cy="16.5" r="2.2" fill="${u.accent}" stroke="#4e382b" stroke-width="1.1"/>
            `
            : `
              <path d="M30 15.5 L34 15.5 L35.2 28 L32 32.5 L28.8 28 Z" fill="${u.tie}" stroke="#4e382b" stroke-width="1.2" stroke-linejoin="round"/>
              <line x1="29.8" y1="21" x2="34.2" y2="19.5" stroke="${u.accent}" stroke-width="1.2" opacity="0.75"/>
              <line x1="29.4" y1="25.5" x2="34.6" y2="24" stroke="${u.accent}" stroke-width="1.2" opacity="0.75"/>
            `
        }
        <circle cx="32" cy="35.5" r="1.4" fill="${u.accent}" stroke="#4e382b" stroke-width="0.9"/>
        <path d="M19 35 Q32 38 45 35" fill="none" stroke="${u.accent}" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
      `;

  return `<svg class="fy-uniform-svg" viewBox="-14 0 92 62" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g class="fy-legs-group">${legsMarkup}</g>
    <g class="fy-arm-left">
      <path d="M18 14 C12 16, 9 25, 11 33 C12 35.5, 16.5 35.5, 18 32 L21 20 Z" fill="${u.jacket}" stroke="#4e382b" stroke-width="1.7" stroke-linejoin="round"/>
      <circle cx="13.5" cy="33.5" r="3" fill="#f3d2b6" stroke="#4e382b" stroke-width="1.4"/>
    </g>
    <g class="fy-arm-right">
      <path d="M46 14 C52 16, 55 25, 53 33 C52 35.5, 47.5 35.5, 46 32 L43 20 Z" fill="${u.jacket}" stroke="#4e382b" stroke-width="1.7" stroke-linejoin="round"/>
      <circle cx="50.5" cy="33.5" r="3" fill="#f3d2b6" stroke="#4e382b" stroke-width="1.4"/>
    </g>
    ${torsoMarkup}
  </svg>`;
}

export class AvatarLayer {
  constructor(containerEl) {
    injectStyles();
    this._container = containerEl;

    this._root = document.createElement('div');
    this._root.className = 'fy-overlay-root';

    this._ringLayer = document.createElement('div');
    this._ringLayer.className = 'fy-ring-layer';

    this._markerLayer = document.createElement('div');
    this._markerLayer.className = 'fy-marker-layer';

    this._avatarLayer = document.createElement('div');
    this._avatarLayer.className = 'fy-avatar-layer';

    this._fxLayer = document.createElement('div');
    this._fxLayer.className = 'fy-fx-layer';

    this._root.appendChild(this._ringLayer);
    this._root.appendChild(this._markerLayer);
    this._root.appendChild(this._avatarLayer);
    this._root.appendChild(this._fxLayer);

    if (this._container) {
      this._container.appendChild(this._root);
    }

    this._avatarNodes = new Map(); // id -> { el, key, videoEl, nameEl, cityEl, memeEl, muteEl, lastPos }
    this._hearingRingEl = null;
    this._localVideoEl = null;
  }

  _ensureLocalVideo(stream) {
    if (!this._localVideoEl) {
      const v = document.createElement('video');
      v.autoplay = true;
      v.playsInline = true;
      v.muted = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('muted', '');
      this._localVideoEl = v;
    }
    if (this._localVideoEl.srcObject !== stream) {
      this._localVideoEl.srcObject = stream;
      const playPromise = this._localVideoEl.play?.();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
    return this._localVideoEl;
  }

  _buildAvatarRecord(p) {
    const el = document.createElement('div');
    el.className = 'fy-avatar';
    el.dataset.avatarId = String(p.id);
    return {
      el,
      figureEl: null,
      headSlotEl: null,
      pillEl: null,
      nameEl: null,
      cityEl: null,
      memeEl: null,
      muteEl: null,
      modeKey: '',
      headKey: '',
      lastX: p.x ?? 500,
      lastY: p.y ?? 320,
      onClickRef: null,
      dataRef: p,
    };
  }

  _populateAvatarStructure(rec, p) {
    const el = rec.el;
    el.innerHTML = '';

    const fig = document.createElement('div');
    fig.className = 'fy-avatar-figure';

    const shadow = document.createElement('div');
    shadow.className = 'fy-shadow';
    fig.appendChild(shadow);

    if (!p.registered) {
      const q = document.createElement('div');
      q.className = 'fy-blob-q';
      q.textContent = '?';
      fig.appendChild(q);

      const blobHolder = document.createElement('div');
      blobHolder.style.width = '100%';
      blobHolder.style.display = 'flex';
      blobHolder.style.justifyContent = 'center';
      blobHolder.innerHTML = buildBlobSvg();
      fig.appendChild(blobHolder);

      const heldMap = document.createElement('div');
      heldMap.className = 'fy-held-map';
      heldMap.setAttribute('aria-hidden', 'true');
      heldMap.innerHTML = buildHeldMapSvg();
      fig.appendChild(heldMap);

      el.appendChild(fig);

      rec.figureEl = fig;
      rec.headSlotEl = null;
      rec.pillEl = null;
      rec.nameEl = null;
      rec.cityEl = null;
      rec.memeEl = null;
      rec.muteEl = null;
      rec.headKey = '';
      return;
    }

    const uniform = UNIFORM_MAP.get(p.uniformId) || UNIFORMS[0];
    const gender = p.gender || 'boy';
    const girlHair = p.girlHair || 'braid';
    const boyAccessory = p.boyAccessory || 'tie';
    const footwear = p.footwear || 'black_cheshky';

    const bodyWrap = document.createElement('div');
    bodyWrap.style.width = '100%';
    bodyWrap.style.display = 'flex';
    bodyWrap.style.justifyContent = 'center';
    bodyWrap.innerHTML = buildUniformBodySvg(uniform, { gender, boyAccessory, footwear });
    fig.appendChild(bodyWrap);

    const headWrap = document.createElement('div');
    headWrap.className = 'fy-head-wrap';
    const headSlot = document.createElement('div');
    headSlot.className = 'fy-head-slot';
    headWrap.appendChild(headSlot);

    if (gender === 'girl') {
      const hairOverlay = document.createElement('div');
      hairOverlay.className = 'fy-girl-hair-overlay';
      hairOverlay.innerHTML = buildGirlHairSvg(girlHair);
      headWrap.appendChild(hairOverlay);
    }

    const muteBadge = document.createElement('div');
    muteBadge.className = 'fy-mute-badge';
    muteBadge.title = 'Мікрофон вимкнено';
    muteBadge.textContent = '🔇';
    muteBadge.style.display = 'none';
    headWrap.appendChild(muteBadge);

    fig.appendChild(headWrap);

    const memeBadge = document.createElement('div');
    memeBadge.className = 'fy-meme-badge';
    memeBadge.style.display = 'none';
    fig.appendChild(memeBadge);

    const heldMap = document.createElement('div');
    heldMap.className = 'fy-held-map';
    heldMap.setAttribute('aria-hidden', 'true');
    heldMap.innerHTML = buildHeldMapSvg();
    fig.appendChild(heldMap);

    el.appendChild(fig);

    const pill = document.createElement('div');
    pill.className = 'fy-name-pill';
    const nameEl = document.createElement('span');
    nameEl.className = 'fy-name-main';
    const cityEl = document.createElement('span');
    cityEl.className = 'fy-name-city';
    pill.appendChild(nameEl);
    pill.appendChild(cityEl);
    el.appendChild(pill);

    rec.figureEl = fig;
    rec.headSlotEl = headSlot;
    rec.pillEl = pill;
    rec.nameEl = nameEl;
    rec.cityEl = cityEl;
    rec.memeEl = memeBadge;
    rec.muteEl = muteBadge;
    rec.headKey = '';
  }

  _syncHeadContent(rec, p, isLocal, localStream) {
    const slot = rec.headSlotEl;
    if (!slot) return;

    const useLiveVideo = Boolean(isLocal && p.camOn && localStream);
    const hasCustomPhoto = !useLiveVideo && isSafeImageSrc(p.customPhotoDataUrl);
    const portraitId = p.portraitId || PORTRAIT_HEADS[0].id;

    const nextHeadKey = useLiveVideo
      ? 'video'
      : hasCustomPhoto
        ? `photo:${p.customPhotoDataUrl}`
        : `svg:${portraitId}`;

    if (useLiveVideo) {
      const videoEl = this._ensureLocalVideo(localStream);
      if (rec.headKey !== 'video' || slot.firstChild !== videoEl) {
        slot.innerHTML = '';
        slot.appendChild(videoEl);
      }
      rec.headKey = 'video';
      return;
    }

    if (rec.headKey === nextHeadKey) return;

    if (hasCustomPhoto) {
      slot.innerHTML = '';
      const img = document.createElement('img');
      img.alt = p.name || 'Фото учасника';
      img.src = p.customPhotoDataUrl;
      slot.appendChild(img);
    } else {
      const head = PORTRAIT_MAP.get(portraitId) || PORTRAIT_HEADS[0];
      slot.innerHTML = head.svg;
    }
    rec.headKey = nextHeadKey;
  }

  render(participants = [], localId = null, options = {}) {
    const {
      showHearingRing = false,
      hearingRadiusPx = 0,
      localStream = null,
      nearbyAudioMap = null,
      onAvatarClick = null,
      readingMap = false,
    } = options || {};

    const activeIds = new Set();
    let localParticipant = null;

    for (const p of participants) {
      if (!p || p.id == null) continue;
      const id = String(p.id);
      activeIds.add(id);

      const isLocal = localId !== null && id === String(localId);
      if (isLocal) localParticipant = p;

      let rec = this._avatarNodes.get(id);
      if (!rec) {
        rec = this._buildAvatarRecord(p);
        rec.el.addEventListener('click', (e) => {
          if (rec.dataRef && rec.onClickRef && String(rec.dataRef.id) !== String(localId)) {
            e.stopPropagation();
            rec.onClickRef(rec.dataRef);
          }
        });
        this._avatarNodes.set(id, rec);
        this._avatarLayer.appendChild(rec.el);
      }

      rec.dataRef = p;
      rec.onClickRef = onAvatarClick;
      rec.lastX = p.x ?? 500;
      rec.lastY = p.y ?? 320;

      const modeKey = `${p.registered ? 'reg' : 'blob'}:${p.uniformId || ''}:${p.gender || 'boy'}:${p.girlHair || 'braid'}:${p.boyAccessory || 'tie'}:${p.footwear || 'black_cheshky'}`;
      if (rec.modeKey !== modeKey) {
        this._populateAvatarStructure(rec, p);
        rec.modeKey = modeKey;
      }

      const el = rec.el;
      el.style.left = pctX(rec.lastX);
      el.style.top = pctY(rec.lastY);
      el.style.zIndex = String(Math.max(1, Math.round(rec.lastY)));

      el.classList.toggle('is-local', isLocal);
      el.classList.toggle('is-remote', !isLocal);
      el.classList.toggle('is-moving', Boolean(p.moving) && !p.dancing);
      el.classList.toggle('is-seated', Boolean(p.seatedId) && !p.dancing);
      el.classList.toggle('is-speaking', Boolean(p.isSpeaking));
      el.classList.toggle('is-facing-left', p.facing === 'left');
      el.classList.toggle('is-reading-map', Boolean(isLocal && readingMap));

      const isDancing = Boolean(p.dancing);
      el.classList.toggle('is-dancing', isDancing);
      const danceMove = isDancing && p.danceMove ? String(p.danceMove) : '';
      for (const mv of ['left', 'right', 'up', 'down', 'jump']) {
        el.classList.toggle(`dance-${mv}`, danceMove === mv);
      }

      const audioVal = nearbyAudioMap
        ? nearbyAudioMap instanceof Map
          ? nearbyAudioMap.get(p.id)
          : nearbyAudioMap[p.id]
        : 0;
      el.classList.toggle('is-audible', Boolean(!isLocal && Number(audioVal) > 0.05));

      if (p.registered) {
        this._syncHeadContent(rec, p, isLocal, localStream);

        const displayName = (p.name || 'Однокласник').trim();
        rec.nameEl.textContent = displayName;
        const city = (p.city || '').trim();
        if (city) {
          rec.cityEl.textContent = city;
          rec.cityEl.style.display = 'block';
        } else {
          rec.cityEl.textContent = '';
          rec.cityEl.style.display = 'none';
        }

        const meme = p.memeId ? MEME_MAP.get(p.memeId) : null;
        if (meme) {
          rec.memeEl.textContent = meme.icon;
          rec.memeEl.title = meme.labelUa;
          rec.memeEl.style.display = 'flex';
        } else {
          rec.memeEl.style.display = 'none';
        }

        rec.muteEl.style.display = p.micMuted ? 'flex' : 'none';
      }
    }

    // Remove departed participants cleanly
    for (const [id, rec] of this._avatarNodes.entries()) {
      if (!activeIds.has(id)) {
        rec.el.remove();
        this._avatarNodes.delete(id);
      }
    }

    // Local hearing-reach ring
    const shouldShowRing = Boolean(
      showHearingRing &&
        localParticipant &&
        localParticipant.registered &&
        Number(hearingRadiusPx) > 0
    );

    if (shouldShowRing) {
      if (!this._hearingRingEl) {
        this._hearingRingEl = document.createElement('div');
        this._hearingRingEl.className = 'fy-hearing-ring';
        this._ringLayer.appendChild(this._hearingRingEl);
      }
      const r = Number(hearingRadiusPx);
      this._hearingRingEl.style.left = pctX(localParticipant.x ?? 500);
      this._hearingRingEl.style.top = pctY(localParticipant.y ?? 320);
      this._hearingRingEl.style.width = `${((r * 2) / WORLD_W) * 100}%`;
      this._hearingRingEl.style.height = `${((r * 2 * 0.62) / WORLD_H) * 100}%`;
      this._hearingRingEl.style.display = 'block';
    } else if (this._hearingRingEl) {
      this._hearingRingEl.style.display = 'none';
    }
  }

  spawnEmoji(participantId, emoji) {
    const rec = this._avatarNodes.get(String(participantId));
    if (!rec || !emoji) return;

    const burst = document.createElement('div');
    burst.className = 'fy-emoji-burst';
    burst.textContent = String(emoji);

    const jitterX = (Math.random() - 0.5) * 18;
    burst.style.left = pctX(rec.lastX + jitterX);
    burst.style.top = pctY(rec.lastY - 96);

    this._fxLayer.appendChild(burst);
    setTimeout(() => {
      burst.remove();
    }, 1850);
  }

  spawnDanceNote(participantId) {
    const rec = this._avatarNodes.get(String(participantId));
    if (!rec) return;
    const note = document.createElement('div');
    note.className = 'fy-dance-note';
    note.textContent = Math.random() < 0.5 ? '♪' : '♫';
    const jitterX = (Math.random() - 0.5) * 28;
    note.style.left = pctX(rec.lastX + jitterX);
    note.style.top = pctY(rec.lastY - 102);
    note.style.color = Math.random() < 0.5 ? '#b6684b' : '#5f8266';
    this._fxLayer.appendChild(note);
    setTimeout(() => {
      note.remove();
    }, 1150);
  }

  showClickRipple(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const ripple = document.createElement('div');
    ripple.className = 'fy-ripple';
    ripple.style.left = pctX(x);
    ripple.style.top = pctY(y);
    this._fxLayer.appendChild(ripple);
    setTimeout(() => {
      ripple.remove();
    }, 680);
  }

  renderHotspotPins(
    roomConfig,
    nearbyHotspotId,
    roomLocks,
    onHotspotClick,
    onDoorClick,
    checkedActivityIds = null
  ) {
    this._markerLayer.innerHTML = '';
    if (!roomConfig) return;
    const checkedSet = checkedActivityIds instanceof Set ? checkedActivityIds : new Set();

    // Painted background object hit-zones (replaces floating pins with direct object interaction!)
    for (const hs of roomConfig.hotspots || []) {
      const isChecked = checkedSet.has(hs.id);
      const isTracked = hs.trackable !== false;
      const btn = document.createElement('button');
      btn.type = 'button';

      if (hs.hitRect) {
        btn.className = `fy-zone-object ${isChecked ? 'is-checked' : isTracked ? 'is-unchecked' : ''}`;
        if (nearbyHotspotId && hs.id === nearbyHotspotId) {
          btn.classList.add('is-nearby');
        }
        btn.style.left = pctX(hs.hitRect.x);
        btn.style.top = pctY(hs.hitRect.y);
        btn.style.width = `${((hs.hitRect.w / WORLD_W) * 100).toFixed(3)}%`;
        btn.style.height = `${((hs.hitRect.h / WORLD_H) * 100).toFixed(3)}%`;
        btn.setAttribute('aria-label', `${hs.labelUa || ''}${isTracked ? (isChecked ? ' (переглянуто)' : ' (ще не переглянуто)') : ''}`);

        if (isTracked) {
          const dot = document.createElement('span');
          dot.className = 'fy-pin-state-dot';
          dot.textContent = isChecked ? '✓' : '•';
          btn.appendChild(dot);
        }

        const tooltip = document.createElement('span');
        tooltip.className = 'fy-pin-tooltip';
        tooltip.textContent = `${hs.labelUa || ''}${isChecked ? ' ✓' : ''}`;
        btn.appendChild(tooltip);
      } else {
        btn.className = `fy-pin-btn fy-pin-hotspot ${isChecked ? 'is-checked' : 'is-unchecked'}`;
        if (nearbyHotspotId && hs.id === nearbyHotspotId) {
          btn.classList.add('is-nearby');
        }
        btn.style.left = pctX(hs.x);
        btn.style.top = pctY(hs.y);
        btn.setAttribute('aria-label', `${hs.labelUa || ''} (${isChecked ? 'переглянуто' : 'ще не переглянуто'})`);

        const icon = document.createElement('span');
        icon.className = 'fy-pin-icon';
        icon.textContent = HOTSPOT_ICON_MAP[hs.type] || '✨';

        const dot = document.createElement('span');
        dot.className = 'fy-pin-state-dot';
        dot.textContent = isChecked ? '✓' : '•';

        const tooltip = document.createElement('span');
        tooltip.className = 'fy-pin-tooltip';
        tooltip.textContent = `${hs.labelUa || ''}${isChecked ? ' ✓' : ''}`;

        btn.appendChild(icon);
        btn.appendChild(dot);
        btn.appendChild(tooltip);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof onHotspotClick === 'function') {
          onHotspotClick(hs);
        }
      });
      this._markerLayer.appendChild(btn);
    }

    // Real painted architectural door hit-zones with dynamic hovering wooden room-name tablets
    for (const door of roomConfig.doorways || []) {
      const isLocked = Boolean(
        roomLocks && (roomLocks[door.targetRoom] ?? roomLocks[door.id])
      );
      const targetRoom = ROOMS[door.targetRoom];
      const isOutdoorDoor = Boolean(roomConfig.isOutdoor || targetRoom?.isOutdoor);
      const labelText = door.labelUa || targetRoom?.shortUa || '';
      const displayText = isLocked ? `🔒 ${labelText}` : labelText;
      const btn = document.createElement('button');
      btn.type = 'button';

      if (door.hitRect) {
        btn.className = `fy-zone-door${isOutdoorDoor ? ' is-outdoor' : ''}${isLocked ? ' is-locked' : ''}`;
        btn.style.left = pctX(door.hitRect.x);
        btn.style.top = pctY(door.hitRect.y);
        btn.style.width = `${((door.hitRect.w / WORLD_W) * 100).toFixed(3)}%`;
        btn.style.height = `${((door.hitRect.h / WORLD_H) * 100).toFixed(3)}%`;
        btn.title = isLocked ? `${labelText} (зачинено)` : `Перейти: ${labelText}`;
        btn.setAttribute('aria-label', btn.title);

        if (door.tabletPos && Number.isFinite(door.tabletPos.x) && Number.isFinite(door.tabletPos.y)) {
          const tp = door.tabletPos;
          const tablet = document.createElement('button');
          tablet.type = 'button';
          tablet.className = `fy-wooden-tablet${isOutdoorDoor ? ' is-outdoor' : ''}${isLocked ? ' is-locked' : ''}`;
          tablet.style.left = pctX(tp.x);
          tablet.style.top = pctY(tp.y);
          if (Number.isFinite(tp.rotateX)) tablet.style.setProperty('--t-rx', `${tp.rotateX}deg`);
          if (Number.isFinite(tp.rotateY)) tablet.style.setProperty('--t-ry', `${tp.rotateY}deg`);
          if (Number.isFinite(tp.rotate)) tablet.style.setProperty('--t-rz', `${tp.rotate}deg`);
          if (Number.isFinite(tp.skewX)) tablet.style.setProperty('--t-sx', `${tp.skewX}deg`);
          if (Number.isFinite(tp.skewY)) tablet.style.setProperty('--t-sy', `${tp.skewY}deg`);
          if (Number.isFinite(tp.scale)) tablet.style.setProperty('--t-scale', String(tp.scale));
          tablet.textContent = displayText;
          tablet.title = btn.title;
          tablet.setAttribute('aria-label', btn.title);

          btn.addEventListener('mouseenter', () => tablet.classList.add('is-door-hovered'));
          btn.addEventListener('mouseleave', () => tablet.classList.remove('is-door-hovered'));
          tablet.addEventListener('mouseenter', () => btn.classList.add('is-tablet-hovered'));
          tablet.addEventListener('mouseleave', () => btn.classList.remove('is-tablet-hovered'));
          tablet.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof onDoorClick === 'function') {
              onDoorClick(door);
            }
          });
          this._markerLayer.appendChild(tablet);
        } else {
          const label = document.createElement('span');
          label.className = 'fy-zone-door-label';
          label.textContent = displayText;
          btn.appendChild(label);
        }
      } else {
        btn.className = `fy-pin-btn fy-pin-door${isOutdoorDoor ? ' is-outdoor' : ''}${isLocked ? ' is-locked' : ''}`;
        btn.style.left = pctX(door.x);
        btn.style.top = pctY(door.y);
        btn.title = isLocked ? `${labelText} (зачинено)` : `Перейти: ${labelText}`;
        btn.setAttribute('aria-label', btn.title);

        const svgWrap = document.createElement('span');
        svgWrap.className = 'fy-door-svg-wrap';
        svgWrap.innerHTML = buildDoorSvg(isOutdoorDoor, isLocked);

        const label = document.createElement('span');
        label.className = 'fy-door-label';
        label.textContent = displayText;

        btn.appendChild(svgWrap);
        btn.appendChild(label);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof onDoorClick === 'function') {
          onDoorClick(door);
        }
      });
      this._markerLayer.appendChild(btn);
    }
  }

  getLocalAvatarScreenPoint() {
    if (!this._avatarLayer) return null;
    const localFig = this._avatarLayer.querySelector('.fy-avatar.is-local .fy-avatar-figure');
    if (!localFig) return null;
    const rect = localFig.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return null;
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height * 0.56,
    };
  }

  clear() {
    this._avatarLayer.innerHTML = '';
    this._markerLayer.innerHTML = '';
    this._ringLayer.innerHTML = '';
    this._fxLayer.innerHTML = '';
    this._avatarNodes.clear();
    this._hearingRingEl = null;
    if (this._localVideoEl) {
      this._localVideoEl.srcObject = null;
    }
  }
}

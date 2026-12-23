# Visuals: 2.5D School Map & Ukrainian UI

[← Back to Features](../index.md)

**Status:** NEW

## Overview

A cozy **2.5D illustrated top-down** campus for **Forever Young** inspired by our real school (**Центральноукраїнський науковий ліцей / Кіровоградський обласний НВК**, Teatralna St, 7) — using angled-wall artwork, drop shadows, y-sorting so avatars walk behind desks, sofas, and the campfire, a translucent **hearing-reach ring** around the local avatar, and lightweight ambient effects (warm sunlight & flowers in `«Диванчики»`, flickering fire glow at night outside at `Вогнище`).

All user-facing UI, room names, buttons, dialogs, tooltips, errors, and agenda items are **100% Ukrainian** — only the brand name **Forever Young** stays in English.

## Pros & Cons

### Pros
- Much warmer and more nostalgic than flat 2D boxes — without the time sink of WebGL 3D modeling and lighting.
- Adding or tweaking a room is just updating illustrated floorplan art + zone boxes.
- Top-down view keeps everyone visible at once and feels natural for non-gamers on laptops and tablets.
- Webcams, photo frames, and name badges stay crisp and easy to read.

### Cons
- Needs a cohesive art style across street, lobby, classrooms, `«Диванчики»`, and outdoor `Вогнище`.
- Tall props (walls, barre, desks, sofas, campfire) need simple y-sorting rules so avatars layer properly.
- Pan/zoom needs tuning so smaller screens aren't stuck zoomed too far in or out.

## Alternatives

- **CSS-transformed HTML/DOM map + illustrated art (recommended):** Floorplan images + positioned `<div>` avatars with CSS ambient glows. Fastest to build, makes live `<video>` bubbles, tooltips, photo frames, and clickable chairs trivial, and easily handles up to 20 avatars.
- **HTML5 `<canvas>` 2D + thin DOM overlay:** Better for custom dynamic lighting, floating embers, and smooth camera zoom, at the cost of syncing DOM camera/name overlays to canvas transforms.
- **2D game engine (PixiJS / Phaser):** Great for animated sprites and shaders, but heavier bundle and more setup than needed for MVP.
- **True WebGL 3D (Three.js):** Rejected — way slower to build school rooms, hides friends behind walls, and competes with WebRTC for laptop GPU/CPU.

*Visual & UX references:* **Topia** (2.5D perspective & pacing), **WorkAdventure** (open-source map layers & onboarding), **SoWork** (2.5D furniture/UI polish).

## Constraints

- **UI language:** **100% Ukrainian** everywhere except the **Forever Young** title/logo.
- **Scale (up to 20 users, ~10 typical):** Size each room comfortably for 4–10+ avatars without feeling cramped or empty.
- **Base path & assets:** Compress all illustrated floorplan art, props, and SVGs (WebP/PNG) and reference them via relative paths or `/parallel-talk-world/`.
- **Performance:** Keep ambient effects lightweight (CSS animations or low-cost canvas particles) so older laptops stay cool alongside WebRTC audio/video.
- **Responsive view:** Support smooth pan/zoom plus quick toggles (*follow me* / *whole campus*).

# Visuals: 2.5D Illustrated Top-Down Map

[← Back to Features](../index.md)

**Status:** NEW

## Overview

A cozy **2.5D illustrated top-down** reunion venue (Gather / diorama feel) using angled-wall artwork, drop shadows, y-sorting so avatars walk behind chairs, tables, and the campfire, a subtle hearing-reach ring, and lightweight ambient effects (flickering campfire glow, pulsing party-house lights).

## Pros & Cons

### Pros
- Much richer, warmer, and more memorable than flat 2D boxes — without the time sink of WebGL 3D modeling and lighting.
- Adding a new room later is just dropping in illustrated/AI-generated floorplan art + zone rectangles (minutes, not days).
- Top-down view keeps everyone visible at once and is super friendly for non-gamers on laptops and tablets.
- Webcams, photo frames, and name badges stay crisp and easy to read.

### Cons
- Needs a cohesive art style across rooms and corridors so everything feels like one place.
- Tall props (walls, trees, chairs, campfire) need simple y-sorting / layering rules so avatars render behind or in front correctly.
- Pan/zoom UX needs care so smaller screens aren't stuck zoomed too far in or out.

## Alternatives

- **CSS-transformed HTML/DOM map + illustrated art (recommended):** Floorplan images + positioned `<div>` avatars with CSS ambient glows. Fastest to build, makes live `<video>` bubbles, tooltips, and clickable chairs/photos trivial, and easily handles ~20 avatars.
- **HTML5 `<canvas>` 2D + thin DOM overlay:** Better for custom dynamic lighting, floating embers/particles, and soft corridor fog, at the cost of syncing DOM camera/name overlays to canvas transforms.
- **2D game engine (PixiJS / Phaser):** Great for animated sprites and shaders, but heavier bundle and more setup than needed for a YOLO MVP.
- **True WebGL 3D (Three.js):** Rejected for now — way slower to add new rooms, hides friends behind walls, and competes with WebRTC for laptop GPU/CPU.

## Constraints

- **Scale (~20 users):** Size rooms and corridors for ~20 concurrent people spread across 3–4 active areas (4–7 per room) without feeling cramped or empty.
- **Base path & assets:** Compress all illustrated floorplan art, props, and SVGs (WebP/PNG) and reference them via relative paths or `/parallel-talk-world/`.
- **Performance:** Keep ambient effects lightweight (CSS animations or low-cost canvas particles) so older laptops stay cool while decoding WebRTC audio/video.
- **Responsive view:** Support smooth pan/zoom plus quick toggles (*follow me* / *whole venue*).

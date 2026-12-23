# Visuals: 2.5D School Map & Ukrainian UI

[← Back to Features](../index.md)

**Status:** go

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

## Current State (Prototype v1)

### Done
- Adopted **Option B** (colored pencil + warm watercolor wash, ~45° isometric cutaway) across all 7 rooms (`1440×810` compressed JPEGs in `public/assets/rooms/`).
- Implemented full-bleed stage (`#stage-world` inside `.stage-viewport`) with cover-zoom `ResizeObserver` scaling and clamped camera pan following the local avatar.
- Replaced doorway text pills with colored-pencil/watercolor SVG doors (indoor arched wooden doors) and rustic wooden garden archway gates (outdoor links via `isOutdoor`).
- Added a crisp dashed 2.5D floor ellipse hearing-reach ring (`0.62` perspective ratio) with a `Лінія` visibility checkbox (`localStorage: fy_show_ring_v1`).
- Slim Ukrainian top HUD (`44px`), slim bottom dock (`46px`), minimized right room-icon rail (`56px`), and compact `28×28px` circular hotspot pins with green `✓` / amber `•` corner badges.

### Not Yet Done
- **Re-render 4 interior room backgrounds with real architectural doors & doormats:** `public/assets/rooms/divanchiki.jpg`, `concert_hall.jpg`, `choreography.jpg`, and `classroom_11b.jpg` do not yet have painted doors/corridor openings in the background artwork (so SVG door icons currently sit over walls, plants, or sofas). Blocked temporarily on image-generation quota cooldown. (`street.jpg`, `lobby.jpg`, and `campfire.jpg` already have natural doors/doormats/trails.)
- Once those 4 rooms are re-rendered tightly edge-to-edge, ease `getRoomCropZoom()` in `public/js/app.js` (e.g., to `1.02`) so edge-placed doors are never cropped, and recalibrate `public/js/config/rooms.js` coordinates.
- Optional *whole campus* overview zoom-out toggle is not implemented yet.

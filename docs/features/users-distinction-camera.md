# Users Distinction & Camera Rendering

[← Back to Features](../index.md)

**Status:** go

## Overview

Make every classmate instantly recognizable across the school campus — starting as anonymous **white human blobs** on `Вулиця`, then switching at `Реєстрація` into custom **school-uniform avatars** with **past class meme badges**, distinct colors, readable name pills, optional short status tags (e.g., current city), and speaking glow/halos — while rendering live webcams smoothly without melting laptops or blowing through free-tier minutes.

## Pros & Cons

### Pros
- At ~20 people (especially classmates who haven't seen each other in 15 years), clear names + faces matter a lot.
- Speaking indicators immediately show who is talking inside a group.
- Smart camera rendering keeps the app smooth even on older laptops or spotty Wi-Fi.

### Cons
- Rendering live video inside tiny map avatars makes faces hard to see when zoomed out.
- Subscribing to too many video streams destroys both browser CPU and LiveKit Cloud free-tier minutes.
- Requires polished fallback states for camera-off, muted, and loading states.

## Alternatives

- **Hybrid map badges + "Nearby Group" video strip (recommended):** Map shows crisp colored avatars, name pills, and speaking halos; when you walk into range of others, a clean side/top strip shows their live webcams at a comfortable size. Clear faces + uncluttered map.
- **Map-only circular `<video>` bubbles (Gather-style):** Super intuitive and spatially unified via DOM overlay, but small faces when zoomed out and harder to fit 5–6 people huddled at one table without overlapping.
- **Audio-only avatars + click-to-peek video:** Lowest bandwidth and CPU footprint, guaranteed smoothness, but misses seeing everyone's live reactions.

## Constraints

- **Scale (up to 20 users, ~10 typical) — selective subscription:** **Never subscribe to all remote video tracks at once.** Reuse the same `autoSubscribe: false` proximity logic as audio — dynamically subscribe only to users inside your hearing/view radius (cap at ~4–6 closest video tracks) and unsubscribe when out of range.
- **Bandwidth & LiveKit quota:** Enable LiveKit **Simulcast + Dynacast** with conservative low-res tiers (`180p–360p`, `15–20 fps`) for group chat bubbles so mobile/Wi-Fi users stay smooth and free-tier minutes last longer.
- **Smooth rendering:** Mount `<video>` tags in a normal HTML/DOM overlay (`object-fit: cover`, `playsInline`, `muted` on the visual element) instead of drawing video frames onto `<canvas>` every frame.
- **Visual distinction for up to 20 users:** Use a high-contrast distinct color palette (not just hue shifts), always-readable name tags with optional status subtitle (e.g., current city), school-uniform/meme cosmetics, and a clear audio-level ring for active speakers. Keep UI labels in **Ukrainian**.

## Current State (Prototype v1)

### Done
- Implemented in `public/js/engine/avatar-renderer.js` (`AvatarLayer` + exported `buildUniformBodySvg`, `buildGirlHairSvg`).
- Anonymous white watercolor blob → full custom SVG classmate avatar with 4 uniform palettes, gender silhouettes (pleated skirt + `Коса`/`Гулька` overlay; trousers + `Метелик`/`Краватка`), and 3 footwear options (`Лижі`, `Червоні чоботи`, `Чорні танцювальні чешки`).
- Closed the small head-to-collar gap on registered avatars (`.fy-head-wrap` `top: 8%`, seated `top: 16%`).
- Circular head slot supporting **local live mirrored webcam `<video>`**, uploaded photo, or 6 watercolor SVG portraits; plus speaking halo, mute badge, meme lapel badge, and name/city pills.

### Not Yet Done
- **Mount remote WebRTC `<video>` tracks** inside remote avatar head slots (and/or a "Nearby Group" video strip) with the `~4–6` closest-peer subscription cap.
- Test LiveKit Simulcast + Dynacast (`180p–360p`, `15–20 fps`) under real multi-user load.

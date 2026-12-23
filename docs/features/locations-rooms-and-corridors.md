# Locations: School Rooms, Corridors & Social Hubs

[← Back to Features](../index.md)

**Status:** go

## Overview

A compact 2.5D school campus designed so **10–20 classmates** don't scatter across empty rooms. After registration in `Фойє`, **host-controlled door locks were dropped** in favor of **free roaming** across a non-linear layout with **`«Диванчики»`** as the central hub (and browser-persisted green-checkmark activity tracking):

- **`Вулиця` & `Реєстрація / Фойє`:** Anonymous white-blob street spawn leading to the school registration desk (see [`onboarding-white-blob-registration.md`](onboarding-white-blob-registration.md)).
- **`Коридори`:** Connecting hallways with locked/unlocked doors acting as acoustic airlocks.
- **Nostalgia Checkpoints** *(walk through together first, still good for chatting)*:
  1. **`Актовий зал`** — throwback photo frames, synced video screening, Principal speech, progress bar & Stage Broadcast ([`room-concert-hall.md`](room-concert-hall.md)).
  2. **`Хореографічна зала`** — wall barre QTE mini-game + live room leaderboard ([`room-choreography-qte.md`](room-choreography-qte.md)).
  3. **`Кабінет 11-Б`** — math classroom, desk seating & youth book cover gallery ([`room-11b-classroom.md`](room-11b-classroom.md)).
- **Main Social Hubs** *(final open hangouts)*:
  4. **`«Диванчики»`** — long, bright sunlit common hall full of sofas and flowers; primary open hangout with sofa-cluster audio zones that gently reduce bleed from neighboring sofas.
  5. **`Вогнище`** — circular outdoor night area at some walking distance from the school building, centered on an animated campfire for late-night drinks, music ambiance, and radial group chats.
- **Sidebar Roster & Live Room Tracker:** Shows headcounts per room, who is where, and one-click walk/teleport/follow to a friend.

## Pros & Cons

### Pros
- Nostalgia rooms give a fun shared journey before opening into `«Диванчики»` and `Вогнище`.
- Sequential door unlocking prevents early arrivals from splitting into tiny empty rooms.
- Corridors + wall muffling keep audio vibes cleanly separated (e.g., video hall vs. quiet classroom vs. outdoor campfire).
- Live roster answers *"where did everyone go?"* at a glance.

### Cons
- Keeping the campus cohesive means crafting distinct art and zone/door definitions for each room.
- Host needs a simple UI toggle to unlock doors at the right moment (or a fallback "unlock all" button).

## Alternatives

- **Single continuous pannable map with lockable doors (recommended):** One shared coordinate space; rooms are named zone polygons + wall colliders. Smooth hallway audio fades, trivial point-in-zone headcounts, and a clear path from `Вулиця` to `Вогнище`.
- **Separate room scenes with doorway portals:** Each room loads as its own screen. Smaller per-room art and strict isolation, but loses the campus map overview and hallway eavesdropping.
- **Continuous map + sidebar fast-travel:** Walk corridors normally *or* click a friend/room in the sidebar roster to auto-walk or warp over.

## Constraints

- **Scale (up to 20 users, ~10 typical):** Keep the room count capped at these core spaces (3 nostalgia checkpoints + 2 social hubs) so groups stay lively.
- **Data-driven map config:** Define rooms, corridors, doors (`locked`/`unlocked`), sofa/desk seats, and ambient tracks in one JSON config.
- **Host unlock sync:** Broadcast room lock/unlock state via LiveKit Data Channels (and/or room metadata so late joiners immediately see which doors are open).
- **UI language:** **100% Ukrainian** room names, door tooltips, and roster labels.

## Current State (Prototype v1)

### Done
- All 7 rooms configured in `public/js/config/rooms.js` (`1000 × 562.5` coordinate space) with validated `walkablePoly`, `doorways`, `targetSpawn`, `seats`, and `obstacles`.
- Removed `Ведучий` (host lock) panel and default door locks — free roaming immediately after registration in `Фойє`.
- Non-linear hub topology centered on **`«Диванчики»`** (linking `Фойє`, `Актовий зал`, `Танцзал`, `11-Б`, and `Вогнище`).
- Minimized right room-icon rail (`56px`) showing live headcount badge per room and green `✓` / amber `•` activity status dots; expands into `Учасники` (with one-click jump/battle) and `Чекліст` (`localStorage: fy_activity_progress_v1`).
- Moved `lobby_to_divanchiki` onto the real painted bottom-left woven doormat in `lobby.jpg` (`{ x: 282, y: 486 }`), expanded `lobby.walkablePoly`, and updated return spawn (`{ x: 342, y: 446 }`).

### Not Yet Done
- **Re-render 4 interior room backgrounds with real painted doors/doormats:** `divanchiki.jpg`, `concert_hall.jpg`, `choreography.jpg`, and `classroom_11b.jpg` still lack painted doors/corridor openings in the artwork (exits currently overlay walls/plants/sofas). Blocked on image-gen quota cooldown; coordinates in `public/js/config/rooms.js` will need recalibrating afterward.
- Corridor acoustic airlock scenes (replaced in v1 by direct room-to-room doorway fade transitions with ambient crossfades).

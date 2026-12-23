# User Map Movement, Transitions & Social Polish

[← Back to Features](../index.md)

**Status:** done

## Overview

Smooth **free diagonal movement** (WorkAdventure style, not robotic 4-way grid) using **WASD / arrow keys** or **click/tap-to-move**, paired with corridor pathfinding, damped camera follow (+ *whole campus* zoom-out toggle), locked-door collisions, ambient audio crossfades across rooms (street ↔ corridors ↔ `«Диванчики»` ↔ crackling fire at `Вогнище`), **one-click friend teleport/follow** from the sidebar roster, and **floating ephemeral emoji reactions** (`👏`, `😂`, `🥂`) above avatars.

## Pros & Cons

### Pros
- Supports keyboard habits (WASD/arrows), trackpad/tablet users (click-to-move), and latecomers (sidebar teleport/follow).
- Smooth hallway movement preserves organic walk-by chats and room-to-room ambient crossfades.
- Ephemeral emoji reactions let everyone react to the Principal's speech, videos, or QTE runs without interrupting voice.

### Cons
- Multi-room walls, corridors, and locked doors need collision checks + pathfinding so click-to-move doesn't slam into walls.
- Narrow doorways can cause avatars to visually clump together.
- Keyboard movement must pause whenever typing in inputs or playing the Choreography QTE.

## Alternatives

- **Continuous map + simple corridor pathfinding (recommended):** One shared coordinate space with coarse-grid A* or doorway waypoints so clicking inside another unlocked room walks smoothly down the hall. Sync `{x, y, roomId, avatarState, isSpeaking}` over LiveKit Data Channels.
- **Doorway portal fade transitions:** Walking onto a doorway mat fades straight into the next room scene. Zero cross-room pathfinding needed, but loses smooth hallway audio transitions.
- **Hybrid continuous map + sidebar teleport/follow:** Walk normally through corridors *plus* one-click warp/follow from the sidebar roster.

## Constraints

- **Scale (up to 20 users, ~10 typical):** Sync via **LiveKit Data Channels** — lossy/unreliable ~10–15 Hz while moving, plus reliable packets on stop, join, room change, and emoji reactions (zero extra WebSocket server on Orion). Client-side interpolation hides jitter. *(Note: standalone hosted PartyKit shut down Oct 23, 2026.)*
- **Doorway & lock geometry:** Make corridors/doorways 2–3 avatars wide; clamp movement to walkable zones and show a clear Ukrainian tooltip on locked doors.
- **Transition crossfades:** Smoothly crossfade wall-muffle filters and per-zone ambient sound layers over ~0.3–0.8s when crossing doorways.
- **Input safety:** Disable WASD/arrows whenever an input/modal is focused or while the Choreography QTE mini-game is active.
- **UI language:** **100% Ukrainian** toasts, door messages, and sidebar roster actions.

## Current State (Prototype v1)

### Done
- Implemented in `public/js/engine/movement.js` using `event.code` (diagonal WASD/arrow keys work on Ukrainian, English, and other keyboard layouts) + click-to-move with watercolor floor ripples.
- Polygon containment (`pointInPoly` / `clampToPoly`), smooth wall-sliding, circular campfire obstacle push-out, seat snapping, doorway fade transitions with `700ms` cooldown/latch, and `setInputLocked()` during modals and active QTE.
- Automated `pointInPoly` validation passes across all 7 rooms (`ALL VALID` for spawns, doorways, `targetSpawn`, and `barreSlots`).
- One-click jump-to-friend from the `Учасники` drawer, ambient audio crossfades between rooms, and floating ephemeral emoji reactions (`👏`, `😂`, `🥂`, `🔥`, `❤️`).

### Not Yet Done
- LiveKit Data Channel position/emoji sync testing with multiple real browsers (works locally via `SimulatedCrowdTransport` today).

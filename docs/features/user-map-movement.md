# User Map Movement & Room Transitions

[← Back to Features](../index.md)

**Status:** NEW

## Overview

Smooth movement across rooms and corridors using **WASD / arrow keys** or **click/tap-to-move**, paired with smart corridor navigation, gentle camera follow (+ *whole venue* zoom-out toggle), and crisp transition feedback when crossing doorways (audio wall-muffle fade, ambient lighting/music crossfade, and a subtle *"Entered Campfire"* toast). Clicking a room in the Live Room Tracker can optionally auto-walk or jump you to its entrance.

## Pros & Cons

### Pros
- Supports keyboard gamers (WASD/arrows), trackpad/tablet users (click-to-move), and impatient partygoers (tracker quick-go).
- Walking through corridors preserves organic eavesdropping and *"hey, come grab a drink!"* moments.
- Smooth camera follow and doorway audio/music crossfades make switching rooms feel intentional and polished.

### Cons
- Multi-room walls and corridors require collision checks and pathfinding so click-to-move doesn't slam into walls.
- Awkwardly narrow doorways can cause avatars to visually clump together.
- Keyboard movement can accidentally fire while typing in inputs/modals if not guarded.

## Alternatives

- **Continuous map + simple corridor pathfinding (recommended):** Keep one shared coordinate space with coarse-grid A* or doorway waypoints so clicking inside another room walks you smoothly through the hallway. Sync `{x, y, roomId}` over LiveKit Data Channels.
- **Doorway portal fade transitions:** Walking onto a doorway mat triggers a short fade and teleports you into the target room scene. Zero cross-room pathfinding needed, but loses smooth hallway sound transitions.
- **Hybrid continuous map + tracker fast-travel:** Normal walking through corridors plus a one-click *"Go to room"* shortcut from the Room Tracker that either auto-walks or jumps straight to an open spawn spot near the entrance.

## Constraints

- **Scale (~20 users):** Sync via **LiveKit Data Channels** — lossy/unreliable ~10–15 Hz while moving plus reliable packets on stop, join, and room change (zero extra WebSocket server needed on static Orion hosting). Client-side interpolation hides network jitter. *(Note: standalone hosted PartyKit shut down Oct 23, 2026; avoid adding Colyseus/PartyServer unless we need authoritative physics.)*
- **Doorway & wall geometry:** Make corridors/doorways wide enough for 2–3 avatars side-by-side so guests never visually jam entrances; clamp avatars inside walkable zones.
- **Cross-room transition cues:** Crossfade room ambient audio (e.g., campfire crackle ↔ party house music) and wall-muffle filter smoothly over ~0.3–0.8s when crossing a doorway — no harsh volume pops.
- **Anti-stacking & input safety:** Add gentle avatar separation / chair-slot snapping inside rooms, disable WASD/arrows when inputs/modals have focus, and keep camera follow damped so panning doesn't cause motion sickness.

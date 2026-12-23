# Locations: Rooms, Corridors & Live Tracker

[← Back to Features](../index.md)

**Status:** NEW

## Overview

Organize the 2.5D venue into themed **locations** connected by **corridors**, plus a compact **Live Room & People Tracker** HUD so everyone can instantly see where the crowd is and jump over:

- **🔥 Campfire:** Cozy story circle with flickering warm glow and an intimate audio bubble for quiet catch-ups.
- **🍻 Party House:** Lively hangout with optional upbeat background music and pulsing lights for drinks and louder chatter.
- **🎬 Memories Room:** Photo gallery wall + mini cinema with chairs for throwback clips (see [`memories-room.md`](memories-room.md)).
- **🚶 Corridors:** Connecting hallways that act as acoustic airlocks between loud and quiet rooms.
- **📍 Live Room Tracker:** Small corner HUD (e.g., `🔥 Campfire (5) · 🍻 Party House (7) · 🎬 Memories (4) · 🚶 Corridors (2)`) with hoverable names and optional click-to-pan or quick-go.

## Pros & Cons

### Pros
- Lets ~20 classmates naturally split by mood (loud music vs. cozy stories vs. watching photos/clips).
- Corridors cleanly separate acoustic vibes so Party House music never ruins a Campfire conversation.
- The tracker solves the #1 multi-room problem: *"where did everyone go?"*
- Data-driven room zones make adding another location later quick and low-risk.

### Cons
- Too many rooms will dilute ~20 people into empty corners — better to keep the core venue compact (3 main rooms + corridors).
- Each room needs its own floorplan art, props, and wall/doorway coordinates.
- Requires coordinated audio rules (wall muffling + optional per-room ambient music crossfade).

## Alternatives

- **Single continuous pannable map with corridors (recommended):** One shared coordinate space; rooms are simple named zone polygons + wall colliders. Walking through corridors fades voices smoothly, and the tracker is just a tiny point-in-zone count.
- **Separate room scenes with doorway portals:** Each room loads its own screen with a fade transition when stepping into a door. Cleanest visual/audio isolation and smaller per-room assets, but loses the full-venue overview and smooth hallway eavesdropping.
- **Continuous map + Room Tracker fast-travel:** Walk corridors normally *or* click a room in the tracker to auto-walk / jump straight to its doorway.

## Constraints

- **Scale (up to 20 users, ~10 typical):** Stick to **3 main rooms** plus corridors so even ~10 people feel lively (~3–4 per room, or 4–7 when near 20) rather than spread thin.
- **Data-driven map config:** Define rooms, corridors, doorways, chair/spawn slots, and ambient tracks in a single JSON config so adding/tweaking locations doesn't require rewriting movement or tracker code.
- **Acoustic isolation:** Pair room walls/boundaries with a wall-muffle attenuation multiplier (see [`audio-real-voice-physics.md`](audio-real-voice-physics.md)) so sounds don't bleed across walls.
- **UI footprint:** Keep the Live Room Tracker collapsible and unobtrusive on smaller screens.

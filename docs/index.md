# Parallel Talk World

A cozy **2.5D illustrated top-down** spatial voice lounge for our **15th graduation anniversary** — roam freely between themed rooms (Campfire, Party House, Memories Room) connected by corridors, hear people fade naturally with distance and walls (no Teams/Meet mute-button dance), and see where everyone is hanging out.

LiveKit spatial audio starter: [livekit-examples/spatial-audio](https://github.com/livekit-examples/spatial-audio)

## Global Constraints

- **Capacity:** Scale **up to 20 users** (~10 typical concurrent) — still requires an SFU (pure P2P degrades past ~6–8), and must **not route distant audio/video** (dynamically unsubscribe tracks outside hearing range).
- **Budget:** Keep it **$0 / no-budget** (free tiers, open-source, or existing Orion — tiny exceptions only if really needed).
- **Live URL:** `https://solomon-deal.org/parallel-talk-world/` (shared domain) — keep asset links relative or prefixed with `/parallel-talk-world/`.
- **Hosting (flexible):** Currently static files on Orion (`public/` publishes directly — no secrets, no symlinks), but we're not limited to static-only — we can add other free hosting/backend pieces (e.g., Cloudflare Workers/R2, Vercel, or extra services on Orion) as needed.
- **Repo workflow:** Work in a branch → PR to `main` → green `Site` check auto-deploys via `orion-live` (never push directly to `orion-live`).

## Features

`🆕 NEW` new entry · `🚀 go` doing it · `⛔ nogo` not doing · `✅ done` shipped

| Feature | Status | Summary | Main Constraint |
| --- | --- | --- | --- |
| [Visuals: 2.5D Map](features/visuals-25d-map.md) | `NEW` | Illustrated 2.5D top-down venue with y-sorting, shadows & ambient glows | Keep art compressed under `/parallel-talk-world/` & light alongside WebRTC |
| [Locations: Rooms, Corridors & Tracker](features/locations-rooms-and-corridors.md) | `NEW` | Campfire, Party House, Memories Room, corridors & live room headcount HUD | Keep to 3–4 rooms so ~20 people feel lively; data-driven zone config |
| [User Map Movement & Transitions](features/user-map-movement.md) | `NEW` | WASD/click-to-move, corridor pathfinding, smooth room fades & quick-go | Sync ~20 movers via LiveKit data channels; collision & wide doorways |
| [Audio: Real Voice Physics](features/audio-real-voice-physics.md) | `NEW` | Spatial distance falloff, HRTF panning & room/corridor wall muffling | Up to 20 users (~10 typical); unsubscribe distant audio (no routing); Chrome `<audio>` quirk; headphones |
| [Memories Room (Photos & Mini Cinema)](features/memories-room.md) | `NEW` | Photo gallery wall + mini cinema with chairs for throwback clips | Asset hosting/privacy (`public/` is open), bandwidth for ~20 viewers, autoplay |
| [Users Distinction & Camera Rendering](features/users-distinction-camera.md) | `NEW` | Clear identity badges, speaking halos, and smooth webcam rendering | Never subscribe to all 19 videos at once; proximity-only + low-res simulcast |

To add a feature, drop a new `.md` file in [`features/`](features/) (copy [`_template.md`](features/_template.md)) and add a row above.

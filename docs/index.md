# Forever Young

*Repo & live URL: Parallel Talk World (`https://solomon-deal.org/parallel-talk-world/`)*

A cozy **2.5D virtual reunion web app** for our **15th high school graduation anniversary**, inspired by **Центральноукраїнський науковий ліцей / Кіровоградський обласний НВК** (Teatralna St, 7, Kropyvnytskyi · [school site](https://portal.prolisok.org/gimnaziaiii.html)).

Guests spawn outside on **`Вулиця`** as anonymous white blobs, change into school-uniform-inspired avatars with past class memes at **`Реєстрація / Фойє`**, explore a compact sequence of nostalgia rooms (**`Актовий зал`**, **`Хореографічна зала`**, **`Кабінет 11-Б`**), and gather in two main social hubs (**`«Диванчики»`** and outdoor **`Вогнище`**) using real-time spatial proximity audio (no Teams/Meet mute-button dance).

## Global Constraints

- **Capacity:** Scale **up to 20 users** (~10 typical concurrent) — requires an SFU and **must not route distant audio/video** (`autoSubscribe: false` + dynamic proximity unsubscribe).
- **Budget:** Keep it **$0 / no-budget** (free tiers, open-source, or existing Orion — tiny exceptions only if really needed).
- **UI language:** **100% Ukrainian** for all user-facing UI, room names, buttons, dialogs, errors, and agenda items — only the brand name **Forever Young** stays in English.
- **Live URL & flexible hosting:** Currently static files on Orion at `https://solomon-deal.org/parallel-talk-world/` (relative paths or `/parallel-talk-world/` prefix; no secrets or symlinks in `public/`), but open to adding free hosting/backend pieces (Cloudflare Workers/R2, Vercel, or extra Orion services).
- **Repo workflow:** Branch → PR to `main` → green `Site` check auto-deploys via `orion-live` (never push directly to `orion-live`).

## Features

`🆕 NEW` new entry · `🚀 go` doing it · `⛔ nogo` not doing · `✅ done` shipped

| Feature | Status | Summary | Main Constraint |
| --- | --- | --- | --- |
| [Visuals: 2.5D School Map & Ukrainian UI](features/visuals-25d-map.md) | `NEW` | Illustrated 2.5D school campus (y-sorting, shadows, glows, hearing ring) & Ukrainian shell | Only **Forever Young** in English; compressed art under `/parallel-talk-world/` |
| [Onboarding: Street Spawn & Registration](features/onboarding-white-blob-registration.md) | `NEW` | `Вулиця` white blobs → `Реєстрація / Фойє` uniform/meme avatars, mic check, agenda & `localStorage` | Voice gated until registered; `$0` local persistence; fast (<20s) join |
| [Locations: School Rooms, Corridors & Hubs](features/locations-rooms-and-corridors.md) | `NEW` | Locked-door rollout into nostalgia rooms + `«Диванчики»`, `Вогнище` & live roster HUD | Compact map so 10–20 people don't scatter; data-driven room/door config |
| [Room: Актовий зал (Concert Hall & Memories)](features/room-concert-hall.md) | `NEW` | Photo frames, synced video screening, scripted Principal speech, progress bar & Stage Broadcast | No large/copyrighted videos in `public/`; sync & autoplay; volume mix |
| [Room: Хореографічна зала (Ballet QTE)](features/room-choreography-qte.md) | `NEW` | Wall barre rhythm QTE mini-game + live leaderboard with voice staying active | Lock movement only during QTE; `$0` leaderboard via LiveKit data/metadata |
| [Room: Кабінет 11-Б (Math & Book Covers)](features/room-11b-classroom.md) | `NEW` | Math classroom with desk seating & interactive youth book cover gallery | Tighter desk audio rolloff; compressed thumbnails; enough seats for ~10–20 |
| [User Map Movement, Transitions & Polish](features/user-map-movement.md) | `NEW` | Diagonal WASD/click-to-move, corridor pathfinding, ambient crossfades, friend teleport & emoji bursts | LiveKit data channels; wide doorways; disable keys during inputs/QTE |
| [Audio: Real Voice Physics](features/audio-real-voice-physics.md) | `NEW` | Spatial `PannerNode` HRTF/inverse, wall muffling, ambient layers & Stage Broadcast | Up to 20 (~10 typical); `autoSubscribe: false` (no distant routing); Chrome `<audio>` quirk |
| [Users Distinction, Avatars & Cameras](features/users-distinction-camera.md) | `NEW` | White blob → uniform/meme badges, status tags, speaking halos & smooth webcams | Proximity-only video subscription (`autoSubscribe: false`) + low-res simulcast |

To add a feature, drop a new `.md` file in [`features/`](features/) (copy [`_template.md`](features/_template.md)) and add a row above.

### Rooms Composition (Flow)

| Step | Room (UA) | Role | Vibe / Setting | Key Mechanics |
| --- | --- | --- | --- | --- |
| `0` | [`Вулиця` → `Реєстрація / Фойє`](features/onboarding-white-blob-registration.md) | Onboarding | Outside entrance & school lobby desk | White-blob spawn, voice gated → uniform/meme avatar, mic check, `Програма вечора`, `localStorage` |
| `—` | [`Коридори`](features/locations-rooms-and-corridors.md) | Transitions & Locks | Connecting school hallways | Acoustic airlocks, host-controlled locked doors, smooth room-to-room audio crossfades |
| `1` | [`Актовий зал`](features/room-concert-hall.md) | Nostalgia Checkpoint | Stage, seating, photo-frame walls | Throwback photos, synced video screening, scripted Principal speech, progress bar & Stage Broadcast |
| `2` | [`Хореографічна зала`](features/room-choreography-qte.md) | Nostalgia Checkpoint | Mirrors, wooden floor, wall barre | Rhythm QTE mini-game + live leaderboard with proximity voice active |
| `3` | [`Кабінет 11-Б`](features/room-11b-classroom.md) | Nostalgia Checkpoint | Chalkboard, math formulas, desks | Youth book cover gallery, desk seating with tighter audio rolloff |
| `4` | [`«Диванчики»`](features/locations-rooms-and-corridors.md) | Main Social Hub | Long bright hall with sofas & flowers | Primary open hangout; sofa-cluster audio zones reduce neighbor bleed |
| `5` | [`Вогнище`](features/locations-rooms-and-corridors.md) | Final Social Hub | Outdoor night campfire away from school | Drinks & party hangout, animated fire glow, radial voice zone & crackling fire/music bed |

![Forever Young — 15 років випуску (інфографіка)](assets/forever-young-infographic.jpg)

## Suggested Build Phases

1. **Phase 1 — Core Canvas & Spatial Voice:** 2.5D movement, room boundaries, LiveKit + `PannerNode` proximity audio (`autoSubscribe: false`), and 100% Ukrainian UI shell.
2. **Phase 2 — Onboarding Flow:** `Вулиця` white-blob spawn → `Реєстрація / Фойє` desk → school uniform/meme avatar creator → `Програма вечора` sidebar → `localStorage` quick re-entry.
3. **Phase 3 — Nostalgia Rooms:** Door lock/unlock state, `Актовий зал` (Principal speech + progress bar + photo frames + synced video), `Хореографічна зала` (QTE + leaderboard), and `Кабінет 11-Б` (book covers + desk seating).
4. **Phase 4 — Social Hubs & Polish:** `«Диванчики»` and `Вогнище` ambient audio/visuals, floating emoji reactions, friend teleport/follow, and Stage Broadcast controls.

## References

- LiveKit spatial audio starter: [livekit-examples/spatial-audio](https://github.com/livekit-examples/spatial-audio) · School inspiration: [portal.prolisok.org/gimnaziaiii.html](https://portal.prolisok.org/gimnaziaiii.html)
- UX references: Topia (2.5D visuals), WorkAdventure (open-source movement & onboarding), SoWork (2.5D polish), Gather Town (table zones)

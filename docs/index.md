# Forever Young

[Читать на русском](index.ru.md)

*Repo & live URL: Parallel Talk World (`https://solomon-deal.org/parallel-talk-world/`)*

A cozy **2.5D virtual reunion web app** for our **15th high school graduation anniversary**, inspired by **Центральноукраїнський науковий ліцей / Кіровоградський обласний НВК** (Teatralna St, 7, Kropyvnytskyi · [school site](https://portal.prolisok.org/gimnaziaiii.html)).

Guests spawn outside on **`Вулиця`** as anonymous white blobs, customize into school-uniform avatars (gender, hairstyle/tie, footwear, and class meme badge) at **`Реєстрація / Фойє`**, and then **roam freely** across a non-linear campus centered on **`«Диванчики»`** — exploring nostalgia rooms (**`Актовий зал`**, **`Хореографічна зала`**, **`Кабінет 11-Б`**) and outdoor **`Вогнище`** with browser-persisted green-checkmark activity tracking (`localStorage`) and real-time spatial proximity audio (no Teams/Meet mute-button dance).

> **Note:** Prototype v1 (`public/`) is merged into **`main`** and auto-deploys to `https://solomon-deal.org/parallel-talk-world/`. See [Open Items](#prototype-v1-status--open-items-not-done-yet) below for everything still left to finish.

## Global Constraints

- **Capacity:** Scale **up to 20 users** (~10 typical concurrent) — requires an SFU and **must not route distant audio/video** (`autoSubscribe: false` + dynamic proximity unsubscribe).
- **Budget:** Keep it **$0 / no-budget** (free tiers, open-source, or existing Orion — tiny exceptions only if really needed).
- **UI language:** **100% Ukrainian** for all user-facing UI, room names, buttons, dialogs, errors, and checklist items — only the brand name **Forever Young** stays in English.
- **Live URL & flexible hosting:** Currently static files on Orion at `https://solomon-deal.org/parallel-talk-world/` (relative paths `./` only; no secrets or symlinks in `public/`), with option to add free hosting/backend pieces (Cloudflare Workers/R2, Vercel, or extra Orion services).
- **Repo workflow:** Branch → PR to `main` → green `Site` check auto-deploys via `orion-live` (never push directly to `orion-live`).

## Features

`🆕 NEW` new entry · `🚀 go` in progress (Prototype v1 built, open items remain) · `⛔ nogo` not doing · `✅ done` shipped in Prototype v1

| Feature | Status | Summary | Main Constraint / Next Step |
| --- | --- | --- | --- |
| [Visuals: 2.5D School Map & Ukrainian UI](features/visuals-25d-map.md) | `go` | Option B colored-pencil/watercolor 2.5D full-bleed rooms, SVG doors/gates, dashed 2.5D floor ring + `Лінія` toggle | **Open:** re-render 4 interior backgrounds with painted architectural doors/doormats |
| [Onboarding: Street Spawn & Registration](features/onboarding-white-blob-registration.md) | `done` | `Вулиця` white blob → `Фойє` clipboard modal (8 meme badges, gender/hair/tie/footwear, 10s mic loopback, `localStorage`) | Voice/entry gated until registered; `$0` local persistence |
| [Locations: School Rooms, Corridors & Hubs](features/locations-rooms-and-corridors.md) | `go` | Free-roaming non-linear hub (`«Диванчики»`), minimized room-icon rail with headcounts & persistent ✓ checklist | **Open:** painted doors/doormats missing in 4 interior room JPEGs |
| [Room: Актовий зал (Concert Hall & Memories)](features/room-concert-hall.md) | `go` | Principal speech + progress bar, synced video player, 5-photo lightbox w/ ✓ badges, compact circular pins | **Open:** real photos/video, external video hosting, exit doors art |
| [Room: Хореографічна зала (Ballet QTE)](features/room-choreography-qte.md) | `go` | Compact docked QTE panel, Group & 1v1 seeded Battle (private Win/Lose), live dancing avatars at `Станок`, leaderboard | **Open:** multi-user LiveKit QTE sync test, exit doors art |
| [Room: Кабінет 11-Б (Math & Book Covers)](features/room-11b-classroom.md) | `go` | 12 desk seats w/ cluster damping, 6 nostalgic SVG book covers & zoomed discussion prompts | **Open:** optional real book covers, exit doors art |
| [User Map Movement, Transitions & Polish](features/user-map-movement.md) | `done` | Diagonal `event.code` WASD/arrows (UA layout safe), click-to-move, wall-sliding, seat snapping, fade transitions, emoji bursts | LiveKit data channel sync still needs live test |
| [Audio: Real Voice Physics](features/audio-real-voice-physics.md) | `go` | `PannerNode` HRTF/inverse, hard unrouting cutoff + hysteresis, 3-step radius + `Лінія` toggle, 6 looping MP3s, Chrome `<audio>` hook | **Open:** `$0` LiveKit token API & real multi-user WebRTC/echo test |
| [Users Distinction, Avatars & Cameras](features/users-distinction-camera.md) | `go` | White blob → custom SVG uniform/gender/hair/tie/footwear, circular head slot (local cam/photo/SVG), meme badge, speaking halo | **Open:** mount remote WebRTC `<video>` tracks + nearby cap/simulcast test |

To add a feature, drop a new `.md` file in [`features/`](features/) (copy [`_template.md`](features/_template.md)) and add a row above.

### Rooms Composition (Flow)

The prototype now has 12 locations and starts with an avatar studio. The lobby connects to the restroom, gym, library and physics room. The street has table tennis and a path to the smoking area. See [games and avatar agent API](games.ru.md). The original seven-room diagrams below predate this extension.

After registering in **`Реєстрація / Фойє`**, there are **no host-controlled door locks** (`Ведучий` panel was removed) — guests roam freely. **`«Диванчики»`** acts as the central non-linear hub connecting all rooms, and the slim right-hand room-icon rail shows live room headcounts and completion dots (`✓` / `•`).

| Step | Room (UA) | Role | Vibe / Setting | Key Mechanics & Links |
| --- | --- | --- | --- | --- |
| `0а` | [`Вулиця`](features/onboarding-white-blob-registration.md) | Spawn | School entrance outside | White-blob spawn, busy street mumbling MP3, bench seating; links to `Фойє`, `Вогнище` |
| `0б` | [`Реєстрація / Фойє`](features/onboarding-white-blob-registration.md) | Onboarding | Lobby registration desk | Clipboard modal, 8 meme badges, gender/hair/tie/footwear, 10s mic loopback, `localStorage`; painted doormat exit to `Диванчики` + arch to `Актовий зал` |
| `1` | [`Актовий зал`](features/room-concert-hall.md) | Nostalgia Room | Stage, seating, photo walls | Principal speech + progress bar, synced video (`concert_reel.mp4`), 5-photo gallery w/ ✓ badges; links to `Фойє`, `Танцзал`, `Диванчики` |
| `2` | [`Хореографічна зала`](features/room-choreography-qte.md) | Mini-Game Room | Mirrors, wooden barre, floor | Compact docked QTE panel (Group + 1v1 Battle), live dancing avatars at `Станок`, floating `♪`/`♫` notes, `128 BPM` folk MP3; links to `Актовий зал`, `11-Б`, `Диванчики` |
| `3` | [`Кабінет 11-Б`](features/room-11b-classroom.md) | Nostalgia Room | Chalkboard, formulas, 6 desks | 12 desk seats w/ cluster damping, 6 nostalgic SVG book covers & discussion prompts, classroom study MP3; links to `Танцзал`, `Диванчики` |
| `4` | [`«Диванчики»`](features/locations-rooms-and-corridors.md) | Central Social Hub | Sunlit hall with sofas & plants | Non-linear hub linking `Фойє`, `Актовий зал`, `Танцзал`, `11-Б`, `Вогнище`; 15 sofa seats w/ cluster damping, soft jazz + breeze MP3 |
| `5` | [`Вогнище`](features/locations-rooms-and-corridors.md) | Outdoor Social Hub | Night campfire clearing | Fire glow overlay, obstacle push-out, toast hotspot, soft embers + nylon guitar MP3; links to `Диванчики`, `Вулиця` |

![Forever Young — 15 років випуску (інфографіка)](assets/forever-young-infographic.jpg)

## Prototype v1 Status & Open Items (Not Done Yet)

Prototype v1 works locally as a zero-build ES6 app in `public/` with local-only test bots (0 bots on the deployed site, 2 on `localhost`, overridable with `?bots=N`), approved Option B watercolor rooms, and 6 custom looping stereo MP3 ambient tracks. The following items are **explicitly NOT done yet**:

1. **All 7/7 room backgrounds regenerated at full-bleed `1600×900` *(completed)*:**
   - All 7 rooms (`street.jpg`, `lobby.jpg`, `concert_hall.jpg`, `choreography.jpg`, `classroom_11b.jpg`, `divanchiki.jpg`, `campfire.jpg`) now use full-bleed Option B colored-pencil + watercolor artwork with real painted doors/gates, woven doormats, and direct painted-object hitboxes (`hitRect` / `doormatRect`) — zero floating door icon overlays.
   - Avatars scaled up to **`96×132u`** (`6%` width, `65u` head, `54u` separation) calibrated against the painted Concert Hall chairs (`80×94u`).
2. **Live multiplayer backend (`$0` LiveKit token API) & real multi-user testing:**
   - `LiveKitTransport` (`autoSubscribe: false`) is implemented in `public/js/engine/transport.js` and tucked under `<details>` in the `Чекліст` drawer, **but no token-signing Cloudflare Worker/API is deployed yet**.
   - Remote WebRTC `<video>` tracks are **not yet mounted** inside remote avatars / a nearby video strip (only the local camera preview renders inside the local avatar head slot today).
   - Real multi-browser testing for ~10–20 concurrent users (voice echo, spatial cutoff, LiveKit QTE/leaderboard sync, video simulcast) has **not** been run yet.
3. **Replace dummy graduation media assets:**
   - `public/assets/media/photo_1.jpg`–`photo_5.jpg`, `concert_reel.mp4` (18s low-res placeholder), and `book_1.svg`–`book_6.svg` are dummy assets. Replace with consented real class photos, externally hosted/CDN video (no large/copyrighted clips in `public/`), and optional real book covers.

## Suggested Build Phases

1. **Phase 1 — Core Canvas & Spatial Voice *(done locally in v1)*:** 2.5D full-bleed movement, polygon collisions, `PannerNode` proximity audio + 3-position radius & `Лінія` toggle, 6 custom looping MP3s, 100% Ukrainian slim shell.
2. **Phase 2 — Onboarding Flow *(done locally in v1)*:** `Вулиця` white-blob spawn → `Реєстрація / Фойє` clipboard modal → gender/hair/tie/footwear/8 meme badges → 10s mic loopback → `localStorage` quick re-entry.
3. **Phase 3 — Nostalgia Rooms & Free-Roaming Hubs *(done locally in v1)*:** Non-linear `«Диванчики»` hub, minimized room-icon rail w/ headcounts, persistent ✓ checklist, `Актовий зал`, `Хореографічна зала` compact docked QTE + dancing avatars at `Станок`, `Кабінет 11-Б`, and `Вогнище`.
4. **Phase 4 — Art Doors, Real Media & Live Multiplayer *(next / not done)*:** Re-render 4 interior backgrounds with real doors/doormats + recalibrate coords; swap in real consented photos & CDN video; deploy `$0` LiveKit token API; mount remote WebRTC `<video>` tracks; run live 10–20 user test.

## References

- Coded World Map & 16:9 Room Blueprints (for background regeneration): [`docs/world-map/README.md`](world-map/README.md) · [`viewer.html`](world-map/viewer.html) · [`campus-master-map.svg`](world-map/campus-master-map.svg)
- LiveKit spatial audio starter: [livekit-examples/spatial-audio](https://github.com/livekit-examples/spatial-audio) · School inspiration: [portal.prolisok.org/gimnaziaiii.html](https://portal.prolisok.org/gimnaziaiii.html)
- UX references: Topia (2.5D visuals), WorkAdventure (open-source movement & onboarding), SoWork (2.5D polish), Gather Town (table zones)

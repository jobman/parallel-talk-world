# Audio: Real Voice Physics

[← Back to Features](../index.md)

**Status:** go

## Overview

Route every remote participant's microphone through the browser's Web Audio API `PannerNode` over a **LiveKit SFU** so voices pan left/right (`HRTF`) and fade naturally with distance (`inverse` falloff), with a hard unsubscribe cutoff outside hearing range, wall muffling across rooms/corridors, crossfading ambient sound layers, and an optional host **Stage Broadcast** override (e.g., on stage in `Актовий зал`).

## Pros & Cons

### Pros
- Kills the Teams/Meet "please mute yourself" friction — 3–5 groups can talk simultaneously in one room.
- `PannerNode` with `HRTF` is built into modern browsers (zero extra audio dependencies).
- Natural walk-up conversations let everyone roam freely without needing a moderator to manage mics.

### Cons
- Needs an external WebRTC SFU + token-generation API (not pure static HTML).
- Stereo HRTF cues only feel right on headphones; open speakers cause cross-group echo.
- Browser autoplay and Chrome WebRTC routing quirks require careful testing before the event.

## Alternatives

- **LiveKit SFU + `PannerNode` (`HRTF` + `inverse`):** Best spatial realism and directional clarity. Reference: [livekit-examples/spatial-audio](https://github.com/livekit-examples/spatial-audio).
- **LiveKit SFU + simple `GainNode`:** Volume-only distance fade. Simpler code and slightly lower CPU, but loses left/right stereo separation (harder to track who's talking in a crowded group).
- **Pure P2P WebRTC mesh:** Zero media server cost, but breaks down past ~6–8 users — **not viable for ~20 people**.
- **Discrete table/room voice channels:** Zero audio bleed between groups, but loses smooth distance fade and walk-by conversations.

## Constraints

- **Scale (up to 20 users, ~10 typical) & $0 SFU options:** Requires an SFU. **LiveKit Cloud Build tier ($0/mo, no credit card)** gives **5,000 WebRTC participant-minutes/month** as a hard cap (`~10 typical users × 4h ≈ 2,400 min`; up to `20 × 4h = 4,800 min`, no surprise bills — use a separate free project for dev/testing and a fresh one for reunion night). Alternatively, self-host open-source LiveKit Server on Orion ($0 extra, no minute cap; needs admin + UDP/WebRTC ports).
- **Token API ($0, no secrets in `public/`):** LiveKit needs a tiny (~25-line) token-signing endpoint holding the API secret — run it free on a **Cloudflare Worker** (100k req/day free), **Vercel Function**, or directly on Orion.
- **Physics tuning:** Map `(dx, dy)` to `(positionX, 0, positionZ)`; tune `refDistance` (100% volume arm's-length) and `rolloffFactor` so neighboring groups don't bleed.
- **No distant audio routing (hard requirement):** Join with `autoSubscribe: false` and dynamically subscribe/unsubscribe remote audio tracks based on distance + room walls (with a small hysteresis buffer, e.g. subscribe at `≤ R`, unsubscribe at `> R + margin`, to avoid flapping at the edge). Distant voices must **not** be streamed or decoded at all — not just muted to gain `0`.
- **Room, sofa & corridor attenuation:** Apply a wall-muffle multiplier (extra gain drop and/or gentle low-pass filter) across walls/corridors, tighter `rolloffFactor` inside desk/sofa clusters (`Кабінет 11-Б`, `«Диванчики»`), and voice disabled/tiny local bubble for unregistered white blobs on `Вулиця`.
- **Ambient audio layers:** Crossfade subtle zone sound beds (street outside, quiet hall ambiance, crackling fire + party music at `Вогнище`) independently from voice so they never drown out conversations.
- **Stage Broadcast (optional):** Host toggle (from host panel or `Актовий зал` stage) that bypasses distance attenuation temporarily for announcements or toasts.
- **Chrome quirk:** Attach each incoming WebRTC `MediaStream` track to a muted `<audio>` element even when routed through `PannerNode`, or Chrome may drop audio output.
- **Echo prevention:** Show a headphone reminder before joining and keep WebRTC echo cancellation (AEC) & noise suppression (NS) enabled.

## Current State (Prototype v1)

### Done
- Implemented `SpatialAudioEngine` (`public/js/engine/audio-physics.js`) with `HRTF` / `inverse` `PannerNode`, hard unrouting cutoff with `+45` hysteresis, desk/sofa cluster damping + LPF, muted `<audio>` WebRTC hook for Chrome, local mic analyser, and SFX.
- Added **3-position sound radius control** (`Тихо` `0.55×`, `Звич.` `1.0×`, `Зал` `1.65×`, persisted in `localStorage: fy_audio_radius_v1`), tightened room `audioParams`, and added the **`Лінія`** floor-ellipse toggle (`localStorage: fy_show_ring_v1`).
- Generated **6 custom seamless looping stereo MP3 ambient tracks** (`public/assets/audio/`): busy street mumbling, chill lo-fi piano (`Фойє` / `Актовий зал`), `128 BPM` Ukrainian folk dance (`Танцзал`), classroom study noises (`11-Б`), soft jazz + breeze (`«Диванчики»`), and gentle glowing embers + nylon guitar (`Вогнище`).
- Added `SimulatedCrowdTransport` with bot vocal-formant murmurs and plug-in `LiveKitTransport` (`autoSubscribe: false`) hidden under `<details>` in the `Чекліст` drawer.

### Not Yet Done
- **Deploy `$0` LiveKit token-signing API** (Cloudflare Worker / Vercel Function / Orion) and configure a LiveKit Cloud Build (or self-hosted) server URL.
- Real multi-user WebRTC spatial audio, AEC/NS echo, and hard unsubscribe cutoff testing with 10–20 classmates.

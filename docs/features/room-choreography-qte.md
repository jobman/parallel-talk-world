# Room: Хореографічна зала (Ballet Barre QTE & Leaderboard)

[← Back to Features](../index.md)

**Status:** go

## Overview

A playful nostalgia mini-game room inspired by the school's choreographic hall (*Prolisok* heritage) — mirrors, wooden flooring, and a wall-mounted **barre** where avatars line up to exercise. Walking up to the barre triggers a lightweight timing-based **Quick-Time Event (QTE)** challenge connected to a live **room leaderboard**, while spatial proximity voice stays fully active so classmates can laugh, cheer, and talk while playing.

## Pros & Cons

### Pros
- Memorable, interactive icebreaker with friendly competition.
- Keeps live proximity voice open during gameplay so spectators and players share the moment.
- Distinct visual identity (mirrors, barre, wooden floor) breaks up pure conversation rooms.

### Cons
- Keyboard QTE inputs (arrows / WASD / space) must temporarily lock avatar movement while at the barre.
- Variable laptop frame rates and audio latency mean timing windows need to be generous.
- Extra UI polish needed for the live leaderboard and clear hit/miss feedback.

## Alternatives

- **Rhythm/timing key-press QTE at the barre (recommended):** Hit arrow/space prompts as markers cross a target bar, scoring streaks onto the room leaderboard.
- **Click/tap-only QTE:** Easier for tablet/touchscreen guests; works well as a fallback alongside keyboard prompts.
- **Simple emote/dance floor without scoring:** Much faster to build, but less memorable and replayable than a quick QTE challenge.

## Constraints

- **UI language:** **100% Ukrainian** instructions, countdowns, prompts, and leaderboard labels.
- **Budget (\$0) leaderboard:** Sync live scores over LiveKit Data Channels + LiveKit room metadata (or optional free Cloudflare Worker KV if scores must survive a full room restart).
- **Controls & voice:** Pause map movement while QTE mode is active without muting mic or cutting proximity audio; provide an obvious exit button (`Esc` / close).
- **Timing fairness:** Use generous timing windows and `requestAnimationFrame` delta time so slower laptops still feel fair.

## Current State (Prototype v1)

### Done
- Implemented in `public/js/activities/choreography-qte.js` as a **compact floating bottom-right `.qte-docked-panel`** (no full-screen backdrop blur; `148px` falling note track; responsive clearance on narrow viewports).
- Supports **Group Session** and **1v1 Battle** with deterministic `mulberry32(seed)` 4 escalating waves (`128 BPM`), keyboard (`WASD`/arrows/`Space`) + touch pads, and private Win/Lose/Draw confetti overlay strictly for the 2 challengers.
- Participating avatars line up automatically along `ROOMS.choreography.barreSlots` facing the painted mirror/barre (`Станок`), performing live `128 BPM` dance animations + reactive directional moves and floating `♪`/`♫` notes.
- `Рекорди` leaderboard persisted in `localStorage` (`fy_qte_leaderboard_v1`); nearby `Станок` tooltip hides during active QTE play (`is-qte-active`).

### Not Yet Done
- **Re-render `public/assets/rooms/choreography.jpg`** with real painted exit doors & doormats (`Актовий зал`, `11-Б`, `Диванчики`).
- Real multi-user LiveKit Data Channel QTE & shared leaderboard sync testing.

# Onboarding: Street Spawn (Вулиця) & Registration (Реєстрація / Фойє)

[← Back to Features](../index.md)

**Status:** done

## Overview

Progressive arrival flow inspired by the school rule of changing clothes upon entering:
1. **`Вулиця` (Street Spawn):** Guests spawn outside as anonymous, unnamed **white human blobs** (voice disabled or limited to a tiny local bubble) with clear arrows and soft street ambiance guiding them through the main entrance.
2. **`Реєстрація / Фойє` (Registration Desk):** Entering triggers customization — display name, optional short status tag (e.g., current city), **school uniform** options, and **past class memes** as badges/cosmetics, plus a quick mic/headphone check. Completing registration unlocks the sidebar **Event Agenda (`Програма вечора`)** and opens access to the corridors.
3. **Quick re-entry:** Returning guests skip the white-blob phase via `localStorage` and spawn straight inside `Фойє`.

## Pros & Cons

### Pros
- Playful, nostalgic opening ritual directly tied to school memories.
- Doubles as a painless mic test, headphone reminder, and Web Audio unlock gesture before entering crowded rooms.
- `localStorage` persistence prevents annoying re-registration on page refresh.

### Cons
- Adds a tiny bit of friction for latecomers if the registration UI isn't kept fast (<20 seconds).
- Requires preparing a small set of school-uniform sprites and class-meme badges ahead of time.

## Alternatives

- **Interactive street-to-desk walk (recommended for first visit):** Walk as a white blob from `Вулиця` to `Реєстрація`, then customize. Most memorable and sets the tone immediately.
- **Instant join modal on load:** Faster to jump into talking, but loses the whole school-entrance surprise and atmosphere.
- **Hybrid (`localStorage` quick re-entry):** First-timers experience the white-blob walk; refreshes and returning guests spawn straight in `Фойє`.

## Constraints

- **UI language:** **100% Ukrainian** labels, placeholders, buttons, and headphone/mic prompts (only **Forever Young** stays in English).
- **Budget (\$0):** Store returning avatar/name in `localStorage` — no user-accounts database needed.
- **Voice gating:** Keep white blobs muted / restricted to a tiny local bubble on `Вулиця` until registered.
- **Assets & base path:** Keep uniform/meme sprites small, compressed (WebP/SVG), and referenced via relative paths or `/parallel-talk-world/`.

## Current State (Prototype v1)

### Done
- Anonymous cream-white watercolor blob spawn on `Вулиця` (`?` bubble, voice/entry gated until registered).
- Clipboard registration modal (`public/js/activities/onboarding.js`) at `Реєстрація / Фойє` with live full-body avatar preview and 4 school uniform palettes.
- Exact **8 class meme badges (`Бейдж-мем`)**: `Го в CS`, `Зірка Проліску`, `Рибні котлєти :(`, `Черговий`, `Сьогодні пельмєні`, `Готуюсь до ЗНО`, `Блін, домашка...`, `На чілі`.
- Gender customization: **`Дівчинка`** (`Коса` / `Гулька`, plus disabled `Розпущене` with *"З розпущеними не можна!!! Такі правила гімназії"*) and **`Хлопчик`** (`Метелик` / `Краватка`).
- Footwear picker (all rendered on avatar): `Лижі`, `Червоні чоботи`, `Чорні танцювальні чешки`.
- **10-second `MediaRecorder` mic check** with automatic stop, auto-playback loopback, replay, and re-record controls, plus headphone reminder.
- `localStorage` persistence (`fy_profile_v1`) with returning badge card and **`Швидкий вхід у Фойє`** quick re-entry.

### Not Yet Done
- None for core v1 onboarding flow (only broader LiveKit multi-user testing remains under audio/camera specs).

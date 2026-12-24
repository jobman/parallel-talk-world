# Forever Young — Coded World Map & Room Blueprints

This folder is the **single source of truth** for regenerating all 7 room backgrounds cleanly so navigation uses **real painted architectural doors and interactive objects** instead of floating overlay icons.

- **Data spec:** [`campus-spec.json`](campus-spec.json)
- **Master layout SVG:** [`campus-master-map.svg`](campus-master-map.svg)
- **Per-room `1600×900` coded blueprints:** [`rooms/`](rooms/) (`street.svg`, `lobby.svg`, `concert_hall.svg`, `choreography.svg`, `classroom_11b.svg`, `divanchiki.svg`, `campfire.svg`)
- **Interactive explorer & copyable prompts:** [`viewer.html`](viewer.html)
- **Generator & validator:** [`generate-blueprints.mjs`](generate-blueprints.mjs) (`node docs/world-map/generate-blueprints.mjs`)

---

## 1. Current vs Proposed Scale Audit

Current room images float inside 25–40% blank cream paper margins, making rooms feel tight and avatars oversized next to sofas and desks.

| Metric | Current Prototype v1 | Proposed Full-Bleed Blueprint | Why It Feels More Real & Spacious |
| --- | --- | --- | --- |
| Room coordinate space | `1000 × 562.5` (`562,500 u²`) | **`1600 × 900`** (`1,440,000 u²`, `20m × 11.25m`, `1m = 80u`) | True HD 16:9 precision for image generation & click hitboxes |
| Outer paper margin | `25%–40%` blank cream | **`0%`** (edge-to-edge full-bleed) | Every pixel is usable room floor, wall, or scenery |
| Walkable floor share | `16.4%–40.9%` (`street` `16.4%`, `concert_hall` `20.6%`, `campfire` `20.4%`) | **`59.2%–63.1%`** across every room | Comfortable space for 10–20 classmates without crowding |
| Avatar size | `64 × 88u` (head `43.5u` on `1000u`) | **`96 × 132u`** (head `65u`, shadow `65×16u`, `6%` width — calibrated to Concert Hall chairs) | Natural proportion against `80×94u` chairs, sofas, and doors |
| Separation radius | `30u` | **`54u`** | Clear shoulder spacing when standing in a conversation circle |
| Single / double doors | Floating `30×38` icon overlay | **`110u` single / `170u` double** painted door + doormat | Real architectural exits clear of plants, sofas, and rugs |
| Hearing ellipse (`Звич.`) | `135–225u` (on `1000u` wide) | **`145u` (`Тихо`) / `260u` (`Звич.`) / `430u` (`Зал`)** | Balanced room acoustics matching the larger floorplan |

---

## 2. Full-Screen Camera Specification

- **Viewport framing:** Edge-to-edge `cover` scale (`minZoom = 1.0`) — zero blank cream borders around any room.
- **Desktop comfort zoom:** `1.12×` gentle pan clamped to room edges following the local avatar so every door and landmark stays easily reachable on both ultrawide and narrow screens.
- **Mobile/narrow viewports:** Maintain legibility of the player and nearest group while smoothly panning to perimeter doors when walking toward them.

---

## 3. Semantic Color Coding (for Background Regeneration)

Feed the room's `1600×900` coded SVG (exported to PNG) alongside its copyable prompt in [`viewer.html`](viewer.html) to an image model:

| Color | Hex Fill / Stroke | Meaning |
| --- | --- | --- |
| Green | `#E8F5E9` / `#43A047` | Walkable floor (`walkablePoly`) |
| Brown | `#8D6E63` / `#4E342E` | Solid walls, perimeter, masonry |
| Sky Blue | `#B3E5FC` / `#0288D1` | Exterior sunlit windows |
| Red | `#FFCDD2` / `#E53935` | **Real painted doors, gates & woven doormats** (`D01`–`D10`) |
| Orange | `#FFE0B2` / `#FB8C00` | **Interactive background landmarks** (replaces floating pins) |
| Blue | `#BBDEFB` / `#1E88E5` | Seating clusters (sofas, desks, rows, benches, logs) |
| Purple | `#E1BEE7` / `#8E24AA` | Solid obstacles / colliders (fire pit, railing, stage lip) |
| Slate | `#ECEFF1` / `#78909C` | Non-blocking decor / props (strictly clear of doors!) |

---

## 4. Reciprocal Campus Links (`D01`–`D10`)

Every indoor link uses **opposite compass directions** (`N↔S` or `E↔W`) in a planar, non-crossing shared-wall layout:

| Link | From | Edge | To | Edge | Door Style |
| --- | --- | --- | --- | --- | --- |
| `D01` | `street` (`DOOR-STR-LOB`) | `east` | `lobby` (`DOOR-LOB-STR`) | `west` | Arched double school entrance + stone steps |
| `D02` | `street` (`DOOR-STR-CMP`) | `south` | `campfire` (`DOOR-CMP-STR`) | `west` | Iron garden fence gate → pine forest trail |
| `D03` | `lobby` (`DOOR-LOB-HAL`) | `north` | `concert_hall` (`DOOR-HAL-LOB`) | `south` | Grand wooden archway into Concert Hall |
| `D04` | `lobby` (`DOOR-LOB-DIV`) | `east` | `divanchiki` (`DOOR-DIV-LOB`) | `west` | Wooden corridor doorway + woven mat |
| `D05` | `concert_hall` (`DOOR-HAL-CHR`) | `east` | `choreography` (`DOOR-CHR-HAL`) | `west` | Side wooden door w/ brass handle |
| `D06` | `concert_hall` (`DOOR-HAL-DIV`) | `south` | `divanchiki` (`DOOR-DIV-HAL`) | `north` | Wooden double doors w/ transom |
| `D07` | `choreography` (`DOOR-CHR-DIV`) | `south` | `divanchiki` (`DOOR-DIV-CHR`) | `north` | Arched wooden studio door |
| `D08` | `choreography` (`DOOR-CHR-11B`) | `south` | `classroom_11b` (`DOOR-11B-CHR`) | `north` | Wooden classroom corridor door |
| `D09` | `divanchiki` (`DOOR-DIV-11B`) | `east` | `classroom_11b` (`DOOR-11B-DIV`) | `west` | Wooden classroom doorway |
| `D10` | `divanchiki` (`DOOR-DIV-CMP`) | `south` | `campfire` (`DOOR-CMP-DIV`) | `north` | Glass-paned terrace French doors → garden gate |

---

## 5. Object & Door Interaction Matrix (No Floating Overlay Icons)

When the regenerated backgrounds land, replace floating `.fy-pin-btn` icons with invisible hitboxes mapped to each painted object's exact `rect` in `campus-spec.json` + a subtle warm watercolor hover glow and `E` proximity prompt:

| Room | Door / Object Code | Type | Trigger Mode | Action |
| --- | --- | --- | --- | --- |
| `street` | `OBJ-STR-BIKE` | Metal bike rack | `click_or_E` | Nostalgia toast |
| `street` | `OBJ-STR-PLAQUE` | School facade sign | `click_only` | School info dialog |
| `lobby` | `OBJ-LOB-DESK` | Registration desk + clipboard | `click_or_E` | Open onboarding modal |
| `lobby` | `OBJ-LOB-HOOKS` | Coat hook rack | `click_only` | Quick edit avatar uniform |
| `concert_hall` | `OBJ-HAL-SCREEN` | Stage screen & curtains | `click_or_E` | Open synced video screening |
| `concert_hall` | `OBJ-HAL-PODIUM` | Wooden podium & mic | `click_or_E` | Play Principal speech |
| `concert_hall` | `OBJ-HAL-PHOTO-1..5` | 5 framed wall paintings | `click_only` | Open throwback photo lightbox |
| `choreography` | `OBJ-CHR-BARRE` | Wall mirror & ballet barre | `click_or_E` | Dock QTE panel + line up dancers (`BARRE-1..5`) |
| `choreography` | `OBJ-CHR-RECORD` | Vintage record player | `click_or_E` | Show «Пролісок» track toast |
| `choreography` | `OBJ-CHR-GEAR` | Yoga mats / water cooler | `click_only` | Flavor toast |
| `classroom_11b` | `OBJ-11B-BOARD` | Green chalkboard | `click_or_E` | Math joke / nostalgia note |
| `classroom_11b` | `OBJ-11B-BOOKSHELF` | Tall wooden bookshelf | `click_or_E` | Open youth book gallery |
| `divanchiki` | `OBJ-DIV-BOOKCASE` | Low bookcase & lamp | `click_only` | Lounge nostalgia note |
| `campfire` | `OBJ-CMP-CRATE` | Blankets, crate, lantern & mugs | `click_or_E` | Send campfire toast reaction |

---

## 6. How to Regenerate & Migrate

1. Run `node docs/world-map/generate-blueprints.mjs` after any edit to `campus-spec.json` — it validates all 10 reciprocal doors, `pointInPoly`, obstacles, and prop clearances before writing SVGs.
2. Open [`viewer.html`](viewer.html) over HTTP, pick a room tab, copy its **Image-Model Regeneration Prompt**, and attach the matching SVG/PNG blueprint from `rooms/<room>.svg`.
3. Save approved generated `1600×900` (or `1440×810`) JPEGs into `public/assets/rooms/<room>.jpg`.
4. Migrate `public/js/config/rooms.js` to `WORLD_W = 1600, WORLD_H = 900` directly from `campus-spec.json`, switch hotspots/doors to painted-object hitboxes + subtle hover highlight, and set desktop comfort zoom to `1.12`.

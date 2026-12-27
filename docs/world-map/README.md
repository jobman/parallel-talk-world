# Coded World Map & 16:9 Room Blueprints (v2.1 — 14 Rooms · 2nd-Floor Коридор)

This folder is the **single source of truth** for the Forever Young campus layout, doorway reciprocity (`D01`–`D17`), interactive object footprints, hovering wooden room-name tablets, and Option B layout unloading `Фойє` from 7 doors down to 5 clean entrances.

- **Master schema:** [`campus-spec.json`](campus-spec.json) (v2.1.0 — 14 rooms, 17 reciprocal doors)
- **Master planar map:** [`campus-master-map.svg`](campus-master-map.svg) (`2200×1560`, zero crossing links)
- **Per-room coded blueprints:** `rooms/<room_id>.svg` (14 full-bleed `1600×900` SVGs)
- **Interactive inspector:** [`viewer.html`](viewer.html)
- **Generator / validator:** [`generate-blueprints.mjs`](generate-blueprints.mjs) (`node docs/world-map/generate-blueprints.mjs`)

## Minimal Regeneration Strategy

To preserve the approved new visual style and avoid unnecessary image regeneration, only **5 of 13 rooms** need background image work:

| Status | Count | Rooms | Action |
| --- | --- | --- | --- |
| **`KEEP`** | 8 | `concert_hall`, `choreography`, `classroom_11b`, `campfire`, `library`, `physics`, `restroom`, `smoking` | Keep existing `.jpg` untouched. Overlay hovering wooden room-name tablets dynamically. |
| **`PASSAGES ONLY`** | 4 | `street`, `lobby`, `divanchiki`, `gym` | Minimal edit preserving existing room style — add real painted passages/doormats (`street`, `lobby`, `divanchiki`), outdoor ping-pong table (`street`), and indoor rowing machine (`gym`). |
| **`NEW`** | 1 | `canteen` (`Столовка`) | Generate 1 new full-bleed `1600×900` room matching the warm sunlit style of `gym`, `library`, `physics`, and `restroom`. |

## Hovering Wooden Room-Name Tablets

- **Never bake text into `.jpg` artwork.**
- Every doorway (`D01`–`D16`) has a `tabletRect` in `campus-spec.json` marking where a **dynamic illustrated beveled oak wooden plaque** (SVG/CSS) hovers near the entrance.
- Plaque text comes directly from `rooms.js` `labelUa` using a warm Cyrillic serif/engraved school-plaque font so room names can be edited, translated, or added anytime without regenerating art.
- Palette: wood fill `#DFBE93`, beveled edge `#8D6340`, highlight `#F2DCBC`, ink `#3E2723`, outdoor accent `#556E48`.

## Reciprocal Door Matrix (`D01`–`D17`)

| Link | From → To | Passage Kind | Notes |
| --- | --- | --- | --- |
| `D01` | `street` ↔ `lobby` | exterior_double | Main school entrance |
| `D02` | `street` ↔ `campfire` | outdoor_trail | SE wrought-iron gate → pine trail |
| `D03` | `lobby` ↔ `concert_hall` | interior_double | Grand open archway |
| `D04` | `lobby` ↔ `divanchiki` | interior_single | East lounge corridor |
| `D05` | `concert_hall` ↔ `choreography` | interior_single | Side studio door |
| `D06` | `concert_hall` ↔ `divanchiki` | interior_double | Rear hall doors |
| `D07` | `choreography` ↔ `divanchiki` | interior_single | Studio → lounge door |
| `D08` | `choreography` ↔ `classroom_11b` | interior_single | Hallway → 11-B |
| `D09` | `divanchiki` ↔ `classroom_11b` | interior_single | Lounge → 11-B |
| `D10` | `divanchiki` ↔ `campfire` | terrace_double | French terrace doors |
| `D11` | `street` ↔ `smoking` | outdoor_gate | SW wrought-iron gate → `Курилка` |
| `D12` | `lobby` ↔ `restroom` | interior_single | South center flush cutaway → `Туалет` |
| `D13` | `lobby` ↔ `corridor` | interior_stairs | **NW stairs arch → sunlit 2nd-floor `Коридор`** |
| `D14` | `corridor` ↔ `gym` | wing_corridor | **Hallway door → `Качалка`** |
| `D15` | `corridor` ↔ `library` | wing_corridor | **Hallway door → `Бібліотека`** |
| `D16` | `divanchiki` ↔ `canteen` | interior_double | SE dining cutaway → `Столовка` |
| `D17` | `corridor` ↔ `physics` | wing_corridor | **Hallway door → `Кабінет фізики`** |

## Item Inventory — 6 New Rooms & 3 Passage-Updated Rooms

### 1. `gym` — Качалка (`PASSAGES ONLY` — minimal edit)
- **Door:** `DOOR-GYM-LOB` (`D13` → `Фойє`, open corridor doorway)
- **Interactive objects:**
  - `OBJ-GYM-BENCH` (`Жим лежачи` — red bench press rack, barbell, rubber mats)
  - `OBJ-GYM-ROWER` (`Гребний тренажер` — Concept2-style indoor rowing machine on SE sunlit parquet)
- **Props / scenery:** Swedish wall bars, Ukrainian flag, wall-mounted pull-up bar, 2 dumbbell racks, east red flat bench, 2 sunlit east windows

### 2. `library` — Бібліотека (`KEEP`)
- **Door:** `DOOR-LIB-LOB` (`D14` → `Фойє`)
- **Interactive object:** `OBJ-LIB-CHESS` (`Шахи` — reading table, chessboard, 2 green banker lamps)
- **Seats:** 3 chess chairs (`SEAT-LIB-W`, `S`, `E`)
- **Props / scenery:** 3 wooden bookcases with trailing plants, globe cabinet, tall east bookcase, sunlit east window

### 3. `physics` — Кабінет фізики (`KEEP`)
- **Door:** `DOOR-PHY-LOB` (`D15` → `Фойє`)
- **Interactive object:** `OBJ-PHY-DEMO` (`Вікторина з фізики` — teacher demo table with plasma globe, induction coil, bell jar, balance scale)
- **Props / scenery:** 3-panel green chalkboard (atom, solar system, optics), glass lab apparatus cabinet, side bookshelf with flowers & globe, sunlit east window

### 4. `restroom` — Туалет (`KEEP`)
- **Door:** `DOOR-RST-LOB` (`D12` → `Фойє`, open door + doormat)
- **Interactive object:** `OBJ-RST-MIRRORS` (`Дзеркала й умивальники` — 3 mirrors, ceramic sinks, soap, toothbrush, lilac vase)
- **Props / scenery:** 3 teal toilet stalls, cast-iron radiator, hanging striped towel hook, 3 north clerestory windows

### 5. `smoking` — Курилка (`KEEP`, outdoor)
- **Door:** `DOOR-SMK-STR` (`D11` → `Вулиця`, wrought-iron dusk gates with pillar lanterns)
- **Interactive object:** `OBJ-SMK-URN` (`Стара урна` — retro metal ashtray urn)
- **Seats:** 4 bench seats (`smoke_w1..2`, `smoke_e1..2`)
- **Props / scenery:** brick school side facade, evening shade tree

### 6. `canteen` — Їдальня / Столовка (`NEW`)
- **Door:** `DOOR-CNT-DIV` (`D16` → `Диванчики`, wide swinging wooden double doors + doormat)
- **Interactive objects:**
  - `OBJ-CNT-COUNTER` (`Роздаткова лінія` — serving counter, glass sneeze-guard, borscht pot, plates of pelmeni & fish cutlets, trays)
  - `OBJ-CNT-MENU` (`Меню дня` — blank chalkboard wall menu frame; dynamic text overlay in app)
  - `OBJ-CNT-SAMOVAR` (`Чай та компот` — brass tea/kompot urn, glasses, sweet buns, aluminum tray stack)
- **Seats:** 16 seats across 4 wooden dining tables (`canteen_table_1..4`, cluster-damped voice groups)
- **Obstacle:** `OBS-CNT-COUNTER` (serving line front collision)
- **Props / scenery:** dirty tray-return cart (NW), 2 potted plants, 2 sunlit east windows

### Minimal Passage Updates (`PASSAGES ONLY`)
- **`street`:** add `DOOR-STR-SMK` (`D11`, SW wrought-iron gate → `Курилка`, flowerbed shifted west) + `OBJ-STR-PING` (outdoor ping-pong table).
- **`lobby`:** add 3 north wing corridor doors (`D13` `Качалка`, `D14` `Бібліотека`, `D15` `Кабінет фізики`) + south center door (`D12` `Туалет`), shift curved reception desk slightly forward into an open island counter, shift south benches outward, keep west `D01` / east `D04` / NE `D03`.
- **`divanchiki`:** replace small SE south window with wide double cafe doors (`D16` → `Столовка`), nudge yellow sofa slightly north-west for clear walkway, keep all 5 existing doors (`D04`, `D06`, `D07`, `D09`, `D10`).

## Avatar & World Scale (Calibrated to Concert Hall Chairs)

- **Canvas:** `1600×900` full-bleed (`20m × 11.25m`, `1m = 80u`)
- **Avatar:** `96×132u` (`65u` circular head, `54u` standing separation)
- **Doors:** `110u` single / `170u` double
- **Hearing ellipse:** `Тихо 145u` · `Звич. 260u` · `Зал 430u`

/**
 * Forever Young — Room geometry, audio config, uniform palettes,
 * class-meme lapel badges, and colored-pencil portrait heads.
 *
 * Coordinate space for every room: 1000 x 562.5 (exact 16:9 matching 1440x810).
 */

export const WORLD_W = 1000;
export const WORLD_H = 562.5;

export const ROOM_ORDER = [
  'street',
  'lobby',
  'concert_hall',
  'choreography',
  'classroom_11b',
  'divanchiki',
  'campfire',
];

export const SOUND_RADIUS_PRESETS = [
  { id: 'small', labelUa: 'Тихо', shortUa: 'Тихо', scale: 0.55 },
  { id: 'medium', labelUa: 'Звичайний', shortUa: 'Звич.', scale: 1.0 },
  { id: 'large', labelUa: 'Широкий', shortUa: 'Зал', scale: 1.65 },
];

export const ROOMS = {
  street: {
    id: 'street',
    isOutdoor: true,
    icon: '🏫',
    titleUa: 'Вулиця',
    shortUa: 'Вулиця',
    stepLabel: '0а',
    roleUa: 'Вхід до школи',
    bg: './assets/rooms/street.jpg',
    audio: './assets/audio/street_busy_mumbling.mp3',
    audioVolume: 0.42,
    defaultLocked: false,
    ambientTint: 'rgba(243, 214, 152, 0.24)',
    spawn: { x: 585, y: 412 },
    walkablePoly: [
      { x: 195, y: 452 },
      { x: 355, y: 350 },
      { x: 382, y: 315 },
      { x: 444, y: 258 },
      { x: 490, y: 286 },
      { x: 526, y: 296 },
      { x: 562, y: 268 },
      { x: 604, y: 238 },
      { x: 656, y: 222 },
      { x: 728, y: 226 },
      { x: 790, y: 258 },
      { x: 672, y: 332 },
      { x: 668, y: 355 },
      { x: 706, y: 382 },
      { x: 778, y: 412 },
      { x: 928, y: 332 },
      { x: 942, y: 345 },
      { x: 620, y: 508 },
      { x: 595, y: 492 },
      { x: 548, y: 442 },
      { x: 530, y: 408 },
      { x: 328, y: 515 },
      { x: 238, y: 476 },
    ],
    doorways: [
      {
        id: 'to_lobby',
        x: 444,
        y: 278,
        radius: 52,
        targetRoom: 'lobby',
        targetSpawn: { x: 342, y: 348 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'street_to_campfire',
        x: 805,
        y: 412,
        radius: 44,
        targetRoom: 'campfire',
        targetSpawn: { x: 335, y: 405 },
        labelUa: 'Вогнище',
        requiresRegistered: true,
      },
    ],
    seats: [
      {
        id: 'street_bench_1',
        x: 618,
        y: 248,
        labelUa: 'Лавочка біля входу',
        clusterId: 'street_bench',
        facing: 'down',
      },
      {
        id: 'street_bench_2',
        x: 644,
        y: 236,
        labelUa: 'Лавочка біля входу',
        clusterId: 'street_bench',
        facing: 'down',
      },
    ],
    hotspots: [],
    audioParams: {
      refDistance: 50,
      rolloffFactor: 2.2,
      maxDistance: 135,
    },
  },

  lobby: {
    id: 'lobby',
    icon: '📋',
    titleUa: 'Реєстрація / Фойє',
    shortUa: 'Фойє',
    stepLabel: '0б',
    roleUa: 'Знайомство',
    bg: './assets/rooms/lobby.jpg',
    audio: './assets/audio/chill_lofi_piano.mp3',
    audioVolume: 0.28,
    defaultLocked: false,
    ambientTint: 'rgba(241, 200, 146, 0.22)',
    spawn: { x: 345, y: 355 },
    walkablePoly: [
      { x: 185, y: 412 },
      { x: 245, y: 342 },
      { x: 298, y: 296 },
      { x: 356, y: 274 },
      { x: 432, y: 278 },
      { x: 446, y: 304 },
      { x: 528, y: 320 },
      { x: 615, y: 292 },
      { x: 652, y: 272 },
      { x: 702, y: 238 },
      { x: 758, y: 256 },
      { x: 768, y: 300 },
      { x: 875, y: 352 },
      { x: 785, y: 452 },
      { x: 622, y: 542 },
      { x: 372, y: 550 },
      { x: 295, y: 535 },
      { x: 225, y: 485 },
    ],
    doorways: [
      {
        id: 'lobby_to_street',
        x: 298,
        y: 300,
        radius: 46,
        targetRoom: 'street',
        targetSpawn: { x: 472, y: 318 },
        labelUa: 'Вулиця',
        requiresRegistered: false,
      },
      {
        id: 'lobby_to_concert',
        x: 730,
        y: 265,
        radius: 48,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 295, y: 432 },
        labelUa: 'Актовий зал',
        requiresRegistered: true,
      },
      {
        id: 'lobby_to_divanchiki',
        x: 282,
        y: 486,
        radius: 46,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 325, y: 295 },
        labelUa: 'Диванчики',
        requiresRegistered: true,
      },
    ],
    seats: [
      {
        id: 'lobby_bench_1',
        x: 842,
        y: 344,
        labelUa: 'Лавочка у фойє',
        clusterId: 'lobby_bench_top',
        facing: 'left',
      },
      {
        id: 'lobby_bench_2',
        x: 768,
        y: 436,
        labelUa: 'Лавочка у фойє',
        clusterId: 'lobby_bench_mid',
        facing: 'left',
      },
      {
        id: 'lobby_bench_3',
        x: 608,
        y: 528,
        labelUa: 'Лавочка у фойє',
        clusterId: 'lobby_bench_bot',
        facing: 'left',
      },
    ],
    hotspots: [
      {
        id: 'registration_desk',
        type: 'registration',
        x: 558,
        y: 256,
        radius: 112,
        labelUa: 'Реєстрація',
      },
    ],
    audioParams: {
      refDistance: 65,
      rolloffFactor: 1.8,
      maxDistance: 195,
    },
  },

  concert_hall: {
    id: 'concert_hall',
    icon: '🎭',
    titleUa: 'Актовий зал',
    shortUa: 'Актовий зал',
    stepLabel: '1',
    roleUa: 'Спогади',
    bg: './assets/rooms/concert_hall.jpg',
    audio: './assets/audio/chill_lofi_piano.mp3',
    audioVolume: 0.2,
    defaultLocked: false,
    ambientTint: 'rgba(206, 134, 122, 0.2)',
    spawn: { x: 295, y: 432 },
    walkablePoly: [
      { x: 142, y: 376 },
      { x: 220, y: 315 },
      { x: 435, y: 225 },
      { x: 496, y: 234 },
      { x: 856, y: 386 },
      { x: 498, y: 534 },
    ],
    doorways: [
      {
        id: 'concert_to_lobby',
        x: 242,
        y: 420,
        radius: 42,
        targetRoom: 'lobby',
        targetSpawn: { x: 695, y: 295 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'concert_to_choreo',
        x: 795,
        y: 382,
        radius: 44,
        targetRoom: 'choreography',
        targetSpawn: { x: 280, y: 462 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
      {
        id: 'concert_to_divanchiki',
        x: 498,
        y: 496,
        radius: 42,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 500, y: 235 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'hall_l1', x: 306, y: 404, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_l2', x: 355, y: 378, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_l3', x: 402, y: 355, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_c1', x: 486, y: 322, labelUa: 'Ряд 1, центр', clusterId: 'hall_center', facing: 'up' },
      { id: 'hall_c2', x: 538, y: 298, labelUa: 'Ряд 1, центр', clusterId: 'hall_center', facing: 'up' },
      { id: 'hall_c3', x: 584, y: 276, labelUa: 'Ряд 1, центр', clusterId: 'hall_center', facing: 'up' },
      { id: 'hall_r1', x: 552, y: 355, labelUa: 'Ряд 2, центр', clusterId: 'hall_right', facing: 'up' },
      { id: 'hall_r2', x: 602, y: 332, labelUa: 'Ряд 2, центр', clusterId: 'hall_right', facing: 'up' },
      { id: 'hall_r3', x: 678, y: 412, labelUa: 'Задній ряд', clusterId: 'hall_back', facing: 'up' },
      { id: 'hall_r4', x: 728, y: 386, labelUa: 'Задній ряд', clusterId: 'hall_back', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'principal_podium',
        type: 'principal_speech',
        x: 406,
        y: 235,
        radius: 95,
        labelUa: 'Промова директора',
      },
      {
        id: 'stage_screen',
        type: 'video_screen',
        x: 300,
        y: 195,
        radius: 135,
        labelUa: 'Спільне відео',
      },
      {
        id: 'photo_frame_0',
        type: 'photo_frame',
        x: 170,
        y: 262,
        radius: 125,
        labelUa: 'Шкільне фото 1',
        payload: { photoIndex: 0 },
      },
      {
        id: 'photo_frame_1',
        type: 'photo_frame',
        x: 472,
        y: 145,
        radius: 125,
        labelUa: 'Шкільне фото 2',
        payload: { photoIndex: 1 },
      },
      {
        id: 'photo_frame_2',
        type: 'photo_frame',
        x: 625,
        y: 194,
        radius: 125,
        labelUa: 'Шкільне фото 3',
        payload: { photoIndex: 2 },
      },
      {
        id: 'photo_frame_3',
        type: 'photo_frame',
        x: 734,
        y: 240,
        radius: 125,
        labelUa: 'Шкільне фото 4',
        payload: { photoIndex: 3 },
      },
      {
        id: 'photo_frame_4',
        type: 'photo_frame',
        x: 840,
        y: 276,
        radius: 125,
        labelUa: 'Шкільне фото 5',
        payload: { photoIndex: 4 },
      },
    ],
    audioParams: {
      refDistance: 72,
      rolloffFactor: 1.6,
      maxDistance: 215,
    },
  },

  choreography: {
    id: 'choreography',
    icon: '🩰',
    titleUa: 'Хореографічна зала',
    shortUa: 'Танцзал',
    stepLabel: '2',
    roleUa: 'Міні-гра QTE',
    bg: './assets/rooms/choreography.jpg',
    audio: './assets/audio/choreography_ukrainian_folk.mp3',
    audioVolume: 0.36,
    defaultLocked: false,
    ambientTint: 'rgba(232, 189, 126, 0.22)',
    spawn: { x: 465, y: 382 },
    walkablePoly: [
      { x: 120, y: 390 },
      { x: 142, y: 348 },
      { x: 456, y: 170 },
      { x: 498, y: 190 },
      { x: 552, y: 182 },
      { x: 928, y: 386 },
      { x: 625, y: 552 },
      { x: 342, y: 552 },
      { x: 228, y: 498 },
    ],
    doorways: [
      {
        id: 'choreo_to_concert',
        x: 236,
        y: 492,
        radius: 46,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 742, y: 396 },
        labelUa: 'Актовий зал',
        requiresRegistered: false,
      },
      {
        id: 'choreo_to_classroom',
        x: 845,
        y: 392,
        radius: 46,
        targetRoom: 'classroom_11b',
        targetSpawn: { x: 245, y: 382 },
        labelUa: '11-Б',
        requiresRegistered: false,
      },
      {
        id: 'choreo_to_divanchiki',
        x: 515,
        y: 515,
        radius: 44,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 720, y: 390 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
    ],
    barreSlots: [
      { x: 224, y: 312 },
      { x: 282, y: 278 },
      { x: 342, y: 244 },
      { x: 402, y: 212 },
      { x: 454, y: 186 },
    ],
    seats: [
      {
        id: 'choreo_bench_1',
        x: 564,
        y: 192,
        labelUa: 'Лавочка біля вікна',
        clusterId: 'choreo_bench',
        facing: 'down',
      },
      {
        id: 'choreo_bench_2',
        x: 596,
        y: 206,
        labelUa: 'Лавочка біля вікна',
        clusterId: 'choreo_bench',
        facing: 'down',
      },
    ],
    hotspots: [
      {
        id: 'qte_barre',
        type: 'qte_barre',
        x: 282,
        y: 245,
        radius: 105,
        labelUa: 'Станок — QTE та батл',
      },
      {
        id: 'music_info',
        type: 'music_info',
        x: 506,
        y: 148,
        radius: 95,
        labelUa: 'Платівка «Проліску»',
      },
    ],
    audioParams: {
      refDistance: 70,
      rolloffFactor: 1.6,
      maxDistance: 210,
    },
  },

  classroom_11b: {
    id: 'classroom_11b',
    icon: '📐',
    titleUa: 'Кабінет 11-Б',
    shortUa: '11-Б',
    stepLabel: '3',
    roleUa: 'Ностальгія',
    bg: './assets/rooms/classroom_11b.jpg',
    audio: './assets/audio/classroom_11b_study.mp3',
    audioVolume: 0.36,
    defaultLocked: false,
    ambientTint: 'rgba(136, 174, 134, 0.2)',
    spawn: { x: 245, y: 378 },
    walkablePoly: [
      { x: 78, y: 382 },
      { x: 465, y: 175 },
      { x: 515, y: 185 },
      { x: 810, y: 342 },
      { x: 890, y: 386 },
      { x: 922, y: 392 },
      { x: 632, y: 552 },
      { x: 356, y: 552 },
    ],
    doorways: [
      {
        id: 'classroom_to_choreo',
        x: 185,
        y: 418,
        radius: 44,
        targetRoom: 'choreography',
        targetSpawn: { x: 792, y: 405 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
      {
        id: 'classroom_to_divanchiki',
        x: 735,
        y: 492,
        radius: 44,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 280, y: 462 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'd1_a', x: 325, y: 394, labelUa: 'Парта 1 (біля дошки)', clusterId: 'desk_1', facing: 'up' },
      { id: 'd1_b', x: 374, y: 368, labelUa: 'Парта 1 (біля дошки)', clusterId: 'desk_1', facing: 'up' },
      { id: 'd2_a', x: 422, y: 446, labelUa: 'Парта 2 (центр)', clusterId: 'desk_2', facing: 'up' },
      { id: 'd2_b', x: 472, y: 420, labelUa: 'Парта 2 (центр)', clusterId: 'desk_2', facing: 'up' },
      { id: 'd3_a', x: 534, y: 516, labelUa: 'Парта 3 (Камчатка)', clusterId: 'desk_3', facing: 'up' },
      { id: 'd3_b', x: 584, y: 486, labelUa: 'Парта 3 (Камчатка)', clusterId: 'desk_3', facing: 'up' },
      { id: 'd4_a', x: 500, y: 300, labelUa: 'Парта 4 (перший ряд)', clusterId: 'desk_4', facing: 'up' },
      { id: 'd4_b', x: 552, y: 274, labelUa: 'Парта 4 (перший ряд)', clusterId: 'desk_4', facing: 'up' },
      { id: 'd5_a', x: 604, y: 356, labelUa: 'Парта 5 (біля вікна)', clusterId: 'desk_5', facing: 'up' },
      { id: 'd5_b', x: 656, y: 326, labelUa: 'Парта 5 (біля вікна)', clusterId: 'desk_5', facing: 'up' },
      { id: 'd6_a', x: 708, y: 408, labelUa: 'Парта 6 (біля шафи)', clusterId: 'desk_6', facing: 'up' },
      { id: 'd6_b', x: 758, y: 378, labelUa: 'Парта 6 (біля шафи)', clusterId: 'desk_6', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'bookshelf',
        type: 'book_gallery',
        x: 856,
        y: 305,
        radius: 120,
        labelUa: 'Книги нашої юності',
      },
    ],
    audioParams: {
      refDistance: 58,
      rolloffFactor: 2.2,
      maxDistance: 180,
      clusterDamping: 0.34,
    },
  },

  divanchiki: {
    id: 'divanchiki',
    icon: '🛋️',
    titleUa: '«Диванчики»',
    shortUa: 'Диванчики',
    stepLabel: '4',
    roleUa: 'Головний хол',
    bg: './assets/rooms/divanchiki.jpg',
    audio: './assets/audio/divanchiki_soft_jazz_breeze.mp3',
    audioVolume: 0.34,
    defaultLocked: false,
    ambientTint: 'rgba(237, 179, 148, 0.22)',
    spawn: { x: 488, y: 365 },
    walkablePoly: [
      { x: 88, y: 360 },
      { x: 108, y: 295 },
      { x: 222, y: 238 },
      { x: 325, y: 225 },
      { x: 368, y: 175 },
      { x: 465, y: 132 },
      { x: 545, y: 138 },
      { x: 642, y: 192 },
      { x: 750, y: 245 },
      { x: 820, y: 256 },
      { x: 922, y: 328 },
      { x: 902, y: 392 },
      { x: 695, y: 505 },
      { x: 615, y: 552 },
      { x: 350, y: 552 },
      { x: 236, y: 498 },
    ],
    doorways: [
      {
        id: 'divanchiki_to_lobby',
        x: 215,
        y: 248,
        radius: 42,
        targetRoom: 'lobby',
        targetSpawn: { x: 342, y: 446 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_concert',
        x: 500,
        y: 146,
        radius: 42,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 498, y: 442 },
        labelUa: 'Актовий зал',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_choreo',
        x: 705,
        y: 492,
        radius: 42,
        targetRoom: 'choreography',
        targetSpawn: { x: 515, y: 455 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_classroom',
        x: 242,
        y: 494,
        radius: 46,
        targetRoom: 'classroom_11b',
        targetSpawn: { x: 695, y: 458 },
        labelUa: '11-Б',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_campfire',
        x: 752,
        y: 254,
        radius: 42,
        targetRoom: 'campfire',
        targetSpawn: { x: 462, y: 418 },
        labelUa: 'Вогнище',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'sl_1', x: 115, y: 326, labelUa: 'Кремовий диван', clusterId: 'sofa_left', facing: 'right' },
      { id: 'sl_2', x: 150, y: 300, labelUa: 'Кремовий диван', clusterId: 'sofa_left', facing: 'right' },
      { id: 'sl_3', x: 186, y: 275, labelUa: 'Кремовий диван', clusterId: 'sofa_left', facing: 'right' },

      { id: 'stl_1', x: 392, y: 200, labelUa: 'М’ятний диван', clusterId: 'sofa_top_left', facing: 'down' },
      { id: 'stl_2', x: 425, y: 178, labelUa: 'М’ятний диван', clusterId: 'sofa_top_left', facing: 'down' },
      { id: 'stl_3', x: 458, y: 158, labelUa: 'М’ятний диван', clusterId: 'sofa_top_left', facing: 'down' },

      { id: 'str_1', x: 552, y: 158, labelUa: 'Теракотовий диван', clusterId: 'sofa_top_right', facing: 'down' },
      { id: 'str_2', x: 588, y: 180, labelUa: 'Теракотовий диван', clusterId: 'sofa_top_right', facing: 'down' },
      { id: 'str_3', x: 624, y: 200, labelUa: 'Теракотовий диван', clusterId: 'sofa_top_right', facing: 'down' },

      { id: 'sr_1', x: 816, y: 280, labelUa: 'Жовтий диван', clusterId: 'sofa_right', facing: 'left' },
      { id: 'sr_2', x: 852, y: 304, labelUa: 'Жовтий диван', clusterId: 'sofa_right', facing: 'left' },
      { id: 'sr_3', x: 886, y: 328, labelUa: 'Жовтий диван', clusterId: 'sofa_right', facing: 'left' },

      { id: 'sb_1', x: 590, y: 535, labelUa: 'Нижній диван', clusterId: 'sofa_bottom', facing: 'up' },
      { id: 'sb_2', x: 628, y: 505, labelUa: 'Нижній диван', clusterId: 'sofa_bottom', facing: 'up' },
      { id: 'sb_3', x: 666, y: 478, labelUa: 'Нижній диван', clusterId: 'sofa_bottom', facing: 'up' },
    ],
    hotspots: [],
    audioParams: {
      refDistance: 62,
      rolloffFactor: 2.0,
      maxDistance: 190,
      clusterDamping: 0.36,
    },
  },

  campfire: {
    id: 'campfire',
    isOutdoor: true,
    icon: '🔥',
    titleUa: 'Вогнище',
    shortUa: 'Вогнище',
    stepLabel: '5',
    roleUa: 'Вечірнє вогнище',
    bg: './assets/rooms/campfire.jpg',
    audio: './assets/audio/campfire_wood_guitar.mp3',
    audioVolume: 0.48,
    defaultLocked: false,
    ambientTint: 'rgba(118, 128, 178, 0.28)',
    spawn: { x: 462, y: 418 },
    walkablePoly: [
      { x: 215, y: 350 },
      { x: 265, y: 268 },
      { x: 400, y: 232 },
      { x: 500, y: 218 },
      { x: 610, y: 236 },
      { x: 735, y: 270 },
      { x: 785, y: 342 },
      { x: 738, y: 432 },
      { x: 615, y: 472 },
      { x: 498, y: 492 },
      { x: 382, y: 472 },
      { x: 265, y: 428 },
    ],
    obstacles: [
      { x: 500, y: 325, radius: 54 },
    ],
    doorways: [
      {
        id: 'campfire_to_divanchiki',
        x: 500,
        y: 472,
        radius: 42,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 702, y: 298 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
      {
        id: 'campfire_to_street',
        x: 278,
        y: 392,
        radius: 42,
        targetRoom: 'street',
        targetSpawn: { x: 745, y: 428 },
        labelUa: 'Вулиця',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'fire_1', x: 400, y: 272, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'down' },
      { id: 'fire_2', x: 598, y: 272, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'down' },
      { id: 'fire_3', x: 316, y: 322, labelUa: 'Пеньок біля вогнища', clusterId: 'fire_circle', facing: 'right' },
      { id: 'fire_4', x: 678, y: 328, labelUa: 'Колода біля вогнища', clusterId: 'fire_circle', facing: 'left' },
      { id: 'fire_5', x: 392, y: 416, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'up' },
      { id: 'fire_6', x: 612, y: 416, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'campfire_cheers',
        type: 'cheers',
        x: 758,
        y: 245,
        radius: 120,
        labelUa: 'Тост біля вогнища',
      },
    ],
    audioParams: {
      refDistance: 78,
      rolloffFactor: 1.5,
      maxDistance: 225,
    },
  },
};

export const UNIFORMS = [
  {
    id: 'navy_classic',
    nameUa: 'Класична синя',
    jacket: '#4d6180',
    collar: '#fbf5e8',
    tie: '#b95852',
    skirtOrPants: '#384760',
    accent: '#d8b26a',
  },
  {
    id: 'burgundy_lyceum',
    nameUa: 'Бордова ліцейна',
    jacket: '#8b4b52',
    collar: '#fcf6ea',
    tie: '#4a647c',
    skirtOrPants: '#5b3940',
    accent: '#e0b973',
  },
  {
    id: 'forest_vintage',
    nameUa: 'Смарагдова вінтажна',
    jacket: '#4f7361',
    collar: '#faf3e4',
    tie: '#c68d4b',
    skirtOrPants: '#3c5347',
    accent: '#e2c27e',
  },
  {
    id: 'cream_retro',
    nameUa: 'Кремова святкова',
    jacket: '#e7dac2',
    collar: '#fffaf0',
    tie: '#9a5a4e',
    skirtOrPants: '#6b5a4d',
    accent: '#c29258',
  },
];

export const MEME_BADGES = [
  { id: 'go_cs', icon: '🎮', labelUa: 'Го в CS' },
  { id: 'prolisok_star', icon: '🩰', labelUa: 'Зірка Проліску' },
  { id: 'fish_cutlets', icon: '🐟', labelUa: 'Рибні котлєти :(' },
  { id: 'duty_student', icon: '🧹', labelUa: 'Черговий' },
  { id: 'pelmeni_today', icon: '🥟', labelUa: 'Сьогодні пельмєні' },
  { id: 'zno_prep', icon: '📚', labelUa: 'Готуюсь до ЗНО' },
  { id: 'homework_panic', icon: '😱', labelUa: 'Блін, домашка...' },
  { id: 'on_chill', icon: '😎', labelUa: 'На чілі' },
];

export const GENDERS = [
  { id: 'girl', icon: '👧', labelUa: 'Дівчинка' },
  { id: 'boy', icon: '👦', labelUa: 'Хлопчик' },
];

export const GIRL_HAIRSTYLES = [
  { id: 'braid', icon: '🎀', labelUa: 'Коса' },
  { id: 'bun', icon: '🥨', labelUa: 'Гулька' },
];

export const BOY_ACCESSORIES = [
  { id: 'bowtie', icon: '🎀', labelUa: 'Метелик' },
  { id: 'tie', icon: '👔', labelUa: 'Краватка' },
];

export const FOOTWEAR = [
  { id: 'skis', icon: '🎿', labelUa: 'Лижі' },
  { id: 'red_boots', icon: '👢', labelUa: 'Червоні чоботи' },
  { id: 'black_cheshky', icon: '🩰', labelUa: 'Чорні танцювальні чешки' },
];

export const PORTRAIT_HEADS = [
  {
    id: 'olena_bob',
    nameUa: 'Каштанове каре',
    bg: '#f7e4cf',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#f7e4cf"/>
      <circle cx="40" cy="40" r="34" fill="#fceee0" opacity="0.55"/>
      <path d="M18 42 C18 20, 30 12, 40 12 C52 12, 62 21, 62 42 C63 54, 60 62, 55 66 L25 66 C20 62, 17 53, 18 42 Z" fill="#7d4f38" stroke="#573a2b" stroke-width="2" stroke-linejoin="round"/>
      <path d="M29 62 Q40 69 51 62 L51 74 L29 74 Z" fill="#f1cfb4" stroke="#573a2b" stroke-width="1.6"/>
      <ellipse cx="40" cy="42" rx="18" ry="20" fill="#f6d5ba" stroke="#573a2b" stroke-width="1.8"/>
      <path d="M22 36 C25 22, 42 18, 56 26 C57 29, 58 34, 58 37 C52 30, 44 27, 36 28 C29 29, 25 32, 22 36 Z" fill="#7d4f38" stroke="#573a2b" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M28 24 C34 20, 44 19, 50 22" fill="none" stroke="#a67255" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
      <rect x="49" y="25" width="9" height="4" rx="2" transform="rotate(24 53 27)" fill="#f2c46d" stroke="#573a2b" stroke-width="1.2"/>
      <ellipse cx="30" cy="47" rx="4.2" ry="2.4" fill="#ea9b8a" opacity="0.45"/>
      <ellipse cx="50" cy="47" rx="4.2" ry="2.4" fill="#ea9b8a" opacity="0.45"/>
      <path d="M29 37 Q33 35 36 37" fill="none" stroke="#573a2b" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M44 37 Q47 35 51 37" fill="none" stroke="#573a2b" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="33" cy="42" r="2.2" fill="#462e23"/>
      <circle cx="47" cy="42" r="2.2" fill="#462e23"/>
      <circle cx="33.8" cy="41.2" r="0.8" fill="#fffaf0"/>
      <circle cx="47.8" cy="41.2" r="0.8" fill="#fffaf0"/>
      <path d="M39.5 44.5 Q41 46.5 39 47.5" fill="none" stroke="#b98667" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M34 52 Q40 56.5 46 52" fill="none" stroke="#8a4d3f" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'taras_glasses',
    nameUa: 'В окулярах',
    bg: '#dfe8da',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#dfe8da"/>
      <circle cx="40" cy="40" r="34" fill="#edf2e9" opacity="0.6"/>
      <path d="M29 61 L51 61 L52 74 L28 74 Z" fill="#ecc7a8" stroke="#573a2b" stroke-width="1.6"/>
      <ellipse cx="40" cy="43" rx="18" ry="19.5" fill="#f3cfa8" stroke="#573a2b" stroke-width="1.8"/>
      <path d="M21 38 C19 24, 29 14, 41 14 C53 14, 62 23, 59 38 C56 31, 52 25, 45 25 C40 25, 36 28, 30 27 C25 27, 23 32, 21 38 Z" fill="#594033" stroke="#3f2c22" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M27 20 C33 17, 45 16, 51 20" fill="none" stroke="#876654" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
      <path d="M22 41 C19.5 41, 19.5 47, 22.5 47" fill="#f3cfa8" stroke="#573a2b" stroke-width="1.4"/>
      <path d="M58 41 C60.5 41, 60.5 47, 57.5 47" fill="#f3cfa8" stroke="#573a2b" stroke-width="1.4"/>
      <ellipse cx="30" cy="48.5" rx="3.8" ry="2" fill="#e59783" opacity="0.4"/>
      <ellipse cx="50" cy="48.5" rx="3.8" ry="2" fill="#e59783" opacity="0.4"/>
      <circle cx="32.5" cy="42.5" r="2" fill="#3f2c22"/>
      <circle cx="47.5" cy="42.5" r="2" fill="#3f2c22"/>
      <circle cx="33.2" cy="41.7" r="0.7" fill="#fffaf0"/>
      <circle cx="48.2" cy="41.7" r="0.7" fill="#fffaf0"/>
      <circle cx="32.5" cy="42.5" r="6.6" fill="rgba(255,252,244,0.28)" stroke="#9e7445" stroke-width="1.8"/>
      <circle cx="47.5" cy="42.5" r="6.6" fill="rgba(255,252,244,0.28)" stroke="#9e7445" stroke-width="1.8"/>
      <line x1="39.1" y1="42.5" x2="40.9" y2="42.5" stroke="#9e7445" stroke-width="1.8"/>
      <line x1="25.9" y1="41.5" x2="22.4" y2="40.5" stroke="#9e7445" stroke-width="1.5"/>
      <line x1="54.1" y1="41.5" x2="57.6" y2="40.5" stroke="#9e7445" stroke-width="1.5"/>
      <path d="M27.5 34 Q32 32 36 34" fill="none" stroke="#4d372c" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M44 34 Q48 32 52.5 34" fill="none" stroke="#4d372c" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M35 53 Q40.5 57 46 52.5" fill="none" stroke="#7c4738" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'iryna_braid',
    nameUa: 'Русява коса',
    bg: '#ebe1ec',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#ebe1ec"/>
      <circle cx="40" cy="40" r="34" fill="#f6eff7" opacity="0.6"/>
      <path d="M21 44 C20 22, 30 13, 41 13 C52 13, 60 22, 59 42 C58 51, 56 58, 52 62 L24 62 C21 56, 21 50, 21 44 Z" fill="#c99a5c" stroke="#6c4d2d" stroke-width="1.8"/>
      <path d="M51 50 C58 54, 57 62, 53 69 C50 72, 46 70, 48 63 Z" fill="#c99a5c" stroke="#6c4d2d" stroke-width="1.6"/>
      <path d="M48 63 Q51 64 53 63" fill="none" stroke="#6c4d2d" stroke-width="1.4"/>
      <path d="M47 68 Q50 69 52 67" fill="none" stroke="#a64b52" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M29 61 L50 61 L50 74 L29 74 Z" fill="#f3d2b8" stroke="#5c4030" stroke-width="1.6"/>
      <ellipse cx="40" cy="42" rx="17.5" ry="19.5" fill="#f8dac1" stroke="#5c4030" stroke-width="1.8"/>
      <path d="M22 36 C25 22, 40 16, 56 26 C57 29, 57 34, 57 37 C50 31, 43 27, 36 29 C30 30, 26 33, 22 36 Z" fill="#d5a86b" stroke="#6c4d2d" stroke-width="1.6"/>
      <circle cx="28" cy="46.5" r="0.8" fill="#c78a6a" opacity="0.65"/>
      <circle cx="31" cy="48" r="0.7" fill="#c78a6a" opacity="0.6"/>
      <circle cx="51" cy="46.5" r="0.8" fill="#c78a6a" opacity="0.65"/>
      <circle cx="48" cy="48" r="0.7" fill="#c78a6a" opacity="0.6"/>
      <ellipse cx="30" cy="46.5" rx="4" ry="2.2" fill="#ed9b8d" opacity="0.4"/>
      <ellipse cx="50" cy="46.5" rx="4" ry="2.2" fill="#ed9b8d" opacity="0.4"/>
      <circle cx="33" cy="41.5" r="2.1" fill="#4f6052"/>
      <circle cx="47" cy="41.5" r="2.1" fill="#4f6052"/>
      <circle cx="33.8" cy="40.8" r="0.8" fill="#fffdf8"/>
      <circle cx="47.8" cy="40.8" r="0.8" fill="#fffdf8"/>
      <path d="M29 36.2 Q33 34.5 36.5 36.5" fill="none" stroke="#855e36" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M43.5 36.5 Q47 34.5 51 36.2" fill="none" stroke="#855e36" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M35 51.8 Q40 56 45 51.8" fill="none" stroke="#995348" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'dmytro_curly',
    nameUa: 'Хвилясті кучері',
    bg: '#dce7ef',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#dce7ef"/>
      <circle cx="40" cy="40" r="34" fill="#edf3f8" opacity="0.6"/>
      <path d="M29 61 L51 61 L52 74 L28 74 Z" fill="#e8c3a5" stroke="#573a2b" stroke-width="1.6"/>
      <ellipse cx="40" cy="44" rx="18" ry="19" fill="#f1cfb2" stroke="#573a2b" stroke-width="1.8"/>
      <path d="M18 35 C15 26, 21 19, 27 20 C29 12, 41 10, 47 16 C55 12, 64 19, 60 28 C64 33, 62 41, 56 42 C56 34, 52 29, 44 29 C38 29, 32 27, 27 31 C23 34, 22 38, 22 42 C18 40, 17 37, 18 35 Z" fill="#9a5d3b" stroke="#5d3622" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M32 18 C36 16, 41 17, 43 20" fill="none" stroke="#c3845b" stroke-width="1.7" stroke-linecap="round" opacity="0.65"/>
      <ellipse cx="30" cy="49" rx="3.8" ry="2.1" fill="#e5937f" opacity="0.38"/>
      <ellipse cx="50" cy="49" rx="3.8" ry="2.1" fill="#e5937f" opacity="0.38"/>
      <circle cx="33" cy="43" r="2.2" fill="#413127"/>
      <circle cx="47" cy="43" r="2.2" fill="#413127"/>
      <circle cx="33.7" cy="42.2" r="0.75" fill="#fffaf0"/>
      <circle cx="47.7" cy="42.2" r="0.75" fill="#fffaf0"/>
      <path d="M28 36.5 Q32 34 36.5 36" fill="none" stroke="#663c27" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M43.5 36.5 Q48 34 52 37" fill="none" stroke="#663c27" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M35.5 53 Q42 56.5 47 51.5" fill="none" stroke="#7d4436" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'sofia_bun',
    nameUa: 'Затишний пучок',
    bg: '#f2dfe1',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#f2dfe1"/>
      <circle cx="40" cy="40" r="34" fill="#faf0f1" opacity="0.6"/>
      <circle cx="40" cy="14" r="9.5" fill="#49332d" stroke="#2f201c" stroke-width="1.7"/>
      <line x1="27" y1="18" x2="53" y2="10" stroke="#c59457" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="53.5" cy="9.8" r="2" fill="#d9b173" stroke="#5d4227" stroke-width="1"/>
      <path d="M29 61 L51 61 L51 74 L29 74 Z" fill="#ebd0ba" stroke="#553b2f" stroke-width="1.6"/>
      <path d="M21 43 C20 26, 29 17, 40 17 C51 17, 60 26, 59 43 C58 50, 56 54, 53 56 L27 56 C24 54, 22 50, 21 43 Z" fill="#49332d" stroke="#2f201c" stroke-width="1.7"/>
      <ellipse cx="40" cy="43.5" rx="17.5" ry="19" fill="#f4d7bf" stroke="#553b2f" stroke-width="1.8"/>
      <path d="M23 36 C28 24, 38 22, 40 27 C42 22, 52 24, 57 36 C51 30, 44 29, 40 31 C36 29, 29 30, 23 36 Z" fill="#49332d" stroke="#2f201c" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="29.5" cy="48" rx="4.2" ry="2.2" fill="#ea9390" opacity="0.42"/>
      <ellipse cx="50.5" cy="48" rx="4.2" ry="2.2" fill="#ea9390" opacity="0.42"/>
      <path d="M29 37.5 Q33 36 36.5 37.8" fill="none" stroke="#3c2822" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M43.5 37.8 Q47 36 51 37.5" fill="none" stroke="#3c2822" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M30 43.2 Q33 40.8 36 43.2" fill="none" stroke="#33221d" stroke-width="2" stroke-linecap="round"/>
      <path d="M44 43.2 Q47 40.8 50 43.2" fill="none" stroke="#33221d" stroke-width="2" stroke-linecap="round"/>
      <path d="M35.5 52.8 Q40 56 44.5 52.8" fill="none" stroke="#994b4a" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'andrii_wave',
    nameUa: 'Тепла усмішка',
    bg: '#f4eccd',
    svg: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="80" height="80" fill="#f4eccd"/>
      <circle cx="40" cy="40" r="34" fill="#fbf7e6" opacity="0.6"/>
      <path d="M29 61 L51 61 L52 74 L28 74 Z" fill="#ebc7a5" stroke="#573a2b" stroke-width="1.6"/>
      <ellipse cx="40" cy="43.5" rx="18" ry="19.5" fill="#f5d3b2" stroke="#573a2b" stroke-width="1.8"/>
      <path d="M21 40 C20 26, 26 16, 39 14 C52 12, 62 18, 61 30 C60 34, 58 37, 57 39 C54 30, 48 26, 40 28 C33 29, 26 30, 21 40 Z" fill="#7c5233" stroke="#4f3320" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M30 20 C38 15, 49 16, 55 21" fill="none" stroke="#aa764f" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
      <ellipse cx="29.5" cy="48.5" rx="4" ry="2.2" fill="#e6917d" opacity="0.4"/>
      <ellipse cx="50.5" cy="48.5" rx="4" ry="2.2" fill="#e6917d" opacity="0.4"/>
      <circle cx="33" cy="42" r="2.2" fill="#5e4028"/>
      <circle cx="47" cy="42" r="2.2" fill="#5e4028"/>
      <circle cx="33.8" cy="41.2" r="0.8" fill="#fffaf0"/>
      <circle cx="47.8" cy="41.2" r="0.8" fill="#fffaf0"/>
      <path d="M28.5 35.8 Q33 33.8 36.8 35.5" fill="none" stroke="#5c3b25" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M43.2 35.5 Q47 33.8 51.5 35.8" fill="none" stroke="#5c3b25" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M33.5 51.5 Q40 58 46.5 51.5 Z" fill="#fff8ee" stroke="#7d4436" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,
  },
];

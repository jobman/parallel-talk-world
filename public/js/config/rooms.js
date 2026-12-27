/**
 * Forever Young — Room geometry (1600x900 full-bleed), audio config,
 * uniform palettes, class-meme lapel badges, and watercolor portrait heads.
 *
 * Coordinate space for every room: 1600 x 900 (20m x 11.25m, 1m = 80u).
 * Doors & interactive objects use hitRect/doormatRect aligned directly to the
 * painted architectural backgrounds (see docs/world-map/README.md).
 */

export const WORLD_W = 1600;
export const WORLD_H = 900;

export const ROOM_ORDER = [
  'street',
  'lobby',
  'corridor',
  'concert_hall',
  'choreography',
  'classroom_11b',
  'divanchiki',
  'campfire',
  'restroom',
  'smoking',
  'gym', 'library', 'physics', 'canteen',
];

export const SOUND_RADIUS_PRESETS = [
  { id: 'small', labelUa: 'Тихо', shortUa: 'Тихо', scale: 0.55 },
  { id: 'medium', labelUa: 'Звичайний', shortUa: 'Звич.', scale: 1.0 },
  { id: 'large', labelUa: 'Широкий', shortUa: 'Зал', scale: 1.65 },
];

function gameRoom(id, title, icon, stepLabel, type, labelUa, returnX) {
  return {
    id, titleUa: title, shortUa: title, icon, stepLabel, roleUa: labelUa,
    bg: './assets/rooms/' + id + '.jpg',
    audio: './assets/audio/chill_lofi_piano.mp3', audioVolume: 0.16,
    defaultLocked: false, ambientTint: 'rgba(255,211,140,0.1)',
    spawn: { x: 725, y: 675 },
    walkablePoly: [{x:115,y:370},{x:260,y:370},{x:360,y:525},
      {x:1360,y:525},{x:1470,y:810},{x:90,y:810}],
    obstacles: [], seats: [],
    doorways: [{
      id: id + '_to_corridor', x:190, y:410, radius:70,
      hitRect:{x:45,y:65,w:255,h:410}, doormatRect:{x:110,y:365,w:165,h:110},
      tabletPos:{x:185,y:66,scale:0.9},
      targetRoom:'corridor', targetSpawn:{x:returnX,y:460},
      labelUa:'Коридор', requiresRegistered:true,
    }],
    hotspots:[{id:type,type,labelUa,x:810,y:490,radius:160,
      hitRect:{x:550,y:130,w:550,h:390}}],
    audioParams:{refDistance:95,rolloffFactor:1.8,maxDistance:270},
  };
}

export const ROOMS = {
  gym: {
    ...gameRoom('gym','Качалка','🏋️','8','bench','Жим лежачи',308),
    doorways: [{
      id: 'gym_to_corridor', x:190, y:410, radius:70,
      hitRect:{x:45,y:65,w:255,h:410}, doormatRect:{x:110,y:365,w:165,h:110},
      tabletPos:{x:185,y:66,scale:0.9},
      targetRoom:'corridor', targetSpawn:{x:308,y:460},
      labelUa:'Коридор', requiresRegistered:true,
    }],
    hotspots: [
      { id:'bench', type:'bench', labelUa:'Жим лежачи', x:810, y:490, radius:160, hitRect:{x:550,y:130,w:550,h:390} },
      { id:'gym_rower', type:'gym_rower', labelUa:'Гребний тренажер', x:1200, y:665, radius:175, hitRect:{x:960,y:505,w:485,h:320} },
    ],
  },
  library: gameRoom('library','Бібліотека','📚','9','chess','Шахи',784),
  physics: gameRoom('physics','Кабінет фізики','⚛️','10','quiz','Вікторина з фізики',1135),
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
    spawn: { x: 760, y: 560 },
    walkablePoly: [
      { x: 140, y: 395 },
      { x: 1290, y: 395 },
      { x: 1365, y: 585 },
      { x: 1385, y: 655 },
      { x: 1265, y: 785 },
      { x: 140, y: 785 },
    ],
    obstacles: [
      { rect: { x: 20, y: 530, w: 265, h: 155 } },
      { x: 654, y: 735, radius: 26 },
    ],
    doorways: [
      {
        id: 'street_to_smoking',
        x: 348,
        y: 745,
        hitRect: { x: 256, y: 690, w: 185, h: 195 },
        doormatRect: { x: 280, y: 715, w: 138, h: 70 },
        tabletPos: { x: 350, y: 716, scale: 0.9 },
        radius: 60,
        targetRoom: 'smoking',
        targetSpawn: { x: 875, y: 590 },
        labelUa: 'Курилка',
        requiresRegistered: true,
      },
      {
        id: 'to_lobby',
        x: 1480,
        y: 450,
        hitRect: { x: 1385, y: 265, w: 195, h: 350 },
        doormatRect: { x: 1310, y: 580, w: 130, h: 75 },
        tabletPos: { x: 1478, y: 368, skewY: 28, scale: 0.92 },
        radius: 68,
        targetRoom: 'lobby',
        targetSpawn: { x: 280, y: 540 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'street_to_campfire',
        x: 1188,
        y: 815,
        hitRect: { x: 1085, y: 740, w: 205, h: 155 },
        doormatRect: { x: 1125, y: 725, w: 125, h: 62 },
        tabletPos: { x: 1192, y: 724, scale: 0.9 },
        radius: 68,
        targetRoom: 'campfire',
        targetSpawn: { x: 390, y: 585 },
        labelUa: 'Вогнище',
        requiresRegistered: true,
      },
    ],
    seats: [
      { id: 'street_bench_1', x: 385, y: 405, labelUa: 'Лавочка біля входу', clusterId: 'street_bench_w', facing: 'down' },
      { id: 'street_bench_2', x: 450, y: 405, labelUa: 'Лавочка біля входу', clusterId: 'street_bench_w', facing: 'down' },
      { id: 'street_bench_3', x: 852, y: 405, labelUa: 'Лавочка біля входу', clusterId: 'street_bench_e', facing: 'down' },
      { id: 'street_bench_4', x: 918, y: 405, labelUa: 'Лавочка біля входу', clusterId: 'street_bench_e', facing: 'down' },
    ],
    hotspots: [
      {
        id: 'ping',
        type: 'ping',
        x: 942,
        y: 590,
        hitRect: { x: 792, y: 506, w: 298, h: 162 },
        radius: 145,
        labelUa: 'Настільний теніс',
      },
      {
        id: 'street_bike_rack',
        type: 'nostalgia_bike',
        trackable: false,
        x: 1152,
        y: 382,
        hitRect: { x: 1085, y: 345, w: 135, h: 68 },
        radius: 130,
        labelUa: 'Велопарковка',
      },
      {
        id: 'street_plaque',
        type: 'school_info',
        trackable: false,
        x: 1440,
        y: 185,
        hitRect: { x: 1388, y: 118, w: 108, h: 135 },
        radius: 150,
        labelUa: 'Табличка ліцею',
      },
    ],
    audioParams: { refDistance: 95, rolloffFactor: 1.9, maxDistance: 245 },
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
    spawn: { x: 640, y: 540 },
    walkablePoly: [
      { x: 110, y: 260 },
      { x: 1490, y: 260 },
      { x: 1510, y: 815 },
      { x: 90, y: 815 },
    ],
    obstacles: [
      { rect: { x: 515, y: 255, w: 310, h: 95 } },
    ],
    doorways: [
      {
        id: 'lobby_to_corridor',
        x: 416,
        y: 278,
        hitRect: { x: 302, y: 32, w: 224, h: 228 },
        doormatRect: { x: 348, y: 260, w: 150, h: 68 },
        tabletPos: { x: 414, y: 66, scale: 0.96 },
        radius: 64,
        targetRoom: 'corridor',
        targetSpawn: { x: 335, y: 580 },
        labelUa: 'Коридор',
        requiresRegistered: true,
      },
      {
        id: 'lobby_to_restroom',
        x: 800,
        y: 808,
        hitRect: { x: 672, y: 785, w: 256, h: 115 },
        doormatRect: { x: 714, y: 764, w: 168, h: 78 },
        tabletPos: { x: 800, y: 814, scale: 0.94 },
        radius: 60,
        targetRoom: 'restroom',
        targetSpawn: { x: 790, y: 675 },
        labelUa: 'Туалет',
        requiresRegistered: true,
      },
      {
        id: 'lobby_to_street',
        x: 56,
        y: 445,
        hitRect: { x: 0, y: 295, w: 118, h: 300 },
        doormatRect: { x: 108, y: 470, w: 118, h: 146 },
        tabletPos: { x: 56, y: 318, rotate: 24, scale: 0.96 },
        radius: 68,
        targetRoom: 'street',
        targetSpawn: { x: 1215, y: 560 },
        labelUa: 'Вулиця',
        requiresRegistered: false,
      },
      {
        id: 'lobby_to_concert',
        x: 1085,
        y: 278,
        hitRect: { x: 962, y: 32, w: 246, h: 228 },
        doormatRect: { x: 1000, y: 260, w: 148, h: 68 },
        tabletPos: { x: 1085, y: 66, scale: 0.96 },
        radius: 68,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 365, y: 660 },
        labelUa: 'Актовий зал',
        requiresRegistered: true,
      },
      {
        id: 'lobby_to_divanchiki',
        x: 1545,
        y: 435,
        hitRect: { x: 1482, y: 295, w: 118, h: 260 },
        doormatRect: { x: 1386, y: 464, w: 106, h: 134 },
        tabletPos: { x: 1528, y: 324, rotate: 26, scale: 0.95 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 205, y: 510 },
        labelUa: 'Диванчики',
        requiresRegistered: true,
      },
    ],
    seats: [
      { id: 'lobby_bench_1', x: 372, y: 775, labelUa: 'Лавочка у фойє', clusterId: 'lobby_bench_1', facing: 'up' },
      { id: 'lobby_bench_2', x: 462, y: 775, labelUa: 'Лавочка у фойє', clusterId: 'lobby_bench_1', facing: 'up' },
      { id: 'lobby_bench_3', x: 1140, y: 775, labelUa: 'Лавочка у фойє', clusterId: 'lobby_bench_2', facing: 'up' },
      { id: 'lobby_bench_4', x: 1230, y: 775, labelUa: 'Лавочка у фойє', clusterId: 'lobby_bench_2', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'registration_desk',
        type: 'registration',
        x: 670,
        y: 310,
        hitRect: { x: 500, y: 180, w: 340, h: 195 },
        radius: 155,
        labelUa: 'Реєстрація',
      },
      {
        id: 'lobby_hooks',
        type: 'uniform_hooks',
        trackable: false,
        x: 209,
        y: 114,
        hitRect: { x: 140, y: 86, w: 138, h: 56 },
        radius: 130,
        labelUa: 'Змінити форму',
      },
    ],
    audioParams: { refDistance: 105, rolloffFactor: 1.7, maxDistance: 260 },
  },

  corridor: {
    id: 'corridor',
    icon: '🪜',
    titleUa: 'Шкільний коридор',
    shortUa: 'Коридор',
    stepLabel: '0в',
    roleUa: '2-й поверх · Навчальне крило',
    bg: './assets/rooms/corridor.jpg',
    audio: './assets/audio/chill_lofi_piano.mp3',
    audioVolume: 0.22,
    defaultLocked: false,
    ambientTint: 'rgba(241, 210, 152, 0.16)',
    spawn: { x: 660, y: 545 },
    walkablePoly: [
      { x: 96, y: 344 },
      { x: 1288, y: 344 },
      { x: 1515, y: 560 },
      { x: 1515, y: 815 },
      { x: 85, y: 815 },
    ],
    obstacles: [],
    doorways: [
      {
        id: 'corridor_to_lobby',
        x: 318,
        y: 695,
        hitRect: { x: 48, y: 698, w: 398, h: 202 },
        doormatRect: { x: 214, y: 650, w: 210, h: 60 },
        tabletPos: { x: 320, y: 718, scale: 0.94 },
        radius: 68,
        targetRoom: 'lobby',
        targetSpawn: { x: 422, y: 405 },
        labelUa: 'Фойє',
        requiresRegistered: true,
      },
      {
        id: 'corridor_to_gym',
        x: 308,
        y: 360,
        hitRect: { x: 222, y: 52, w: 172, h: 292 },
        doormatRect: { x: 212, y: 344, w: 172, h: 52 },
        tabletPos: { x: 308, y: 68, scale: 0.94 },
        radius: 64,
        targetRoom: 'gym',
        targetSpawn: { x: 410, y: 620 },
        labelUa: 'Качалка',
        requiresRegistered: true,
      },
      {
        id: 'corridor_to_library',
        x: 784,
        y: 360,
        hitRect: { x: 696, y: 52, w: 176, h: 292 },
        doormatRect: { x: 710, y: 344, w: 158, h: 52 },
        tabletPos: { x: 784, y: 68, scale: 0.94 },
        radius: 64,
        targetRoom: 'library',
        targetSpawn: { x: 410, y: 620 },
        labelUa: 'Бібліотека',
        requiresRegistered: true,
      },
      {
        id: 'corridor_to_physics',
        x: 1135,
        y: 360,
        hitRect: { x: 1048, y: 52, w: 174, h: 292 },
        doormatRect: { x: 1058, y: 344, w: 174, h: 52 },
        tabletPos: { x: 1135, y: 68, scale: 0.88 },
        radius: 64,
        targetRoom: 'physics',
        targetSpawn: { x: 410, y: 620 },
        labelUa: 'Кабінет фізики',
        requiresRegistered: true,
      },
    ],
    seats: [
      { id: 'cor_bench_1', x: 660, y: 760, labelUa: 'Лавочка в коридорі', clusterId: 'cor_bench_1', facing: 'up' },
      { id: 'cor_bench_2', x: 790, y: 760, labelUa: 'Лавочка в коридорі', clusterId: 'cor_bench_1', facing: 'up' },
      { id: 'cor_bench_3', x: 1180, y: 760, labelUa: 'Лавочка в коридорі', clusterId: 'cor_bench_2', facing: 'up' },
      { id: 'cor_bench_4', x: 1310, y: 760, labelUa: 'Лавочка в коридорі', clusterId: 'cor_bench_2', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'corridor_board',
        type: 'corridor_board',
        trackable: false,
        x: 548,
        y: 154,
        hitRect: { x: 448, y: 82, w: 200, h: 146 },
        radius: 195,
        labelUa: 'Дошка оголошень',
      },
    ],
    audioParams: { refDistance: 100, rolloffFactor: 1.75, maxDistance: 245 },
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
    spawn: { x: 740, y: 515 },
    walkablePoly: [
      { x: 108, y: 295 },
      { x: 1492, y: 295 },
      { x: 1498, y: 790 },
      { x: 102, y: 790 },
    ],
    doorways: [
      {
        id: 'concert_to_lobby',
        x: 365,
        y: 845,
        hitRect: { x: 245, y: 785, w: 240, h: 115 },
        doormatRect: { x: 295, y: 716, w: 140, h: 65 },
        tabletPos: { x: 372, y: 794, scale: 0.92 },
        radius: 68,
        targetRoom: 'lobby',
        targetSpawn: { x: 1088, y: 410 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'concert_to_divanchiki',
        x: 1162,
        y: 845,
        hitRect: { x: 1045, y: 785, w: 235, h: 115 },
        doormatRect: { x: 1060, y: 716, w: 145, h: 65 },
        tabletPos: { x: 1154, y: 794, scale: 0.92 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 452, y: 295 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
      {
        id: 'concert_to_choreo',
        x: 1548,
        y: 480,
        hitRect: { x: 1496, y: 392, w: 104, h: 182 },
        doormatRect: { x: 1406, y: 440, w: 85, h: 115 },
        tabletPos: { x: 1536, y: 462, scale: 0.92 },
        radius: 68,
        targetRoom: 'choreography',
        targetSpawn: { x: 255, y: 510 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'hall_l1', x: 312, y: 435, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_l2', x: 405, y: 435, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_l3', x: 498, y: 435, labelUa: 'Ряд 1, ліворуч', clusterId: 'hall_left', facing: 'up' },
      { id: 'hall_l4', x: 312, y: 550, labelUa: 'Ряд 2, ліворуч', clusterId: 'hall_left_2', facing: 'up' },
      { id: 'hall_l5', x: 405, y: 550, labelUa: 'Ряд 2, ліворуч', clusterId: 'hall_left_2', facing: 'up' },
      { id: 'hall_l6', x: 498, y: 550, labelUa: 'Ряд 2, ліворуч', clusterId: 'hall_left_2', facing: 'up' },
      { id: 'hall_r1', x: 960, y: 435, labelUa: 'Ряд 1, праворуч', clusterId: 'hall_right', facing: 'up' },
      { id: 'hall_r2', x: 1054, y: 435, labelUa: 'Ряд 1, праворуч', clusterId: 'hall_right', facing: 'up' },
      { id: 'hall_r3', x: 1148, y: 435, labelUa: 'Ряд 1, праворуч', clusterId: 'hall_right', facing: 'up' },
      { id: 'hall_r4', x: 960, y: 550, labelUa: 'Ряд 2, праворуч', clusterId: 'hall_right_2', facing: 'up' },
      { id: 'hall_r5', x: 1054, y: 550, labelUa: 'Ряд 2, праворуч', clusterId: 'hall_right_2', facing: 'up' },
      { id: 'hall_r6', x: 1148, y: 550, labelUa: 'Ряд 2, праворуч', clusterId: 'hall_right_2', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'principal_podium',
        type: 'principal_speech',
        x: 1094,
        y: 208,
        hitRect: { x: 1045, y: 155, w: 98, h: 105 },
        radius: 170,
        labelUa: 'Промова директора',
      },
      {
        id: 'stage_screen',
        type: 'video_screen',
        x: 805,
        y: 88,
        hitRect: { x: 665, y: 28, w: 280, h: 118 },
        radius: 260,
        labelUa: 'Спільне відео',
      },
      {
        id: 'photo_frame_0',
        type: 'photo_frame',
        x: 217,
        y: 76,
        hitRect: { x: 162, y: 42, w: 110, h: 68 },
        radius: 260,
        labelUa: 'Шкільне фото 1',
        payload: { photoIndex: 0 },
      },
      {
        id: 'photo_frame_1',
        type: 'photo_frame',
        x: 373,
        y: 76,
        hitRect: { x: 318, y: 42, w: 110, h: 68 },
        radius: 260,
        labelUa: 'Шкільне фото 2',
        payload: { photoIndex: 1 },
      },
      {
        id: 'photo_frame_2',
        type: 'photo_frame',
        x: 1277,
        y: 76,
        hitRect: { x: 1222, y: 42, w: 110, h: 68 },
        radius: 260,
        labelUa: 'Шкільне фото 3',
        payload: { photoIndex: 2 },
      },
      {
        id: 'photo_frame_3',
        type: 'photo_frame',
        x: 1546,
        y: 284,
        hitRect: { x: 1510, y: 215, w: 72, h: 138 },
        radius: 170,
        labelUa: 'Шкільне фото 4',
        payload: { photoIndex: 3 },
      },
      {
        id: 'photo_frame_4',
        type: 'photo_frame',
        x: 1546,
        y: 684,
        hitRect: { x: 1510, y: 615, w: 72, h: 138 },
        radius: 170,
        labelUa: 'Шкільне фото 5',
        payload: { photoIndex: 4 },
      },
    ],
    audioParams: { refDistance: 115, rolloffFactor: 1.5, maxDistance: 280 },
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
    spawn: { x: 755, y: 505 },
    walkablePoly: [
      { x: 150, y: 270 },
      { x: 1380, y: 270 },
      { x: 1515, y: 792 },
      { x: 135, y: 792 },
    ],
    doorways: [
      {
        id: 'choreo_to_concert',
        x: 76,
        y: 385,
        hitRect: { x: 24, y: 265, w: 105, h: 240 },
        doormatRect: { x: 115, y: 465, w: 105, h: 102 },
        tabletPos: { x: 58, y: 326, rotate: -40, scale: 0.96 },
        radius: 68,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 1345, y: 495 },
        labelUa: 'Актовий зал',
        requiresRegistered: false,
      },
      {
        id: 'choreo_to_divanchiki',
        x: 430,
        y: 775,
        hitRect: { x: 315, y: 660, w: 230, h: 240 },
        doormatRect: { x: 420, y: 740, w: 135, h: 68 },
        tabletPos: { x: 412, y: 682, scale: 0.88 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 1158, y: 295 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
      {
        id: 'choreo_to_classroom',
        x: 1255,
        y: 775,
        hitRect: { x: 1125, y: 660, w: 260, h: 240 },
        doormatRect: { x: 1125, y: 740, w: 140, h: 68 },
        tabletPos: { x: 1288, y: 682, scale: 0.92 },
        radius: 68,
        targetRoom: 'classroom_11b',
        targetSpawn: { x: 420, y: 510 },
        labelUa: '11-Б',
        requiresRegistered: false,
      },
    ],
    barreSlots: [
      { x: 460, y: 292 },
      { x: 605, y: 292 },
      { x: 750, y: 292 },
      { x: 895, y: 292 },
      { x: 1040, y: 292 },
    ],
    seats: [
      { id: 'choreo_bench_1', x: 1425, y: 495, labelUa: 'Лавочка біля вікна', clusterId: 'choreo_bench', facing: 'left' },
      { id: 'choreo_bench_2', x: 1445, y: 565, labelUa: 'Лавочка біля вікна', clusterId: 'choreo_bench', facing: 'left' },
    ],
    hotspots: [
      {
        id: 'qte_barre',
        type: 'qte_barre',
        x: 760,
        y: 190,
        hitRect: { x: 332, y: 80, w: 865, h: 175 },
        radius: 175,
        labelUa: 'Станок — QTE та батл',
      },
      {
        id: 'music_info',
        type: 'music_info',
        x: 1280,
        y: 200,
        hitRect: { x: 1205, y: 125, w: 155, h: 155 },
        radius: 155,
        labelUa: 'Платівка «Проліску»',
      },
      {
        id: 'studio_gear',
        type: 'studio_gear',
        trackable: false,
        x: 135,
        y: 682,
        hitRect: { x: 0, y: 560, w: 270, h: 245 },
        radius: 150,
        labelUa: 'Спортінвентар',
      },
    ],
    audioParams: { refDistance: 110, rolloffFactor: 1.55, maxDistance: 270 },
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
    spawn: { x: 800, y: 585 },
    walkablePoly: [
      { x: 195, y: 455 },
      { x: 1290, y: 455 },
      { x: 1470, y: 830 },
      { x: 135, y: 830 },
    ],
    doorways: [
      {
        id: 'classroom_to_choreo',
        x: 425,
        y: 265,
        hitRect: { x: 338, y: 105, w: 175, h: 315 },
        doormatRect: { x: 325, y: 418, w: 175, h: 52 },
        tabletPos: { x: 425, y: 118, scale: 0.9 },
        radius: 68,
        targetRoom: 'choreography',
        targetSpawn: { x: 1195, y: 680 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
      {
        id: 'classroom_to_divanchiki',
        x: 132,
        y: 505,
        hitRect: { x: 68, y: 310, w: 130, h: 390 },
        doormatRect: { x: 118, y: 618, w: 175, h: 135 },
        tabletPos: { x: 112, y: 318, skewY: -40, scale: 0.98 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 1395, y: 510 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'd1_a', x: 552, y: 520, labelUa: 'Парта 1 (біля дошки)', clusterId: 'desk_1', facing: 'up' },
      { id: 'd1_b', x: 662, y: 520, labelUa: 'Парта 1 (біля дошки)', clusterId: 'desk_1', facing: 'up' },
      { id: 'd2_a', x: 512, y: 622, labelUa: 'Парта 2 (центр)', clusterId: 'desk_2', facing: 'up' },
      { id: 'd2_b', x: 628, y: 622, labelUa: 'Парта 2 (центр)', clusterId: 'desk_2', facing: 'up' },
      { id: 'd3_a', x: 472, y: 742, labelUa: 'Парта 3 (Камчатка)', clusterId: 'desk_3', facing: 'up' },
      { id: 'd3_b', x: 602, y: 742, labelUa: 'Парта 3 (Камчатка)', clusterId: 'desk_3', facing: 'up' },
      { id: 'd4_a', x: 932, y: 520, labelUa: 'Парта 4 (перший ряд)', clusterId: 'desk_4', facing: 'up' },
      { id: 'd4_b', x: 1042, y: 520, labelUa: 'Парта 4 (перший ряд)', clusterId: 'desk_4', facing: 'up' },
      { id: 'd5_a', x: 970, y: 622, labelUa: 'Парта 5 (біля вікна)', clusterId: 'desk_5', facing: 'up' },
      { id: 'd5_b', x: 1088, y: 622, labelUa: 'Парта 5 (біля вікна)', clusterId: 'desk_5', facing: 'up' },
      { id: 'd6_a', x: 1005, y: 742, labelUa: 'Парта 6 (біля шафи)', clusterId: 'desk_6', facing: 'up' },
      { id: 'd6_b', x: 1135, y: 742, labelUa: 'Парта 6 (біля шафи)', clusterId: 'desk_6', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'bookshelf',
        type: 'book_gallery',
        x: 1197,
        y: 288,
        hitRect: { x: 1095, y: 120, w: 205, h: 335 },
        radius: 210,
        labelUa: 'Книги нашої юності',
      },
      {
        id: 'chalkboard',
        type: 'chalkboard_joke',
        trackable: false,
        x: 802,
        y: 222,
        hitRect: { x: 560, y: 120, w: 485, h: 205 },
        radius: 260,
        labelUa: 'Класна дошка',
      },
    ],
    audioParams: { refDistance: 92, rolloffFactor: 2.1, maxDistance: 225, clusterDamping: 0.34 },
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
    spawn: { x: 800, y: 515 },
    walkablePoly: [
      { x: 68, y: 205 },
      { x: 1532, y: 205 },
      { x: 1545, y: 806 },
      { x: 55, y: 806 },
    ],
    doorways: [
      {
        id: 'divanchiki_to_concert',
        x: 442,
        y: 102,
        hitRect: { x: 345, y: 25, w: 195, h: 155 },
        doormatRect: { x: 380, y: 192, w: 145, h: 64 },
        tabletPos: { x: 440, y: 80, scale: 0.88 },
        radius: 68,
        targetRoom: 'concert_hall',
        targetSpawn: { x: 1132, y: 660 },
        labelUa: 'Актовий зал',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_choreo',
        x: 1162,
        y: 110,
        hitRect: { x: 1090, y: 38, w: 145, h: 145 },
        doormatRect: { x: 1098, y: 194, w: 120, h: 60 },
        tabletPos: { x: 1164, y: 78, scale: 0.86 },
        radius: 68,
        targetRoom: 'choreography',
        targetSpawn: { x: 485, y: 680 },
        labelUa: 'Танцзал',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_lobby',
        x: 36,
        y: 520,
        hitRect: { x: 0, y: 425, w: 72, h: 195 },
        doormatRect: { x: 76, y: 448, w: 72, h: 118 },
        tabletPos: { x: 56, y: 446, scale: 0.95 },
        radius: 68,
        targetRoom: 'lobby',
        targetSpawn: { x: 1315, y: 530 },
        labelUa: 'Фойє',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_classroom',
        x: 1564,
        y: 500,
        hitRect: { x: 1528, y: 405, w: 72, h: 170 },
        doormatRect: { x: 1452, y: 448, w: 72, h: 118 },
        tabletPos: { x: 1544, y: 446, scale: 0.95 },
        radius: 68,
        targetRoom: 'classroom_11b',
        targetSpawn: { x: 350, y: 650 },
        labelUa: '11-Б',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_campfire',
        x: 800,
        y: 842,
        hitRect: { x: 678, y: 785, w: 244, h: 86 },
        doormatRect: { x: 722, y: 734, w: 154, h: 70 },
        tabletPos: { x: 800, y: 814, scale: 0.92 },
        radius: 68,
        targetRoom: 'campfire',
        targetSpawn: { x: 792, y: 372 },
        labelUa: 'Вогнище',
        requiresRegistered: false,
      },
      {
        id: 'divanchiki_to_canteen',
        x: 1210,
        y: 830,
        hitRect: { x: 1124, y: 798, w: 224, h: 100 },
        doormatRect: { x: 1134, y: 740, w: 134, h: 64 },
        tabletPos: { x: 1205, y: 814, scale: 0.92 },
        radius: 68,
        targetRoom: 'canteen',
        targetSpawn: { x: 590, y: 430 },
        labelUa: 'Столовка',
        requiresRegistered: true,
      },
    ],
    seats: [
      { id: 'sm_1', x: 630, y: 290, labelUa: 'М’ятний диван', clusterId: 'sofa_mint', facing: 'down' },
      { id: 'sm_2', x: 695, y: 290, labelUa: 'М’ятний диван', clusterId: 'sofa_mint', facing: 'down' },
      { id: 'sm_3', x: 760, y: 290, labelUa: 'М’ятний диван', clusterId: 'sofa_mint', facing: 'down' },
      { id: 'st_1', x: 865, y: 290, labelUa: 'Теракотовий диван', clusterId: 'sofa_terracotta', facing: 'down' },
      { id: 'st_2', x: 930, y: 290, labelUa: 'Теракотовий диван', clusterId: 'sofa_terracotta', facing: 'down' },
      { id: 'st_3', x: 995, y: 290, labelUa: 'Теракотовий диван', clusterId: 'sofa_terracotta', facing: 'down' },
      { id: 'sc_1', x: 315, y: 695, labelUa: 'Кремовий диван', clusterId: 'sofa_cream', facing: 'up' },
      { id: 'sc_2', x: 385, y: 695, labelUa: 'Кремовий диван', clusterId: 'sofa_cream', facing: 'up' },
      { id: 'sc_3', x: 455, y: 695, labelUa: 'Кремовий диван', clusterId: 'sofa_cream', facing: 'up' },
      { id: 'sy_1', x: 1145, y: 612, labelUa: 'Жовтий диван', clusterId: 'sofa_yellow', facing: 'up' },
      { id: 'sy_2', x: 1215, y: 612, labelUa: 'Жовтий диван', clusterId: 'sofa_yellow', facing: 'up' },
      { id: 'sy_3', x: 1285, y: 612, labelUa: 'Жовтий диван', clusterId: 'sofa_yellow', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'lounge_bookcase',
        type: 'lounge_bookcase',
        trackable: false,
        x: 187,
        y: 157,
        hitRect: { x: 80, y: 98, w: 215, h: 118 },
        radius: 170,
        labelUa: 'Полиця зі спогадами',
      },
    ],
    audioParams: { refDistance: 100, rolloffFactor: 1.9, maxDistance: 250, clusterDamping: 0.36 },
  },

  canteen: {
    id: 'canteen',
    icon: '🥟',
    titleUa: 'Їдальня (Столовка)',
    shortUa: 'Столовка',
    stepLabel: '11',
    roleUa: 'Пельмені, компот і байки',
    bg: './assets/rooms/canteen.jpg',
    audio: './assets/audio/divanchiki_soft_jazz_breeze.mp3',
    audioVolume: 0.24,
    defaultLocked: false,
    ambientTint: 'rgba(246, 214, 158, 0.14)',
    spawn: { x: 760, y: 545 },
    walkablePoly: [
      { x: 105, y: 325 },
      { x: 1455, y: 325 },
      { x: 1495, y: 835 },
      { x: 80, y: 835 },
    ],
    obstacles: [
      { rect: { x: 705, y: 295, w: 615, h: 110 } },
    ],
    doorways: [
      {
        id: 'canteen_to_divanchiki',
        x: 465,
        y: 295,
        hitRect: { x: 314, y: 40, w: 322, h: 310 },
        doormatRect: { x: 376, y: 315, w: 184, h: 60 },
        tabletPos: { x: 472, y: 58, scale: 0.94 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 1200, y: 660 },
        labelUa: 'Диванчики',
        requiresRegistered: true,
      },
    ],
    seats: [
      { id: 'ct1_1', x: 325, y: 435, labelUa: 'Столик 1', clusterId: 'canteen_table_1', facing: 'down' },
      { id: 'ct1_2', x: 425, y: 435, labelUa: 'Столик 1', clusterId: 'canteen_table_1', facing: 'down' },
      { id: 'ct1_3', x: 305, y: 560, labelUa: 'Столик 1', clusterId: 'canteen_table_1', facing: 'up' },
      { id: 'ct1_4', x: 405, y: 560, labelUa: 'Столик 1', clusterId: 'canteen_table_1', facing: 'up' },
      { id: 'ct2_1', x: 230, y: 640, labelUa: 'Столик 2', clusterId: 'canteen_table_2', facing: 'down' },
      { id: 'ct2_2', x: 338, y: 640, labelUa: 'Столик 2', clusterId: 'canteen_table_2', facing: 'down' },
      { id: 'ct2_3', x: 198, y: 795, labelUa: 'Столик 2', clusterId: 'canteen_table_2', facing: 'up' },
      { id: 'ct2_4', x: 312, y: 795, labelUa: 'Столик 2', clusterId: 'canteen_table_2', facing: 'up' },
      { id: 'ct3_1', x: 748, y: 640, labelUa: 'Столик 3', clusterId: 'canteen_table_3', facing: 'down' },
      { id: 'ct3_2', x: 858, y: 640, labelUa: 'Столик 3', clusterId: 'canteen_table_3', facing: 'down' },
      { id: 'ct3_3', x: 745, y: 795, labelUa: 'Столик 3', clusterId: 'canteen_table_3', facing: 'up' },
      { id: 'ct3_4', x: 865, y: 795, labelUa: 'Столик 3', clusterId: 'canteen_table_3', facing: 'up' },
      { id: 'ct4_1', x: 1168, y: 535, labelUa: 'Столик біля вікна', clusterId: 'canteen_table_4', facing: 'down' },
      { id: 'ct4_2', x: 1272, y: 535, labelUa: 'Столик біля вікна', clusterId: 'canteen_table_4', facing: 'down' },
      { id: 'ct4_3', x: 1205, y: 675, labelUa: 'Столик біля вікна', clusterId: 'canteen_table_4', facing: 'up' },
      { id: 'ct4_4', x: 1310, y: 675, labelUa: 'Столик біля вікна', clusterId: 'canteen_table_4', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'canteen_counter',
        type: 'canteen_counter',
        x: 920,
        y: 335,
        hitRect: { x: 704, y: 207, w: 432, h: 208 },
        radius: 200,
        labelUa: 'Роздаткова лінія',
      },
      {
        id: 'canteen_menu',
        type: 'canteen_menu',
        trackable: false,
        x: 940,
        y: 115,
        hitRect: { x: 800, y: 36, w: 280, h: 158 },
        radius: 220,
        labelUa: 'Меню дня',
      },
      {
        id: 'canteen_samovar',
        type: 'canteen_samovar',
        x: 1232,
        y: 335,
        hitRect: { x: 1144, y: 162, w: 176, h: 225 },
        radius: 185,
        labelUa: 'Чай та компот',
      },
    ],
    audioParams: { refDistance: 100, rolloffFactor: 1.9, maxDistance: 250, clusterDamping: 0.34 },
  },

  restroom: {
    id: 'restroom', icon: '🚻', titleUa: 'Туалет', shortUa: 'Туалет',
    stepLabel: '6', roleUa: 'Перерва у фойє', defaultLocked: false,
    bg: './assets/rooms/restroom.jpg',
    audio: './assets/audio/chill_lofi_piano.mp3', audioVolume: 0.07,
    ambientTint: 'rgba(137, 196, 180, 0.08)',
    spawn: { x: 790, y: 675 },
    walkablePoly: [
      { x: 120, y: 605 }, { x: 520, y: 505 }, { x: 1220, y: 505 },
      { x: 1480, y: 805 }, { x: 115, y: 805 },
    ],
    obstacles: [], seats: [], hotspots: [],
    doorways: [{
      id: 'restroom_to_lobby', x: 785, y: 475, radius: 60,
      hitRect: { x: 675, y: 130, w: 280, h: 410 },
      doormatRect: { x: 680, y: 475, w: 210, h: 65 },
      tabletPos: { x: 785, y: 146, scale: 0.94 },
      targetRoom: 'lobby', targetSpawn: { x: 800, y: 685 },
      labelUa: 'Фойє', requiresRegistered: true,
    }],
    audioParams: { refDistance: 70, rolloffFactor: 2, maxDistance: 190 },
  },

  smoking: {
    id: 'smoking', isOutdoor: true, icon: '🚬', titleUa: 'Курилка', shortUa: 'Курилка',
    stepLabel: '7', roleUa: 'За школою', defaultLocked: false,
    bg: './assets/rooms/smoking.jpg',
    audio: './assets/audio/street_busy_mumbling.mp3', audioVolume: 0.14,
    ambientTint: 'rgba(238, 161, 100, 0.1)',
    spawn: { x: 875, y: 590 },
    walkablePoly: [
      { x: 160, y: 535 }, { x: 615, y: 420 }, { x: 735, y: 365 },
      { x: 1020, y: 365 }, { x: 1130, y: 435 }, { x: 1420, y: 545 },
      { x: 1510, y: 815 }, { x: 85, y: 815 },
    ],
    obstacles: [], hotspots: [],
    seats: [
      { id: 'smoke_w1', x: 385, y: 485, labelUa: 'Лавка', clusterId: 'smoke_w', facing: 'down' },
      { id: 'smoke_w2', x: 510, y: 460, labelUa: 'Лавка', clusterId: 'smoke_w', facing: 'down' },
      { id: 'smoke_e1', x: 1320, y: 515, labelUa: 'Лавка', clusterId: 'smoke_e', facing: 'down' },
      { id: 'smoke_e2', x: 1400, y: 550, labelUa: 'Лавка', clusterId: 'smoke_e', facing: 'down' },
    ],
    doorways: [{
      id: 'smoking_to_street', x: 875, y: 380, radius: 65,
      hitRect: { x: 720, y: 135, w: 310, h: 300 },
      doormatRect: { x: 755, y: 365, w: 245, h: 75 },
      tabletPos: { x: 875, y: 180, scale: 0.94 },
      targetRoom: 'street', targetSpawn: { x: 475, y: 590 },
      labelUa: 'Вулиця', requiresRegistered: true,
    }],
    audioParams: { refDistance: 95, rolloffFactor: 1.7, maxDistance: 290 },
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
    spawn: { x: 800, y: 745 },
    walkablePoly: [
      { x: 205, y: 535 },
      { x: 385, y: 335 },
      { x: 710, y: 255 },
      { x: 895, y: 255 },
      { x: 1185, y: 335 },
      { x: 1365, y: 520 },
      { x: 1295, y: 775 },
      { x: 800, y: 835 },
      { x: 305, y: 775 },
    ],
    obstacles: [
      { x: 800, y: 525, radius: 135 },
    ],
    doorways: [
      {
        id: 'campfire_to_divanchiki',
        x: 792,
        y: 170,
        hitRect: { x: 680, y: 55, w: 225, h: 225 },
        doormatRect: { x: 725, y: 270, w: 145, h: 65 },
        tabletPos: { x: 792, y: 80, scale: 0.92 },
        radius: 68,
        targetRoom: 'divanchiki',
        targetSpawn: { x: 800, y: 690 },
        labelUa: 'Диванчики',
        requiresRegistered: false,
      },
      {
        id: 'campfire_to_street',
        x: 205,
        y: 460,
        hitRect: { x: 115, y: 280, w: 175, h: 355 },
        doormatRect: { x: 225, y: 525, w: 115, h: 90 },
        tabletPos: { x: 192, y: 382, rotate: -44, scale: 0.96 },
        radius: 68,
        targetRoom: 'street',
        targetSpawn: { x: 1185, y: 685 },
        labelUa: 'Вулиця',
        requiresRegistered: false,
      },
    ],
    seats: [
      { id: 'fire_1', x: 602, y: 405, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'down' },
      { id: 'fire_2', x: 995, y: 405, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'down' },
      { id: 'fire_3', x: 478, y: 540, labelUa: 'Пеньок біля вогнища', clusterId: 'fire_circle', facing: 'right' },
      { id: 'fire_4', x: 1135, y: 535, labelUa: 'Колода біля вогнища', clusterId: 'fire_circle', facing: 'left' },
      { id: 'fire_5', x: 602, y: 695, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'up' },
      { id: 'fire_6', x: 998, y: 695, labelUa: 'Лавочка біля вогнища', clusterId: 'fire_circle', facing: 'up' },
    ],
    hotspots: [
      {
        id: 'campfire_cheers',
        type: 'cheers',
        x: 1265,
        y: 380,
        hitRect: { x: 1140, y: 265, w: 235, h: 195 },
        radius: 210,
        labelUa: 'Тост біля вогнища',
      },
    ],
    audioParams: { refDistance: 125, rolloffFactor: 1.4, maxDistance: 295 },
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

#!/usr/bin/env node
/**
 * Zero-dependency blueprint validator & SVG generator for Forever Young (v2.0).
 * Reads docs/world-map/campus-spec.json and outputs:
 *   - docs/world-map/campus-master-map.svg (2200x1420 planar 13-room campus plan)
 *   - docs/world-map/rooms/<room>.svg (13 full-bleed 1600x900 coded room blueprints)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPEC_PATH = path.join(__dirname, 'campus-spec.json');
const ROOMS_OUT_DIR = path.join(__dirname, 'rooms');
const MASTER_OUT_PATH = path.join(__dirname, 'campus-master-map.svg');
const PLAYER_MAP_OUT_PATH = path.resolve(__dirname, '../../public/assets/campus-map.svg');

const OPPOSITE_EDGE = { north: 'south', south: 'north', east: 'west', west: 'east' };
const ROOM_ORDER = [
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
  'gym',
  'library',
  'physics',
  'canteen',
];

const STATUS_STYLE = {
  keep: { label: 'KEEP', bg: '#E8F5E9', stroke: '#388E3C', text: '#1B5E20' },
  passages_only: { label: 'PASSAGES ONLY', bg: '#FFF8E1', stroke: '#F57C00', text: '#E65100' },
  new: { label: 'NEW ROOM', bg: '#FBE9E7', stroke: '#D84315', text: '#BF360C' },
};

function esc(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function polyArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i], p2 = poly[(i + 1) % poly.length];
    a += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(a) / 2;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function pointInCircle(x, y, c) {
  return Math.hypot(x - c.cx, y - c.cy) <= c.r;
}

function validateSpec(spec) {
  const errors = [];
  const warnings = [];
  const { rooms, doorLinks } = spec;

  const findDoor = (roomId, doorId) => {
    const room = rooms[roomId];
    return room?.doors?.find((d) => d.code === doorId) || null;
  };

  // 1. Validate doorLinks reciprocity and opposite compass edges
  for (const link of doorLinks) {
    const dFrom = findDoor(link.from, link.fromDoor);
    const dTo = findDoor(link.to, link.toDoor);
    if (!dFrom) { errors.push(`[${link.id}] Missing door ${link.fromDoor} in ${link.from}`); continue; }
    if (!dTo) { errors.push(`[${link.id}] Missing door ${link.toDoor} in ${link.to}`); continue; }
    if (dFrom.targetRoom !== link.to || dFrom.targetDoorId !== link.toDoor) {
      errors.push(`[${link.id}] ${dFrom.code} target mismatch`);
    }
    if (dTo.targetRoom !== link.from || dTo.targetDoorId !== link.fromDoor) {
      errors.push(`[${link.id}] ${dTo.code} reciprocal target mismatch`);
    }
    if (dFrom.linkId !== link.id || dTo.linkId !== link.id) {
      errors.push(`[${link.id}] linkId mismatch on ${dFrom.code} / ${dTo.code}`);
    }
    if (!link.isOutdoorTrail && !link.isWingCorridor && OPPOSITE_EDGE[dFrom.wallEdge] !== dTo.wallEdge) {
      errors.push(`[${link.id}] Non-opposite compass edges: ${link.from}.${dFrom.wallEdge} vs ${link.to}.${dTo.wallEdge}`);
    }
  }

  // 2. Validate per-room geometry
  const doorCodeSet = new Set();
  for (const roomId of ROOM_ORDER) {
    const room = rooms[roomId];
    if (!room) {
      errors.push(`Missing room definition for ${roomId}`);
      continue;
    }
    const poly = room.walkablePoly;
    if (!pointInPoly(room.spawn.x, room.spawn.y, poly)) {
      errors.push(`[${roomId}] spawn (${room.spawn.x},${room.spawn.y}) outside walkablePoly`);
    }
    for (const obs of room.obstacles || []) {
      if (obs.circle && pointInCircle(room.spawn.x, room.spawn.y, obs.circle)) {
        errors.push(`[${roomId}] spawn overlaps obstacle ${obs.code}`);
      }
      if (obs.rect && pointInRect(room.spawn.x, room.spawn.y, obs.rect)) {
        errors.push(`[${roomId}] spawn overlaps obstacle ${obs.code}`);
      }
    }

    for (const door of room.doors || []) {
      if (doorCodeSet.has(door.code)) errors.push(`Duplicate door code ${door.code}`);
      doorCodeSet.add(door.code);

      if (!pointInPoly(door.spawnPoint.x, door.spawnPoint.y, poly)) {
        errors.push(`[${roomId}] door ${door.code} spawnPoint (${door.spawnPoint.x},${door.spawnPoint.y}) outside walkablePoly`);
      }
      for (const obs of room.obstacles || []) {
        if (obs.circle && pointInCircle(door.spawnPoint.x, door.spawnPoint.y, obs.circle)) {
          errors.push(`[${roomId}] door ${door.code} spawnPoint overlaps obstacle ${obs.code}`);
        }
        if (obs.rect && pointInRect(door.spawnPoint.x, door.spawnPoint.y, obs.rect)) {
          errors.push(`[${roomId}] door ${door.code} spawnPoint overlaps obstacle ${obs.code}`);
        }
      }
      if (!door.tabletRect) {
        warnings.push(`[${roomId}] door ${door.code} missing tabletRect for hovering wooden tablet`);
      }
      // Ensure doors never overlap props or seats
      for (const prop of room.props || []) {
        if (rectsOverlap(door.rect, prop.rect)) {
          errors.push(`[${roomId}] door ${door.code} overlaps prop ${prop.code}`);
        }
        if (door.doormatRect && rectsOverlap(door.doormatRect, prop.rect)) {
          errors.push(`[${roomId}] doormat of ${door.code} overlaps prop ${prop.code}`);
        }
      }
      for (const seat of room.seats || []) {
        if (pointInRect(seat.x, seat.y, door.rect) || (door.doormatRect && pointInRect(seat.x, seat.y, door.doormatRect))) {
          errors.push(`[${roomId}] seat ${seat.code} sits inside door/doormat ${door.code}`);
        }
      }
      const targetDoor = findDoor(door.targetRoom, door.targetDoorId);
      if (!targetDoor) {
        errors.push(`[${roomId}] door ${door.code} points to missing ${door.targetRoom}.${door.targetDoorId}`);
      }
    }

    for (const seat of room.seats || []) {
      if (!pointInPoly(seat.x, seat.y, poly)) {
        errors.push(`[${roomId}] seat ${seat.code} (${seat.x},${seat.y}) outside walkablePoly`);
      }
      for (const obs of room.obstacles || []) {
        if (obs.circle && pointInCircle(seat.x, seat.y, obs.circle)) {
          errors.push(`[${roomId}] seat ${seat.code} overlaps obstacle ${obs.code}`);
        }
        if (obs.rect && pointInRect(seat.x, seat.y, obs.rect)) {
          errors.push(`[${roomId}] seat ${seat.code} overlaps obstacle ${obs.code}`);
        }
      }
    }

    for (const slot of room.barreSlots || []) {
      if (!pointInPoly(slot.x, slot.y, poly)) {
        errors.push(`[${roomId}] barreSlot ${slot.code} outside walkablePoly`);
      }
    }

    const share = (polyArea(poly) / (spec.scale.proposed.roomW * spec.scale.proposed.roomH)) * 100;
    if (share < 45) {
      warnings.push(`[${roomId}] walkable share ${share.toFixed(1)}% is below 45%`);
    }
  }

  return { errors, warnings };
}

function renderMasterSvg(spec) {
  const cm = spec.campusMaster;
  const W = cm.width || 2200;
  const H = cm.height || 1420;
  const ox = cm.offsetX ?? 90;
  const oy = cm.offsetY ?? 115;

  // Strictly planar connector paths (zero crossings across all 17 links)
  const linkAnchors = {
    D01: { mx: 440, my: 635, badge: 'D01', kind: 'exterior' },
    D02: { bend: 'M410,770 L410,1195 L870,1195 L870,1015 L920,1015', mx: 640, my: 1195, badge: 'D02', kind: 'outdoor' },
    D03: { bend: 'M970,500 L970,270', mx: 970, my: 385, badge: 'D03', kind: 'indoor' },
    D04: { mx: 1100, my: 635, badge: 'D04', kind: 'indoor' },
    D05: { mx: 1400, my: 140, badge: 'D05', kind: 'indoor' },
    D06: { bend: 'M1260,270 L1260,500', mx: 1260, my: 385, badge: 'D06', kind: 'indoor' },
    D07: { bend: 'M1500,270 L1500,500', mx: 1500, my: 385, badge: 'D07', kind: 'indoor' },
    D08: { bend: 'M1780,270 L1780,500', mx: 1780, my: 385, badge: 'D08', kind: 'indoor' },
    D09: { mx: 1600, my: 635, badge: 'D09', kind: 'indoor' },
    D10: { bend: 'M1200,770 L1200,880', mx: 1200, my: 825, badge: 'D10', kind: 'outdoor' },
    D11: { bend: 'M210,770 L210,880', mx: 210, my: 825, badge: 'D11', kind: 'outdoor' },
    D12: { bend: 'M620,770 L620,880', mx: 620, my: 825, badge: 'D12', kind: 'indoor' },
    D13: { bend: 'M620,500 L620,430', mx: 620, my: 465, badge: 'D13', kind: 'new' },
    D14: { bend: 'M160,280 L160,230', mx: 160, my: 255, badge: 'D14', kind: 'wing' },
    D15: { bend: 'M420,280 L420,230', mx: 420, my: 255, badge: 'D15', kind: 'wing' },
    D16: { bend: 'M1515,770 L1515,880', mx: 1515, my: 825, badge: 'D16', kind: 'indoor' },
    D17: { bend: 'M680,280 L680,230', mx: 680, my: 255, badge: 'D17', kind: 'wing' },
  };

  let grid = '';
  for (let x = 0; x <= W; x += 60) {
    grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#EAE1D0" stroke-width="1"/>`;
  }
  for (let y = 0; y <= H; y += 60) {
    grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#EAE1D0" stroke-width="1"/>`;
  }

  // Subtle North Wing hallway band label behind corridor connectors
  const wingBand = '';

  let roomsSvg = '';
  for (const roomId of ROOM_ORDER) {
    const r = spec.rooms[roomId];
    const box = cm.rooms[roomId];
    const sx = box.gw / 1600;
    const sy = box.gh / 900;
    const rx = ox + box.gx;
    const ry = oy + box.gy;
    const share = ((polyArea(r.walkablePoly) / (1600 * 900)) * 100).toFixed(0);
    const st = STATUS_STYLE[r.regenerationStatus || 'keep'] || STATUS_STYLE.keep;
    const borderCol = r.regenerationStatus === 'new' ? '#D84315' : r.regenerationStatus === 'passages_only' ? '#E65100' : r.isOutdoor ? '#558B2F' : '#5D4037';

    roomsSvg += `<g id="master-${roomId}">`;
    roomsSvg += `<rect x="${rx}" y="${ry}" width="${box.gw}" height="${box.gh}" rx="8" fill="${box.floorTint}" stroke="${borderCol}" stroke-width="${r.regenerationStatus === 'new' || r.regenerationStatus === 'passages_only' ? 4.5 : 3.5}" ${r.isOutdoor ? 'stroke-dasharray="10 6"' : ''}/>`;

    // Mini object footprints (#FB8C00)
    for (const obj of r.objects || []) {
      roomsSvg += `<rect x="${(rx + obj.rect.x * sx).toFixed(1)}" y="${(ry + obj.rect.y * sy).toFixed(1)}" width="${Math.max(5, obj.rect.w * sx).toFixed(1)}" height="${Math.max(5, obj.rect.h * sy).toFixed(1)}" rx="3" fill="#FFE0B2" stroke="#FB8C00" stroke-width="1.4" opacity="0.9"/>`;
    }
    // Mini obstacles (#8E24AA)
    for (const obs of r.obstacles || []) {
      if (obs.circle) {
        roomsSvg += `<circle cx="${(rx + obs.circle.cx * sx).toFixed(1)}" cy="${(ry + obs.circle.cy * sy).toFixed(1)}" r="${(obs.circle.r * Math.min(sx, sy)).toFixed(1)}" fill="#E1BEE7" stroke="#8E24AA" stroke-width="1.6"/>`;
      } else if (obs.rect) {
        roomsSvg += `<rect x="${(rx + obs.rect.x * sx).toFixed(1)}" y="${(ry + obs.rect.y * sy).toFixed(1)}" width="${Math.max(4, obs.rect.w * sx).toFixed(1)}" height="${Math.max(4, obs.rect.h * sy).toFixed(1)}" rx="2" fill="#E1BEE7" stroke="#8E24AA" stroke-width="1.2" opacity="0.82"/>`;
      }
    }
    // Mini seats (#1E88E5)
    for (const seat of r.seats || []) {
      roomsSvg += `<circle cx="${(rx + seat.x * sx).toFixed(1)}" cy="${(ry + seat.y * sy).toFixed(1)}" r="3.6" fill="#1E88E5" opacity="0.86"/>`;
    }
    // Mini windows (#0288D1)
    for (const win of r.windows || []) {
      roomsSvg += `<rect x="${(rx + win.rect.x * sx).toFixed(1)}" y="${(ry + win.rect.y * sy).toFixed(1)}" width="${Math.max(4, win.rect.w * sx).toFixed(1)}" height="${Math.max(4, win.rect.h * sy).toFixed(1)}" fill="#B3E5FC" stroke="#0288D1" stroke-width="1"/>`;
    }

    // Regeneration status pill at top-right of room card
    const pillW = r.regenerationStatus === 'passages_only' ? 102 : 74;
    roomsSvg += `
      <rect x="${rx + box.gw - pillW - 8}" y="${ry + 8}" width="${pillW}" height="19" rx="9.5" fill="${st.bg}" stroke="${st.stroke}" stroke-width="1.4"/>
      <text x="${rx + box.gw - pillW / 2 - 8}" y="${ry + 21}" text-anchor="middle" font-size="9.2" font-weight="800" fill="${st.text}">${st.label}</text>
    `;

    // Center room label plate scaled nicely for narrow vs wide rooms
    const isNarrow = box.gw <= 260;
    const cardW = isNarrow ? 208 : 244;
    const cardH = 68;
    const cx = rx + box.gw / 2;
    const cy = ry + box.gh / 2 + 6;
    const titleSize = isNarrow ? 15.5 : 18;
    roomsSvg += `
      <rect x="${cx - cardW / 2}" y="${cy - cardH / 2}" width="${cardW}" height="${cardH}" rx="10" fill="rgba(255,251,242,0.94)" stroke="#8D6E63" stroke-width="1.5"/>
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-size="${titleSize}" font-weight="800" fill="#3E2723">${esc(r.shortUa)}</text>
      <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="11" font-weight="600" fill="#6D4C41">${esc(r.id)} · ${(r.doors || []).length} doors · ${(r.objects || []).length} obj</text>
      <text x="${cx}" y="${cy + 26}" text-anchor="middle" font-size="10.5" fill="#388E3C">Walkable: ${share}% · ${(r.seats || []).length} seats</text>
    </g>`;
  }

  // Door links & D01-D16 badges
  let linksSvg = '';
  for (const link of spec.doorLinks) {
    const a = linkAnchors[link.id];
    if (!a) continue;
    const strokeCol = a.kind === 'outdoor' ? '#558B2F' : a.kind === 'wing' ? '#8D6340' : a.kind === 'new' ? '#D84315' : '#E53935';
    const dash = a.kind === 'outdoor' ? '12 8' : a.kind === 'wing' ? '7 4' : 'none';
    if (a.bend) {
      const shifted = a.bend.replace(/(\d+),(\d+)/g, (_, x, y) => `${Number(x) + ox},${Number(y) + oy}`);
      linksSvg += `<path d="${shifted}" fill="none" stroke="${strokeCol}" stroke-width="${a.kind === 'new' ? 7 : 5.5}" ${dash !== 'none' ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>`;
      if (a.kind === 'outdoor') {
        linksSvg += `<path d="${shifted}" fill="none" stroke="#FFFBF2" stroke-width="1.8" stroke-dasharray="12 10" stroke-linecap="round"/>`;
      }
    }
    const bx = ox + a.mx;
    const by = oy + a.my;
    linksSvg += `
      <g>
        <rect x="${bx - 23}" y="${by - 12}" width="46" height="24" rx="12" fill="${strokeCol}" stroke="#FFFBF2" stroke-width="2.2"/>
        <text x="${bx}" y="${by + 4.2}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">${a.badge}</text>
      </g>
    `;
  }

  // Outdoor trail & stair captions
  linksSvg += `<text x="${ox + 640}" y="${oy + 1226}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#33691E">Outdoor Pine Forest Trail (D02: Вулиця ↔ Вогнище)</text>`;
  linksSvg += `<text x="${ox + 660}" y="${oy + 470}" text-anchor="start" font-size="11.5" font-weight="800" fill="#BF360C">Stairs to 2nd Floor (D13)</text>`;
  linksSvg += `<text x="${ox + 1575}" y="${oy + 831}" text-anchor="start" font-size="11.5" font-weight="800" fill="#6D4C41">Диванчики ↔ Столовка (D16)</text>`;

  // Color Legend strip at bottom
  let legendSvg = '';
  const lx0 = 90, ly0 = 1428;
  const colW = 248;
  spec.colorLegend.forEach((item, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = lx0 + col * (colW + 18);
    const y = ly0 + row * 38;
    legendSvg += `
      <rect x="${x}" y="${y}" width="24" height="20" rx="4" fill="${item.fill}" stroke="${item.stroke}" stroke-width="2"/>
      <text x="${x + 32}" y="${y + 14.5}" font-size="12.5" font-weight="700" fill="#3E2723">${esc(item.label)}</text>
    `;
  });

  // Compass rose (top-right)
  const compass = `
    <g transform="translate(2110, 195)">
      <circle cx="0" cy="0" r="46" fill="#FFFBF2" stroke="#8D6E63" stroke-width="2"/>
      <polygon points="0,-36 9,0 0,-8 -9,0" fill="#E53935"/>
      <polygon points="0,36 9,0 0,8 -9,0" fill="#8D6E63"/>
      <text x="0" y="-42" text-anchor="middle" font-size="14" font-weight="800" fill="#B71C1C">N</text>
      <text x="0" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#6D4C41">S</text>
      <text x="52" y="5" text-anchor="start" font-size="12" font-weight="700" fill="#6D4C41">E</text>
      <text x="-52" y="5" text-anchor="end" font-size="12" font-weight="700" fill="#6D4C41">W</text>
    </g>
  `;

  // Scale & Signage Summary box (bottom-right)
  const p = spec.scale.proposed;
  const counts = ROOM_ORDER.reduce((acc, id) => {
    const k = spec.rooms[id].regenerationStatus || 'keep';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  const scaleBox = `
    <g transform="translate(1210, 1392)">
      <rect x="0" y="0" width="930" height="130" rx="12" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
      <text x="20" y="25" font-size="13.5" font-weight="800" fill="#3E2723">Scale, Minimal Regen Plan &amp; Hovering Wooden Tablets (1600×900 per room = 20m × 11.25m)</text>
      <line x1="20" y1="54" x2="180" y2="54" stroke="#3E2723" stroke-width="3"/>
      <line x1="20" y1="48" x2="20" y2="60" stroke="#3E2723" stroke-width="3"/>
      <line x1="100" y1="49" x2="100" y2="59" stroke="#3E2723" stroke-width="2"/>
      <line x1="180" y1="48" x2="180" y2="60" stroke="#3E2723" stroke-width="3"/>
      <text x="100" y="74" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6D4C41">2m (160u)</text>
      <text x="215" y="48" font-size="12" fill="#3E2723">Avatar: <tspan font-weight="800">${p.avatarW} × ${p.avatarH}u</tspan> (head ${p.headDia}u, sep ${p.minSeparation}u)</text>
      <text x="215" y="68" font-size="12" fill="#3E2723">Doors: <tspan font-weight="800">${p.doorWidthSingle}u</tspan> single / <tspan font-weight="800">${p.doorWidthDouble}u</tspan> double · Hearing: <tspan font-weight="800">Тихо ${p.hearingPresets.quiet}u · Звич. ${p.hearingPresets.normal}u · Зал ${p.hearingPresets.hall}u</tspan></text>
      <text x="215" y="88" font-size="12" fill="#3E2723">Regen Plan: <tspan font-weight="800" fill="#1B5E20">${counts.keep || 0} KEEP</tspan> · <tspan font-weight="800" fill="#E65100">${counts.passages_only || 0} MINIMAL EDIT</tspan> (street, lobby, divanchiki, gym) · <tspan font-weight="800" fill="#BF360C">${counts.new || 0} NEW</tspan> (canteen, corridor)</text>
      <rect x="20" y="96" width="160" height="22" rx="5" fill="#DFBE93" stroke="#8D6340" stroke-width="1.8"/>
      <circle cx="27" cy="107" r="2" fill="#6D4C41"/>
      <circle cx="173" cy="107" r="2" fill="#6D4C41"/>
      <text x="100" y="111" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="700" fill="#3E2723">Столовка</text>
      <text x="195" y="111" font-size="11.5" font-weight="700" fill="#6D4C41">Dynamic hovering wooden tablets (editable font/text in rooms.js — ZERO text baked into JPGs)</text>
    </g>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#FAF6EE"/>
  ${grid}
  <!-- Title Banner -->
  <rect x="60" y="20" width="2080" height="78" rx="14" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
  <text x="90" y="55" font-size="27" font-weight="800" fill="#3E2723">Forever Young — Coded Master Campus Blueprint v2.1 (14 Rooms · 2nd-Floor Коридор)</text>
  <text x="90" y="81" font-size="14" font-weight="600" fill="#6D4C41">14 Rooms (Фойє unloaded 7→5 doors via Коридор) · 17 Straight Planar Links (D01–D17) · Hovering Wooden Tablets</text>
  ${wingBand}
  ${roomsSvg}
  ${linksSvg}
  ${compass}
  <!-- Footer Legend -->
  <rect x="60" y="1392" width="1125" height="130" rx="12" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
  <text x="90" y="1416" font-size="13.5" font-weight="800" fill="#3E2723">Semantic Color Coding (for future minimal background edits &amp; room generation)</text>
  ${legendSvg}
  ${scaleBox}
</svg>`;
}

function renderRoomSvg(spec, room) {
  const W = spec.scale.proposed.roomW; // 1600
  const H = spec.scale.proposed.roomH; // 900
  const share = ((polyArea(room.walkablePoly) / (W * H)) * 100).toFixed(1);
  const polyPts = room.walkablePoly.map((p) => `${p.x},${p.y}`).join(' ');
  const st = STATUS_STYLE[room.regenerationStatus || 'keep'] || STATUS_STYLE.keep;

  let grid = '';
  for (let x = 0; x <= W; x += 100) {
    grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="rgba(120,96,74,0.14)" stroke-width="1"/>`;
    if (x > 0 && x < W) {
      grid += `<text x="${x + 3}" y="15" font-size="10.5" font-weight="700" fill="#7D624F">${x}</text>`;
    }
  }
  for (let y = 0; y <= H; y += 100) {
    grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="rgba(120,96,74,0.14)" stroke-width="1"/>`;
    if (y > 0 && y < H) {
      grid += `<text x="5" y="${y - 4}" font-size="10.5" font-weight="700" fill="#7D624F">${y}</text>`;
    }
  }

  let body = '';
  // Walls
  for (const w of room.walls || []) {
    body += `<rect x="${w.rect.x}" y="${w.rect.y}" width="${w.rect.w}" height="${w.rect.h}" fill="${room.isOutdoor ? '#C5D3B8' : '#8D6E63'}" stroke="#4E342E" stroke-width="2" opacity="${room.isOutdoor ? '0.68' : '0.88'}"/>`;
  }
  // Walkable floor polygon
  body += `<polygon points="${polyPts}" fill="#E8F5E9" stroke="#43A047" stroke-width="4" stroke-dasharray="14 8" opacity="0.96"/>`;

  // Windows
  for (const win of room.windows || []) {
    body += `<rect x="${win.rect.x}" y="${win.rect.y}" width="${win.rect.w}" height="${win.rect.h}" rx="4" fill="#B3E5FC" stroke="#0288D1" stroke-width="3"/>`;
    body += `<text x="${win.rect.x + win.rect.w / 2}" y="${win.rect.y + win.rect.h / 2 + 4}" text-anchor="middle" font-size="10" font-weight="800" fill="#01579B">${esc(win.code.replace('WIN-', 'W-'))}</text>`;
  }

  // Props / Decor (#78909C)
  for (const prop of room.props || []) {
    const labelFont = prop.rect.w < 110 ? 9 : 10.5;
    const isTall = prop.rect.h >= 60;
    const labelY = isTall ? prop.rect.y + 15 : prop.rect.y + prop.rect.h / 2 + 3;
    const codeY = isTall ? prop.rect.y + prop.rect.h - 7 : prop.rect.y + prop.rect.h / 2 + 15;
    body += `<rect x="${prop.rect.x}" y="${prop.rect.y}" width="${prop.rect.w}" height="${prop.rect.h}" rx="8" fill="#ECEFF1" stroke="#78909C" stroke-width="2.2" opacity="0.9"/>`;
    body += `<text x="${prop.rect.x + prop.rect.w / 2}" y="${labelY}" text-anchor="middle" font-size="${labelFont}" font-weight="800" fill="#455A64">${esc(prop.label)}</text>`;
    if (prop.rect.h >= 44) {
      body += `<text x="${prop.rect.x + prop.rect.w / 2}" y="${codeY}" text-anchor="middle" font-size="8.5" fill="#607D8B">${prop.code}</text>`;
    }
  }

  // Obstacles (#8E24AA)
  for (const obs of room.obstacles || []) {
    if (obs.circle) {
      body += `<circle cx="${obs.circle.cx}" cy="${obs.circle.cy}" r="${obs.circle.r}" fill="#E1BEE7" stroke="#8E24AA" stroke-width="3.5"/>`;
      body += `<text x="${obs.circle.cx}" y="${obs.circle.cy - 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#4A148C">${esc(obs.label)}</text>`;
      body += `<text x="${obs.circle.cx}" y="${obs.circle.cy + 14}" text-anchor="middle" font-size="10.5" fill="#6A1B9A">${obs.code} (r=${obs.circle.r})</text>`;
    } else if (obs.rect) {
      body += `<rect x="${obs.rect.x}" y="${obs.rect.y}" width="${obs.rect.w}" height="${obs.rect.h}" rx="6" fill="#E1BEE7" stroke="#8E24AA" stroke-width="2.8" opacity="0.88"/>`;
      body += `<text x="${obs.rect.x + obs.rect.w / 2}" y="${obs.rect.y + obs.rect.h / 2 + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#4A148C">${esc(obs.code)}</text>`;
    }
  }

  // Interactive background objects (#FB8C00)
  for (const obj of room.objects || []) {
    body += `<rect x="${obj.rect.x}" y="${obj.rect.y}" width="${obj.rect.w}" height="${obj.rect.h}" rx="8" fill="#FFE0B2" stroke="#FB8C00" stroke-width="3.5" opacity="0.92"/>`;
    body += `<text x="${obj.rect.x + obj.rect.w / 2}" y="${obj.rect.y + obj.rect.h / 2 - 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#E65100">${esc(obj.labelUa)}</text>`;
    body += `<text x="${obj.rect.x + obj.rect.w / 2}" y="${obj.rect.y + obj.rect.h / 2 + 12}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#BF360C">${esc(obj.code)} · ${obj.rect.w}×${obj.rect.h}</text>`;
  }

  // Barre slots (choreography only)
  for (const slot of room.barreSlots || []) {
    body += `<circle cx="${slot.x}" cy="${slot.y}" r="14" fill="rgba(251,140,0,0.22)" stroke="#FB8C00" stroke-width="2" stroke-dasharray="4 3"/>`;
    body += `<text x="${slot.x}" y="${slot.y + 4}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#BF360C">${slot.code}</text>`;
  }

  // Doors + Doormats + Spawn points (#E53935) + Hovering Wooden Tablets (#DFBE93)
  for (const door of room.doors || []) {
    if (door.doormatRect) {
      const m = door.doormatRect;
      body += `<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" rx="6" fill="rgba(229,57,53,0.16)" stroke="#E53935" stroke-width="2" stroke-dasharray="6 4"/>`;
    }
    const r = door.rect;
    const labelCenterY = door.wallEdge === 'south' ? r.y + r.h / 2 - 12 : r.y + r.h / 2;
    body += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6" fill="#FFCDD2" stroke="#E53935" stroke-width="4" opacity="0.9"/>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY - 8}" text-anchor="middle" font-size="13" font-weight="900" fill="#B71C1C">${esc(door.linkId)}</text>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY + 8}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#B71C1C">→ ${esc(door.labelUa)}</text>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY + 21}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7F0000">${esc(door.code)}</text>`;
    // Spawn arrival marker
    body += `<circle cx="${door.spawnPoint.x}" cy="${door.spawnPoint.y}" r="7" fill="#FFFFFF" stroke="#E53935" stroke-width="2.5"/>`;

    // Hovering Wooden Name Tablet preview
    if (door.tabletRect) {
      const t = door.tabletRect;
      body += `
        <g>
          <rect x="${t.x + 2}" y="${t.y + 3}" width="${t.w}" height="${t.h}" rx="6" fill="rgba(62,39,35,0.22)"/>
          <rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="6" fill="#DFBE93" stroke="#8D6340" stroke-width="2.2"/>
          <rect x="${t.x + 3}" y="${t.y + 3}" width="${t.w - 6}" height="${t.h - 6}" rx="4" fill="none" stroke="#F2DCBC" stroke-width="1"/>
          <circle cx="${t.x + 7}" cy="${t.y + t.h / 2}" r="2" fill="#6D4C41"/>
          <circle cx="${t.x + t.w - 7}" cy="${t.y + t.h / 2}" r="2" fill="#6D4C41"/>
          <text x="${t.x + t.w / 2}" y="${t.y + t.h / 2 + 4.5}" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="700" fill="#3E2723">${esc(door.labelUa)}</text>
        </g>
      `;
    }
  }

  // Seating cluster dots (#1E88E5)
  for (const seat of room.seats || []) {
    body += `<circle cx="${seat.x}" cy="${seat.y}" r="11" fill="#BBDEFB" stroke="#1E88E5" stroke-width="2.5"/>`;
    body += `<circle cx="${seat.x}" cy="${seat.y}" r="3.5" fill="#0D47A1"/>`;
  }

  // Reference Avatar (96x132u calibrated to Concert Hall chairs) + Normal hearing ellipse
  const p = spec.scale.proposed;
  const sx = room.spawn.x;
  const sy = room.spawn.y;
  const hr = room.audioZone?.hearing?.normal || p.hearingPresets.normal;
  body += `
    <g opacity="0.9">
      <ellipse cx="${sx}" cy="${sy}" rx="${hr}" ry="${Math.round(hr * 0.62)}" fill="rgba(164,78,46,0.05)" stroke="#A44E2E" stroke-width="2.8" stroke-dasharray="10 7"/>
      <text x="${sx}" y="${sy + Math.round(hr * 0.62) - 10}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#A44E2E">Звич. hearing ellipse (r=${hr}u)</text>
      <ellipse cx="${sx}" cy="${sy}" rx="${Math.round(p.footShadow.w / 2)}" ry="${Math.round(p.footShadow.h / 2)}" fill="rgba(62,39,35,0.28)"/>
      <rect x="${sx - 28}" y="${sy - 62}" width="56" height="54" rx="14" fill="#4D6180" stroke="#3E2723" stroke-width="2.2"/>
      <circle cx="${sx}" cy="${sy - 88}" r="${Math.round(p.headDia / 2)}" fill="#FFF8E1" stroke="#3E2723" stroke-width="2.6"/>
      <text x="${sx}" y="${sy - 84}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#3E2723">${p.avatarW}×${p.avatarH}</text>
      <text x="${sx}" y="${sy + 22}" text-anchor="middle" font-size="11" font-weight="800" fill="#3E2723">SPAWN (${sx},${sy})</text>
    </g>
  `;

  // Compact footer ribbon
  const header = `
    <rect x="24" y="866" width="1552" height="28" rx="6" fill="rgba(255,251,242,0.95)" stroke="#8D6E63" stroke-width="1.4"/>
    <text x="38" y="885" font-size="13.5" font-weight="800" fill="#3E2723">${esc(room.titleUa)} (${esc(room.id)})</text>
    <rect x="295" y="871" width="${room.regenerationStatus === 'passages_only' ? 104 : 78}" height="18" rx="9" fill="${st.bg}" stroke="${st.stroke}" stroke-width="1.2"/>
    <text x="${295 + (room.regenerationStatus === 'passages_only' ? 52 : 39)}" y="884" text-anchor="middle" font-size="9.5" font-weight="800" fill="${st.text}">${st.label}</text>
    <text x="415" y="885" font-size="11.5" font-weight="700" fill="#6D4C41">1600×900 · Walkable: ${share}% · ${(room.doors || []).length} doors · ${(room.objects || []).length} objects · ${(room.seats || []).length} seats</text>
    <text x="1560" y="885" text-anchor="end" font-size="10.8" font-weight="700" fill="#388E3C">Floor #43A047 · Door #E53935 · Tablet #DFBE93 · Object #FB8C00 · Seat #1E88E5</text>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#FAF6EE"/>
  ${body}
  ${grid}
  ${header}
</svg>`;
}

function renderPlayerTreasureMapSvg(spec) {
  const cm = spec.campusMaster;
  const W = cm.width || 2200;
  const H = 1440;
  const ox = cm.offsetX ?? 90;
  const oy = 95;

  // All 17 straight planar connectors with continuous wall-crossing segments
  const linkPaths = {
    D01: { d: 'M420,635 L460,635', mx: 440, my: 635, kind: 'exterior' },
    D02: { d: 'M410,770 L410,1195 L870,1195 L870,1015 L920,1015', mx: 640, my: 1195, kind: 'outdoor' },
    D03: { d: 'M970,500 L970,270', mx: 970, my: 385, kind: 'indoor' },
    D04: { d: 'M1080,635 L1120,635', mx: 1100, my: 635, kind: 'indoor' },
    D05: { d: 'M1380,140 L1420,140', mx: 1400, my: 140, kind: 'indoor' },
    D06: { d: 'M1260,270 L1260,500', mx: 1260, my: 385, kind: 'indoor' },
    D07: { d: 'M1500,270 L1500,500', mx: 1500, my: 385, kind: 'indoor' },
    D08: { d: 'M1780,270 L1780,500', mx: 1780, my: 385, kind: 'indoor' },
    D09: { d: 'M1580,635 L1620,635', mx: 1600, my: 635, kind: 'indoor' },
    D10: { d: 'M1200,770 L1200,880', mx: 1200, my: 825, kind: 'outdoor' },
    D11: { d: 'M210,770 L210,880', mx: 210, my: 825, kind: 'outdoor' },
    D12: { d: 'M620,770 L620,880', mx: 620, my: 825, kind: 'indoor' },
    D13: { d: 'M620,500 L620,430', mx: 620, my: 465, kind: 'stairs' },
    D14: { d: 'M160,280 L160,230', mx: 160, my: 255, kind: 'wing' },
    D15: { d: 'M420,280 L420,230', mx: 420, my: 255, kind: 'wing' },
    D16: { d: 'M1515,770 L1515,880', mx: 1515, my: 825, kind: 'indoor' },
    D17: { d: 'M680,280 L680,230', mx: 680, my: 255, kind: 'wing' },
  };

  let grid = '';
  for (let x = 60; x < W; x += 60) {
    grid += `<line x1="${x}" y1="42" x2="${x}" y2="${H - 42}" stroke="rgba(110,78,48,0.08)" stroke-width="1"/>`;
  }
  for (let y = 60; y < H - 40; y += 60) {
    grid += `<line x1="42" y1="${y}" x2="${W - 42}" y2="${y}" stroke="rgba(110,78,48,0.08)" stroke-width="1"/>`;
  }

  // Soft sepia zone captions
  const zoneCaptions = `
    <g font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" fill="#7d5e42" opacity="0.78">
      <text x="${ox + 420}" y="${oy - 4}" text-anchor="middle" font-size="13.5">2-й поверх · Навчальне крило</text>
      <text x="${ox + 1400}" y="${oy - 4}" text-anchor="middle" font-size="13.5">1-й поверх · Школа</text>
      <text x="${ox + 210}" y="${oy + 1180}" text-anchor="middle" font-size="13.5">Подвір’я та лісова галявина</text>
      <text x="${ox + 1700}" y="${oy + 1180}" text-anchor="middle" font-size="13.5">Обідня зала</text>
    </g>
  `;

  // Room shapes (hand-inked parchment + sepia mini silhouettes)
  let roomsSvg = '';
  for (const roomId of ROOM_ORDER) {
    const r = spec.rooms[roomId];
    const box = cm.rooms[roomId];
    const sx = box.gw / 1600;
    const sy = box.gh / 900;
    const rx = ox + box.gx;
    const ry = oy + box.gy;
    const cx = rx + box.gw / 2;
    const cy = ry + box.gh / 2;
    const isNarrow = box.gw <= 260;
    const isCorridor = roomId === 'corridor';
    const borderCol = r.isOutdoor ? '#4f7736' : '#5d4037';
    const cardW = isNarrow ? 212 : Math.min(box.gw - 36, 268);
    const cardH = isCorridor ? 66 : 74;
    const titleSize = isNarrow ? 15.5 : 19;
    const rawRole = String(r.roleUa || '').replace(/\s*\(спавн\)/i, '');
    const roleText = rawRole.length > (isNarrow ? 24 : 30) ? `${rawRole.slice(0, isNarrow ? 22 : 28)}…` : rawRole;

    let furniture = '';
    for (const obj of r.objects || []) {
      furniture += `<rect x="${(rx + obj.rect.x * sx).toFixed(1)}" y="${(ry + obj.rect.y * sy).toFixed(1)}" width="${Math.max(5, obj.rect.w * sx).toFixed(1)}" height="${Math.max(5, obj.rect.h * sy).toFixed(1)}" rx="3" fill="#dfbc88" stroke="#9e784c" stroke-width="1" opacity="0.55"/>`;
    }
    for (const obs of r.obstacles || []) {
      if (obs.circle) {
        furniture += `<circle cx="${(rx + obs.circle.cx * sx).toFixed(1)}" cy="${(ry + obs.circle.cy * sy).toFixed(1)}" r="${(obs.circle.r * Math.min(sx, sy)).toFixed(1)}" fill="#cbb08c" stroke="#8a6c4c" stroke-width="1.2" opacity="0.45"/>`;
      } else if (obs.rect) {
        furniture += `<rect x="${(rx + obs.rect.x * sx).toFixed(1)}" y="${(ry + obs.rect.y * sy).toFixed(1)}" width="${Math.max(4, obs.rect.w * sx).toFixed(1)}" height="${Math.max(4, obs.rect.h * sy).toFixed(1)}" rx="2" fill="#cbb08c" stroke="#8a6c4c" stroke-width="1" opacity="0.45"/>`;
      }
    }
    for (const seat of r.seats || []) {
      furniture += `<circle cx="${(rx + seat.x * sx).toFixed(1)}" cy="${(ry + seat.y * sy).toFixed(1)}" r="3.4" fill="#9d7e5c" opacity="0.45"/>`;
    }
    for (const win of r.windows || []) {
      furniture += `<rect x="${(rx + win.rect.x * sx).toFixed(1)}" y="${(ry + win.rect.y * sy).toFixed(1)}" width="${Math.max(4, win.rect.w * sx).toFixed(1)}" height="${Math.max(4, win.rect.h * sy).toFixed(1)}" fill="#b8d8dc" stroke="#6d9298" stroke-width="1" opacity="0.65"/>`;
    }

    roomsSvg += `
      <g class="tmap-room" data-room-id="${roomId}" data-cx="${cx}" data-cy="${cy}" tabindex="0" role="button" aria-label="${esc(r.shortUa)}">
        <rect class="tmap-room-bg" x="${rx}" y="${ry}" width="${box.gw}" height="${box.gh}" rx="10" fill="${box.floorTint}" stroke="${borderCol}" stroke-width="${r.isOutdoor ? 3.4 : 3.2}" ${r.isOutdoor ? 'stroke-dasharray="10 6"' : ''} filter="url(#tmap-shadow)"/>
        <rect x="${rx + 5}" y="${ry + 5}" width="${box.gw - 10}" height="${box.gh - 10}" rx="7" fill="none" stroke="rgba(93,64,55,0.18)" stroke-width="1.2"/>
        ${furniture}
        <g class="tmap-room-plate">
          <rect x="${cx - cardW / 2}" y="${cy - cardH / 2}" width="${cardW}" height="${cardH}" rx="9" fill="rgba(253,246,229,0.92)" stroke="#8b6543" stroke-width="1.6"/>
          <text x="${cx}" y="${cy - (isCorridor ? 4 : 6)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${titleSize}" font-weight="700" fill="#3b2618">${esc(r.icon || '')} ${esc(r.shortUa)}</text>
          <text x="${cx}" y="${cy + (isCorridor ? 16 : 16)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${isNarrow ? 11.2 : 12.4}" font-style="italic" fill="#6b4e35">${esc(roleText)}</text>
        </g>
      </g>
    `;
  }

  // 17 non-crossing doorway trails (sepia/terracotta, zero dev IDs)
  let linksSvg = '';
  for (const link of spec.doorLinks) {
    const a = linkPaths[link.id];
    if (!a) continue;
    const shifted = a.d.replace(/(\d+),(\d+)/g, (_, x, y) => `${Number(x) + ox},${Number(y) + oy}`);
    const strokeCol = a.kind === 'outdoor' ? '#4f7736' : a.kind === 'stairs' ? '#9e472a' : '#8b5a34';
    const dash = a.kind === 'outdoor' ? '10 8' : a.kind === 'stairs' ? 'none' : '8 6';
    const width = a.kind === 'stairs' ? 6.2 : 4.2;
    const mx = ox + a.mx;
    const my = oy + a.my;
    linksSvg += `
      <g class="tmap-link" data-link-id="${link.id}" data-from="${link.from}" data-to="${link.to}">
        <path class="tmap-link-path" d="${shifted}" fill="none" stroke="${strokeCol}" stroke-width="${width}" ${dash !== 'none' ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" stroke-linejoin="round" opacity="0.88"/>
        <circle class="tmap-link-dot" cx="${mx}" cy="${my}" r="6.5" fill="#f7edd6" stroke="${strokeCol}" stroke-width="2.4"/>
      </g>
    `;
  }

  // Ukrainian trail captions
  linksSvg += `
    <g font-family="Georgia, 'Times New Roman', serif" font-size="13.5" font-weight="700" font-style="italic">
      <text x="${ox + 640}" y="${oy + 1226}" text-anchor="middle" fill="#3a5f27">Лісова стежка до вогнища</text>
      <text x="${ox + 648}" y="${oy + 470}" text-anchor="start" fill="#8f3b21">Сходи на 2-й поверх 🪜</text>
      <text x="${ox + 1538}" y="${oy + 830}" text-anchor="start" fill="#6b4426">Прохід у столовку</text>
    </g>
  `;

  // Ornate Ukrainian Compass Rose
  const compass = `
    <g transform="translate(2108, 286)">
      <circle cx="0" cy="0" r="54" fill="rgba(250,240,214,0.9)" stroke="#6d4c31" stroke-width="2.4"/>
      <circle cx="0" cy="0" r="46" fill="none" stroke="#9e784c" stroke-width="1.2" stroke-dasharray="3 4"/>
      <polygon points="0,-40 10,0 0,-8 -10,0" fill="#a8322a" stroke="#5c1b16" stroke-width="1"/>
      <polygon points="0,40 10,0 0,8 -10,0" fill="#6d4c31" stroke="#3e2718" stroke-width="1"/>
      <polygon points="36,0 0,8 8,0 0,-8" fill="#8b6543" opacity="0.8"/>
      <polygon points="-36,0 0,8 -8,0 0,-8" fill="#8b6543" opacity="0.8"/>
      <circle cx="0" cy="0" r="4.5" fill="#d9b25f" stroke="#4d341c" stroke-width="1.4"/>
      <text x="0" y="-44" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#9c2920">Пн</text>
      <text x="0" y="56" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="700" fill="#5c3e26">Пд</text>
      <text x="60" y="5" text-anchor="start" font-family="Georgia, serif" font-size="12" font-weight="700" fill="#5c3e26">Сх</text>
      <text x="-60" y="5" text-anchor="end" font-family="Georgia, serif" font-size="12" font-weight="700" fill="#5c3e26">Зх</text>
    </g>
  `;

  // Decorative sepia corner brackets
  const corners = `
    <g fill="none" stroke="#6d4c31" stroke-width="3" stroke-linecap="round">
      <path d="M26,74 L26,26 L74,26"/>
      <path d="M${W - 74},26 L${W - 26},26 L${W - 26},74"/>
      <path d="M26,${H - 74} L26,${H - 26} L74,${H - 26}"/>
      <path d="M${W - 74},${H - 26} L${W - 26},${H - 26} L${W - 26},${H - 74}"/>
    </g>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Georgia, 'Times New Roman', serif">
  <defs>
    <radialGradient id="tmap-parchment" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="#f7edd6"/>
      <stop offset="62%" stop-color="#eeddb7"/>
      <stop offset="100%" stop-color="#e3cb99"/>
    </radialGradient>
    <radialGradient id="tmap-stain-nw" cx="12%" cy="14%" r="28%">
      <stop offset="0%" stop-color="rgba(166,120,66,0.16)"/>
      <stop offset="100%" stop-color="rgba(166,120,66,0)"/>
    </radialGradient>
    <radialGradient id="tmap-stain-se" cx="88%" cy="88%" r="30%">
      <stop offset="0%" stop-color="rgba(145,98,52,0.18)"/>
      <stop offset="100%" stop-color="rgba(145,98,52,0)"/>
    </radialGradient>
    <filter id="tmap-shadow" x="-4%" y="-6%" width="108%" height="114%">
      <feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#5c3c22" flood-opacity="0.16"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#tmap-parchment)"/>
  <rect width="${W}" height="${H}" fill="url(#tmap-stain-nw)"/>
  <rect width="${W}" height="${H}" fill="url(#tmap-stain-se)"/>
  ${grid}
  <!-- Double-ruled cartographic border -->
  <rect x="20" y="20" width="${W - 40}" height="${H - 40}" rx="12" fill="none" stroke="#6d4c31" stroke-width="3.2"/>
  <rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="8" fill="none" stroke="#9e784c" stroke-width="1.4" stroke-dasharray="14 6"/>
  ${corners}
  <!-- Title Banner -->
  <g transform="translate(640, 22)">
    <rect x="0" y="0" width="920" height="50" rx="11" fill="rgba(253,246,229,0.92)" stroke="#8b6543" stroke-width="2" filter="url(#tmap-shadow)"/>
    <text x="460" y="24" text-anchor="middle" font-size="22" font-weight="700" fill="#3e2723" letter-spacing="0.4">Мапа ліцею · 11-Б</text>
    <text x="460" y="41" text-anchor="middle" font-size="12" font-style="italic" fill="#6b4e35">14 локацій · наведіть кімнату для маршруту або натисніть для переходу</text>
  </g>
  ${zoneCaptions}
  ${linksSvg}
  ${roomsSvg}
  ${compass}
  <!-- Dynamic overlay layers (populated at runtime by treasure-map.js) -->
  <g id="tmap-route-layer" pointer-events="none"></g>
  <g id="tmap-markers-layer" pointer-events="none"></g>
</svg>`;
}

function main() {
  const spec = JSON.parse(fs.readFileSync(SPEC_PATH, 'utf8'));
  const { errors, warnings } = validateSpec(spec);

  for (const w of warnings) console.warn('WARN:', w);
  if (errors.length > 0) {
    for (const e of errors) console.error('ERROR:', e);
    process.exit(1);
  }

  fs.mkdirSync(ROOMS_OUT_DIR, { recursive: true });
  fs.writeFileSync(MASTER_OUT_PATH, renderMasterSvg(spec), 'utf8');
  fs.mkdirSync(path.dirname(PLAYER_MAP_OUT_PATH), { recursive: true });
  fs.writeFileSync(PLAYER_MAP_OUT_PATH, renderPlayerTreasureMapSvg(spec), 'utf8');

  for (const roomId of ROOM_ORDER) {
    const outPath = path.join(ROOMS_OUT_DIR, `${roomId}.svg`);
    fs.writeFileSync(outPath, renderRoomSvg(spec, spec.rooms[roomId]), 'utf8');
  }

  console.log(`ALL VALIDATIONS PASSED (${ROOM_ORDER.length} rooms, ${spec.doorLinks.length} reciprocal door links)`);
  console.log('Generated:');
  console.log('  - docs/world-map/campus-master-map.svg');
  console.log('  - public/assets/campus-map.svg');
  for (const id of ROOM_ORDER) {
    console.log(`  - docs/world-map/rooms/${id}.svg`);
  }
}

main();

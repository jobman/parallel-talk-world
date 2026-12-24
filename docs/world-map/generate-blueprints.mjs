#!/usr/bin/env node
/**
 * Zero-dependency blueprint validator & SVG generator for Forever Young.
 * Reads docs/world-map/campus-spec.json and outputs:
 *   - docs/world-map/campus-master-map.svg (1800x1260 master architectural plan)
 *   - docs/world-map/rooms/<room>.svg (7 full-bleed 1600x900 coded room blueprints)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SPEC_PATH = path.join(__dirname, 'campus-spec.json');
const ROOMS_OUT_DIR = path.join(__dirname, 'rooms');
const MASTER_OUT_PATH = path.join(__dirname, 'campus-master-map.svg');

const OPPOSITE_EDGE = { north: 'south', south: 'north', east: 'west', west: 'east' };
const ROOM_ORDER = ['street', 'lobby', 'concert_hall', 'choreography', 'classroom_11b', 'divanchiki', 'campfire'];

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
    if (!link.isOutdoorTrail && OPPOSITE_EDGE[dFrom.wallEdge] !== dTo.wallEdge) {
      errors.push(`[${link.id}] Non-opposite compass edges: ${link.from}.${dFrom.wallEdge} vs ${link.to}.${dTo.wallEdge}`);
    }
  }

  // 2. Validate per-room geometry
  const doorCodeSet = new Set();
  for (const [roomId, room] of Object.entries(rooms)) {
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
        errors.push(`[${roomId}] door ${door.code} spawnPoint outside walkablePoly`);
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
      // Back-check link exists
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
    if (share < 55) {
      warnings.push(`[${roomId}] walkable share ${share.toFixed(1)}% is below 55% target`);
    }
  }

  return { errors, warnings };
}

function edgeAnchorOnMaster(box, edge, ratio = 0.5) {
  if (edge === 'north') return { x: box.gx + box.gw * ratio, y: box.gy };
  if (edge === 'south') return { x: box.gx + box.gw * ratio, y: box.gy + box.gh };
  if (edge === 'west') return { x: box.gx, y: box.gy + box.gh * ratio };
  return { x: box.gx + box.gw, y: box.gy + box.gh * ratio };
}

function renderMasterSvg(spec) {
  const W = 1800, H = 1260;
  const cm = spec.campusMaster;
  const ox = 100, oy = 70; // offset inside 1800x1260

  // Exact planar shared-wall door anchor points on the master map
  const linkAnchors = {
    D01: { x1: 420, y1: 540, x2: 420, y2: 540, mx: 420, my: 540, badge: 'D01' },
    D02: { x1: 310, y1: 680, x2: 720, y2: 865, mx: 440, my: 865, badge: 'D02', bend: 'M310,680 L310,865 L720,865' },
    D03: { x1: 570, y1: 400, x2: 570, y2: 400, mx: 570, my: 400, badge: 'D03' },
    D04: { x1: 720, y1: 540, x2: 720, y2: 540, mx: 720, my: 540, badge: 'D04' },
    D05: { x1: 920, y1: 260, x2: 920, y2: 260, mx: 920, my: 260, badge: 'D05' },
    D06: { x1: 820, y1: 400, x2: 820, y2: 400, mx: 820, my: 400, badge: 'D06' },
    D07: { x1: 1030, y1: 400, x2: 1030, y2: 400, mx: 1030, my: 400, badge: 'D07' },
    D08: { x1: 1290, y1: 400, x2: 1290, y2: 400, mx: 1290, my: 400, badge: 'D08' },
    D09: { x1: 1140, y1: 540, x2: 1140, y2: 540, mx: 1140, my: 540, badge: 'D09' },
    D10: { x1: 930, y1: 680, x2: 930, y2: 740, mx: 930, my: 710, badge: 'D10', bend: 'M930,680 L930,740' },
  };

  let grid = '';
  for (let x = 0; x <= W; x += 60) {
    grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#EAE1D0" stroke-width="1"/>`;
  }
  for (let y = 0; y <= H; y += 60) {
    grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#EAE1D0" stroke-width="1"/>`;
  }

  let roomsSvg = '';
  for (const roomId of ROOM_ORDER) {
    const r = spec.rooms[roomId];
    const box = cm.rooms[roomId];
    const sx = box.gw / 1600;
    const sy = box.gh / 900;
    const rx = ox + box.gx;
    const ry = oy + box.gy;
    const share = ((polyArea(r.walkablePoly) / (1600 * 900)) * 100).toFixed(0);

    // Room floor rectangle
    roomsSvg += `<g id="master-${roomId}">`;
    roomsSvg += `<rect x="${rx}" y="${ry}" width="${box.gw}" height="${box.gh}" rx="6" fill="${box.floorTint}" stroke="${r.isOutdoor ? '#558B2F' : '#5D4037'}" stroke-width="4" ${r.isOutdoor ? 'stroke-dasharray="10 6"' : ''}/>`;

    // Scaled mini footprints of interactive objects (#FB8C00)
    for (const obj of r.objects || []) {
      roomsSvg += `<rect x="${(rx + obj.rect.x * sx).toFixed(1)}" y="${(ry + obj.rect.y * sy).toFixed(1)}" width="${(obj.rect.w * sx).toFixed(1)}" height="${(obj.rect.h * sy).toFixed(1)}" rx="3" fill="#FFE0B2" stroke="#FB8C00" stroke-width="1.6"/>`;
    }
    // Scaled obstacles (#8E24AA)
    for (const obs of r.obstacles || []) {
      if (obs.circle) {
        roomsSvg += `<circle cx="${(rx + obs.circle.cx * sx).toFixed(1)}" cy="${(ry + obs.circle.cy * sy).toFixed(1)}" r="${(obs.circle.r * Math.min(sx, sy)).toFixed(1)}" fill="#E1BEE7" stroke="#8E24AA" stroke-width="1.8"/>`;
      } else if (obs.rect) {
        roomsSvg += `<rect x="${(rx + obs.rect.x * sx).toFixed(1)}" y="${(ry + obs.rect.y * sy).toFixed(1)}" width="${(obs.rect.w * sx).toFixed(1)}" height="${(obs.rect.h * sy).toFixed(1)}" rx="2" fill="#E1BEE7" stroke="#8E24AA" stroke-width="1.4" opacity="0.85"/>`;
      }
    }
    // Scaled seats (#1E88E5)
    for (const seat of r.seats || []) {
      roomsSvg += `<circle cx="${(rx + seat.x * sx).toFixed(1)}" cy="${(ry + seat.y * sy).toFixed(1)}" r="4.2" fill="#1E88E5" opacity="0.88"/>`;
    }
    // Scaled windows (#0288D1)
    for (const win of r.windows || []) {
      roomsSvg += `<rect x="${(rx + win.rect.x * sx).toFixed(1)}" y="${(ry + win.rect.y * sy).toFixed(1)}" width="${Math.max(4, win.rect.w * sx).toFixed(1)}" height="${Math.max(4, win.rect.h * sy).toFixed(1)}" fill="#B3E5FC" stroke="#0288D1" stroke-width="1"/>`;
    }

    // Center room label plate
    const cx = rx + box.gw / 2;
    const cy = ry + box.gh / 2;
    roomsSvg += `
      <rect x="${cx - 108}" y="${cy - 34}" width="216" height="66" rx="10" fill="rgba(255,251,242,0.92)" stroke="#8D6E63" stroke-width="1.5"/>
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" font-size="18" font-weight="800" fill="#3E2723">${esc(r.titleUa)}</text>
      <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="12" font-weight="600" fill="#6D4C41">${esc(r.id)} · 20m × 11.25m</text>
      <text x="${cx}" y="${cy + 26}" text-anchor="middle" font-size="11" fill="#388E3C">Walkable: ${share}% · ${(r.doors||[]).length} doors · ${(r.seats||[]).length} seats</text>
    </g>`;
  }

  // Outdoor connectors & D01-D10 badges
  let linksSvg = '';
  for (const link of spec.doorLinks) {
    const a = linkAnchors[link.id];
    if (!a) continue;
    if (a.bend) {
      const shifted = a.bend.replace(/(\d+),(\d+)/g, (_, x, y) => `${Number(x) + ox},${Number(y) + oy}`);
      linksSvg += `<path d="${shifted}" fill="none" stroke="${link.isOutdoorTrail ? '#558B2F' : '#E53935'}" stroke-width="7" stroke-dasharray="${link.isOutdoorTrail ? '12 8' : '6 4'}" stroke-linecap="round" stroke-linejoin="round"/>`;
      linksSvg += `<path d="${shifted}" fill="none" stroke="#FFFBF2" stroke-width="2" stroke-dasharray="12 10" stroke-linecap="round"/>`;
    }
    const bx = ox + a.mx;
    const by = oy + a.my;
    linksSvg += `
      <g>
        <rect x="${bx - 24}" y="${by - 13}" width="48" height="26" rx="13" fill="#E53935" stroke="#FFFBF2" stroke-width="2.5"/>
        <text x="${bx}" y="${by + 4.5}" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">${a.badge}</text>
      </g>
    `;
  }

  // Path caption for D02 outdoor trail
  linksSvg += `<text x="${ox + 455}" y="${oy + 895}" text-anchor="middle" font-size="13" font-weight="700" fill="#33691E">🌲 Outdoor Pine Forest Trail (D02: Вулиця ↔ Вогнище)</text>`;
  linksSvg += `<text x="${ox + 1045}" y="${oy + 716}" text-anchor="start" font-size="12" font-weight="700" fill="#B71C1C">Terrace Path (D10)</text>`;

  // Color Legend strip at bottom
  let legendSvg = '';
  const lx0 = 100, ly0 = 1138;
  const colW = 200;
  spec.colorLegend.forEach((item, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = lx0 + col * (colW + 18);
    const y = ly0 + row * 40;
    legendSvg += `
      <rect x="${x}" y="${y}" width="24" height="20" rx="4" fill="${item.fill}" stroke="${item.stroke}" stroke-width="2"/>
      <text x="${x + 32}" y="${y + 14.5}" font-size="12.5" font-weight="700" fill="#3E2723">${esc(item.label)}</text>
    `;
  });

  // Compass rose (top-right)
  const compass = `
    <g transform="translate(1660, 170)">
      <circle cx="0" cy="0" r="46" fill="#FFFBF2" stroke="#8D6E63" stroke-width="2"/>
      <polygon points="0,-36 9,0 0,-8 -9,0" fill="#E53935"/>
      <polygon points="0,36 9,0 0,8 -9,0" fill="#8D6E63"/>
      <text x="0" y="-42" text-anchor="middle" font-size="14" font-weight="800" fill="#B71C1C">N</text>
      <text x="0" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#6D4C41">S</text>
      <text x="52" y="5" text-anchor="start" font-size="12" font-weight="700" fill="#6D4C41">E</text>
      <text x="-52" y="5" text-anchor="end" font-size="12" font-weight="700" fill="#6D4C41">W</text>
    </g>
  `;

  // Avatar & hearing-ring scale box (bottom-right)
  const scaleBox = `
    <g transform="translate(1030, 1110)">
      <rect x="0" y="0" width="670" height="118" rx="12" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
      <text x="20" y="26" font-size="14" font-weight="800" fill="#3E2723">Proposed Scale Reference (Per-Room 1600×900 = 20m × 11.25m, 1m = 80u)</text>
      <line x1="20" y1="54" x2="180" y2="54" stroke="#3E2723" stroke-width="3"/>
      <line x1="20" y1="48" x2="20" y2="60" stroke="#3E2723" stroke-width="3"/>
      <line x1="100" y1="49" x2="100" y2="59" stroke="#3E2723" stroke-width="2"/>
      <line x1="180" y1="48" x2="180" y2="60" stroke="#3E2723" stroke-width="3"/>
      <text x="100" y="75" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6D4C41">2 meters (160u)</text>
      <text x="215" y="50" font-size="12" fill="#3E2723">Avatar: <tspan font-weight="800">56 × 76u</tspan> (0.7m × 0.95m, head 38u)</text>
      <text x="215" y="70" font-size="12" fill="#3E2723">Doors: <tspan font-weight="800">110u</tspan> single / <tspan font-weight="800">170u</tspan> double (clear of props)</text>
      <text x="215" y="90" font-size="12" fill="#3E2723">Hearing Ellipse: <tspan font-weight="800">Тихо 145u · Звич. 260u · Зал 430u</tspan></text>
      <text x="20" y="102" font-size="11.5" font-weight="700" fill="#388E3C">Walkable target: 58–75% of full-bleed frame</text>
    </g>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#FAF6EE"/>
  ${grid}
  <!-- Title Banner -->
  <rect x="60" y="24" width="1680" height="82" rx="14" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
  <text x="90" y="60" font-size="28" font-weight="800" fill="#3E2723">Forever Young — Coded Master Campus Blueprint (Planar Shared-Wall Layout)</text>
  <text x="90" y="86" font-size="14" font-weight="600" fill="#6D4C41">7 Rooms · 10 Reciprocal Doors (D01–D10) · All Indoor Links Compass-Matched (N↔S / E↔W) · Full-Bleed 1600×900 per Room</text>
  ${roomsSvg}
  ${linksSvg}
  ${compass}
  <!-- Footer Legend -->
  <rect x="60" y="1100" width="940" height="132" rx="12" fill="#FFFBF2" stroke="#C4B094" stroke-width="2"/>
  <text x="100" y="1126" font-size="13.5" font-weight="800" fill="#3E2723">Semantic Color Coding (for future background regeneration)</text>
  ${legendSvg}
  ${scaleBox}
</svg>`;
}

function renderRoomSvg(spec, room) {
  const W = spec.scale.proposed.roomW; // 1600
  const H = spec.scale.proposed.roomH; // 900
  const share = ((polyArea(room.walkablePoly) / (W * H)) * 100).toFixed(1);
  const polyPts = room.walkablePoly.map((p) => `${p.x},${p.y}`).join(' ');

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
      body += `<text x="${obs.rect.x + obs.rect.w / 2}" y="${obs.rect.y + obs.rect.h / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#4A148C">${esc(obs.code)}</text>`;
    }
  }

  // Interactive background objects (#FB8C00)
  for (const obj of room.objects || []) {
    body += `<rect x="${obj.rect.x}" y="${obj.rect.y}" width="${obj.rect.w}" height="${obj.rect.h}" rx="8" fill="#FFE0B2" stroke="#FB8C00" stroke-width="3.5"/>`;
    body += `<text x="${obj.rect.x + obj.rect.w / 2}" y="${obj.rect.y + obj.rect.h / 2 - 4}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#E65100">${esc(obj.labelUa)}</text>`;
    body += `<text x="${obj.rect.x + obj.rect.w / 2}" y="${obj.rect.y + obj.rect.h / 2 + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="#BF360C">${esc(obj.code)} · ${obj.rect.w}×${obj.rect.h}</text>`;
  }

  // Barre slots (choreography only)
  for (const slot of room.barreSlots || []) {
    body += `<circle cx="${slot.x}" cy="${slot.y}" r="14" fill="rgba(251,140,0,0.22)" stroke="#FB8C00" stroke-width="2" stroke-dasharray="4 3"/>`;
    body += `<text x="${slot.x}" y="${slot.y + 4}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#BF360C">${slot.code}</text>`;
  }

  // Doors + Doormats + Spawn points (#E53935)
  for (const door of room.doors || []) {
    if (door.doormatRect) {
      const m = door.doormatRect;
      body += `<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" rx="6" fill="rgba(229,57,53,0.16)" stroke="#E53935" stroke-width="2" stroke-dasharray="6 4"/>`;
    }
    const r = door.rect;
    const labelCenterY = door.wallEdge === 'south' ? r.y + r.h / 2 - 12 : r.y + r.h / 2;
    body += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6" fill="#FFCDD2" stroke="#E53935" stroke-width="4"/>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY - 8}" text-anchor="middle" font-size="13" font-weight="900" fill="#B71C1C">${esc(door.linkId)}</text>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY + 8}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#B71C1C">→ ${esc(door.labelUa)}</text>`;
    body += `<text x="${r.x + r.w / 2}" y="${labelCenterY + 21}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#7F0000">${esc(door.code)}</text>`;
    // Spawn arrival marker
    body += `<circle cx="${door.spawnPoint.x}" cy="${door.spawnPoint.y}" r="7" fill="#FFFFFF" stroke="#E53935" stroke-width="2.5"/>`;
  }

  // Seating cluster dots (#1E88E5)
  for (const seat of room.seats || []) {
    body += `<circle cx="${seat.x}" cy="${seat.y}" r="11" fill="#BBDEFB" stroke="#1E88E5" stroke-width="2.5"/>`;
    body += `<circle cx="${seat.x}" cy="${seat.y}" r="3.5" fill="#0D47A1"/>`;
  }

  // Reference Avatar (56x76u) + Normal hearing ellipse (260u) at room spawn
  const sx = room.spawn.x;
  const sy = room.spawn.y;
  const hr = room.audioZone?.hearing?.normal || spec.scale.proposed.hearingPresets.normal;
  body += `
    <g opacity="0.92">
      <ellipse cx="${sx}" cy="${sy}" rx="${hr}" ry="${Math.round(hr * 0.62)}" fill="rgba(164,78,46,0.06)" stroke="#A44E2E" stroke-width="3" stroke-dasharray="10 7"/>
      <text x="${sx}" y="${sy + Math.round(hr * 0.62) - 10}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#A44E2E">Звич. hearing ellipse (r=${hr}u)</text>
      <ellipse cx="${sx}" cy="${sy}" rx="19" ry="6" fill="rgba(62,39,35,0.28)"/>
      <rect x="${sx - 20}" y="${sy - 40}" width="40" height="36" rx="10" fill="#4D6180" stroke="#3E2723" stroke-width="2"/>
      <circle cx="${sx}" cy="${sy - 56}" r="19" fill="#FFF8E1" stroke="#3E2723" stroke-width="2.5"/>
      <text x="${sx}" y="${sy - 52}" text-anchor="middle" font-size="9" font-weight="800" fill="#3E2723">56×76</text>
      <text x="${sx}" y="${sy + 20}" text-anchor="middle" font-size="11" font-weight="800" fill="#3E2723">SPAWN (${sx},${sy})</text>
    </g>
  `;

  // Compact footer ribbon (kept slim at very bottom so south doors stay unobstructed)
  const header = `
    <rect x="24" y="866" width="1552" height="28" rx="6" fill="rgba(255,251,242,0.94)" stroke="#8D6E63" stroke-width="1.4"/>
    <text x="38" y="885" font-size="13.5" font-weight="800" fill="#3E2723">${esc(room.titleUa)} (${esc(room.id)})</text>
    <text x="320" y="885" font-size="11.5" font-weight="700" fill="#6D4C41">1600×900 · 20m × 11.25m · Walkable: ${share}% · ${(room.doors||[]).length} doors · ${(room.objects||[]).length} objects · ${(room.seats||[]).length} seats</text>
    <text x="1560" y="885" text-anchor="end" font-size="11" font-weight="700" fill="#388E3C">Floor #43A047 · Door #E53935 · Object #FB8C00 · Seat #1E88E5 · Obstacle #8E24AA · Prop #78909C</text>
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#FAF6EE"/>
  ${body}
  ${grid}
  ${header}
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

  for (const roomId of ROOM_ORDER) {
    const outPath = path.join(ROOMS_OUT_DIR, `${roomId}.svg`);
    fs.writeFileSync(outPath, renderRoomSvg(spec, spec.rooms[roomId]), 'utf8');
  }

  console.log(`ALL VALIDATIONS PASSED (${ROOM_ORDER.length} rooms, ${spec.doorLinks.length} reciprocal door links)`);
  console.log('Generated:');
  console.log('  - docs/world-map/campus-master-map.svg');
  for (const id of ROOM_ORDER) {
    console.log(`  - docs/world-map/rooms/${id}.svg`);
  }
}

main();

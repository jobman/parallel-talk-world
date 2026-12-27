import assert from 'node:assert/strict';
import { ROOMS, ROOM_ORDER } from '../public/js/config/rooms.js';
import { MovementController, pointInPoly } from '../public/js/engine/movement.js';

for (const [from, to] of [['street', 'smoking'], ['lobby', 'restroom'],
  ['lobby', 'corridor'], ['corridor', 'gym'], ['corridor', 'library'],
  ['corridor', 'physics'], ['divanchiki', 'canteen']]) {
  assert(ROOM_ORDER.includes(to));
  for (const [a, b] of [[from, to], [to, from]]) {
    const room = ROOMS[a];
    const door = room.doorways.find(d => d.targetRoom === b);
    assert(door.requiresRegistered);
    const events = [];
    const player = new MovementController({ onDoorway: d => events.push(d.id) });
    player.setRoom(room);
    const tick = () => { for (let i = 0; i < 360; i++) player.step(1 / 60); };
    tick();
    player.setClickTarget(door.x, door.y);
    tick();
    assert.deepEqual(events, [door.id]);
    const { x, y } = door.targetSpawn;
    assert(pointInPoly(x, y, ROOMS[b].walkablePoly));
    player.setRoom(ROOMS[b], door.targetSpawn);
    tick();
    assert.deepEqual(events, [door.id]);
  }
}

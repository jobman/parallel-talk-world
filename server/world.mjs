import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {ROOMS, ROOM_ORDER, WORLD_W, WORLD_H, SOUND_RADIUS_PRESETS} from '../public/js/config/rooms.js';

const origin = process.env.WORLD_ORIGIN || 'https://solomon-deal.org';
const server = createServer((req,res)=>{
  res.writeHead(req.url==='/health' ? 200 : 404);
  res.end();
});
const world = new WebSocketServer({noServer:true, maxPayload:200000});
const sessions = new Map();
server.on('upgrade',(req,socket,head)=>{
  if(req.headers.origin!==origin || req.url!=='/parallel-talk-world/ws' || world.clients.size>=36) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  world.handleUpgrade(req,socket,head,ws=>world.emit('connection',ws));
});
function send(ws,message) {
  if(ws.readyState!==1) return;
  if(ws.bufferedAmount>8000000) return ws.terminate();
  ws.send(JSON.stringify(message));
}
function broadcast(ws,message) {
  for(const peer of sessions.values()) if(peer!==ws) send(peer,message);
}
function position(data) {
  const {roomId,x,y,facing,moving,seatedId}=data;
  if(!ROOM_ORDER.includes(roomId)||!Number.isFinite(x)||!Number.isFinite(y)||
      x<0||x>WORLD_W||y<0||y>WORLD_H) throw Error();
  const seat=ROOMS[roomId].seats?.find(s=>s.id===seatedId);
  const micMuted=data.micMuted!==false;
  return {roomId,x,y,micMuted,isSpeaking:!micMuted && !!data.isSpeaking,
    facing:['up','down','left','right'].includes(facing)?facing:'down',
    moving:!!moving,dancing:!!data.dancing,seatedId:seat?.id||null,clusterId:seat?.clusterId||null};
}

const ALLOWED_QTE_TYPES = new Set([
  'session_start', 'session_join', 'battle_invite', 'battle_cancel',
  'battle_decline', 'battle_accept', 'dance_hit', 'score_update',
  'session_leave', 'session_end',
]);
const ALLOWED_PING_TYPES = new Set([
  'table_join', 'table_leave', 'invite', 'cancel', 'accept',
  'decline', 'paddle', 'state', 'rematch', 'leave',
]);

function sendToTarget(ws, toId, message) {
  if (typeof toId === 'string' && toId) {
    for (const peer of sessions.values()) {
      if (peer !== ws && peer.player?.id === toId) {
        send(peer, message);
        return;
      }
    }
    return;
  }
  broadcast(ws, message);
}
function profile(data) {
  const result={registered:true,isBot:false,camOn:false};
  for(const key of ['name','city','gender','uniformId','memeId','portraitId','girlHair','boyAccessory','footwear']) {
    result[key]=typeof data[key]==='string'?data[key].replace(/[<>\u0000-\u001f]/g,'').slice(0,64):'';
  }
  result.name=result.name.trim()||'Гість';
  const photo=data.customPhotoDataUrl;
  result.customPhotoDataUrl=typeof photo==='string' && photo.length<=180000 &&
    /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(photo)?photo:null;
  return result;
}
// 40 ms of mono PCM16 at 16 kHz. Prefix the server-assigned speaker UUID.
function relayVoice(ws,raw,now) {
  if(!ws.voice || sessions.get(ws.key)!==ws || raw.length!==1280) return ws.close(1008);
  ws.frames=Math.min(8,ws.frames+(now-ws.lastFrame)/40);
  ws.lastFrame=now;
  if(ws.frames<1 || ws.player.micMuted) return;
  ws.frames--;
  const {roomId,x,y,id}=ws.player;
  const radius=ROOMS[roomId].audioParams?.maxDistance||260;
  let packet, listeners=0;
  for(const peer of sessions.values()) {
    if(peer===ws || !peer.voice || peer.player.roomId!==roomId || peer.bufferedAmount>24000) continue;
    if(Math.hypot(peer.player.x-x,peer.player.y-y)>Math.round(radius*peer.scale)) continue;
    packet ??= Buffer.concat([Buffer.from(id),raw]);
    peer.send(packet);
    listeners++;
  }
  if(ws.reports && now-(ws.lastReport||0)>750) {
    send(ws,{type:'voiceReport',listeners});
    ws.lastReport=now;
  }
}
function scaleFor(id) {
  return SOUND_RADIUS_PRESETS.find(p=>p.id===id)?.scale||1;
}
world.on('connection',ws=>{
  let alive=true, credits=50, updated=Date.now(), lastProfile=0, lastEmoji=0;
  const deadline=setTimeout(()=>ws.close(1008),10000);
  const heartbeat=setInterval(()=>{
    if(!alive) return ws.terminate();
    alive=false;
    ws.ping();
  },15000);
  ws.on('pong',()=>{alive=true;});
  ws.on('error',()=>ws.terminate());
  ws.on('close',()=>{
    clearInterval(heartbeat);
    clearTimeout(deadline);
    if(sessions.get(ws.key)!==ws) return;
    sessions.delete(ws.key);
    broadcast(ws,{type:'leave',id:ws.player.id});
  });
  ws.on('message',(raw,binary)=>{
    const now=Date.now();
    credits=Math.min(50,credits+(now-updated)*.025)-1-Math.floor(raw.length/12000);
    updated=now;
    if(binary) {
      credits+=0.85;
      if(credits<0) return ws.close(1008);
      return relayVoice(ws,raw,now);
    }
    if(credits<0) return ws.close(1008);
    try {
      const m=JSON.parse(raw);
      if(!ws.player) {
        if(m.type!=='join'||typeof m.key!=='string'||!/^[a-f0-9-]{36}$/.test(m.key)) throw Error();
        const previous=sessions.get(m.key);
        if(!previous && sessions.size>=30) return ws.close(4010,'full');
        ws.player={...profile(m),...position(m),id:previous?.player.id||randomUUID()};
        ws.voice=m.voice==='pcm16-v1';
        ws.reports=m.reports===true;
        ws.scale=scaleFor(m.radiusId);
        ws.frames=8;
        ws.lastFrame=now;
        ws.key=m.key;
        sessions.set(ws.key,ws);
        previous?.terminate();
        clearTimeout(deadline);
        send(ws,{type:'welcome',id:ws.player.id,voice:ws.voice});
        for(const other of sessions.values()) {
          if(other!==ws) send(ws,{type:'player',...other.player});
        }
        broadcast(ws,{type:'player',...ws.player});
        return;
      }
      if(sessions.get(ws.key)!==ws) return;
      const id=ws.player.id;
      if(m.type==='move') {
        ws.scale=scaleFor(m.radiusId);
        const delta=position(m);
        Object.assign(ws.player,delta);
        broadcast(ws,{type:'move',id,...delta});
      } else if(m.type==='profile' && now-lastProfile>500) {
        lastProfile=now;
        Object.assign(ws.player,profile(m));
        broadcast(ws,{type:'player',...ws.player});
      } else if(m.type==='emoji' && now-lastEmoji>300 && ['👏','😂','🥂','🔥','❤️'].includes(m.emoji)) {
        lastEmoji=now;
        broadcast(ws,{type:'emoji',participantId:id,roomId:ws.player.roomId,emoji:m.emoji});
      } else if(m.type==='qte' && raw.length<=8192 && m.payload && typeof m.payload==='object' && ALLOWED_QTE_TYPES.has(m.payload.type)) {
        sendToTarget(ws, m.toId, {type:'qte',from:id,payload:m.payload});
      } else if(m.type==='ping' && raw.length<=4096 && m.payload && typeof m.payload==='object' && ALLOWED_PING_TYPES.has(m.payload.type)) {
        if((m.payload.type==='state' || m.payload.type==='paddle') && raw.length<=512) {
          credits=Math.min(50,credits+0.35);
        }
        sendToTarget(ws, m.toId || m.payload.toId, {type:'ping',from:id,payload:m.payload});
      }
    } catch {ws.close(1008,'invalid');}
  });
});
server.listen(Number(process.env.PORT??8791),'127.0.0.1',()=>{
  console.log('Listening',server.address().port);
});

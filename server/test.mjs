import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const child=spawn(process.execPath,['server/world.mjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
const sockets=[];
const deadline=setTimeout(()=>{child.kill();process.exit(1);},16000);
try {
  const [line]=await once(child.stdout,'data');
  const port=Number(String(line).trim().split(' ').pop());
  const url='ws://127.0.0.1:'+port+'/parallel-talk-world/ws';
  async function join(i) {
    const ws=new WebSocket(url,{origin:'https://solomon-deal.org'});
    sockets.push(ws);
    ws.peers=new Map();
    ws.on('message',raw=>{
      const m=JSON.parse(raw);
      if(m.type==='welcome') ws.id=m.id;
      if(m.type==='player') ws.peers.set(m.id,m);
      if(m.type==='move') Object.assign(ws.peers.get(m.id),m);
      if(m.type==='leave') ws.peers.delete(m.id);
      if(m.type==='emoji') ws.emoji=m;
    });
    await once(ws,'open');
    ws.send(JSON.stringify({type:'join',key:randomUUID(),name:'Test '+i,roomId:'street',x:500,y:500}));
  }
  async function until(check) {
    for(let i=0;i<200;i++) {
      if(check()) return;
      await new Promise(r=>setTimeout(r,15));
    }
    assert.fail(String(check));
  }
  await Promise.all(Array.from({length:20},(_,i)=>join(i)));
  await until(()=>sockets.every(s=>s.id && s.peers.size===19));
  assert.equal(new Set(sockets.map(s=>s.id)).size,20);
  for(let i=0;i<24;i++) {
    sockets.forEach((s,j)=>s.send(JSON.stringify({type:'move',x:600+i,y:600+j,roomId:'gym'})));
    await new Promise(r=>setTimeout(r,83));
  }
  await until(()=>sockets.every(s=>[...s.peers.values()].every(p=>p.x===623&&p.roomId==='gym')));
  sockets[0].send(JSON.stringify({type:'emoji',emoji:'👏'}));
  await until(()=>sockets.slice(1).every(s=>s.emoji?.participantId===sockets[0].id));
  sockets[0].send(JSON.stringify({type:'move',roomId:'invalid',x:0,y:0}));
  await until(()=>sockets.slice(1).every(s=>s.peers.size===18));
  console.log('20 clients: join, 480 moves, emoji, invalid room and cleanup passed');
} finally {
  clearTimeout(deadline);
  sockets.forEach(s=>s.terminate());
  child.kill();
}

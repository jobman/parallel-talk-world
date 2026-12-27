import {SimulatedCrowdTransport} from './transport.js';

// Keep local activity APIs while replacing the simulated roster with live peers.
export class WorldTransport extends SimulatedCrowdTransport {
  _initBots() {}
  peers = new Map();
  key = crypto.randomUUID();
  getParticipants() {
    return [this.localParticipant,...this.peers.values()];
  }
  status(text) {
    document.getElementById('world-status').textContent=text;
  }
  async connect(profile) {
    this.updateLocalState(profile);
    this.connected=true;
    this._emit('participants',this.getParticipants());
    window.addEventListener('pagehide',()=>this.socket?.close());
    window.addEventListener('pageshow',()=>{if(this.started) this.open();});
  }
  open() {
    if(!this.connected || this.socket?.readyState<=1) return;
    clearTimeout(this.retry);
    this.started=true;
    this.status('З’єднання…');
    const url=new URL('./ws',location.href);
    if(['localhost','127.0.0.1'].includes(location.hostname)) {
      url.port='18791';
      url.pathname='/parallel-talk-world/ws';
    }
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    const ws=this.socket=new WebSocket(url);
    const timeout=setTimeout(()=>ws.close(),12000);
    ws.onopen=()=>{
      this.lastProfile=this.profile();
      this.send({type:'join',key:this.key,...this.lastProfile,...this.position()});
    };
    ws.onmessage=({data})=>{
      if(this.socket!==ws) return;
      const m=JSON.parse(data);
      if(m.type==='welcome') {
        clearTimeout(timeout);
        this.attempts=0;
        this.localId=this.localParticipant.id=m.id;
        this.peers.clear();
        this.online=true;
      } else if(m.type==='emoji') {
        this._emit('emoji',m);
        return;
      } else if(m.type==='leave') this.peers.delete(m.id);
      else if(m.type==='player') this.peers.set(m.id,m);
      else if(m.type==='move') {
        const peer=this.peers.get(m.id);
        if(!peer) return;
        const changed=peer.roomId!==m.roomId;
        Object.assign(peer,m);
        if(!changed) return;
      }
      this.status('Онлайн · '+(1+this.peers.size));
      this._emit('participants',this.getParticipants());
    };
    ws.onclose=event=>{
      clearTimeout(timeout);
      if(this.socket!==ws) return;
      this.online=false;
      this.peers.clear();
      this._emit('participants',this.getParticipants());
      if(!this.connected) return;
      this.status(event.code===4010?'Світ заповнений':'Офлайн · повтор…');
      this.attempts=Math.min((this.attempts||0)+1,5);
      this.retry=setTimeout(()=>this.open(),500*2**this.attempts+Math.random()*400);
    };
  }
  profile() {
    const {name,city,uniformId,memeId,portraitId,gender,girlHair,boyAccessory,footwear,customPhotoDataUrl}=this.localParticipant;
    return {name,city,uniformId,memeId,portraitId,gender,girlHair,boyAccessory,footwear,customPhotoDataUrl};
  }
  position() {
    const {roomId,x,y,facing,moving,seatedId}=this.localParticipant;
    return {roomId,x,y,facing,moving,seatedId};
  }
  send(message) {
    if(this.socket?.readyState===1) this.socket.send(JSON.stringify(message));
  }
  updateLocalState(state) {
    const changed=this.localParticipant.roomId!==state.roomId || this.localParticipant.name!==state.name;
    Object.assign(this.localParticipant,state);
    if(changed) this._emit('participants',this.getParticipants());
    if(this.socket?.readyState!==1) return;
    const profile=this.profile();
    if(Object.keys(profile).some(k=>profile[k]!==this.lastProfile?.[k])) {
      this.lastProfile=profile;
      this.send({type:'profile',...profile});
      this._emit('participants',this.getParticipants());
    }
    this.send({type:'move',...this.position()});
  }
  sendEmoji(emoji) {
    super.sendEmoji(emoji);
    this.send({type:'emoji',emoji});
  }
  disconnect() {
    this.started=this.connected=false;
    clearTimeout(this.retry);
    this.socket?.close();
    this.status('LiveKit');
  }
}

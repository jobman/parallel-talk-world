import { Chess } from '../../vendor/chess.js';

const questions = [
  ['Яка одиниця сили в СІ?', ['Ньютон','Джоуль','Ват'], '1 Н надає тілу масою 1 кг прискорення 1 м/с².'],
  ['Тіло пройшло 60 м за 5 с. Середня швидкість?', ['12 м/с','55 м/с','300 м/с'], 'Ділимо шлях на час: 60 / 5 = 12 м/с.'],
  ['Напруга 12 В, опір 4 Ом. Сила струму?', ['3 А','48 А','8 А'], 'За законом Ома I = U / R.'],
  ['Де звук не поширюється?', ['У вакуумі','У воді','У сталі'], 'Для механічних коливань потрібне середовище.'],
  ['Що покаже динамометр на пружині?', ['Силу','Температуру','Час'], 'Видовження пружини дозволяє виміряти силу.'],
  ['Як зміниться кінетична енергія велосипеда, якщо подвоїти швидкість?', ['Зросте вчетверо','Подвоїться','Не зміниться'], 'E = mv² / 2. Швидкість входить у квадраті.'],
];

const ROOM_LABELS = {
  street: 'Вулиця',
  lobby: 'Фойє',
  corridor: 'Коридор',
  concert_hall: 'Актовий зал',
  choreography: 'Танцзал',
  classroom_11b: '11-Б',
  divanchiki: 'Диванчики',
  campfire: 'Вогнище',
  restroom: 'Туалет',
  smoking: 'Курилка',
  gym: 'Качалка',
  library: 'Бібліотека',
  physics: 'Фізика',
  canteen: 'Столовка',
};

function makeMatchId() {
  return `pp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function play(id, done, exit, options = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'workshop';
  const title = {ping:'🏓 Настільний теніс',bench:'🏋️ Жим лежачи',quiz:'⚛ Вікторина з фізики',chess:'♟ Шахи'}[id];
  dialog.innerHTML = '<header><strong>'+title+'</strong><button aria-label="Закрити">×</button></header><section></section>';
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  const box = dialog.querySelector('section');
  let frame, timer;
  const cleanups = [];
  function stop() { cancelAnimationFrame(frame); clearTimeout(timer); }
  dialog.onclose = () => {
    stop();
    while (cleanups.length) {
      try { cleanups.pop()(); } catch (_) {}
    }
    dialog.remove();
    exit();
  };
  dialog.showModal();
  function button(text, fn, parent = box) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = fn;
    parent.append(b);
    return b;
  }
  function finish(text) {
    stop();
    done(id);
    const p = document.createElement('h3');
    p.textContent = text;
    box.prepend(p);
    button('Зіграти ще', start);
  }
  function start() {
    stop();
    box.replaceChildren();
    if (id === 'quiz') return quiz(0,0);
    if (id === 'chess') return chess();
    if (id === 'ping') return pingPong();
    arcade();
  }
  function quiz(i,score) {
    const [question, answers, why] = questions[i];
    box.innerHTML = '<small>Питання '+(i+1)+' / '+questions.length+'</small><h3>'+question+'</h3>';
    const order = [0,1,2];
    for (let j=2;j>0;j--) {
      const k=Math.floor(Math.random()*(j+1));
      [order[j],order[k]]=[order[k],order[j]];
    }
    for (const index of order) button(answers[index], () => {
      const buttons = [...box.querySelectorAll('button')];
      buttons.forEach((b,j) => {
        b.disabled=true;
        if (order[j]===0) b.className='correct';
      });
      if (!index) score++;
      const p=document.createElement('p');
      p.textContent=(index?'Не зовсім. ':'Правильно! ')+why;
      box.append(p);
      if (i+1===questions.length) finish('Результат: '+score+' / '+questions.length);
      else button('Далі →',()=>quiz(i+1,score));
    });
  }
  function chess() {
    const game = new Chess();
    let selected, bot=true, started=false;
    const mode = button('Суперник: комп’ютер',()=>{
      bot=!bot;
      mode.textContent=bot?'Суперник: комп’ютер':'Удвох на одному екрані';
    });
    const status=document.createElement('p'), grid=document.createElement('div');
    grid.className='chessboard';
    box.append(status,grid);
    const glyphs='♔♕♖♗♘♙♚♛♜♝♞♟';
    function draw() {
      grid.replaceChildren();
      const over=game.isGameOver(), thinking=bot && game.turn()==='b';
      status.textContent=(game.turn()==='w'?'Хід білих':'Хід чорних')+(game.isCheck()?' · Шах!':'');
      const options=selected ? game.moves({square:selected,verbose:true}):[];
      game.board().flat().forEach((piece,i)=>{
        const square='abcdefgh'[i%8]+(8-Math.floor(i/8));
        const legal=options.filter(m=>m.to===square);
        const cell=button(piece?glyphs['kqrbnp'.indexOf(piece.type)+(piece.color==='w'?0:6)]:'',()=>{
          if (over || thinking) return;
          if (legal.length) {
            if (legal.length>1) {
              grid.inert=true;
              const panel=document.createElement('div');
              box.insertBefore(panel,grid);
              for (const move of legal) button({q:'Ферзь',r:'Тура',b:'Слон',n:'Кінь'}[move.promotion],()=>{
                panel.remove(); grid.inert=false; commit(move);
              },panel);
            } else commit(legal[0]);
          } else {
            selected=piece?.color===game.turn() && selected!==square?square:null;
            draw();
          }
        },grid);
        cell.setAttribute('aria-label',square);
        cell.className=(i+Math.floor(i/8))%2?'dark':'';
        if (square===selected || legal.length) cell.classList.add('legal');
      });
      if (over) {
        status.textContent='';
        finish(game.isCheckmate()?(game.turn()==='b'?'Мат. Білі виграли!':'Мат. Чорні виграли!'):'Нічия');
      } else if (thinking) {
        timer=setTimeout(()=>{
          const value={p:1,n:3,b:3,r:5,q:9};
          const moves=game.moves({verbose:true}).map(m=>({m,
            score:(m.san.includes('#')?100:0)+(value[m.captured]||0)+(value[m.promotion]||0)+Math.random()}));
          commit(moves.sort((a,b)=>b.score-a.score)[0].m);
        },420);
      }
    }
    function commit(m) {
      if (!started) { mode.disabled=true; started=true; }
      game.move(m); selected=null; draw();
    }
    draw();
  }
  function pingPong() {
    const transport = options.transport || null;
    const audioEngine = options.audioEngine || null;
    const getParticipants = options.getParticipants || (() => []);
    const getLocalId = options.getLocalId || (() => transport?.getLocalId?.() || 'local');
    const waitingPeers = options.pingWaitingPeers instanceof Map ? options.pingWaitingPeers : new Map();

    const localId = getLocalId();
    const me = getParticipants().find((p) => p && p.id === localId);
    const myName = me?.name || 'Ви';

    const getOnlinePeers = () => {
      const list = getParticipants().filter((p) => p && !p.isBot && p.id !== localId);
      list.sort((a, b) => {
        const aw = waitingPeers.has(a.id) ? 0 : a.roomId === 'street' ? 1 : 2;
        const bw = waitingPeers.has(b.id) ? 0 : b.roomId === 'street' ? 1 : 2;
        return aw - bw || String(a.name || '').localeCompare(String(b.name || ''));
      });
      return list;
    };

    const hasWaitingOrStreetPeer = () =>
      waitingPeers.size > 0 || getOnlinePeers().some((p) => p.roomId === 'street');

    let mode = options.initialPingMatch ? 'online' : (hasWaitingOrStreetPeer() ? 'online' : 'local2p');
    let match = options.initialPingMatch ? { ...options.initialPingMatch } : null;
    let isWaitingAtTable = false;
    let pendingInvite = null;
    let pendingInviteTimer = 0;
    let notice = '';

    // Table geometry (canonical: host at bottom y=313, guest at top y=16)
    const W = 520, H = 340, PADDLE_W = 94, PADDLE_H = 11, BALL_R = 8;
    const clamp = (n) => Math.max(47, Math.min(473, n));

    let scoreBottom = 0, scoreTop = 0;
    let x = 260, y = 170, vx = 135, vy = 195;
    let hostX = 260, guestX = 260, cpuX = 260;
    let active = false, winnerText = '', last = 0, serveTimer = 0;
    let stateSeq = 0, lastStateSentAt = 0, lastPaddleSentAt = 0, lastSentPaddleX = 260;
    let guestTargetBallX = 260, guestTargetBallY = 170;

    const heldCodes = new Set();
    const activePointers = new Map();

    function playPingSfx(kind) {
      if (!audioEngine?.playSfx) return;
      try {
        audioEngine.playSfx(kind === 'hit' ? 'hit' : kind === 'point' ? 'unlock' : 'win');
      } catch (_) {}
    }

    function sendPing(payload) {
      transport?.sendPingEvent?.(payload);
    }

    function leaveTableWait() {
      if (isWaitingAtTable) {
        isWaitingAtTable = false;
        waitingPeers.delete(localId);
        sendPing({ type: 'table_leave' });
      }
    }

    function cancelPendingInvite(notify = true) {
      if (pendingInviteTimer) {
        clearTimeout(pendingInviteTimer);
        pendingInviteTimer = 0;
      }
      if (pendingInvite && notify) {
        sendPing({ type: 'cancel', inviteId: pendingInvite.inviteId, toId: pendingInvite.toId });
      }
      pendingInvite = null;
    }

    function resetPhysics(serveDir = 1) {
      x = 260;
      y = 170;
      vx = (Math.random() * 240 - 120) || 95;
      vy = serveDir * 205;
      serveTimer = 0.85;
      guestTargetBallX = x;
      guestTargetBallY = y;
    }

    function startNewMatchState(serveDir = 1) {
      scoreBottom = 0;
      scoreTop = 0;
      hostX = 260;
      guestX = 260;
      cpuX = 260;
      winnerText = '';
      active = true;
      stateSeq = 0;
      last = 0;
      resetPhysics(serveDir);
    }

    function broadcastHostState(force = false) {
      if (!match || !match.isHost) return;
      const now = performance.now();
      if (!force && now - lastStateSentAt < 55) return;
      lastStateSentAt = now;
      stateSeq += 1;
      sendPing({
        type: 'state',
        _toId: match.guestId,
        matchId: match.matchId,
        seq: stateSeq,
        x, y, vx, vy,
        hostX, guestX,
        scoreHost: scoreBottom,
        scoreGuest: scoreTop,
        serveTimer,
        winner: winnerText ? (scoreBottom >= 5 ? match.hostId : match.guestId) : null,
      });
    }

    const onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
        heldCodes.add(e.code);
        if (active) e.preventDefault();
      }
    };
    const onKeyUp = (e) => { heldCodes.delete(e.code); };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    const onPingEvent = (event) => {
      const ev = event.detail;
      if (!ev || !ev.type) return;

      if (ev.type === 'table_join' || ev.type === 'table_leave') {
        if (mode === 'online' && !match) render();
        return;
      }
      if (ev.type === 'decline' && pendingInvite && ev.inviteId === pendingInvite.inviteId) {
        const who = ev.fromName || pendingInvite.toName || 'Однокласник';
        cancelPendingInvite(false);
        notice = `${who} відхилив(ла) запрошення.`;
        render();
        return;
      }
      if (ev.type === 'accept' && pendingInvite && ev.inviteId === pendingInvite.inviteId && ev.match) {
        cancelPendingInvite(false);
        leaveTableWait();
        notice = '';
        match = {
          ...ev.match,
          isHost: ev.match.hostId === localId,
        };
        mode = 'online';
        startNewMatchState(Math.random() < 0.5 ? 1 : -1);
        render();
        if (match.isHost) broadcastHostState(true);
        frame = requestAnimationFrame(loop);
        return;
      }
      if (ev.type === 'paddle' && match && match.isHost && ev.matchId === match.matchId) {
        if (Number.isFinite(ev.x)) guestX = clamp(ev.x);
        return;
      }
      if (ev.type === 'state' && match && !match.isHost && ev.matchId === match.matchId) {
        if (typeof ev.seq === 'number' && ev.seq < stateSeq) return;
        stateSeq = ev.seq || stateSeq;
        guestTargetBallX = Number.isFinite(ev.x) ? ev.x : guestTargetBallX;
        guestTargetBallY = Number.isFinite(ev.y) ? ev.y : guestTargetBallY;
        vx = Number.isFinite(ev.vx) ? ev.vx : vx;
        vy = Number.isFinite(ev.vy) ? ev.vy : vy;
        if (Number.isFinite(ev.hostX)) hostX = clamp(ev.hostX);
        if (typeof ev.scoreHost === 'number') scoreBottom = ev.scoreHost;
        if (typeof ev.scoreGuest === 'number') scoreTop = ev.scoreGuest;
        if (typeof ev.serveTimer === 'number') serveTimer = ev.serveTimer;
        if (ev.winner && !winnerText) {
          winnerText = ev.winner === localId
            ? `Перемога! ${myName} виграє!`
            : `Переміг(ла) ${match.hostName}!`;
          active = false;
          done('ping');
          playPingSfx('win');
          render();
        }
        return;
      }
      if (ev.type === 'rematch' && match && ev.matchId === match.matchId) {
        winnerText = '';
        startNewMatchState(Math.random() < 0.5 ? 1 : -1);
        render();
        if (match.isHost) broadcastHostState(true);
        frame = requestAnimationFrame(loop);
        return;
      }
      if (ev.type === 'leave' && match && ev.matchId === match.matchId) {
        stop();
        match = null;
        active = false;
        winnerText = '';
        notice = 'Суперник залишив стіл.';
        render();
      }
    };

    const onPeerLeft = (event) => {
      const peerId = event.detail?.participantId;
      if (match && (peerId === match.hostId || peerId === match.guestId)) {
        stop();
        match = null;
        active = false;
        winnerText = '';
        notice = 'Суперник залишив стіл.';
        render();
      } else if (mode === 'online' && !match) {
        render();
      }
    };

    const onParticipantsChanged = () => {
      if (mode === 'online' && !match && !pendingInvite) {
        render();
      }
    };

    if (transport) {
      transport.addEventListener('pingEvent', onPingEvent);
      transport.addEventListener('peerLeft', onPeerLeft);
      transport.addEventListener('participants', onParticipantsChanged);
    }

    cleanups.push(() => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      cancelPendingInvite(true);
      leaveTableWait();
      if (match) {
        sendPing({ type: 'leave', _toId: match.isHost ? match.guestId : match.hostId, matchId: match.matchId });
      }
      if (transport) {
        transport.removeEventListener('pingEvent', onPingEvent);
        transport.removeEventListener('peerLeft', onPeerLeft);
        transport.removeEventListener('participants', onParticipantsChanged);
      }
    });

    function switchMode(nextMode) {
      if (nextMode === mode && !winnerText) return;
      stop();
      notice = '';
      winnerText = '';
      active = false;
      heldCodes.clear();
      activePointers.clear();
      if (match) {
        sendPing({ type: 'leave', _toId: match.isHost ? match.guestId : match.hostId, matchId: match.matchId });
        match = null;
      }
      if (nextMode !== 'online') {
        cancelPendingInvite(true);
        leaveTableWait();
      }
      mode = nextMode;
      render();
    }

    function sendInviteTo(peer) {
      if (!peer) return;
      cancelPendingInvite(true);
      notice = '';
      const inviteId = makeMatchId();
      pendingInvite = {
        inviteId,
        toId: peer.id,
        toName: peer.name || 'Однокласник',
      };
      sendPing({
        type: 'invite',
        inviteId,
        fromId: localId,
        fromName: myName,
        toId: peer.id,
        toName: peer.name || 'Однокласник',
      });
      pendingInviteTimer = setTimeout(() => {
        const who = pendingInvite?.toName || 'Суперник';
        cancelPendingInvite(true);
        notice = `${who} не відповів(ла) на запрошення.`;
        render();
      }, 20000);
      render();
    }

    function joinWaitingPeer(peer) {
      if (!peer) return;
      leaveTableWait();
      cancelPendingInvite(true);
      notice = '';
      const inviteId = makeMatchId();
      sendPing({
        type: 'invite',
        inviteId,
        fromId: localId,
        fromName: myName,
        toId: peer.id,
        toName: peer.name || 'Суперник',
      });
      pendingInvite = { inviteId, toId: peer.id, toName: peer.name || 'Суперник' };
      pendingInviteTimer = setTimeout(() => {
        cancelPendingInvite(true);
        notice = `${peer.name || 'Суперник'} не відповів(ла).`;
        render();
      }, 20000);
      render();
    }

    let canvas = null, c = null, scoreEl = null;

    function rect(color, ...args) { c.fillStyle = color; c.fillRect(...args); }

    function paint() {
      if (!c || !scoreEl) return;
      const isGuest = Boolean(match && !match.isHost);
      const drawBallY = isGuest ? H - y : y;
      const myX = match ? (isGuest ? guestX : hostX) : hostX;
      const oppX = match ? (isGuest ? hostX : guestX) : (mode === 'local2p' ? guestX : cpuX);

      if (mode === 'local2p') {
        scoreEl.textContent = `Гравець 1  ${scoreBottom} : ${scoreTop}  Гравець 2`;
      } else if (match) {
        const myScore = isGuest ? scoreTop : scoreBottom;
        const oppScore = isGuest ? scoreBottom : scoreTop;
        const oppName = isGuest ? match.hostName : match.guestName;
        scoreEl.textContent = `${myName}  ${myScore} : ${oppScore}  ${oppName}`;
      } else {
        scoreEl.textContent = `Ви  ${scoreBottom} : ${scoreTop}  Комп’ютер`;
      }

      rect('#183e46', 0, 0, W, H);
      rect('#368779', 10, 9, 500, 322);
      rect('#e2e3c6', 258, 9, 4, 322);
      rect('#faf2cf', 8, 167, 504, 6);
      // Top paddle (opponent / P2)
      rect('#fb9775', oppX - PADDLE_W / 2, 16, PADDLE_W, PADDLE_H);
      // Bottom paddle (local / P1)
      rect('#ffe378', myX - PADDLE_W / 2, 313, PADDLE_W, PADDLE_H);

      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x, drawBallY, BALL_R, 0, Math.PI * 2);
      c.fill();

      if (serveTimer > 0 && active) {
        c.fillStyle = 'rgba(24, 62, 70, 0.58)';
        c.fillRect(W / 2 - 58, H / 2 - 18, 116, 36);
        c.fillStyle = '#fff8e8';
        c.font = 'bold 16px Georgia, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('Подача…', W / 2, H / 2);
      }
    }

    function applyInputs(dt) {
      const speed = 340;
      if (mode === 'local2p') {
        if (heldCodes.has('ArrowLeft')) hostX = clamp(hostX - speed * dt);
        if (heldCodes.has('ArrowRight')) hostX = clamp(hostX + speed * dt);
        if (heldCodes.has('KeyA')) guestX = clamp(guestX - speed * dt);
        if (heldCodes.has('KeyD')) guestX = clamp(guestX + speed * dt);
        return;
      }
      const left = heldCodes.has('ArrowLeft') || heldCodes.has('KeyA');
      const right = heldCodes.has('ArrowRight') || heldCodes.has('KeyD');
      if (match && !match.isHost) {
        if (left) guestX = clamp(guestX - speed * dt);
        if (right) guestX = clamp(guestX + speed * dt);
      } else {
        if (left) hostX = clamp(hostX - speed * dt);
        if (right) hostX = clamp(hostX + speed * dt);
      }
    }

    function maybeSendGuestPaddle() {
      if (!match || match.isHost) return;
      const now = performance.now();
      if (now - lastPaddleSentAt < 55 && Math.abs(guestX - lastSentPaddleX) < 12) return;
      if (Math.abs(guestX - lastSentPaddleX) < 0.5) return;
      lastPaddleSentAt = now;
      lastSentPaddleX = guestX;
      sendPing({ type: 'paddle', _toId: match.hostId, matchId: match.matchId, x: guestX });
    }

    function loop(t) {
      if (!active) return;
      const dt = Math.min(0.032, (t - (last || t)) / 1000);
      last = t;

      applyInputs(dt);

      if (match && !match.isHost) {
        maybeSendGuestPaddle();
        if (serveTimer > 0) {
          serveTimer = Math.max(0, serveTimer - dt);
        } else {
          guestTargetBallX += vx * dt * 0.65;
          guestTargetBallY += vy * dt * 0.65;
        }
        x += (guestTargetBallX - x) * Math.min(1, dt * 16);
        y += (guestTargetBallY - y) * Math.min(1, dt * 16);
        paint();
        frame = requestAnimationFrame(loop);
        return;
      }

      if (mode === 'cpu') {
        cpuX = clamp(cpuX + Math.max(-175 * dt, Math.min(175 * dt, x - cpuX)));
      }

      let stateUrgent = false;
      if (serveTimer > 0) {
        serveTimer = Math.max(0, serveTimer - dt);
      } else {
        x += vx * dt;
        y += vy * dt;

        if ((x < 18 && vx < 0) || (x > 502 && vx > 0)) {
          vx = -vx;
          x = Math.max(18, Math.min(502, x));
          stateUrgent = true;
        }

        const down = vy > 0;
        const topPaddleX = match ? guestX : (mode === 'local2p' ? guestX : cpuX);
        const offset = x - (down ? hostX : topPaddleX);
        const hitZone = down ? (y >= 305 && y <= 320) : (y <= 35 && y >= 20);
        if (hitZone && Math.abs(offset) < 55) {
          vy = (down ? -1 : 1) * Math.min(385, Math.abs(vy) * 1.06);
          vx = offset * 5.1 + vx * 0.22;
          y = down ? 304 : 36;
          playPingSfx('hit');
          stateUrgent = true;
        }

        if (y < 0 || y > H) {
          if (y < 0) scoreBottom += 1;
          else scoreTop += 1;
          playPingSfx('point');
          stateUrgent = true;

          if (scoreBottom >= 5 || scoreTop >= 5) {
            active = false;
            if (match) {
              winnerText = scoreBottom >= 5
                ? `Перемога! ${match.hostName} виграє!`
                : `Переміг(ла) ${match.guestName}!`;
              broadcastHostState(true);
            } else if (mode === 'local2p') {
              winnerText = scoreBottom >= 5 ? 'Переміг Гравець 1!' : 'Переміг Гравець 2!';
            } else {
              winnerText = scoreBottom >= 5 ? 'Ви виграли!' : 'Комп’ютер виграв';
            }
            done('ping');
            paint();
            render();
            return;
          }

          resetPhysics(y < 0 ? 1 : -1);
        }
      }

      if (match && match.isHost) {
        broadcastHostState(stateUrgent);
      }
      paint();
      frame = requestAnimationFrame(loop);
    }

    function handlePointer(e) {
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) * W / r.width);
      const py = (e.clientY - r.top) * H / r.height;
      const side = mode === 'local2p' ? (activePointers.get(e.pointerId) || (py < H / 2 ? 'p2' : 'p1')) : 'p1';
      if (e.type === 'pointerdown') activePointers.set(e.pointerId, side);
      if (side === 'p2' && mode === 'local2p') {
        guestX = px;
      } else if (match && !match.isHost) {
        guestX = px;
      } else {
        hostX = px;
      }
    }

    function render() {
      stop();
      box.replaceChildren();

      const modesBar = document.createElement('div');
      modesBar.className = 'ping-modes';
      [
        ['local2p', '👥 Удвох (екран)'],
        ['online', '🌐 Удвох (мережа)'],
        ['cpu', '🤖 Комп’ютер'],
      ].forEach(([m, label]) => {
        const b = button(label, () => switchMode(m), modesBar);
        if (mode === m) b.className = 'active';
      });
      box.append(modesBar);

      if (notice) {
        const note = document.createElement('div');
        note.className = 'ping-notice';
        note.textContent = notice;
        box.append(note);
      }

      if (mode === 'online' && !match) {
        const lobby = document.createElement('div');
        lobby.className = 'ping-lobby';

        if (pendingInvite) {
          const p = document.createElement('p');
          p.style.cssText = 'margin:4px 0 10px;text-align:center';
          p.append('Запрошення надіслано ');
          const strong = document.createElement('strong');
          strong.textContent = pendingInvite.toName;
          p.append(strong, '… Очікуємо відповідь.');
          lobby.append(p);
          const actions = document.createElement('div');
          actions.className = 'ping-actions';
          button('Скасувати', () => {
            cancelPendingInvite(true);
            render();
          }, actions);
          lobby.append(actions);
          box.append(lobby);
          return;
        }

        const peers = getOnlinePeers();
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
        header.innerHTML = '<strong>Гравці онлайн</strong>';
        const waitBtn = button(
          isWaitingAtTable ? '✓ Чекаю за столом (вийду)' : '🪑 Чекати за столом',
          () => {
            if (isWaitingAtTable) {
              leaveTableWait();
            } else {
              isWaitingAtTable = true;
              waitingPeers.set(localId, { id: localId, name: myName, joinedAt: Date.now() });
              sendPing({ type: 'table_join', name: myName });
            }
            render();
          },
          header
        );
        if (isWaitingAtTable) waitBtn.className = 'correct';
        lobby.append(header);

        if (isWaitingAtTable) {
          const pill = document.createElement('div');
          pill.className = 'ping-status-pill';
          pill.style.marginTop = '6px';
          pill.textContent = '🟢 Інші бачать, що ви чекаєте за столом';
          lobby.append(pill);
        }

        if (peers.length === 0) {
          const empty = document.createElement('p');
          empty.className = 'ping-hint';
          empty.style.marginTop = '8px';
          empty.textContent = 'Поки нікого онлайн. Відкрийте другу вкладку або оберіть режим «Удвох (екран)».';
          lobby.append(empty);
        } else {
          for (const peer of peers) {
            const isWaiting = waitingPeers.has(peer.id);
            const row = document.createElement('div');
            row.className = 'ping-peer-row' + (isWaiting ? ' is-waiting' : '');
            const meta = document.createElement('div');
            meta.className = 'ping-peer-meta';
            const roomLabel = ROOM_LABELS[peer.roomId] || peer.roomId || 'Школа';
            const nameEl = document.createElement('strong');
            nameEl.textContent = peer.name || 'Однокласник';
            const subEl = document.createElement('small');
            subEl.textContent = isWaiting ? '🟢 Чекає за столом' : `📍 ${roomLabel}`;
            meta.append(nameEl, subEl);
            row.append(meta);
            if (isWaiting) {
              const joinBtn = button(`🏓 Приєднатися`, () => joinWaitingPeer(peer), row);
              joinBtn.style.cssText = 'background:#236157;color:#fff;padding:6px 12px';
            } else {
              button('Запросити', () => sendInviteTo(peer), row);
            }
            lobby.append(row);
          }
        }
        box.append(lobby);
        return;
      }

      const hint = document.createElement('p');
      hint.className = 'ping-hint';
      hint.textContent = mode === 'local2p'
        ? 'Знизу: ← → або миша/дотик · Зверху: A / D (Ф / В) або дотик зверху · До 5 очок'
        : mode === 'online'
          ? 'Керуйте своєю нижньою ракеткою: ← → / A D або миша/дотик · До 5 очок'
          : 'Ведіть нижню ракетку мишею, дотиком або ← → · До 5 очок';
      box.append(hint);

      canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      c = canvas.getContext('2d');
      canvas.onpointerdown = (e) => { canvas.setPointerCapture?.(e.pointerId); handlePointer(e); };
      canvas.onpointermove = (e) => {
        if (mode === 'local2p') {
          if (activePointers.has(e.pointerId) || e.pointerType === 'mouse') handlePointer(e);
        } else {
          handlePointer(e);
        }
      };
      canvas.onpointerup = canvas.onpointercancel = (e) => { activePointers.delete(e.pointerId); };
      box.append(canvas);

      scoreEl = document.createElement('h3');
      scoreEl.className = 'ping-score';
      box.append(scoreEl);

      if (winnerText) {
        const winEl = document.createElement('h3');
        winEl.textContent = `🏆 ${winnerText}`;
        box.insertBefore(winEl, canvas);
        const actions = document.createElement('div');
        actions.className = 'ping-actions';
        if (match) {
          const rematchBtn = button('🔄 Реванш', () => {
            sendPing({ type: 'rematch', _toId: match.isHost ? match.guestId : match.hostId, matchId: match.matchId });
            winnerText = '';
            startNewMatchState(Math.random() < 0.5 ? 1 : -1);
            render();
            if (match.isHost) broadcastHostState(true);
            frame = requestAnimationFrame(loop);
          }, actions);
          rematchBtn.style.cssText = 'background:#236157;color:#fff;padding:8px 16px';
          button('До лобі', () => {
            sendPing({ type: 'leave', _toId: match.isHost ? match.guestId : match.hostId, matchId: match.matchId });
            match = null;
            winnerText = '';
            render();
          }, actions);
        } else {
          const againBtn = button('Зіграти ще', () => {
            startNewMatchState(Math.random() < 0.5 ? 1 : -1);
            render();
            frame = requestAnimationFrame(loop);
          }, actions);
          againBtn.style.cssText = 'background:#236157;color:#fff;padding:8px 16px';
        }
        box.append(actions);
      } else if (!active && !match) {
        const go = button('Почати', () => {
          startNewMatchState(Math.random() < 0.5 ? 1 : -1);
          go.remove();
          frame = requestAnimationFrame(loop);
        });
        go.style.cssText = 'background:#236157;color:#fff;padding:10px 22px;margin-top:6px';
      }

      paint();
      if (active) frame = requestAnimationFrame(loop);
    }

    if (match && !active) {
      startNewMatchState(1);
    }
    render();
  }

  function arcade() {
    box.innerHTML='<p>Тисніть «Жим» у зеленій зоні. Ціль — 10 повторів. Три промахи завершують підхід.</p><canvas width="520" height="340"></canvas><h3></h3>';
    const canvas=box.querySelector('canvas'), c=canvas.getContext('2d'), score=box.querySelector('h3');
    let a=0,b=0,elapsed=0,last,active=false,lift=0;
    const bar=()=>260-224*Math.cos(elapsed*(2.4+a*.09));
    const width=()=>65-a*3;
    const go=button('Почати',()=>{
      if (!active) {
        active=true;
        go.textContent='Жим';
        frame=requestAnimationFrame(loop);
      } else {
        if (Math.abs(bar()-260)<=width()) { a++; lift=1; } else b++;
        elapsed=0;
        paint();
        if (a===10 || b===3) { go.remove(); finish(a===10?'Підхід виконано!':'Підхід завершено'); }
      }
    });
    function rect(color,...args) { c.fillStyle=color; c.fillRect(...args); }
    function paint() {
      score.textContent='Повтори '+a+' / 10 · Промахи '+b+' / 3';
      rect('#183e46',0,0,520,340);
      const h=154-105*lift;
      rect('#d86750',166,202,188,32);
      rect('#edbc85',203,h,18,202-h);rect('#edbc85',299,h,18,202-h);
      c.fillStyle='#edbc85'; c.beginPath(); c.arc(260,175,27,0,7); c.fill();
      rect('#cdd4ca',52,h,416,12);
      for(const p of [79,401]) {
        rect('#e49a50',p,h-40,40,92);
        rect('#ffd787',p+10,h-40,6,92);
      }
      rect('#bc6753',25,275,470,30);
      rect('#6bd591',260-width(),275,width()*2,30);
      rect('#fff',bar()-4,265,8,50);
    }
    function loop(t) {
      const dt=Math.min(.032,(t-(last||t))/1000); last=t;
      elapsed+=dt; lift=Math.max(0,lift-dt*1.7);
      paint(); frame=requestAnimationFrame(loop);
    }
    paint();
  }
  start();
}

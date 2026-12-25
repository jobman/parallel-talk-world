import { Chess } from '../../vendor/chess.js';

const questions = [
  ['Яка одиниця сили в СІ?', ['Ньютон','Джоуль','Ват'], '1 Н надає тілу масою 1 кг прискорення 1 м/с².'],
  ['Тіло пройшло 60 м за 5 с. Середня швидкість?', ['12 м/с','55 м/с','300 м/с'], 'Ділимо шлях на час: 60 / 5 = 12 м/с.'],
  ['Напруга 12 В, опір 4 Ом. Сила струму?', ['3 А','48 А','8 А'], 'За законом Ома I = U / R.'],
  ['Де звук не поширюється?', ['У вакуумі','У воді','У сталі'], 'Для механічних коливань потрібне середовище.'],
  ['Що покаже динамометр на пружині?', ['Силу','Температуру','Час'], 'Видовження пружини дозволяє виміряти силу.'],
  ['Як зміниться кінетична енергія велосипеда, якщо подвоїти швидкість?', ['Зросте вчетверо','Подвоїться','Не зміниться'], 'E = mv² / 2. Швидкість входить у квадраті.'],
];

export function play(id, done, exit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'workshop';
  const title = {ping:'🏓 Настільний теніс',bench:'🏋️ Жим лежачи',quiz:'⚛ Вікторина з фізики',chess:'♟ Шахи'}[id];
  dialog.innerHTML = '<header><strong>'+title+'</strong><button aria-label="Закрити">×</button></header><section></section>';
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  const box = dialog.querySelector('section');
  let frame, timer;
  function stop() { cancelAnimationFrame(frame); clearTimeout(timer); }
  dialog.onclose = () => { stop(); dialog.remove(); exit(); };
  dialog.showModal();
  function button(text, fn, parent = box) {
    const b = document.createElement('button');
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
  function arcade() {
    const ping=id==='ping';
    box.innerHTML='<p>'+(ping?'Ведіть нижню ракетку пальцем або мишею. Гра до 5 очок.':'Тисніть «Жим» у зеленій зоні. Ціль — 10 повторів. Три промахи завершують підхід.')+'</p><canvas width="520" height="340"></canvas><h3></h3>';
    const canvas=box.querySelector('canvas'), c=canvas.getContext('2d'), score=box.querySelector('h3');
    let a=0,b=0,x=260,y=170,vx=128,vy=188,player=260,cpu=260,elapsed=0,last,active=false,lift=0;
    const clamp=n=>Math.max(47,Math.min(473,n));
    function steer(e) {
      const r=canvas.getBoundingClientRect();
      player=clamp((e.clientX-r.left)*520/r.width);
    }
    if (ping) canvas.onpointerdown=canvas.onpointermove=steer;
    const bar=()=>260-224*Math.cos(elapsed*(2.4+a*.09));
    const width=()=>65-a*3;
    const go=button('Почати',()=>{
      if (!active) {
        active=true;
        if (ping) go.hidden=true;
        else go.textContent='Жим';
        frame=requestAnimationFrame(loop);
      } else if (!ping) {
        if (Math.abs(bar()-260)<=width()) { a++; lift=1; } else b++;
        elapsed=0;
        paint();
        if (a===10 || b===3) { go.remove(); finish(a===10?'Підхід виконано!':'Підхід завершено'); }
      }
    });
    function rect(color,...args) { c.fillStyle=color; c.fillRect(...args); }
    function paint() {
      score.textContent=ping?'Ви '+a+' : '+b+' Комп’ютер':'Повтори '+a+' / 10 · Промахи '+b+' / 3';
      rect('#183e46',0,0,520,340);
      if (ping) {
        rect('#368779',10,9,500,322);
        rect('#e2e3c6',258,9,4,322);
        rect('#faf2cf',8,167,504,6);
        rect('#fb9775',cpu-47,16,94,11);
        rect('#ffe378',player-47,313,94,11);
        c.fillStyle='white'; c.beginPath(); c.arc(x,y,8,0,7); c.fill();
      } else {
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
    }
    function loop(t) {
      const dt=Math.min(.032,(t-(last||t))/1000); last=t;
      elapsed+=dt; lift=Math.max(0,lift-dt*1.7);
      if (ping) {
        x+=vx*dt; y+=vy*dt;
        cpu=clamp(cpu+Math.max(-175*dt,Math.min(175*dt,x-cpu)));
        if ((x<18 && vx<0)||(x>502 && vx>0)) vx=-vx;
        const down=vy>0, offset=x-(down?player:cpu);
        if ((down?y>=305 && y<=318:y<=35 && y>=22) && Math.abs(offset)<54) {
          vy=(down?-1:1)*Math.min(370,Math.abs(vy)*1.055);
          vx=offset*5+vx*.22;
        }
        if (y<0 || y>340) {
          if(y<0) a++; else b++;
          y=170;x=260;vy=a%2?190:-190;vx=Math.random()*300-150;
          if (a===5 || b===5) { paint(); return finish(a===5?'Ви виграли!':'Комп’ютер виграв'); }
        }
      }
      paint(); frame=requestAnimationFrame(loop);
    }
    paint();
  }
  start();
}

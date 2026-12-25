import { UNIFORMS, MEME_BADGES } from '../config/rooms.js';
const wardrobe = {
  uniformId: UNIFORMS.map(u=>u.id), memeId: MEME_BADGES.map(m=>m.id),
  gender:['girl','boy'], girlHair:['braid','bun'], boyAccessory:['tie','bowtie'],
  footwear:['black_cheshky','red_boots','skis'],
};
const presets = [
  ['Сонце',0,0,0,'#f5c594','#a44727','#287662','#ffd982'],
  ['Джаз',1,1,1,'#a36447','#272135','#432a25','#94d9c7'],
  ['Мрія',2,2,2,'#ffe0bc','#674299','#376db4','#ffbfb5'],
  ['Спорт',3,0,1,'#d99763','#432a20','#374358','#b6cfef'],
];
const keys=['hair','glasses','smile','skin','dye','eyes','background'];
const preset=i=>Object.fromEntries(keys.map((k,j)=>[k,presets[i][j+1]]));
export function validateAvatar(data) {
  const result={};
  for (const [i,k] of keys.entries()) {
    const v=data?.[k];
    if (i<3 ? !Number.isInteger(v)||v<0||v>(i===0?3:2) : typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v)) throw Error('avatar');
    result[k]=v;
  }
  return result;
}
function localStyle(text) {
  const a=preset([...text].reduce((n,c)=>n+c.codePointAt(0),0)%4);
  if (/кос|довг|длин/i.test(text)) a.hair=0;
  if (/кучер|кудр/i.test(text)) a.hair=2;
  if (/корот/i.test(text)) a.hair=3;
  if (/окуляр|очк/i.test(text)) a.glasses=/круг/i.test(text)?1:2;
  if (/без (окуляр|очк)/i.test(text)) a.glasses=0;
  if (/руд|рыж/i.test(text)) a.dye='#c3511e';
  if (/блонд|світл|светл/i.test(text)) a.dye='#efc56e';
  if (/син|блакит|голуб/i.test(text)) a.eyes='#266ad5';
  if (/зелен/i.test(text)) a.eyes='#158352';
  return a;
}
export function studio(saved,apply) {
  const dlg=document.createElement('dialog');
  dlg.className='workshop';
  dlg.innerHTML=`
    <header><strong>Майстерня аватара</strong><button aria-label="Закрити">×</button></header>
    <div class="presets"></div>
    <div class="studio">
      <canvas width="200" height="200" aria-label="Малюйте на портреті"></canvas>
      <div class="parts"></div>
    </div>
    <div class="tools">
      <label>Пензель <input type="color" value="#da513a"></label>
      <input type="range" aria-label="Товщина" min="1" max="28" value="6">
      <button aria-pressed="false">Гумка</button><button>Назад</button><button>Очистити</button>
    </div>
    <details><summary>✦ Створити за описом або підключити агента</summary>
      <input maxlength="300" placeholder="Руде волосся, круглі окуляри, зелені очі">
      <input type="url" placeholder="https://… Адреса агента (необов’язково)">
      <small>Без адреси працює локальний підбір за ключовими словами. З адресою агент отримає лише опис і формат відповіді. Не вводьте ключі чи особисті дані.</small>
      <button>Підібрати образ</button><output></output>
    </details>
    <button class="accept">Зберегти й обрати форму →</button>`;
  document.body.append(dlg);
  dlg.onkeydown=e=>e.stopPropagation();
  dlg.onclose=()=>dlg.remove();
  dlg.showModal();
  const q=s=>dlg.querySelector(s);
  q('header button').onclick=()=>dlg.close();
  let a=saved?validateAvatar(saved):preset(0), outfit={};
  const canvas=q('canvas'), c=canvas.getContext('2d');
  const layer=canvas.cloneNode(), ink=layer.getContext('2d'), history=[];
  const controls={};
  for(const [i,k] of keys.entries()) {
    const label=document.createElement('label');
    label.textContent=['Зачіска','Окуляри','Усмішка','Шкіра','Волосся','Очі','Тло'][i];
    const input=document.createElement(i<3?'select':'input');
    if(i<3) [['Довге','Чубчик','Кучері','Коротке'],['Немає','Круглі','Квадратні'],['Легка','Широка','Спокій']][i].forEach((s,j)=>input.add(new Option(s,j)));
    else input.type='color';
    controls[k]=input;
    input.oninput=()=>{a[k]=i<3?Number(input.value):input.value; draw();};
    label.append(input); q('.parts').append(label);
  }
  function draw() {
    for(const k of keys) controls[k].value=a[k];
    const dark='#35273a';
    function oval(x,y,w,h,color) {
      c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fillStyle=color;c.fill();
    }
    c.fillStyle=a.background;c.fillRect(0,0,200,200);
    oval(100,99,73,85,a.dye);
    if (!a.hair) for(const x of [46,154]) oval(x,135,26,68,a.dye);
    oval(100,206,72,33,'#245060');
    for(const x of [36,164]) oval(x,114,12,17,a.skin);
    oval(100,108,62,72,a.skin);
    if(a.hair===2) for(let j=0;j<9;j++) oval(35+j*16,30+(4-j)**2*2,19,21,a.dye);
    else if(a.hair===1) oval(100,44,61,31,a.dye);
    else if(!a.hair) {
      oval(66,55,39,24,a.dye); oval(136,55,39,24,a.dye);
    } else oval(100,34,50,18,a.dye);
    for(const x of [73,127]) {
      oval(x,107,13,12,'white'); oval(x,107,8,10,a.eyes);oval(x,108,4,6,dark);oval(x-3,103,2,2,'white');
      oval(x,86,13,3,a.dye);
      oval(x,130,10,5,'#ee937d88');
      c.strokeStyle=dark;c.lineWidth=4;c.beginPath();
      if(a.glasses===1) c.arc(x,108,22,0,7);
      if(a.glasses===2) c.roundRect(x-23,91,46,33,7);
      c.stroke();
    }
    if(a.glasses) {c.fillStyle=dark;c.fillRect(94,104,12,4);}
    c.beginPath(); c.moveTo(82,146); c.quadraticCurveTo(100,[160,173,146][a.smile],118,146);c.stroke();
    if(a.smile===1){c.fillStyle='white';c.fill();}
    c.drawImage(layer,0,0);
  }
  presets.forEach(([name],i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>{
      a=preset(i);
      outfit=Object.fromEntries(Object.entries(wardrobe).map(([k,values])=>[k,values[i%values.length]]));
      draw();
    };q('.presets').append(b);
  });
  let last,dirty=false;
  function snapshot(){
    dirty=true;
    if(history.length>=24) history.shift();
    history.push(ink.getImageData(0,0,200,200));
  }
  const [erase,undo,clear]=dlg.querySelectorAll('.tools button');
  erase.onclick=()=>erase.setAttribute('aria-pressed',String(erase.getAttribute('aria-pressed')!=='true'));
  undo.onclick=()=>{if(history.length) ink.putImageData(history.pop(),0,0);draw();};
  clear.onclick=()=>{snapshot();ink.clearRect(0,0,200,200);draw();};
  function stroke(e){
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)*200/r.width,y=(e.clientY-r.top)*200/r.height;
    ink.globalCompositeOperation=erase.getAttribute('aria-pressed')==='true'?'destination-out':'source-over';
    ink.lineCap='round';ink.lineWidth=Number(q('[type=range]').value);
    ink.strokeStyle=q('.tools [type=color]').value;
    ink.beginPath();ink.moveTo(...(last||[x-.01,y]));ink.lineTo(x,y);ink.stroke();
    last=[x,y];draw();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=null;snapshot();stroke(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)) stroke(e);};
  if(saved?.paint?.startsWith('data:image/png;base64,')) {
    const img=new Image();
    img.onload=()=>{if(!dirty){ink.drawImage(img,0,0);draw();}};
    img.src=saved.paint;
  }
  q('details button').onclick=async()=>{
    const prompt=q('details input').value.trim(), address=q('[type=url]').value.trim();
    const output=q('output');
    if (!prompt) {output.textContent='Додайте опис.'; return;}
    const btn=q('details button');
    btn.disabled=true;output.textContent='Підбираємо…';
    try {
      if(!address) { a=localStyle(prompt); outfit={}; }
      else {
        const url=new URL(address);
        if(url.protocol!=='https:'||url.username||url.password) throw Error();
        const res=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
          headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),
          body:JSON.stringify({prompt,example:preset(0),choices:{hair:['long','fringe','curls','short'],glasses:['none','round','square'],smile:['slight','wide','neutral'],...wardrobe}})});
        if(!res.ok) throw Error();
        const data=await res.json();
        a=validateAvatar(data);
        outfit={};
        for (const [key,values] of Object.entries(wardrobe)) {
          if (values.includes(data[key])) outfit[key]=data[key];
        }
      }
      draw();output.textContent='Готово. Можна домалювати деталі.';
    } catch {output.textContent='Перевірте адресу HTTPS, CORS та формат JSON агента.';}
    finally {btn.disabled=false;}
  };
  q('.accept').onclick=()=>{
    apply({...a,paint:layer.toDataURL()},canvas.toDataURL('image/jpeg',.92),outfit);
    dlg.close();
  };
  draw();
}

const get = id => document.getElementById('mic-'+id);
const saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
let device = saved('fy-input') || '';
let clean = saved('fy-clean') !== 'off';
export function constraints() {
  return {
    ...(device ? {deviceId:{exact:device}} : {}),
    channelCount:{ideal:1}, echoCancellation:true,
    noiseSuppression:clean, autoGainControl:clean,
  };
}

export function setupMicrophone(engine,stop,transport) {
  const dialog=get('dialog'), select=get('input'), preview=get('preview'), test=get('test');
  let interval, recording, generation=0, testMeter;
  get('clean').checked=clean;
  async function refresh() {
    const list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput' && d.deviceId);
    select.replaceChildren(new Option('Типовий мікрофон системи',''));
    list.forEach((d,i)=>select.add(new Option(d.label||'Мікрофон '+(i+1),d.deviceId)));
    if(device && !list.some(d=>d.deviceId===device)) select.add(new Option('Збережений мікрофон недоступний',device));
    select.value=device;
  }
  function clear() {
    generation++;
    recording?.getTracks().forEach(t=>t.stop());
    recording=null;
    testMeter?.disconnect();
    testMeter=null;
    preview.pause();
    if(preview.src) URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');
    preview.hidden=true;
    test.disabled=false;
  }
  function change() {
    stop();
    clear();
    device=select.value;
    clean=get('clean').checked;
    try {
      localStorage.setItem('fy-input',device);
      localStorage.setItem('fy-clean',clean?'on':'off');
    } catch {}
    get('report').textContent='Налаштування змінено. Перевірте запис.';
  }
  select.onchange=get('clean').onchange=change;
  get('close').onclick=()=>dialog.close();
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>{clear();clearInterval(interval);};
  get('options').onclick=()=>{
    dialog.showModal();
    refresh().catch(()=>{get('report').textContent='Надайте браузеру доступ до мікрофона.';});
    get('report').textContent='Зробіть тест, щоб відкрити список пристроїв.';
    interval=setInterval(()=>{
      const stream=recording || engine.localMicStream;
      const track=stream?.getAudioTracks()[0];
      get('source').textContent=track?.label||'Ефір вимкнено';
      let level=engine.getLocalMicLevel();
      if(testMeter) {
        const samples=new Float32Array(testMeter.fftSize);
        testMeter.getFloatTimeDomainData(samples);
        level=Math.max(...samples)*6;
      }
      get('level').value=level;
      if(recording || !track) return;
      const report=transport.report;
      get('report').textContent=track.muted?'Браузер призупинив мікрофон':
        report && performance.now()-report.at<1800
          ? 'Сервер переслав звук. Отримувачів: '+report.listeners
          : 'Немає підтвердження сигналу. Скажіть кілька слів.';
    },120);
  };
  test.onclick=async()=>{
    stop();
    clear();
    const version=generation;
    test.disabled=true;
    try {
      await engine.unlock();
      const stream=await navigator.mediaDevices.getUserMedia({audio:constraints()});
      if(version!==generation) {stream.getTracks().forEach(t=>t.stop());return;}
      recording=stream;
      refresh().catch(()=>{});
      testMeter=engine.ctx.createAnalyser();
      engine.ctx.createMediaStreamSource(stream).connect(testMeter);
      const recorder=new MediaRecorder(stream), chunks=[];
      recorder.ondataavailable=e=>chunks.push(e.data);
      recorder.onstop=()=>{
        if(version!==generation) return;
        clear();
        preview.src=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));
        preview.hidden=false;
        get('report').textContent='Прослухайте запис. Якщо голосу немає, змініть вхід або вимкніть зниження шуму.';
      };
      recorder.start();
      get('report').textContent='Говоріть зараз…';
      setTimeout(()=>{if(recorder.state==='recording') recorder.stop();},3000);
    } catch {
      if(version!==generation) return;
      clear();
      get('report').textContent='Перевірте дозвіл і виберіть доступний мікрофон.';
    }
  };
}

(() => {
  const dialog = document.createElement('section');
  dialog.className = 'family-chat';
  dialog.innerHTML = `
    <div class="chat-log" role="log" aria-live="polite"></div>
    <form><label for="familyChatInput">Ваш ответ Джону</label><textarea id="familyChatInput" maxlength="2000" rows="3" placeholder="Напишите Джону…"></textarea>
      <div class="chat-actions"><button type="submit" class="chat-send">Отправить</button><button type="button" class="chat-clear">Новый разговор</button></div>
    </form><p class="chat-privacy">Сообщения передаются через выбранный сервер в OpenAI.</p><p class="chat-status" role="status"></p>
    <details class="chat-options"><summary>Параметры разговора</summary>
      <p class="chat-note">При отправке сообщение и недавние реплики передаются через выбранный сервер в OpenAI. Записи прикрепляются отдельно.</p>
      <label class="chat-mode-label">Режим разговора <select class="chat-mode"><option value="free">Свободный разговор</option><option value="interview">Интервью о жизни</option></select></label>
      <details class="chat-character"><summary>Как общается Джон</summary><p>Как внимательный журналист и биограф. Обращается на «вы», слушает без осуждения, задаёт по одному открытому вопросу в интервью. Уважает паузы и право не отвечать. Не придумывает факты и принимает поправки. В свободном разговоре отвечает на выбранную вами тему без обязательных вопросов.</p></details>
      <details class="chat-settings"><summary>Подключение и код доступа</summary>
        <label>Адрес сервера чата <input class="chat-endpoint" type="url" placeholder="https://название.аккаунт.workers.dev"></label>
        <label>Семейный код доступа <input class="chat-code" type="password" autocomplete="off" placeholder="Код от владельца дневника"></label>
        <p class="chat-note">Код хранится только до закрытия страницы.</p>
        <button type="button" class="chat-connect">Сохранить подключение</button>
      </details>
      <details class="chat-memory"><summary>Добавить воспоминание</summary>
        <select class="chat-select" aria-label="Выберите воспоминание"></select>
        <button type="button" class="chat-attach">Добавить в поле ввода</button>
        <button type="button" class="chat-attach-audio">Добавить голосовую запись</button>
      </details>
      <details class="chat-media"><summary>Прикрепить аудио или видео</summary>
        <label>Запись до 2 МБ <input class="chat-file" type="file" accept="audio/*,video/mp4,video/webm"></label>
        <p class="chat-file-name chat-note"></p><button type="button" class="chat-remove-file" hidden>Убрать файл</button>
        <label class="chat-consent" hidden><input type="checkbox"> Разрешаю отправить запись через сервер чата в OpenAI</label>
      </details>
    </details>`;
  document.querySelector('#homeChat').append(dialog);
  const q = s => dialog.querySelector(s);
  const log=q('.chat-log'), status=q('.chat-status'), input=q('textarea'), code=q('.chat-code'), endpoint=q('.chat-endpoint');
  let messages = [], busy = false, attachment = null;
  const mode=q('.chat-mode');
  mode.onchange=()=>{if(busy){mode.value=mode.dataset.previous||'free';return;}messages=[];greet();status.textContent='Начат новый разговор в выбранном режиме.';mode.dataset.previous=mode.value;};
  mode.dataset.previous='free';
  const pages = location.hostname.endsWith('.github.io');
  const defaultEndpoint='https://family-archive-chat.12478.workers.dev';
  let savedEndpoint='';
  try { savedEndpoint=localStorage.getItem('family-chat-endpoint') || ''; } catch (_) {}
  try { const u=new URL(savedEndpoint); endpoint.value=u.origin!=='https://gerontology-app.12478.workers.dev' && u.protocol==='https:' && (u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.vercel.app')) && u.pathname==='/' && !u.search && !u.hash ? u.origin : defaultEndpoint; }
  catch (_) { endpoint.value=defaultEndpoint; }
  if (!pages) endpoint.placeholder=location.origin;
  function base() {
    const raw=endpoint.value.trim();
    if (!raw && !pages) return location.origin;
    let url; try { url=new URL(raw); } catch (_) { throw new Error('Укажите адрес сервера чата в настройках.'); }
    if (url.protocol!=='https:' || (!url.hostname.endsWith('.vercel.app') && !url.hostname.endsWith('.workers.dev') && url.origin!==location.origin) || url.username || url.password || url.pathname!=='/' || url.search || url.hash) throw new Error('Укажите HTTPS адрес сервера Cloudflare Workers или Vercel без пути.');
    return url.origin;
  }
  function bubble(role, text) {
    const p=document.createElement('p'); p.className=`chat-bubble ${role}`;
    p.textContent=text; log.append(p); log.scrollTop=log.scrollHeight;
  }
  function greet(){log.replaceChildren();}
  greet();
  async function loadMemories() {
    const select=q('.chat-select'); select.replaceChildren(new Option('Выберите историю',''));
    try { for (const e of await getAllRecords()) if (e.text || e.audio) select.add(new Option(e.title || (e.text || 'Голосовая запись').slice(0,55),e.id)); } catch (_) {}
  }
  q('.chat-memory').addEventListener('toggle',()=>{if(q('.chat-memory').open)loadMemories();});
  q('.chat-connect').onclick=() => {
    try { const url=base(); if (!code.value.trim()) throw new Error('Введите семейный код доступа.');
      try { localStorage.setItem('family-chat-endpoint',endpoint.value.trim()); } catch (_) {}
      q('.chat-settings').open=false; status.textContent='Подключение сохранено. Можно отправить сообщение.';
    } catch (e) { status.textContent=e.message; }
  };
  q('.chat-attach').onclick=async () => {
    const id=q('.chat-select').value; if (!id) return;
    try { const entry=await getRecord(id); if (!entry) return;
      const text=[entry.title,entry.year,entry.text].filter(Boolean).join('\n');
      input.value=(input.value+'\n'+text).trim().slice(0,2000); q('.chat-memory').open=false;
      status.textContent='Проверьте текст перед отправкой.'; input.focus();
    } catch (_) { status.textContent='Не удалось открыть воспоминание.'; }
  };
  function mediaMime(blob, name='') {
    const mime=(blob.type || '').split(';')[0].toLowerCase();
    const aliases={'audio/x-m4a':'audio/mp4','audio/x-wav':'audio/wav','audio/mp3':'audio/mpeg','audio/x-flac':'audio/flac'};
    const normalized=aliases[mime] || mime;
    if (['audio/mpeg','audio/mp4','audio/wav','audio/ogg','audio/webm','audio/flac','video/mp4','video/webm'].includes(normalized)) return normalized;
    const ext=name.toLowerCase().split('.').pop();
    return ({mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac',mp4:'video/mp4',webm:'video/webm'})[ext] || '';
  }
  function setAttachment(blob, name) {
    const mime=mediaMime(blob,name);
    if (!mime || !blob.size || blob.size>2*1024*1024) { status.textContent='Выберите поддерживаемую запись размером до 2 МБ.'; return false; }
    attachment={blob,mime,name}; q('.chat-file-name').textContent=name;
    q('.chat-remove-file').hidden=false; q('.chat-consent').hidden=false; q('.chat-consent input').checked=false;
    status.textContent='Проверьте файл и разрешите отправку перед отправкой сообщения.'; return true;
  }
  function removeAttachment() {
    attachment=null; q('.chat-file').value=''; q('.chat-file-name').textContent='';
    q('.chat-remove-file').hidden=true; q('.chat-consent').hidden=true; q('.chat-consent input').checked=false;
  }
  q('.chat-file').onchange=e=>{const f=e.target.files[0]; if (f) { removeAttachment(); setAttachment(f,f.name); }};
  q('.chat-remove-file').onclick=removeAttachment;
  q('.chat-attach-audio').onclick=async()=>{
    try { const e=await getRecord(q('.chat-select').value); if (!e?.audio) throw new Error();
      if(setAttachment(e.audio,e.title || 'Голосовое воспоминание')) q('.chat-memory').open=false;
    } catch (_) { status.textContent='В выбранной истории нет голосовой записи.'; }
  };
  function dataBase64(blob) { return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob);}); }
  async function videoFrames(blob) {
    const url=URL.createObjectURL(blob), video=document.createElement('video'), canvas=document.createElement('canvas'), frames=[];
    video.muted=true; video.playsInline=true; video.preload='auto';
    const wait=event=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(new Error('Не удалось прочитать видео.'));},10000);function cleanup(){clearTimeout(timer);video.removeEventListener(event,done);video.removeEventListener('error',fail);}function done(){cleanup();resolve();}function fail(){cleanup();reject(new Error('Не удалось прочитать видео.'));}video.addEventListener(event,done,{once:true});video.addEventListener('error',fail,{once:true});});
    try {
      const ready=wait('loadeddata'); video.src=url; await ready;
      if (!video.videoWidth || !video.videoHeight) return [];
      const scale=Math.min(1,512/Math.max(video.videoWidth,video.videoHeight));
      canvas.width=Math.max(1,Math.round(video.videoWidth*scale)); canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
      const ctx=canvas.getContext('2d');
      for (const fraction of [0.1,0.5,0.9]) {
        if (Number.isFinite(video.duration) && video.duration>0) {const seek=wait('seeked');video.currentTime=Math.min(video.duration*fraction,Math.max(0,video.duration-0.01));await seek;}
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        const frame=canvas.toDataURL('image/jpeg',0.6).split(',')[1];
        if (frame.length<=240000) frames.push(frame);
      }
      return frames;
    } finally { video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url); }
  }
  q('.chat-clear').onclick=() => { if (busy) return; messages=[]; greet(); status.textContent=''; input.value=''; removeAttachment(); };
  q('form').onsubmit=async e => {
    e.preventDefault(); if (busy) return;
    const text=input.value.trim() || (attachment?'Помоги понять содержание выбранной записи.':''); if (!text) return;
    if (attachment && !q('.chat-consent input').checked) {status.textContent='Сначала разрешите отправку выбранной записи.';return;}
    let url; try { url=base(); if (!code.value.trim()) throw new Error('Введите семейный код в настройках подключения.'); }
    catch (err) { status.textContent=err.message; q('.chat-options').open=true; q('.chat-settings').open=true; return; }
    const outgoing=[...messages,{role:'user',content:text}].slice(-9);
    busy=true; mode.disabled=true; q('.chat-send').disabled=true; status.textContent='Помощник отвечает…';
    try {
      let media;
      if (attachment) {
        media={mime:attachment.mime,data:await dataBase64(attachment.blob),frames:attachment.mime.startsWith('video/')?await videoFrames(attachment.blob):[]};
      }
      const response=await fetch(url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code.value.trim()},body:JSON.stringify({messages:outgoing,media,mode:mode.value}),signal:AbortSignal.timeout(60000)});
      const result=await response.json(); if (!response.ok) throw new Error(result.error || 'Не удалось получить ответ.');
      if (!result.answer) throw new Error('Пустой ответ сервиса.');
      messages=[...outgoing,{role:'assistant',content:result.answer.slice(0,2000)}].slice(-8);
      bubble('user',text+(attachment?' · '+attachment.name:'')); bubble('assistant',result.answer); input.value=''; removeAttachment(); status.textContent=result.mediaNote || '';
    } catch (err) { status.textContent=err.message==='Failed to fetch'?'Не удалось связаться с сервером Джона. Проверьте подключение к интернету или адрес сервера в параметрах разговора.':err.message; }
    finally { busy=false; mode.disabled=false; q('.chat-send').disabled=false; }
  };
})();

(() => {
  const key='family-archive-interactive-introduction-v3';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const introDialog=make('dialog','guide-dialog guide-intro');introDialog.setAttribute('aria-labelledby','guideIntroTitle');
  const panel=make('aside','guide-live hidden');panel.setAttribute('aria-label','Интерактивное обучение');panel.setAttribute('aria-live','polite');
  document.body.append(introDialog,panel);
  let step=-1,highlight=null,seen=false,started=false,mode='video';
  const hasSeen=()=>{try{return seen||localStorage.getItem(key)==='done';}catch(_){return seen;}};
  const markSeen=()=>{seen=true;try{localStorage.setItem(key,'done');}catch(_){}};
  const clearHighlight=()=>{highlight?.classList.remove('guide-highlight');highlight=null;};
  const action=(text,fn,cls='text-button')=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;};
  const transcripts={"intro": "Здравствуйте! Я Джон. Я помогу вам собрать семейный архив. Буду слушать ваши рассказы, задавать бережные вопросы и помогать связывать воспоминания в историю вашей жизни. Вы сами решаете, о чём говорить и сколько подробностей оставить. Записи и фотографии хранятся в этом браузере. При обращении к Джону отправленное сообщение передаётся через сервер в OpenAI. Давайте вместе попробуем карту и семейное древо на вымышленной истории Веры.", "step-0": "Откройте воспоминание. Нажмите на любое воспоминание Веры на шкале или в списке под картой.", "step-1": "Посмотрите связи. В открытой истории нажмите «Связанные воспоминания». Если связей нет, можно пропустить этот шаг.", "step-2": "Попробуйте три дэ. Закройте воспоминание и нажмите три дэ внутри карты. Попробуйте повернуть карту пальцем или мышью.", "step-3": "Откройте древо Веры. Нажмите «Ещё», затем «Древо Веры». Здесь собраны её родственники и поколения.", "step-4": "Выберите родственника. Нажмите на имя в древе. Откроются сведения об этом человеке.", "step-5": "Теперь ваша очередь. Вы познакомились с картой. Вернитесь на главный экран, чтобы записать свою историю."};
  function media(clip){
    const box=make('div','john-media');
    if(mode==='video'){
      const video=make('john-video');video.setAttribute('clip',clip);box.append(video);
    }else{
      box.append(make('p','john-transcript',transcripts[clip]));
      const read=action('Прочитать текст',()=>window.JohnAvatar?.read(transcripts[clip],read),'john-voice-control');
      box.append(read);
    }
    const toggle=action(mode==='video'?'Перейти к тексту':'Вернуться к видео',()=>{
      window.JohnAvatar?.stop();mode=mode==='video'?'text':'video';
      if(clip==='intro')intro();else render(step);
    },'john-voice-control');
    box.append(toggle);return box;
  }
  function intro(){
    if(started)return;
    introDialog.replaceChildren(make('p','guide-kicker','Знакомство с Джоном'),make('h2','','Здравствуйте! Я Джон.'));
    introDialog.querySelector('h2').id='guideIntroTitle';
    introDialog.append(media('intro'));
    const controls=make('div','guide-actions');
    controls.append(action('Посмотреть пример Веры',start,'primary-button'),action('Пропустить',finish));introDialog.append(controls);
    if(!introDialog.open)introDialog.showModal();
  }
  const steps=[
    {title:'Откройте воспоминание',text:'Нажмите на любое воспоминание Веры на шкале или в списке под картой.',event:'memory',target:'.memory-time-section'},
    {title:'Посмотрите связи',text:'В открытой истории нажмите «Связанные воспоминания». Если связей нет, можно пропустить этот шаг.',event:'links',target:'.map-inspector[open]'},
    {title:'Попробуйте 3D',text:'Закройте воспоминание и нажмите «3D» внутри карты. Попробуйте повернуть карту пальцем или мышью.',event:'spatial',target:'#modeSpatial'},
    {title:'Откройте древо Веры',text:'Нажмите «Ещё», затем «Древо Веры». Здесь собраны её родственники и поколения.',event:'family',target:'#mapMore'},
    {title:'Выберите родственника',text:'Нажмите на имя в древе. Откроются сведения об этом человеке.',event:'person',target:'#mapFamily2D'},
    {title:'Теперь ваша очередь',text:'Вы познакомились с картой. Вернитесь на главный экран, чтобы записать свою историю.',event:null,target:null}
  ];
  function render(index){
    clearHighlight();step=index;const item=steps[index];
    panel.replaceChildren(make('p','guide-kicker','Джон · Шаг '+(index+1)+' из '+steps.length),make('h2','',item.title),media('step-'+index));
    const controls=make('div','guide-actions');
    if(index===steps.length-1)controls.append(action('На главную',finish,'primary-button'));
    else controls.append(action('Пропустить шаг',()=>render(index+1)),action('Завершить обучение',finish));
    panel.append(controls);
    highlight=document.querySelector(item.target||'.no-guide-target');highlight?.classList.add('guide-highlight');
  }
  async function start(){
    if(started)return;
    introDialog.querySelector('video')?.pause();
    if(introDialog.open)introDialog.close();
    window.veraGuideActive=true;started=true;document.body.classList.add('guide-active');
    try{
      await window.tourOpenMap();panel.classList.remove('hidden');render(0);
    }catch(err){console.error(err);finish();}
  }
  function finish(){
    introDialog.querySelector('video')?.pause();panel.querySelector('video')?.pause();
    if(introDialog.open)introDialog.close();clearHighlight();panel.classList.add('hidden');
    if(started)window.tourFinish?.();
    started=false;window.veraGuideActive=false;document.body.classList.remove('guide-active');
    markSeen();step=-1;window.JohnAvatar?.stop();
  }
  window.addEventListener('vera:action',e=>{
    if(!started)return;
    const type=e.detail?.type;
    if(type==='exit'){finish();return;}
    if(steps[step]?.event===type&&step<steps.length-1)render(step+1);
  });
  introDialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
  document.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('startTour').onclick=()=>{mode='video';intro();};
    if(!hasSeen())intro();
  });
})();

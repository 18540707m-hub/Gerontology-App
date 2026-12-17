(() => {
  const key='family-archive-interactive-introduction-v2';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const introDialog=make('dialog','guide-dialog guide-intro');introDialog.setAttribute('aria-labelledby','guideIntroTitle');
  const panel=make('aside','guide-live hidden');panel.setAttribute('aria-label','Интерактивное обучение');panel.setAttribute('aria-live','polite');
  document.body.append(introDialog,panel);
  let step=-1,highlight=null,seen=false,started=false;
  const hasSeen=()=>{try{return seen||localStorage.getItem(key)==='done';}catch(_){return seen;}};
  const markSeen=()=>{seen=true;try{localStorage.setItem(key,'done');}catch(_){}};
  const clearHighlight=()=>{highlight?.classList.remove('guide-highlight');highlight=null;};
  const action=(text,fn,cls='text-button')=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;};
  function mediaControls(clip,text){
    const controls=make('div','john-media-controls');
    const replay=action('Повторить видео',()=>controls.parentElement.querySelector('john-video')?.replay(),'john-voice-control');
    const read=action('Прочитать текст',()=>window.JohnAvatar?.read(text,read),'john-voice-control');
    controls.append(replay,read);return controls;
  }
  function johnRow(title){
    const row=make('div','guide-john');const video=make('john-video');video.setAttribute('clip','intro');row.append(video);
    const h=make('h2','',title);h.id='guideIntroTitle';row.append(h);return row;
  }
  function intro(){
    if(started)return;
    introDialog.replaceChildren(make('p','guide-kicker','Знакомство с Джоном'),johnRow('Здравствуйте! Я Джон.'),
      make('p','','Я помогу вам собрать семейный архив. Буду слушать ваши рассказы, задавать бережные вопросы и помогать связывать воспоминания в историю вашей жизни.'),
      make('p','','Вы сами решаете, о чём говорить и сколько подробностей оставить. Записи и фотографии хранятся в этом браузере. При обращении к Джону отправленное сообщение передаётся через сервер в OpenAI.'),
      make('p','','Давайте вместе попробуем карту и семейное древо на вымышленной истории Веры.'));
    const media=mediaControls('intro','Здравствуйте! Я Джон. Я помогу вам собрать семейный архив. Буду слушать ваши рассказы, задавать бережные вопросы и помогать связывать воспоминания в историю вашей жизни. Вы сами решаете, о чём говорить и сколько подробностей оставить. Записи и фотографии хранятся в этом браузере. При обращении к Джону отправленное сообщение передаётся через сервер в OpenAI. Давайте вместе попробуем карту и семейное древо на вымышленной истории Веры.');
    introDialog.append(media);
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
    panel.replaceChildren();const row=make('div','guide-live-head');
    const video=make('john-video');video.setAttribute('clip','step-'+index);row.append(video,make('p','guide-kicker','Джон · Шаг '+(index+1)+' из '+steps.length));panel.append(row);
    panel.append(make('h2','',item.title),make('p','',item.text));
    const controls=make('div','guide-actions');
    if(index===steps.length-1)controls.append(action('На главную',finish,'primary-button'));
    else controls.append(action('Пропустить шаг',()=>render(index+1)),action('Завершить обучение',finish));
    panel.append(mediaControls('step-'+index,item.title+'. '+item.text),controls);
    highlight=document.querySelector(item.target||'.no-guide-target');highlight?.classList.add('guide-highlight');
  }
  async function start(){
    if(started)return;
    if(introDialog.open)introDialog.close();
    window.veraGuideActive=true;started=true;document.body.classList.add('guide-active');
    try{
      await window.tourOpenMap();panel.classList.remove('hidden');render(0);
    }catch(err){console.error(err);finish();}
  }
  function finish(){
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
    document.getElementById('startTour').onclick=intro;
    if(!hasSeen())intro();
  });
})();

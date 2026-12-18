(() => {
  const key=(window.TatianaProfile?.prefix||'')+'family-archive-interactive-introduction-v4';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const introDialog=make('dialog','guide-dialog guide-intro');introDialog.setAttribute('aria-labelledby','guideIntroTitle');
  const panel=make('aside','guide-live hidden');panel.setAttribute('aria-label','Интерактивное обучение');panel.setAttribute('aria-live','polite');
  document.body.append(introDialog,panel);
  let step=-1,highlight=null,seen=false,started=false;
  const hasSeen=()=>{try{return seen||localStorage.getItem(key)==='done';}catch(_){return seen;}};
  const markSeen=()=>{seen=true;try{localStorage.setItem(key,'done');}catch(_){}};
  const clearHighlight=()=>{highlight?.classList.remove('guide-highlight');highlight=null;};
  const action=(text,fn,cls='text-button')=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;};
  const transcripts={"intro": "Здравствуйте! Я Джон. Я помогу вам собрать семейный архив. Буду слушать ваши рассказы, задавать бережные вопросы и помогать связывать воспоминания в историю вашей жизни. Вы сами решаете, о чём говорить и сколько подробностей оставить. Записи и фотографии хранятся в этом браузере. При обращении к Джону отправленное сообщение передаётся через сервер в OpenAI. Давайте вместе попробуем карту и семейное древо на вымышленной истории Веры.", "step-0": "Откройте воспоминание. Нажмите на любое воспоминание Веры на шкале или в списке под картой.", "step-1": "Посмотрите связи. В открытой истории нажмите «Связанные воспоминания». Если связей нет, можно пропустить этот шаг.", "step-2": "Попробуйте 3D. Закройте воспоминание и нажмите 3D внутри карты. Попробуйте повернуть карту пальцем или мышью.", "step-3": "Откройте древо Веры. Нажмите «Ещё», затем «Древо Веры». Здесь собраны её родственники и поколения.", "step-4": "Выберите родственника. Нажмите на имя в древе. Откроются сведения об этом человеке.", "step-5": "Теперь ваша очередь. Вы познакомились с картой. Вернитесь на главный экран, чтобы записать свою историю."};
  function media(clip){
    const box=make('div','john-media');
    const text=transcripts[clip];
    box.append(make('p','john-transcript',text));
    return box;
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
  const workshopText='Посмотрим, как Вера по кусочкам вспоминает зимний день. Каждый шаг — отдельная встреча с архивом. Нажимайте дальше, чтобы добавить следующую деталь.';
  const steps=[
    {title:'Откройте воспоминание',text:'Нажмите на любое воспоминание Веры на шкале или в списке под картой.',event:'memory',target:'#mapStage'},
    {title:'Посмотрите связи',text:'В открытой истории нажмите «Связанные воспоминания». Если связей нет, можно пропустить этот шаг.',event:'links',target:'.map-inspector[open]'},
    {title:'Восстановите воспоминание',text:workshopText,event:'workshop',target:'#mapStage'},
    {title:'Попробуйте 2D',text:'Закройте воспоминание и нажмите «2D» внутри карты, чтобы увидеть временную шкалу.',event:'timeline',target:'#modeTimeline'},
    {title:'Откройте древо Веры',text:'Нажмите «Ещё», затем «Древо Веры». Здесь собраны её родственники и поколения.',event:'family',target:'#mapMore'},
    {title:'Выберите родственника',text:'Нажмите на имя в древе. Откроются сведения об этом человеке.',event:'person',target:'#mapFamily2D'},
    {title:'Теперь ваша очередь',text:'Вы познакомились с картой. Вернитесь на главный экран, чтобы записать свою историю.',event:null,target:null}
  ];
  function render(index){
    clearHighlight();step=index;const item=steps[index];
    panel.replaceChildren(make('p','guide-kicker','Джон · Шаг '+(index+1)+' из '+steps.length),make('h2','',item.title));
    if(item.event==='workshop'){renderWorkshop(index);return;}
    panel.append(media(item.event==='timeline'?'step-2':item.event==='family'?'step-3':item.event==='person'?'step-4':item.event===null?'step-5':'step-'+index));
    const controls=make('div','guide-actions');
    if(index===steps.length-1)controls.append(action('На главную',finish,'primary-button'));
    else controls.append(action('Пропустить шаг',()=>render(index+1)),action('Завершить обучение',finish));
    panel.append(controls);
    highlight=document.querySelector(item.target||'.no-guide-target');highlight?.classList.add('guide-highlight');
  }
  function renderWorkshop(index){
    const body=make('div','guide-workshop');panel.append(body);
    const sessions=[
      'Вера: «Помню только, что это было зимой 1975 года. Что-то важное».',
      'Вера: «Кажется, я была у бабушки. Помню её руки и книгу».',
      'Вера: «Мы сидели у окна. Бабушка читала мне вслух, а потом разрешила оставить книгу у себя».',
      'Вера: «Теперь понимаю, как этот день связан с книжной полкой и нашими поздними семейными вечерами».'
    ];
    const labels=['Первая встреча · год','Вторая встреча · детали','Третья встреча · полная история','Связи · три воспоминания'];
    let stage=0;window.applyVeraWorkshop?.(0);
    function paint(){
      body.replaceChildren(make('p','helper-text',labels[stage]),make('p','',sessions[stage]));
      if(stage===3)body.append(make('p','helper-text','«Книжная полка» ↔ «Зимнее чтение» ↔ «Семейный вечер». Связи сохранены на учебной карте.'));
      const controls=make('div','guide-actions');
      if(stage<3)controls.append(action(stage===2?'Связать три записи':'Добавить следующую деталь',()=>{stage++;window.applyVeraWorkshop?.(stage);paint();},'primary-button'));
      else controls.append(action('Продолжить',()=>render(index+1),'primary-button'));
      controls.append(action('Пропустить шаг',()=>render(index+1)));
      body.append(controls);
    }
    paint();
    clearHighlight();highlight=document.querySelector('#mapStage');highlight?.classList.add('guide-highlight');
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
    markSeen();step=-1;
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
    (window.TatianaProfile?.whenReady||Promise.resolve()).then(()=>{if(!hasSeen())intro();});
  });
})();

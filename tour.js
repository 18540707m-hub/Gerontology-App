(() => {
  const key='family-archive-introduction-v1';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const dialog=make('dialog','guide-dialog');dialog.setAttribute('aria-labelledby','guideTitle');
  document.body.append(dialog);
  let step=-1,highlight=null,working=false,seen=false,started=false;
  const hasSeen=()=>{try{return seen||localStorage.getItem(key)==='done';}catch(_){return seen;}};
  const markSeen=()=>{seen=true;try{localStorage.setItem(key,'done');}catch(_){}};
  const clearHighlight=()=>{highlight?.classList.remove('guide-highlight');highlight=null;};
  function action(text,fn,cls='secondary-button'){
    const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;
  }
  function intro(){
    if(working)return;
    clearHighlight();started=false;step=-1;dialog.className='guide-dialog guide-intro';
    dialog.replaceChildren(make('p','guide-kicker','Знакомство с Джоном'));
    const title=make('h2','','Здравствуйте! Я Джон.');title.id='guideTitle';dialog.append(title);
    dialog.append(
      make('p','','Я помогу вам собрать семейный архив. Буду слушать ваши рассказы, задавать бережные вопросы и помогать связывать воспоминания в историю вашей жизни.'),
      make('p','','Вы сами решаете, о чём говорить и сколько подробностей оставить. Записи и фотографии хранятся в этом браузере. При обращении к Джону отправленное сообщение передаётся через сервер в OpenAI.'),
      make('p','','Сначала посмотрим на вымышленную жизнь Веры. Я покажу карту, воспоминания и семейное древо. Это займёт несколько коротких шагов.')
    );
    const controls=make('div','guide-actions');
    controls.append(action('Посмотреть пример Веры',()=>go(0),'primary-button'),action('Пропустить',finish,'text-button'));
    dialog.append(controls);if(!dialog.open)dialog.showModal();
  }
  const steps=[
    {title:'Жизнь Веры во времени',text:'На шкале видны годы и воспоминания Веры. Нажмите на любое из них, чтобы прочитать историю. Внутри карты можно переключаться между 2D и 3D.',open:()=>window.tourOpenMap(),target:'.map-surface'},
    {title:'Одно воспоминание',text:'Сначала короткое введение рассказывает, какой была жизнь Веры в это время. Ниже находится само воспоминание. В вашем архиве здесь будет ваш собственный рассказ.',open:()=>window.tourOpenMemory(false),target:'.life-context'},
    {title:'Связи по желанию',text:'Кнопка «Связанные воспоминания» открывает другие истории об этом человеке или месте. Связи остаются скрытыми, пока вы сами их не откроете.',open:()=>window.tourOpenMemory(true),target:'.map-inspector-links'},
    {title:'Пространственная карта',text:'В режиме 3D воспоминания располагаются вдоль времени. Можно приблизить карту, выбрать историю и вернуться к 2D в том же переключателе.',open:()=>window.tourOpenSpatial(),target:'#mapStage'},
    {title:'Семейное древо Веры',text:'Здесь видны поколения и родственные связи. Выберите человека, чтобы узнать о нём больше. Своих родственников можно добавить в личном архиве.',open:()=>window.tourOpenFamily(),target:'#mapFamily2D'},
    {title:'Теперь ваша очередь',text:'Вернитесь на главный экран и напишите или надиктуйте первое воспоминание. Джон поможет с продолжением. Пример Веры всегда доступен в меню «Ещё» карты.',open:()=>window.tourFinish(),target:null}
  ];
  async function go(index){
    if(working||index<0||index>=steps.length)return;
    working=true;clearHighlight();if(dialog.open)dialog.close();
    try{
      await steps[index].open();step=index;started=true;
      dialog.className='guide-dialog guide-step';dialog.replaceChildren();
      const current=steps[index];
      if(current.target){highlight=document.querySelector(current.target);highlight?.classList.add('guide-highlight');highlight?.scrollIntoView({block:'center',behavior:'instant'});}
      dialog.append(make('p','guide-kicker','Шаг '+(index+1)+' из '+steps.length));
      const title=make('h2','',current.title);title.id='guideTitle';dialog.append(title,make('p','',current.text));
      const controls=make('div','guide-actions');
      if(index>0)controls.append(action('Назад',()=>go(index-1),'text-button'));
      controls.append(action(index===steps.length-1?'Готово':'Далее',()=>index===steps.length-1?finish():go(index+1),'primary-button'));
      if(index<steps.length-1)controls.append(action('Завершить обучение',finish,'text-button'));
      dialog.append(controls);dialog.showModal();
    }catch(err){
      console.error('Не удалось открыть учебный пример',err);
      window.tourFinish?.();intro();
    }finally{working=false;}
  }
  function finish(){
    clearHighlight();if(dialog.open)dialog.close();
    if(started)window.tourFinish?.();
    markSeen();started=false;step=-1;
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
  document.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('startTour').onclick=intro;
    if(!hasSeen())intro();
  });
})();

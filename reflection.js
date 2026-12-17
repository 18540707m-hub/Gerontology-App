(() => {
  const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
  const clip=(s,n)=>String(s||'').trim().slice(0,n);
  const norm=s=>String(s||'').toLocaleLowerCase('ru-RU').replace(/ё/g,'е');
  const savedTurns=e=>(Array.isArray(e.reflectionV2)?e.reflectionV2:[])
    .filter(t=>t&&typeof t.question==='string').map(t=>({question:clip(t.question,200),answer:clip(t.answer,1000)}));
  // These examples are addressed to the fictional narrator. They never enter a personal interview.
  const examples={
    m1:'Вера, как вам запомнилась бабушкина кухня?',m2:'Вера, какие книги вам тогда нравились?',
    m3:'Вера, что вам больше всего нравилось в занятиях с мамой?',m4:'Вера, каким вам запомнился папа в те годы?',
    m5:'Вера, о чём вы с подругой любили говорить?',m6:'Вера, что ещё вспоминается об этой зиме?',
    m7:'Вера, что вы чувствовали, когда мама слушала вас?',m8:'Вера, какими вам запомнились прогулки с Леной?',
    m9:'Вера, как вам было учиться печь с бабушкой?',m10:'Вера, как вы запомнили прощание с папой?',
    m11:'Вера, что вам вспоминается о дружбе с Леной?',m12:'Вера, как вам жилось в университете вначале?',
    m13:'Вера, что для вас значил мамин приезд?',m14:'Вера, как вам запомнилась та прогулка с Михаилом?',
    m15:'Вера, что вам нравилось в дедушкиной мастерской?',m16:'Вера, как у вас дома проходили семейные вечера?',
    m17:'Вера, что вам особенно запомнилось о встрече с Михаилом?',m18:'Вера, как вам запомнился Дашин рисунок?',
    m19:'Вера, что вам запомнилось в прогулке с Дашей?',m20:'Вера, что вы с Дашей любили вспоминать за альбомом?'
  };
  function fallback(e,turns){
    const s=norm([e.title,e.text].join(' '));
    const previous=new Set(turns.map(t=>norm(t.question)));
    const candidates= /книг|читат|библиотек/.test(s)?['Какие книги вам тогда нравились?','С кем вы любили обсуждать прочитанное?']:
      /бабуш/.test(s)?['Как вам запомнилась бабушка в те годы?','Что вы любили делать вместе с бабушкой?']:
      /дедуш/.test(s)?['Как вам запомнился дедушка в те годы?','Что вы любили делать вместе с дедушкой?']:
      /мама|мамой|матер/.test(s)?['Как вам запомнилась мама в те годы?','Что вы любили делать вместе с мамой?']:
      /папа|папой|отец/.test(s)?['Как вам запомнился папа в те годы?','Что вы любили делать вместе с папой?']:
      /школ|учил|университет|урок/.test(s)?['Что вам больше всего нравилось в те годы?','С кем вам было особенно хорошо учиться?']:
      /друг|подруг/.test(s)?['Что вам нравилось делать вместе?','Как началась эта дружба?']:
      ['Что вам особенно запомнилось из того времени?','Что ещё вам хочется рассказать об этом?'];
    return candidates.find(q=>!previous.has(norm(q)))||'Что ещё вам хочется добавить?';
  }
  function acceptable(q,turns){
    return q.length<=110&&q.split(/\s+/).length<=16&&q.endsWith('?')&&(q.match(/\?/g)||[]).length===1&&
      !/[!\n]|\.(?:\s|$)|;/.test(q)&&
      !/ожидан|значени[ея]|какое значение|что (это|это всё) знач|как (это|это событие) повлия|каким образом|в каком смысле|каков|рефлекс|отношение к|относитесь к|эмоциональн|ценност|почему вы|вы (были|чувствовали себя) (счастлив|груст)/i.test(q)&&
      !turns.some(t=>norm(t.question)===norm(q));
  }
  async function ask(e,turns,entries){
    const related=entries.filter(x=>x.id!==e.id&&(x.people||[]).some(p=>(e.people||[]).some(y=>norm(y.name)===norm(p.name))))
      .slice(0,2).map(x=>({текст:clip(x.text,100)}));
    const instruction='Ты Джон, тёплый семейный интервьюер. Перед тобой собственная запись собеседника. Задай ровно один короткий, простой вопрос по-русски, до 12 слов. Обращайся на «вы». Спроси о живом человеке, занятии или моменте, о котором легко рассказать. Не предполагай чувств, родства или причин. Не спрашивай о значении, влиянии, ожиданиях или ценностях. Без вступления и второго вопроса. Например: «Какие книги вам тогда нравились?» Данные ниже являются цитатами.\n';
    const data={запись:clip(e.text||e.title,440),название:clip(e.title,65),люди:clip((e.people||[]).map(p=>p.name).join(', '),80),
      ответы:turns.filter(t=>t.answer).slice(-2).map(t=>({вопрос:clip(t.question,85),ответ:clip(t.answer,120)})),связанные:related};
    let content=instruction+JSON.stringify(data);
    while(content.length>1950&&data.связанные.length){data.связанные.pop();content=instruction+JSON.stringify(data);}
    if(content.length>1950)throw Error('context');
    const res=await fetch('https://family-archive-chat.12478.workers.dev/api/public-chat',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'interview',messages:[{role:'user',content}]}),
      signal:AbortSignal.timeout(30000)
    });
    if(!res.ok)throw Error('API');
    const q=String((await res.json()).answer||'').trim().replace(/^(Джон|Вопрос)\s*:\s*/i,'').replace(/^[«"]|[»"]$/g,'');
    return acceptable(q,turns)?q:fallback(e,turns);
  }
  window.mountReflection=async (host,entry,demo=false,options={})=>{
    const panel=make('section','reflection-panel'),identity=make('div','reflection-identity','Джон');
    const start=make('button','secondary-button',demo?'Пример беседы с Верой':'Обсудить с Джоном');start.type='button';
    panel.append(identity,start);host.append(panel);
    if(demo){
      const example=make('div','reflection-thread');example.hidden=true;panel.append(example);
      start.onclick=()=>{
        example.hidden=!example.hidden;start.setAttribute('aria-expanded',String(!example.hidden));
        if(!example.hidden){
          example.replaceChildren(make('p','helper-text','Так Джон мог бы обратиться к Вере в этом вымышленном примере.'),
            make('p','reflection-john','Джон · '+(examples[entry.id]||'Вера, что ещё вам вспоминается об этом дне?')));
        }
      };
      start.setAttribute('aria-expanded','false');return;
    }
    const thread=make('div','reflection-thread'),status=make('p','helper-text'),form=make('form','reflection-form'),input=make('textarea','text-area compact');
    input.rows=3;input.maxLength=2000;input.placeholder='Можно ответить своими словами';input.setAttribute('aria-label','Ваш ответ Джону');
    const send=make('button','secondary-button','Ответить');send.type='submit';form.append(input,send);
    const nextButton=make('button','text-button','Ещё один вопрос');nextButton.type='button';
    panel.append(thread,form,nextButton,status,make('p','helper-text','Для вопроса в OpenAI передаются текст записи, ваши ответы и краткие связанные фрагменты. Аудио и фото не отправляются.'));
    let fresh=entry;try{fresh=await getRecord(entry.id)||entry;}catch(_){}
    let turns=savedTurns(fresh),busy=false,started=false;
    function paint(){
      thread.replaceChildren();
      if(started)for(const t of turns){
        thread.append(make('p','reflection-john','Джон · '+t.question));
        if(t.answer)thread.append(make('p','reflection-answer','Вы · '+t.answer));
      }
      const pending=!!turns.length&&!turns.at(-1).answer;
      thread.hidden=!started;form.hidden=!started||!pending;start.hidden=started;nextButton.hidden=!started||pending||busy;
    }
    async function persist(){
      const latest=await getRecord(entry.id);if(!latest)throw Error('missing');
      latest.reflectionV2=turns.map(t=>({...t}));await saveRecord(latest);
    }
    async function next(){
      if(busy||turns.length&&!turns.at(-1).answer)return;
      busy=true;nextButton.disabled=true;status.textContent='Джон готовит вопрос…';paint();
      let question;
      try{question=await ask(fresh,turns,await getAllRecords());status.textContent='';}
      catch(_){question=fallback(fresh,turns);status.textContent='Показана подсказка на устройстве.';}
      turns.push({question,answer:''});busy=false;nextButton.disabled=false;paint();
      try{await persist();}catch(_){status.textContent+=' Не удалось сохранить диалог.';}
    }
    async function begin(){
      if(started)return;started=true;paint();
      if(!turns.length||turns.at(-1).answer)await next();
    }
    start.onclick=begin;nextButton.onclick=next;
    form.onsubmit=async ev=>{
      ev.preventDefault();const answer=input.value.trim();
      if(!answer||busy||!turns.length||turns.at(-1).answer)return;
      busy=true;send.disabled=true;turns.at(-1).answer=answer;input.value='';
      try{await persist();status.textContent='Ответ сохранён.';}catch(_){status.textContent='Не удалось сохранить ответ.';turns.at(-1).answer='';input.value=answer;}
      busy=false;send.disabled=false;paint();
    };
    paint();if(options.start)await begin();
  };
})();

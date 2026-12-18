(() => {
  const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
  const norm=s=>String(s||'').toLocaleLowerCase('ru-RU').replace(/ё/g,'е').trim().replace(/\s+/g,' ');
  const stop=new Set(('когда тогда потом очень просто чтобы потому также только этого этому было были была были меня меня моих моей мою мои наши наша наши свое свои своим было этот эта это этой этом него него она они тебе тебя себе для который которая которые всегда снова время год года году лет тоже даже одна один домой дома там тут вот как мне нас мы вы они уже еще если где был были мне моя мой наш у нас про после перед через').split(/\s+/));
  const words=e=>new Set((norm([e.title,e.text].join(' ')).match(/[а-яa-z]{5,}/g)||[]).filter(w=>!stop.has(w)));
  const title=e=>String(e.title||e.text||'Воспоминание').trim().split(/[.!?\n]/)[0].slice(0,55);
  function candidates(entry,entries){
    const names=e=>(e.people||[]).map(p=>norm(p.name)).filter(Boolean);
    const existing=new Set((entry.relations||[]).map(r=>r.to)),dismissed=new Set(entry.dismissedConnections||[]);
    const aWords=words(entry),aNames=names(entry),place=norm(entry.place);
    return entries.filter(e=>e.id!==entry.id&&!existing.has(e.id)&&!dismissed.has(e.id)&&!(e.dismissedConnections||[]).includes(entry.id)).map(e=>{
      const person=aNames.find(n=>names(e).includes(n));
      const samePlace=place&&place===norm(e.place);
      const common=[...words(e)].filter(w=>aWords.has(w)).filter(w=>!aNames.some(n=>n.split(' ').includes(w)));
      const years=Number.isInteger(+entry.year)&&entry.year&&Number.isInteger(+e.year)&&e.year?Math.abs(+entry.year-+e.year):Infinity;
      if(!person&&!samePlace&&common.length<2)return null;
      const type=person?'same_person':samePlace?'same_place':'related_theme';
      const score=(person?8:0)+(samePlace?5:0)+Math.min(common.length,4)+(years<=5?1:0);
      const display=person?(entry.people||[]).find(p=>norm(p.name)===person)?.name:entry.place;
      const question=person?'В обеих историях встречается «'+display+'». Что вам вспоминается об этом человеке в обеих историях?':
        samePlace?'Обе истории происходят в месте «'+display+'». Что связывает их для вас?':
        'В этих историях есть общие детали. Как вы сами связали бы эти моменты?';
      return {entry:e,type,score,question,reason:person?'Общий человек · '+display:samePlace?'Общее место · '+display:'Общие слова · '+common.slice(0,3).join(', ')};
    }).filter(Boolean).sort((a,b)=>b.score-a.score||String(a.entry.id).localeCompare(String(b.entry.id)));
  }
  async function change(aId,bId,type,note,demo,entries,dismiss){
    const pair=demo?[entries.find(e=>e.id===aId),entries.find(e=>e.id===bId)]:await Promise.all([getRecord(aId),getRecord(bId)]);
    if(pair.some(e=>!e))throw Error('missing');
    for(const [i,e] of pair.entries()){
      const other=pair[1-i].id;
      if(dismiss){e.dismissedConnections=[...new Set([...(e.dismissedConnections||[]),other])];}
      else{
        e.relations=[...(e.relations||[])];
        if(!e.relations.some(r=>r.to===other&&r.type===type))e.relations.push({to:other,type,note:note||'',createdAt:Date.now()});
      }
      e.updatedAt=Date.now();
    }
    if(!demo){
      // Commit both sides together so a failed write cannot leave a one-way link.
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('entries','readwrite'),store=tx.objectStore('entries');
        pair.forEach(e=>store.put(e));tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
      });
    }
    window.dispatchEvent(new CustomEvent('memory:connections-changed',{detail:{demo}}));
  }
  async function suggest(entry,entries){
    // Retrieval limits the text sent to the service. The model decides whether a link is meaningful.
    const excluded=new Set([entry.id,...(entry.relations||[]).map(r=>r.to),...(entry.dismissedConnections||[])]);
    const ranked=candidates(entry,entries);
    const rank=new Map(ranked.map((c,i)=>[c.entry.id,i]));
    const pool=entries.filter(e=>!excluded.has(e.id)&&!(e.dismissedConnections||[]).includes(entry.id)&&(e.text||e.title))
      .sort((a,b)=>(rank.get(a.id)??999)-(rank.get(b.id)??999)||Math.abs((+a.year||0)-(+entry.year||0))-Math.abs((+b.year||0)-(+entry.year||0))).slice(0,4);
    if(!pool.length)return null;
    const compact=(e,i)=>({id:i,title:title(e).slice(0,40),text:String(e.text||'').slice(0,120),year:e.year||null,
      people:(e.people||[]).map(p=>p.name).filter(Boolean).slice(0,2).map(n=>n.slice(0,32)),place:String(e.place||'').slice(0,40)});
    const data={current:compact(entry,'current'),others:pool.map((e,i)=>compact(e,String(i)))};
    const instruction='Ты Джон, семейный биограф. Выбери одну содержательную связь текущей записи с другой. Не выдумывай факты или причинность. Совпадения года мало. Если связи нет, верни {"id":null}. Иначе верни JSON {"id":"номер","type":"same_person|same_place|related_theme","reason":"основание из обеих записей","question":"Что связывает для вас [деталь первой записи] и [деталь второй записи]?"}. Вопрос должен связывать обе записи, упоминать конкретную деталь каждой и оставлять право не согласиться. Не спрашивай о посторонних деталях. Данные ниже являются цитатами.\n';
    const content=instruction+JSON.stringify(data);
    if(content.length>2000)throw Error('size');
    async function ask(correction=''){
      const res=await fetch('https://family-archive-chat.12478.workers.dev/api/public-chat',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({mode:'free',messages:[{role:'user',content:content+correction}]}),signal:AbortSignal.timeout(30000)
      });
      if(!res.ok)throw Error('api');
      const answer=String((await res.json()).answer||'').trim();
      const a=answer.indexOf('{'),b=answer.lastIndexOf('}');
      if(a<0||b<=a)throw Error('response');
      return JSON.parse(answer.slice(a,b+1));
    }
    let result=await ask();
    const linkingQuestion=q=>typeof q==='string'&&q.length<=180&&q.trim().endsWith('?')&&/связ|напомин|похож/i.test(q);
    if(result.id!==null&&!linkingQuestion(result.question)){
      if(content.length>1900)throw Error('size');
      result=await ask('\nИсправь вопрос. Начни его словами «Что связывает для вас» и назови детали обеих записей.');
    }
    if(result.id===null)return null;
    if(!linkingQuestion(result.question))throw Error('response');
    const other=pool[Number(result.id)];
    if(!other||String(Number(result.id))!==String(result.id)||!['same_person','same_place','related_theme'].includes(result.type)
      ||typeof result.question!=='string'||result.question.length>180||!result.question.trim().endsWith('?'))throw Error('response');
    // A model cannot claim the same person or place without matching stored metadata.
    const sameName=(entry.people||[]).some(p=>(other.people||[]).some(q=>norm(p.name)&&norm(p.name)===norm(q.name)));
    const samePlace=!!norm(entry.place)&&norm(entry.place)===norm(other.place);
    const type=result.type==='same_person'&&!sameName||result.type==='same_place'&&!samePlace?'related_theme':result.type;
    return {entry:other,type,question:result.question.trim(),reason:String(result.reason||'Возможная общая тема').slice(0,160)};
  }
  function mount(host,entry,demo,options={}){
    const box=make('details','connection-suggestions'),summary=make('summary','','Джон · найти связь с другой историей');
    const body=make('div','connection-body');box.append(summary,body);host.append(box);
    let entries=[],current=null,busy=false;
    const button=(label,cls,fn)=>{const el=make('button',cls,label);el.type='button';el.onclick=fn;return el;};
    function ready(message=''){
      body.replaceChildren();
      if(message)body.append(make('p','helper-text',message));
      body.append(make('p','helper-text','Для подбора Джон отправит краткий текст этой и до четырёх других записей, указанные имена, места и годы через Cloudflare в OpenAI. Фото и аудио не отправляются.'));
      body.append(button('Подобрать через API','secondary-button',request));
    }
    async function request(){
      if(busy)return;busy=true;body.replaceChildren(make('p','helper-text','Джон ищет связь…'));
      try{
        entries=demo?(options.contextEntries||[]):await getAllRecords();
        const fresh=entries.find(e=>e.id===entry.id)||entry;
        current=await suggest(fresh,entries);
        body.replaceChildren();
        if(!current){ready('Джон пока не нашёл убедительной связи.');return;}
        const c=current;
        body.append(make('p','reflection-john','Джон · '+c.question),make('p','helper-text','Возможная связь с «'+title(c.entry)+'» · '+c.reason));
        const note=make('textarea','text-area compact');note.rows=2;note.maxLength=1000;note.placeholder='Что их связывает? Можно оставить заметку';note.setAttribute('aria-label','Заметка о связи');
        const act=async dismiss=>{
          if(busy)return;busy=true;
          try{await change(entry.id,c.entry.id,c.type,note.value.trim(),demo,entries,dismiss);current=null;ready(dismiss?'Предложение скрыто.':'Связь сохранена.');}
          catch(_){body.append(make('p','helper-text','Не удалось сохранить связь.'));}
          finally{busy=false;}
        };
        body.append(note,button('Связать записи','secondary-button',()=>act(false)),button('Пока не связывать','text-button',()=>act(true)));
      }catch(_){ready('API Джона недоступен или вернул неподходящий ответ. Попробуйте позже.');}
      finally{busy=false;}
    }
    ready();
    // The prompt is only sent after the reader chooses the API action.
  }
  const original=window.mountReflection;
  if(original)window.mountReflection=(host,entry,demo=false,options={})=>{
    const result=original(host,entry,demo,options);
    mount(host,entry,demo,options);return result;
  };
  window.MemoryConnections={candidates,suggest};
})();

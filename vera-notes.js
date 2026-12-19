(() => {
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const key=(window.TatianaProfile?.prefix||'')+'vera-example-notes-v1';
  const seeds={
    m2:['Удивительно, что я до сих пор помню эту полку и то, как бабушка мне доверяла.'],
    m11:['Давно я не вспоминала тот вечер. Как же трудно было тогда прощаться с Леной.'],
    m20:['Я совсем забыла, как мы с Дашей подписывали фотографии. Хорошо, что теперь вспомнила.']
  };
  let state={comments:{},stage:0};
  try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&raw.comments&&Number.isInteger(raw.stage))state=raw;}catch(_){}
  function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch(_){}}
  function comments(id){return [...(seeds[id]||[]).map(text=>({text,author:'Вера'})),...(state.comments[id]||[])];}
  function mount(host,entry,demo){
    const section=make('section','memory-comments'),heading=make('h4','','Комментарии');
    const list=make('div','memory-comment-list'),form=make('form','memory-comment-form');form.hidden=true;
    const input=make('textarea','text-area compact');input.rows=3;input.maxLength=2000;input.required=true;input.placeholder='Что вы думаете об этой записи сейчас?';input.setAttribute('aria-label','Комментарий к воспоминанию');
    const save=make('button','secondary-button','Сохранить комментарий');save.type='submit';
    const cancel=make('button','text-button','Отмена');cancel.type='button';cancel.onclick=()=>{form.hidden=true;input.value='';toggle.hidden=false;};
    const toggle=make('button','text-button','Добавить комментарий позже');toggle.type='button';
    toggle.onclick=()=>{form.hidden=false;toggle.hidden=true;input.focus();};
    const status=make('p','helper-text');status.setAttribute('role','status');
    function paint(items){list.replaceChildren();for(const c of items){const item=make('blockquote','memory-comment');item.append(make('strong','',c.author||'Вы'),make('p','',c.text));list.append(item);}}
    async function load(){if(demo){paint(comments(entry.id));return;}try{const latest=await getRecord(entry.id);paint(latest?.comments||[]);}catch(_){status.textContent='Не удалось прочитать комментарии.';}}
    form.append(input,save,cancel);
    form.onsubmit=async ev=>{
      ev.preventDefault();const text=input.value.trim();if(!text)return;save.disabled=true;
      try{
        const comment={text,author:demo?'Вы в учебном примере':'Вы',createdAt:Date.now()};
        if(demo){(state.comments[entry.id]||=[]).push(comment);persist();}
        else{const latest=await getRecord(entry.id);if(!latest)throw Error();latest.comments=[...(latest.comments||[]),comment];latest.updatedAt=Date.now();await saveRecord(latest);}
        form.hidden=true;toggle.hidden=false;input.value='';status.textContent='Комментарий сохранён.';await load();
      }catch(_){status.textContent='Не удалось сохранить комментарий.';}finally{save.disabled=false;}
    };
    section.append(heading,list);if(!demo)section.append(toggle,form,status);host.append(section);load();
  }
  window.MemoryNotes={mount,stage:()=>state.stage,setStage:n=>{state.stage=n;persist();}};
})();

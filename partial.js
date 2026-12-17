(() => {
  const el=id=>document.getElementById(id);
  let current=null,example=null,returnTo=null,customReturn=false;
  const norm=s=>String(s||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
  async function openPartial(id=null,demoEntry=null,onReturn=null){
    const previous=views.find(v=>!$(v).classList.contains('hidden'))||'homeView';
    current=demoEntry||(id?await getRecord(id):null);example=demoEntry;
    if(id&&!current)return;
    customReturn=!!onReturn;returnTo=onReturn||(()=>{if(previous==='entryView'&&id)openEntry(id);else showView(previous);});
    const e=current||{};
    el('partialHeading').textContent=example?'Учебное воспоминание':current?'Дополнить по частям':'Воспоминание по частям';
    el('partialTitle').value=e.title||'';
    el('partialYear').value=e.year||'';
    el('partialCertainty').value=e.yearCertainty==='exact'?'exact':'approximate';
    el('partialStart').value=e.periodStart||'';el('partialEnd').value=e.periodEnd||'';
    el('partialPlace').value=e.place||'';el('partialPeople').value='';
    el('partialFragment').value='';
    el('partialComplete').checked=!!current&&!e.partial;
    el('partialPrevious').textContent=e.text||'';
    el('partialPreviousWrap').classList.toggle('hidden',!e.text);
    el('partialKnownPeople').textContent=(e.people||[]).length?'Уже указаны · '+e.people.map(p=>p.name).join(', '):'';
    el('partialDemoNotice').classList.toggle('hidden',!example);
    showView('partialView');
  }
  window.openPartial=openPartial;
  el('newPartial').onclick=()=>openPartial();
  el('libraryPartial').onclick=()=>openPartial();
  el('entryPartial').onclick=()=>openPartial(activeEntryId);
  el('partialBack').onclick=()=>returnTo?.();
  el('partialForm').onsubmit=async ev=>{
    ev.preventDefault();
    const yearText=el('partialYear').value.trim(),year=yearText?Number(yearText):null;
    if(year!==null&&(!Number.isInteger(year)||year<1500||year>2100)){toast('Укажите год от 1500 до 2100 или оставьте поле пустым.');return;}
    const title=el('partialTitle').value.trim(),start=el('partialStart').value.trim(),end=el('partialEnd').value.trim();
    const place=el('partialPlace').value.trim(),names=el('partialPeople').value.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);
    const fragment=el('partialFragment').value.trim(),complete=el('partialComplete').checked;
    const old=current||{};
    if(!current&&!title&&!year&&!start&&!end&&!place&&!names.length&&!fragment){toast('Добавьте хотя бы одну деталь.');return;}
    if(complete&&!old.text&&!fragment&&!old.audio){toast('Чтобы отметить запись полной, добавьте текст или аудио.');return;}
    const previousText=old.text||'';
    const fragments=Array.isArray(old.fragments)&&old.fragments.map(f=>f.text).join('\n')===previousText
      ?[...old.fragments]:previousText?[{text:previousText,addedAt:old.createdAt||Date.now()}]:[];
    if(fragment)fragments.push({text:fragment,addedAt:Date.now()});
    const people=[...(old.people||[])];
    for(const name of names)if(!people.some(p=>norm(p.name)===norm(name)))people.push({id:makeId(),name,relation:'',memory:''});
    const entry={...old,id:old.id||makeId(),kind:old.kind||'text',title,text:fragments.map(f=>f.text).join('\n'),
      fragments,year,yearCertainty:year?el('partialCertainty').value:'unknown',periodStart:start,periodEnd:end,
      place,people,partial:!complete,createdAt:old.createdAt||Date.now(),updatedAt:Date.now()};
    try{
      if(example){Object.assign(example,entry);returnTo?.();toast('Учебное воспоминание обновлено.');return;}
      entry.timelineOrder=old.timelineOrder??(await getAllRecords()).length;
      await saveRecord(entry);await recordCurrentTimeline(old.id?'partial_updated':'partial_added');
      await refreshHome();if(customReturn)await returnTo(entry);else await openEntry(entry.id,{startReflection:!old.id});toast('Воспоминание сохранено.');
    }catch(_){toast('Не удалось сохранить. Проверьте свободное место.');}
  };
})();

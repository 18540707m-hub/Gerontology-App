(() => {
  const test=new URLSearchParams(location.search).get('profile')==='tatiana-test';
  let resolveReady;
  const whenReady=new Promise(resolve=>resolveReady=resolve);
  const currentDb='tatiana-first-test-v1';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const legacyName='tatyana-diary-v1';
  function openExisting(){
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open(legacyName);
      r.onupgradeneeded=()=>{r.transaction.abort();};
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>resolve(null);
      r.onblocked=()=>reject(Error('blocked'));
    });
  }
  const read=(database,store,key)=>new Promise((resolve,reject)=>{
    if(!database.objectStoreNames.contains(store)){resolve(null);return;}
    const tx=database.transaction(store),s=tx.objectStore(store),r=key===undefined?s.count():s.get(key);
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
  function clearStores(database){
    return new Promise((resolve,reject)=>{
      const stores=[...database.objectStoreNames];if(!stores.length){resolve();return;}
      const tx=database.transaction(stores,'readwrite');
      stores.forEach(s=>tx.objectStore(s).clear());
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }
  function confirmClear(database,legacy){
    return new Promise(resolve=>{
      const d=make('dialog','guide-dialog profile-confirm');
      d.append(make('h2','',legacy?'Прежний архив Татьяны':'Начать тест заново'),
        make('p','',legacy?'На этом устройстве найден прежний архив Татьяны. Очистить его записи, фото, древо и настройки? Это действие нельзя отменить.':'Все записи тестового архива на этом устройстве будут удалены. Это действие нельзя отменить.'));
      const status=make('p','helper-text');status.setAttribute('role','status');
      const actions=make('div','guide-actions'),yes=make('button','primary-button','Очистить архив'),no=make('button','text-button','Оставить');
      yes.type=no.type='button';actions.append(yes,no);d.append(status,actions);document.body.append(d);
      const finish=ok=>{d.close();d.remove();resolve(ok);};
      no.onclick=()=>finish(false);d.oncancel=e=>{e.preventDefault();finish(false);};
      yes.onclick=async()=>{
        yes.disabled=no.disabled=true;
        try{
          await clearStores(database);
          if(legacy)for(const key of ['family-archive-interactive-introduction-v4','vera-example-notes-v1'])localStorage.removeItem(key);
          else for(const key of ['tatiana-test-family-archive-interactive-introduction-v4','tatiana-test-vera-example-notes-v1'])localStorage.removeItem(key);
          finish(true);
        }catch(_){status.textContent='Не удалось очистить архив. Закройте другие вкладки приложения и попробуйте снова.';yes.disabled=no.disabled=false;}
      };
      d.showModal();
    });
  }
  async function prepare(){
    if(!test){resolveReady();return;}
    let legacy;
    try{
      legacy=await openExisting();
      if(legacy){
        const name=await read(legacy,'settings','displayName');
        const belongs=!name?.value||/^татьяна(?:\s|$)/i.test(String(name.value).trim());
        const counts=await Promise.all(['entries','timelineRevisions','drafts','settings'].map(s=>read(legacy,s)));
        if(belongs&&counts.some(n=>n>0))await confirmClear(legacy,true);
      }
    }catch(_){/* A clean test archive remains available even if legacy storage is inaccessible. */}
    finally{legacy?.close();resolveReady();}
  }
  async function resetCurrent(){
    if(!test||typeof db==='undefined'||!db)return;
    if(await confirmClear(db,false))location.reload();
  }
  window.TatianaProfile={test,dbName:test?currentDb:legacyName,prefix:test?'tatiana-test-':'',whenReady,prepare,resetCurrent};
  if(!test)resolveReady();
  document.addEventListener('DOMContentLoaded',()=>{
    const b=document.getElementById('resetTestArchive');
    if(b){b.hidden=!test;b.onclick=resetCurrent;}
  });
})();

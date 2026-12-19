(() => {
  const test=['test','tatiana-test'].includes(new URLSearchParams(location.search).get('profile'));
  // Keep existing storage identifiers so previously saved archives remain accessible.
  const mainDb='tatyana-diary-v1', testDb='tatiana-first-test-v1';
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const whenReady=Promise.resolve();
  async function resetCurrent(){
    if(!test||typeof db==='undefined'||!db)return;
    const dialog=make('dialog','guide-dialog profile-confirm');
    dialog.append(make('h2','','Начать тест заново'),make('p','','Все записи тестового архива на этом устройстве будут удалены. Это действие нельзя отменить.'));
    const actions=make('div','guide-actions'),yes=make('button','primary-button','Очистить архив'),no=make('button','text-button','Оставить'),status=make('p','helper-text');
    yes.type=no.type='button';actions.append(yes,no);dialog.append(status,actions);document.body.append(dialog);
    const close=()=>{dialog.close();dialog.remove();};no.onclick=close;dialog.oncancel=e=>{e.preventDefault();close();};
    yes.onclick=()=>{
      yes.disabled=no.disabled=true;
      const stores=[...db.objectStoreNames],tx=db.transaction(stores,'readwrite');
      stores.forEach(s=>tx.objectStore(s).clear());
      tx.oncomplete=()=>{for(const key of ['tatiana-test-family-archive-interactive-introduction-v4','tatiana-test-vera-example-notes-v1','tatiana-test-family-archive-reading-guide-v1'])localStorage.removeItem(key);location.reload();};
      tx.onerror=tx.onabort=()=>{status.textContent='Не удалось очистить архив.';yes.disabled=no.disabled=false;};
    };
    dialog.showModal();
  }
  window.ArchiveProfile={test,dbName:test?testDb:mainDb,prefix:test?'tatiana-test-':'',whenReady,resetCurrent};
  document.addEventListener('DOMContentLoaded',()=>{
    const button=document.getElementById('resetTestArchive');
    if(button){button.hidden=!test;button.onclick=resetCurrent;}
  });
})();

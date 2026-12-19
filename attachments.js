// Local attachments. Files are kept as Blobs in the archive database.
(() => {
  const urls=new WeakMap();
  const imageExt=/\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i;
  const videoExt=/\.(mp4|webm|mov|m4v|3gp|ogv|avi)$/i;
  function kind(file){
    if(file.type?.startsWith('image/'))return 'image';
    if(file.type?.startsWith('video/'))return 'video';
    if(imageExt.test(file.name||''))return 'image';
    if(videoExt.test(file.name||''))return 'video';
    return null;
  }
  function blob(item){const b=item instanceof Blob?item:item?.blob||item?.data;return b instanceof Blob?b:null;}
  function append(files,images,videos){
    let count=0;
    for(const file of files){
      const type=kind(file);if(!type||!file.size)continue;
      (type==='image'?images:videos).push({name:file.name||(type==='image'?'Фото':'Видео'),type:file.type,blob:file});count++;
    }
    return count;
  }
  function clear(host){
    for(const url of urls.get(host)||[])URL.revokeObjectURL(url);
    urls.delete(host);host.replaceChildren();
  }
  function render(host,images=[],videos=[],remove){
    clear(host);const created=[];urls.set(host,created);
    function add(item,type,index){
      const data=blob(item);if(!data)return;
      const url=URL.createObjectURL(data);created.push(url);
      const figure=document.createElement('figure');figure.className='attachment-item';
      const media=document.createElement(type==='video'?'video':'img');media.src=url;
      if(type==='video'){media.controls=true;media.playsInline=true;media.preload='metadata';}
      else{media.alt=item.name||'Фотография к воспоминанию';media.loading='lazy';}
      const caption=document.createElement('figcaption');caption.textContent=item.name||(type==='video'?'Видео':'Фотография');
      media.addEventListener('error',()=>{const message=document.createElement('p');message.className='helper-text';message.textContent='Этот формат не воспроизводится в браузере. Файл сохранён в архиве.';figure.append(message);},{once:true});
      figure.append(media,caption);
      if(remove){const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent='Убрать';button.onclick=()=>remove(type,index);figure.append(button);}
      host.append(figure);
    }
    images.forEach((item,i)=>add(item,'image',i));videos.forEach((item,i)=>add(item,'video',i));
  }
  function instructions(){
    const section=document.createElement('section');section.className='media-instructions';
    const heading=document.createElement('strong');heading.textContent='Как добавить фото или видео';
    const list=document.createElement('ol');
    for(const text of [
      'Нажмите «Выбрать фото или видео». На телефоне откроется выбор файлов или галерея.',
      'Выберите нужные файлы. Для нескольких файлов отметьте их по очереди и нажмите «Готово» или «Открыть».',
      'Проверьте миниатюры ниже и сохраните воспоминание. На карте откройте эту запись. Видео можно запустить кнопкой воспроизведения.'
    ]){const li=document.createElement('li');li.textContent=text;list.append(li);}
    section.append(heading,list);return section;
  }
  async function paste(){
    if(!navigator.clipboard?.read)throw Error('Буфер обмена недоступен. Выберите файлы из галереи.');
    const items=await navigator.clipboard.read(),files=[];
    for(const item of items)for(const type of item.types){
      if(type.startsWith('image/')||type.startsWith('video/')){const data=await item.getType(type);files.push(new File([data],type.startsWith('image/')?'Фото из буфера':'Видео из буфера',{type}));break;}
    }
    if(!files.length)throw Error('В буфере нет фото или видео. Выберите файлы из галереи.');
    return files;
  }
  window.ArchiveAttachments={kind,blob,append,render,clear,instructions,paste};
})();
(() => {
  const key=(window.TatianaProfile?.prefix||'')+'family-archive-reading-guide-v1';
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function button(text,fn,cls){const b=el('button',cls||'secondary-button',text);b.type='button';b.onclick=fn;return b;}
  const dialog=el('dialog','reading-guide');dialog.setAttribute('aria-labelledby','readingGuideTitle');
  const title=el('h2','','Как устроен семейный архив');title.id='readingGuideTitle';
  const close=()=>{dialog.close();try{localStorage.setItem(key,'seen');}catch(_){}};
  const header=el('header','reading-guide-header');header.append(title,button('Закрыть',close,'text-button'));
  const intro=el('p','body-copy','Читайте в своём темпе. Ниже показана вымышленная история Веры и то, как записи выглядят в архиве.');
  const story=el('section','reading-guide-section');story.append(el('h3','','1. История Веры'));
  story.append(el('p','','Вера помнила, как бабушка читала ей книги. Сначала она записала «Книжная полка», а позже вспомнила зимний день у окна.'));
  const timeline=el('div','guide-timeline');
  for(const [year,name,detail] of [
    ['1971','Книжная полка','Бабушка разрешила выбрать книгу с нижней полки.'],
    ['1975','Зимнее чтение','Бабушка читала у окна и разрешила Вере оставить книгу.'],
    ['1988','Семейный вечер','Семья собралась на чай у бабушки.']
  ]){const item=el('article','guide-story');item.append(el('small','',year),el('strong','',name),el('p','',detail));timeline.append(item);}
  story.append(timeline);
  const example=el('figure','guide-example');const illustration=el('img');illustration.src='guide-books.svg';illustration.alt='Книги на полке рядом с окном';example.append(illustration,el('figcaption','','Учебная иллюстрация · Книжная полка, 1971'));story.append(example);
  const growth=el('section','reading-guide-section');growth.append(el('h3','','2. Как дополняется запись'));
  growth.append(el('p','','Запись может начаться с одной детали. Вера сначала помнила только время, затем добавила место и бабушку.'));
  const stages=el('div','guide-stages');
  for(const [label,detail] of [['Сначала','Зимой 1975 года случилось что-то важное.'],['Позже','Я была у бабушки. Помню её руки и книгу.'],['В итоге','Мы сидели у окна. Бабушка читала мне вслух.']]){
    const card=el('article','guide-story');card.append(el('small','',label),el('p','',detail));stages.append(card);
  }growth.append(stages);
  const links=el('section','reading-guide-section');links.append(el('h3','','3. Как видны связи'));
  links.append(el('p','','«Книжная полка» и «Зимнее чтение» связаны бабушкой и книгами. На карте откройте запись, затем нажмите «Связанные воспоминания».'));
  const diagram=el('div','guide-links');diagram.append(el('span','','Книжная полка'),el('b','','↔'),el('span','','Зимнее чтение'),el('b','','↔'),el('span','','Семейный вечер'));links.append(diagram);
  const media=el('section','reading-guide-section');media.append(el('h3','','4. Фото и видео на карте'),window.ArchiveAttachments.instructions());
  media.append(el('p','','Фото появится на карточке записи. Видео отмечено в записи и открывается для просмотра. В учебной истории изображения служат иллюстрациями.'));
  const footer=el('div','guide-actions');
  footer.append(button('Открыть карту Веры',()=>{close();document.getElementById('openDemoMap').click();}),button('Готово',close,'primary-button'));
  dialog.append(header,intro,story,growth,links,media,footer);document.body.append(dialog);
  function open(){if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}}
  dialog.addEventListener('cancel',()=>{try{localStorage.setItem(key,'seen');}catch(_){}});
  document.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('startTour').onclick=open;
    let seen=false;try{seen=localStorage.getItem(key)==='seen';}catch(_){}
    if(!seen)(window.TatianaProfile?.whenReady||Promise.resolve()).then(open);
  });
})();
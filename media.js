// Photos remain in the archive's IndexedDB. Only the fictional example uses remote images.
const urls=new WeakMap();
export function photoSource(entry){
  if(entry?.demoPhoto)return entry.demoPhoto.src;
  const im=entry?.images?.[0],blob=im?.blob||im?.data;
  if(!(blob instanceof Blob))return null;
  if(!urls.has(blob))urls.set(blob,URL.createObjectURL(blob));
  return urls.get(blob);
}
export function photoElement(entry,cls=''){
  const src=photoSource(entry);if(!src)return null;
  const img=document.createElement('img');img.className=cls;img.alt='';img.loading='lazy';img.decoding='async';img.src=src;
  img.addEventListener('error',()=>{img.remove();},{once:true});return img;
}
export function photoCredit(entry){
  const credit=entry?.demoPhoto;if(!credit)return null;
  const p=document.createElement('p');p.className='photo-credit';
  p.append('Иллюстрация к вымышленной истории · ');
  const source=document.createElement('a');source.href=credit.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent=credit.author;
  const license=document.createElement('a');license.href=credit.license;license.target='_blank';license.rel='noopener noreferrer';license.textContent=credit.licenseLabel;
  p.append(source,' · ',license);
  if(credit.licenseLabel==='CC BY 4.0'){
    const mos=document.createElement('a');mos.href='https://www.mos.ru/';mos.target='_blank';mos.rel='noopener noreferrer';mos.textContent='Mos.ru';p.append(' · ',mos);
  }
  p.append(' · кадрирование в превью');return p;
}

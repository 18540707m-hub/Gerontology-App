import {photoElement} from './media.js?v=25';
// The cards and the spatial view use the same time coordinates.
export function drawTimeline(host,model,edges,selected,onSelect){
  host.replaceChildren();
  if(!model.ordered.length){const p=document.createElement('p');p.className='helper-text';p.textContent='Пока нет воспоминаний.';host.append(p);return;}
  const card=156,pad=88,ratio=25,left=x=>pad+(x-model.minX)*ratio-card/2;
  const lanes=[],cards=[];
  for(const item of model.ordered.map(n=>model.items.get(n.id))){
    const x=left(item.x);let lane=lanes.findIndex(end=>end+10<=x);
    if(lane<0)lane=lanes.length;
    lanes[lane]=x+card;cards.push({item,x,y:40+lane*132});
  }
  const width=Math.max(320,pad+(model.maxX-model.minX)*ratio+card/2+18,...cards.map(c=>c.x+card+18));
  const inner=document.createElement('div');inner.className='memory-time-inner';
  inner.style.width=width+'px';inner.style.height=(44+lanes.length*132)+'px';
  const axis=document.createElement('div');axis.className='memory-time-axis';inner.append(axis);
  const tick=(x,label)=>{const t=document.createElement('span');t.className='memory-time-tick';t.style.left=(left(x)+card/2)+'px';t.textContent=label;inner.append(t);};
  for(const t of model.ticks)tick(t.x,t.year);
  if(model.undatedX!==null)tick(model.undatedX,'Без даты');
  for(const {item:n,x,y} of cards){
    const b=document.createElement('button');b.type='button';b.className='memory-time-card';b.dataset.id=n.id;
    b.style.left=x+'px';b.style.top=y+'px';
    const photo=photoElement(n.node.entry,'time-photo');if(photo)b.append(photo);
    const date=document.createElement('small');date.textContent=n.year===null?'Без даты':(n.node.entry?.yearCertainty==='approximate'?'≈ ':'')+n.year;
    const title=document.createElement('span');title.textContent=(n.node.entry?.partial?'◌ ':'')+n.node.label;
    b.append(date,title);b.onclick=()=>onSelect(n.id);inner.append(b);
  }
  host.append(inner);highlightTimeline(host,selected,false);
}
export function highlightTimeline(host,id,scroll=true){
  for(const b of host.querySelectorAll('.memory-time-card')){
    const on=b.dataset.id===id;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));
    if(on&&scroll){
      const left=b.offsetLeft,right=left+b.offsetWidth,top=b.offsetTop,bottom=top+b.offsetHeight;
      if(left<host.scrollLeft||right>host.scrollLeft+host.clientWidth)host.scrollLeft=Math.max(0,left-12);
      if(top<host.scrollTop||bottom>host.scrollTop+host.clientHeight)host.scrollTop=Math.max(0,top-8);
    }
  }
}

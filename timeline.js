// A 2D projection of the very same coordinates used by the 3D map.
export function drawTimeline(host,model,edges,selected,onSelect){
  host.replaceChildren();
  if(!model.ordered.length){const p=document.createElement('p');p.className='helper-text';p.textContent='Пока нет воспоминаний для шкалы.';host.append(p);return;}
  const card=136,pad=80,ratio=25;
  const left=x=>pad+(x-model.minX)*ratio-card/2;
  const lanes=[],cards=new Map();
  for(const item of model.ordered.map(n=>model.items.get(n.id))){
    const x=left(item.x);
    let lane=lanes.findIndex(end=>end+8<=x);
    if(lane<0)lane=lanes.length;
    lanes[lane]=x+card;cards.set(item.id,{x,y:42+lane*54,item});
  }
  const width=Math.max(320,...[...cards.values()].map(c=>c.x+card+18));
  const height=48+lanes.length*54;
  const inner=document.createElement('div');inner.className='memory-time-inner';
  inner.style.width=width+'px';inner.style.height=height+'px';
  const axis=document.createElement('div');axis.className='memory-time-axis';inner.append(axis);
  for(const t of model.ticks){
    const tick=document.createElement('span');tick.className='memory-time-tick';
    tick.style.left=(left(t.x)+card/2)+'px';tick.textContent=t.year;inner.append(tick);
  }
  if(model.undatedX!==null){
    const tick=document.createElement('span');tick.className='memory-time-tick';
    tick.style.left=(left(model.undatedX)+card/2)+'px';tick.textContent='Без даты';inner.append(tick);
  }
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','memory-time-links');svg.setAttribute('width',width);svg.setAttribute('height',height);svg.setAttribute('aria-hidden','true');
  for(const edge of edges){
    const a=cards.get(edge.a),b=cards.get(edge.b);if(!a||!b)continue;
    const x1=a.x+card/2,x2=b.x+card/2,y1=a.y+23,y2=b.y+23;
    const path=document.createElementNS(ns,'path');
    const bend=Math.max(12,Math.min(y1,y2)-Math.min(25,Math.abs(x2-x1)/5));
    path.setAttribute('d','M '+x1+' '+y1+' Q '+((x1+x2)/2)+' '+bend+' '+x2+' '+y2);
    path.dataset.a=edge.a;path.dataset.b=edge.b;svg.append(path);
  }
  inner.append(svg);
  for(const [id,{x,y,item}] of cards){
    const n=item.node,b=document.createElement('button');b.type='button';b.className='memory-time-card';b.dataset.id=id;
    b.style.left=x+'px';b.style.top=y+'px';
    const date=document.createElement('small');date.textContent=item.year===null?'Без даты':(n.entry?.yearCertainty==='approximate'?'≈ ':'')+item.year;
    const title=document.createElement('span');title.textContent=(n.entry?.partial?'◌ ':'')+n.label;
    b.append(date,title);b.title=[n.label,n.entry?.periodStart,n.entry?.periodEnd].filter(Boolean).join(' · ');
    b.onclick=()=>onSelect(id);inner.append(b);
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
  for(const p of host.querySelectorAll('.memory-time-links path'))p.classList.toggle('selected',p.dataset.a===id||p.dataset.b===id);
}

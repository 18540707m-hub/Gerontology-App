export function timelineLayout(nodes){
  const dated=nodes.filter(n=>Number.isInteger(Number(n.year))&&Number(n.year)>=1500&&Number(n.year)<=2100)
    .sort((a,b)=>Number(a.year)-Number(b.year));
  const unknown=nodes.filter(n=>!dated.includes(n));
  const first=dated.length?Number(dated[0].year):null,last=dated.length?Number(dated.at(-1).year):null;
  const scale=18,card=136,gap=10,pad=22,lanes=[],items=[];
  function place(n,x){
    let lane=lanes.findIndex(end=>end+gap<=x);
    if(lane<0)lane=lanes.length;
    lanes[lane]=x+card;items.push({node:n,x,lane});
  }
  for(const n of dated)place(n,pad+(Number(n.year)-first)*scale);
  const unknownStart=dated.length?pad+(last-first)*scale+card+gap:pad;
  unknown.forEach((n,i)=>place(n,unknownStart+i*(card+gap)));
  const ticks=[];
  if(first!==null){
    const step=last-first>150?25:last-first>65?10:last-first>25?5:2;
    for(let y=Math.ceil(first/step)*step;y<=last;y+=step)ticks.push({year:y,x:pad+(y-first)*scale});
  }
  return {items,ticks,width:Math.max(320,...items.map(i=>i.x+card+pad)),height:Math.max(72,42+lanes.length*54),unknownStart:unknown.length?unknownStart:null};
}
export function drawTimeline(host,nodes,selected,onSelect){
  const layout=timelineLayout(nodes);
  host.replaceChildren();
  const inner=document.createElement('div');inner.className='memory-time-inner';
  inner.style.width=layout.width+'px';inner.style.height=layout.height+'px';
  const axis=document.createElement('div');axis.className='memory-time-axis';inner.append(axis);
  for(const t of layout.ticks){
    const tick=document.createElement('span');tick.className='memory-time-tick';tick.style.left=t.x+'px';tick.textContent=t.year;inner.append(tick);
  }
  if(layout.unknownStart!==null){
    const label=document.createElement('span');label.className='memory-time-tick';label.style.left=layout.unknownStart+'px';label.textContent='Без даты';inner.append(label);
  }
  for(const {node:n,x,lane} of layout.items){
    const b=document.createElement('button');b.type='button';b.className='memory-time-card';b.dataset.id=n.id;
    b.style.left=x+'px';b.style.top=(38+lane*54)+'px';
    const date=document.createElement('small');date.textContent=n.year?(n.entry?.yearCertainty==='approximate'?'≈ ':'')+n.year:'Без даты';
    const title=document.createElement('span');title.textContent=(n.entry?.partial?'◌ ':'')+n.label;
    b.append(date,title);b.title=[n.label,n.entry?.periodStart,n.entry?.periodEnd].filter(Boolean).join(' · ');
    b.onclick=()=>onSelect(n.id);inner.append(b);
  }
  if(!nodes.length){const p=document.createElement('p');p.className='helper-text';p.textContent='Пока нет воспоминаний для шкалы.';host.append(p);return;}
  host.append(inner);highlightTimeline(host,selected,false);
}
export function highlightTimeline(host,id,scroll=true){
  for(const b of host.querySelectorAll('.memory-time-card')){
    const on=b.dataset.id===id;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));
    if(on&&scroll){
      const left=b.offsetLeft,right=left+b.offsetWidth;
      if(left<host.scrollLeft||right>host.scrollLeft+host.clientWidth)host.scrollLeft=Math.max(0,left-12);
    }
  }
}

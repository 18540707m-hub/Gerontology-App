// Shared coordinates for the 3D network and its 2D projection.
export function buildTemporalModel(graph,relation='same_person',range=null){
  const yearOf=n=>{const y=Number(n.year);return Number.isInteger(y)&&y>=1500&&y<=2100?y:null;};
  const ordered=[...graph.nodes].sort((a,b)=>(yearOf(a)??Infinity)-(yearOf(b)??Infinity)||
    (a.entry?.timelineOrder??0)-(b.entry?.timelineOrder??0)||String(a.id).localeCompare(String(b.id)));
  const years=ordered.map(yearOf).filter(y=>y!==null);
  const first=range?range.start:years.length?Math.min(...years):null,last=range?range.end:years.length?Math.max(...years):null;
  const unit=range?3.5:first===null?1:Math.min(1.15,48/Math.max(1,last-first));
  const mid=first===null?0:(first+last)/2;
  const xForYear=y=>(y-mid)*unit;
  const undatedX=last===null?0:xForYear(last)+3.5;
  const normalize=s=>String(s||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
  const keys=n=>relation==='same_place'?[normalize(n.entry?.place)].filter(Boolean):
    relation==='same_person'?(n.entry?.people||[]).map(p=>normalize(p.name)).filter(Boolean):[];
  const frequency=new Map();
  for(const n of ordered)for(const key of new Set(keys(n)))frequency.set(key,(frequency.get(key)||0)+1);
  const primary=n=>keys(n).sort((a,b)=>(frequency.get(b)||0)-(frequency.get(a)||0)||a.localeCompare(b,'ru'))[0]||'';
  const keyOrder=[...frequency.keys()].sort((a,b)=>(frequency.get(b)||0)-(frequency.get(a)||0)||a.localeCompare(b,'ru'));
  if(ordered.some(n=>!primary(n)))keyOrder.push('');
  const groups=new Map(keyOrder.map((key,i)=>[key,i]));
  const positions=new Map(),items=new Map(),placed=[];
  for(const n of ordered){
    const year=yearOf(n),x=year===null?undatedX:xForYear(year);
    const group=groups.get(primary(n))||0,lanes=Math.min(7,Math.max(1,groups.size));
    const z=((group%lanes)-(lanes-1)/2)*2.15;
    let level=0;
    while(placed.some(p=>Math.abs(p.x-x)<.85&&Math.abs(p.z-z)<1&&p.level===level))level++;
    const item={id:n.id,node:n,year,x,z,level};
    placed.push(item);items.set(n.id,item);
    positions.set(n.id,[x,-.65+level*.8,z]);
  }
  const ticks=[];
  if(first!==null){
    const minStep=65/(25*unit);
    const step=[1,2,5,10,20,25,50,100,200].find(v=>v>=minStep)||200;
    for(let y=Math.ceil(first/step)*step;y<=last;y+=step)ticks.push({year:y,x:xForYear(y)});
  }
  const xs=[...items.values()].map(i=>i.x),zs=[...items.values()].map(i=>i.z);
  const minX=range?xForYear(first):xs.length?Math.min(...xs):0,maxX=range?xForYear(last):xs.length?Math.max(...xs):0;
  const axisZ=(zs.length?Math.max(...zs):0)+2.2;
  return {ordered,items,positions,ticks,first,last,unit,axisZ,minX,maxX,
    undatedX:ordered.some(n=>yearOf(n)===null)?undatedX:null};
}

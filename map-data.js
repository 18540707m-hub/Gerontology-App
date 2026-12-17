export const relationNames = {same_person:'О том же человеке',same_place:'О том же месте'};
const norm = s => String(s||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
export const demoPeople = [
  {id:'p1',name:'Анна Лебедева',years:'1918–1994',story:'Работала библиотекарем.',parents:[],partners:['p2']},
  {id:'p2',name:'Павел Лебедев',years:'1916–1987',story:'Был инженером.',parents:[],partners:['p1']},
  {id:'p3',name:'Ирина Лебедева',years:'1942–2018',story:'Преподавала музыку.',parents:['p1','p2'],partners:['p4']},
  {id:'p4',name:'Николай Волков',years:'1940–2010',story:'Работал на железной дороге.',parents:[],partners:['p3']},
  {id:'p5',name:'Вера Волкова',years:'1965–',story:'Рассказчица учебных воспоминаний.',parents:['p3','p4'],partners:['p6']},
  {id:'p6',name:'Михаил Орлов',years:'1963–',story:'Преподавал физику.',parents:[],partners:['p5']},
  {id:'p7',name:'Дарья Орлова',years:'1990–',story:'Дочь Веры и Михаила.',parents:['p5','p6'],partners:[]}
];
const rows = [
  [1970,'Первый снег','Впервые увидела снег из окна бабушкиной кухни.','Дом бабушки',['Анна Лебедева']],
  [1971,'Книжная полка','Бабушка разрешила выбрать книгу с нижней полки.','Дом бабушки',['Анна Лебедева']],
  [1972,'Первый урок музыки','Мама показала мне, как найти до на клавишах.','Музыкальная школа',['Ирина Лебедева']],
  [1973,'Поезд с папой','Папа объяснял мне сигналы на станции.','Вокзал',['Николай Волков']],
  [1974,'Школьный двор','Мы с подругой рисовали мелом на асфальте.','Школьный двор',['Лена Соколова']],
  [1975,'Письмо дедушки','Дед прислал открытку с чертежом моста.','Дом бабушки',['Павел Лебедев']],
  [1976,'Концерт','Мама слушала из первого ряда, пока я играла.','Музыкальная школа',['Ирина Лебедева']],
  [1977,'Летняя прогулка','Лена научила меня различать полевые цветы.','Парк',['Лена Соколова']],
  [1978,'Праздничный пирог','Бабушка учила меня замешивать тесто.','Дом бабушки',['Анна Лебедева']],
  [1980,'Поездка в лагерь','Папа проводил меня до вагона.','Вокзал',['Николай Волков']],
  [1982,'Выпускной','Мы с Леной долго не расходились со двора.','Школьный двор',['Лена Соколова']],
  [1983,'Первая лекция','Михаил помог мне найти аудиторию.','Университет',['Михаил Орлов']],
  [1984,'Разговор о музыке','Мама привезла мне ноты в общежитие.','Университет',['Ирина Лебедева']],
  [1985,'Встреча в парке','Мы с Михаилом впервые гуляли вдвоём.','Парк',['Михаил Орлов']],
  [1986,'Дедушкина мастерская','Дед показал мне старую линейку для черчения.','Мастерская',['Павел Лебедев']],
  [1988,'Семейный вечер','Мы с мамой и Михаилом пили чай у бабушки.','Дом бабушки',['Ирина Лебедева','Михаил Орлов','Анна Лебедева']],
  [1990,'Рождение дочери','Михаил встречал нас у роддома.','Роддом',['Михаил Орлов','Дарья Орлова']],
  [1994,'Первый рисунок Даши','Даша нарисовала бабушкин дом цветными мелками.','Дом бабушки',['Дарья Орлова','Анна Лебедева']],
  [2001,'Прогулка с дочерью','Даша нашла в парке наш старый цветочный маршрут.','Парк',['Дарья Орлова','Лена Соколова']],
  [2010,'Семейный альбом','Мы с Дашей подписали фотографии для семейного альбома.','Дом Веры',['Дарья Орлова','Ирина Лебедева']]
];
export const demoMemories = rows.map(([year,title,text,place,names],i)=>({id:'m'+(i+1),year,title,text,place,people:names.map(name=>({name})),relations:[]}));

export function memoryGraph(entries,type){
  const nodes=entries.map(e=>({id:e.id,label:e.title||String(e.text||'Воспоминание').slice(0,45),year:e.year,detail:e.text||'',entry:e}));
  const ids=new Set(nodes.map(n=>n.id)), edges=new Map();
  const add=(a,b,explicit,reason)=>{if(a===b||!ids.has(a)||!ids.has(b))return;const key=[a,b].sort().join('|');const old=edges.get(key);edges.set(key,{a,b,explicit:explicit||old?.explicit||false,reason:reason||old?.reason||''});};
  const keys=entries.map(e=>type==='same_person'?(e.people||[]).map(p=>norm(p.name)).filter(Boolean):[norm(e.place)].filter(Boolean));
  const previous=new Map();
  const ordered=entries.map((e,i)=>({e,keys:keys[i]})).sort((a,b)=>(Number(a.e.year)||0)-(Number(b.e.year)||0));
  for(const {e,keys:shared} of ordered){
    for(const r of e.relations||[])if(r.type===type)add(e.id,r.to,true,'Указанная связь');
    for(const key of new Set(shared)){if(previous.has(key))add(previous.get(key),e.id,false,key);previous.set(key,e.id);}
  }
  return {nodes,edges:[...edges.values()]};
}
export function familyGraph(people){
  const byId=new Map(people.map(p=>[p.id,p])),memo=new Map();
  function depth(id,seen=new Set()){
    if(memo.has(id))return memo.get(id);if(seen.has(id))return 0;
    const next=new Set(seen);next.add(id);
    const parents=(byId.get(id)?.parents||[]).filter(p=>byId.has(p));
    const d=parents.length?1+Math.max(...parents.map(p=>depth(p,next))):0;memo.set(id,d);return d;
  }
  const nodes=people.map(p=>({id:p.id,label:p.name,year:p.years,detail:p.story||'',level:depth(p.id),person:p}));
  const nodeById=new Map(nodes.map(n=>[n.id,n]));
  for(const p of people)if(!(p.parents||[]).some(id=>byId.has(id))){
    const partnerLevels=people.filter(o=>(p.partners||[]).includes(o.id)||(o.partners||[]).includes(p.id))
      .map(o=>nodeById.get(o.id).level);
    if(partnerLevels.length)nodeById.get(p.id).level=Math.max(0,...partnerLevels);
  }
  const edges=[],pairs=new Set();
  for(const p of people){
    for(const id of p.parents||[])if(byId.has(id))edges.push({a:id,b:p.id,reason:'Родитель и ребёнок',kind:'parent'});
    for(const id of p.partners||[])if(byId.has(id)){const key=[p.id,id].sort().join('|');if(!pairs.has(key)){pairs.add(key);edges.push({a:p.id,b:id,reason:'Партнёры',kind:'partner'});}}
  }
  return {nodes,edges};
}
export function graphPositions(graph,family=false){
  const pos=new Map(),groups=[];
  if(family){
    for(const n of graph.nodes){if(!groups[n.level])groups[n.level]=[];groups[n.level].push(n);}
    groups.forEach((g,l)=>g.forEach((n,i)=>pos.set(n.id,[(i-(g.length-1)/2)*3,(groups.length-1)*1.7-l*3.4,0])));
  }else{
    const parent=new Map(graph.nodes.map(n=>[n.id,n.id]));
    const find=id=>{while(parent.get(id)!==id)id=parent.get(id);return id;};
    for(const e of graph.edges)parent.set(find(e.a),find(e.b));
    const clusters=new Map();for(const n of graph.nodes){const key=find(n.id);if(!clusters.has(key))clusters.set(key,[]);clusters.get(key).push(n);}
    const list=[...clusters.values()],radius=list.length>1?Math.max(4,list.length*1.25):0;
    list.forEach((g,k)=>{const a=2*Math.PI*k/list.length,cx=radius*Math.cos(a),cz=radius*Math.sin(a),r=g.length>1?Math.max(2,Math.sqrt(g.length)*1.4):0;
      g.forEach((n,i)=>{const t=2*Math.PI*i/g.length;pos.set(n.id,[cx+r*Math.cos(t),Math.sin(i*2.399)*1.15,cz+r*Math.sin(t)]);});
    });
  }
  return pos;
}

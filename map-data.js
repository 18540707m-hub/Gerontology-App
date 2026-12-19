export const relationNames = {same_person:'О том же человеке',same_place:'О том же месте',related_theme:'Общая тема'};
const norm = s => String(s||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
export const demoPeople = [
  {id:'p1',name:'Анна Лебедева',years:'1918–1994',story:'Работала библиотекарем.',parents:['p8','p9'],partners:['p2']},
  {id:'p2',name:'Павел Лебедев',years:'1916–1987',story:'Был инженером.',parents:['p14','p15'],partners:['p1']},
  {id:'p3',name:'Ирина Лебедева',years:'1942–2018',story:'Преподавала музыку.',parents:['p1','p2'],partners:['p4']},
  {id:'p4',name:'Николай Волков',years:'1940–2010',story:'Работал на железной дороге.',parents:['p16','p17'],partners:['p3']},
  {id:'p5',name:'Вера Волкова',years:'1965–',story:'Рассказчица учебных воспоминаний.',parents:['p3','p4'],partners:['p6']},
  {id:'p6',name:'Михаил Орлов',years:'1963–',story:'Преподавал физику.',parents:['p18','p19'],partners:['p5']},
  {id:'p7',name:'Дарья Орлова',years:'1990–',story:'Дочь Веры и Михаила.',parents:['p5','p6'],partners:[]},
  {id:'p8',name:'Мария Белова',years:'1875–1952',parents:['p10','p11'],partners:['p9']},
  {id:'p9',name:'Иван Белов',years:'1872–1941',parents:[],partners:['p8']},
  {id:'p10',name:'Алексей Крылов',years:'1848–1920',parents:['p12','p13'],partners:['p11']},
  {id:'p11',name:'Вера Крылова',years:'1851–1926',parents:[],partners:['p10']},
  {id:'p12',name:'Сергей Крылов',years:'1818–1891',parents:[],partners:['p13']},
  {id:'p13',name:'Елена Крылова',years:'1823–1901',parents:[],partners:['p12']},
  {id:'p14',name:'Пётр Лебедев',years:'1888–1957',parents:[],partners:['p15']},
  {id:'p15',name:'Ольга Лебедева',years:'1891–1960',parents:[],partners:['p14']},
  {id:'p16',name:'Степан Волков',years:'1910–1976',parents:[],partners:['p17']},
  {id:'p17',name:'Нина Волкова',years:'1914–1981',parents:[],partners:['p16']},
  {id:'p18',name:'Фёдор Орлов',years:'1936–2004',parents:[],partners:['p19']},
  {id:'p19',name:'Лидия Орлова',years:'1939–2011',parents:[],partners:['p18']}
];
const rows = [
  [1970,'Первый снег','Впервые увидела снег из окна бабушкиной кухни.','Дом бабушки',['Анна Лебедева']],
  [1971,'Книжная полка','Бабушка разрешила выбрать книгу с нижней полки.','Дом бабушки',['Анна Лебедева']],
  [1972,'Первый урок музыки','Мама показала мне, как найти до на клавишах.','Музыкальная школа',['Ирина Лебедева']],
  [1973,'Поезд с папой','Папа объяснял мне сигналы на станции.','Вокзал',['Николай Волков']],
  [1974,'Школьный двор','Мы с подругой рисовали мелом на асфальте.','Школьный двор',['Лена Соколова']],
  [1975,'Зимнее чтение','Мы с бабушкой сидели у окна. Она читала мне вслух, а потом разрешила оставить книгу у себя.','Дом бабушки',['Анна Лебедева']],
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
export const demoMemories = rows.map(([year,title,text,place,names],i)=>({id:'m'+(i+1),year,title,text,place,people:names.map(name=>({name})),relations:[],
  ...(i===5?{yearCertainty:'approximate',relations:[{to:'m2',type:'same_person'},{to:'m16',type:'same_person'}]}:{})}));

for(const id of ['m2','m16'])demoMemories.find(e=>e.id===id).relations.push({to:'m6',type:'same_person'});

export function memoryGraph(entries,type){
  const nodes=entries.map(e=>({id:e.id,label:e.title||String(e.text||(e.partial?'Частичное воспоминание':'Воспоминание')).slice(0,45),year:e.year,detail:e.text||'',entry:e}));
  const ids=new Set(nodes.map(n=>n.id)), edges=new Map();
  const add=(a,b,explicit,reason)=>{if(a===b||!ids.has(a)||!ids.has(b))return;const key=[a,b].sort().join('|');const old=edges.get(key);edges.set(key,{a,b,explicit:explicit||old?.explicit||false,reason:reason||old?.reason||''});};
  const keys=entries.map(e=>type==='same_person'?(e.people||[]).map(p=>norm(p.name)).filter(Boolean):type==='same_place'?[norm(e.place)].filter(Boolean):[]);
  const previous=new Map();
  const ordered=entries.map((e,i)=>({e,keys:keys[i]})).sort((a,b)=>(Number(a.e.year)||0)-(Number(b.e.year)||0));
  for(const {e,keys:shared} of ordered){
    for(const r of e.relations||[])if(r.type===type)add(e.id,r.to,true,'Указанная связь');
    for(const key of new Set(shared)){if(previous.has(key))add(previous.get(key),e.id,false,key);previous.set(key,e.id);}
  }
  return {nodes,edges:[...edges.values()]};
}
export function familyGraph(people){
  const byId=new Map(people.map(p=>[p.id,p]));
  const edges=[],pairs=new Set();
  for(const p of people){
    for(const id of p.parents||[])if(byId.has(id))edges.push({a:id,b:p.id,reason:'Родитель и ребёнок',kind:'parent'});
    for(const id of p.partners||[])if(byId.has(id)){const key=[p.id,id].sort().join('|');if(!pairs.has(key)){pairs.add(key);edges.push({a:p.id,b:id,reason:'Партнёры',kind:'partner'});}}
  }
  // Follow parent and partner links in both directions to align generations.
  const neighbors=new Map(people.map(p=>[p.id,[]])),levels=new Map();
  for(const e of edges){
    const step=e.kind==='parent'?1:0;
    neighbors.get(e.a).push([e.b,step]);neighbors.get(e.b).push([e.a,-step]);
  }
  for(const p of people){
    if(levels.has(p.id))continue;
    const queue=[p.id],component=[];levels.set(p.id,0);
    for(let i=0;i<queue.length;i++){
      const id=queue[i];component.push(id);
      for(const [other,step] of neighbors.get(id))if(!levels.has(other)){
        levels.set(other,levels.get(id)+step);queue.push(other);
      }
    }
    const min=Math.min(...component.map(id=>levels.get(id)));
    for(const id of component)levels.set(id,levels.get(id)-min);
  }
  const nodes=people.map(p=>({id:p.id,label:p.name,year:p.years,detail:p.story||'',level:levels.get(p.id),person:p}));
  return {nodes,edges};
}
export function graphPositions(graph,family=false){
  const pos=new Map(),groups=[];
  if(family){
    for(const n of graph.nodes){if(!groups[n.level])groups[n.level]=[];groups[n.level].push(n);}
    for(let l=groups.length-1;l>=0;l--){
      const g=groups[l]||[];
      const score=n=>{
        const children=graph.edges.filter(e=>e.kind==='parent'&&e.a===n.id).map(e=>pos.get(e.b)?.[0]).filter(x=>x!==undefined);
        return children.length?children.reduce((a,b)=>a+b,0)/children.length:0;
      };
      g.sort((a,b)=>score(a)-score(b));
      // Keep recorded partners next to each other on the same generation.
      const ordered=[],used=new Set();
      for(const n of g){if(used.has(n.id))continue;ordered.push(n);used.add(n.id);
        const pair=graph.edges.find(e=>e.kind==='partner'&&(e.a===n.id||e.b===n.id));
        const partner=pair&&g.find(x=>x.id===(pair.a===n.id?pair.b:pair.a));
        if(partner&&!used.has(partner.id)){ordered.push(partner);used.add(partner.id);}
      }
      ordered.forEach((n,i)=>pos.set(n.id,[(i-(ordered.length-1)/2)*3,(groups.length-1-l)*3.4+.4,0]));
    }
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


// Archival illustrations for the fictional example, not photographs of its characters.
const cc4='https://creativecommons.org/licenses/by/4.0/';
const commons='https://commons.wikimedia.org/wiki/File:';
const upload='https://upload.wikimedia.org/wikipedia/commons/';
const examples=[
  ['m1','f/f6/History_of_snow_in_Moscow_06.jpg','History_of_snow_in_Moscow_06.jpg','В. В. Егоров / Главархив Москвы',cc4,'CC BY 4.0'],
  ['m5','c/ca/Kindergarden_event_in_Moscow_1970s.jpg','Kindergarden_event_in_Moscow_1970s.jpg','Л. Княжинский / Главархив Москвы',cc4,'CC BY 4.0'],
  ['m9','4/48/Moscow_families_on_1970s_02.jpg','Moscow_families_on_1970s_02.jpg','Ю. Д. Королёв / Главархив Москвы',cc4,'CC BY 4.0'],
  ['m16','e/e5/RIAN_archive_714106_The_Borshagin%27s_at_home.jpg',"RIAN_archive_714106_The_Borshagin%27s_at_home.jpg",'Игорь Виноградов / РИА Новости','https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0']
];
for(const [id,path,file,author,license,licenseLabel] of examples){
  const e=demoMemories.find(x=>x.id===id);
  e.demoPhoto={src:upload+path,source:commons+file,author,license,licenseLabel};
}
Object.assign(demoMemories.find(x=>x.id==='m5'),{title:'Первый выпускной',text:'На выпускном из детского сада мы долго не хотели расставаться.'});
Object.assign(demoMemories.find(x=>x.id==='m9'),{title:'Свадьба в семье',text:'Мы собрались всей семьёй на свадьбе. Мне запомнилось, как все радовались.'});

// A fictional biography, written to give each memory a place in Vera's life.
const lifeContexts=[
  'Вере пять лет. Она живёт с родителями в Москве и часто проводит дни у бабушки Анны, где чувствует себя как дома.',
  'Вера ещё не ходит в школу. У бабушки она учится читать по старым книгам и любит слушать семейные истории.',
  'Вера уже школьница. Мама Ирина преподаёт музыку и понемногу знакомит дочь с миром мелодий.',
  'Вера проводит много времени с отцом Николаем. Его работа на железной дороге кажется ей целым миром.',
  'Вера заканчивает детский сад. Впереди школа, и перемены одновременно радуют и немного тревожат её.',
  'Вере около десяти лет. Она помнит, как бабушка читала ей у окна и доверила оставить книгу у себя.',
  'Вера занимается музыкой уже несколько лет. Выступления помогают ей справляться с волнением и искать свой голос.',
  'В школьные годы рядом с Верой всё чаще подруга Лена. Девочки любят вместе исследовать знакомые места.',
  'Семья собирается на свадьбу родственников. Вера замечает, как меняются отношения взрослых, когда все оказываются вместе.',
  'Вера впервые надолго уезжает в лагерь. Ей интересно увидеть новое и непросто расстаться с домом.',
  'Вера заканчивает школу. Дружба с Леной помогает ей пережить расставание со школьным временем.',
  'Вера поступила в университет. Она осваивается в новом коллективе и знакомится с Михаилом.',
  'Вера живёт в общежитии и учится самостоятельности. Мамины визиты связывают её с привычным домашним миром.',
  'Вера и Михаил сближаются. Учёба и прогулки оставляют всё больше места для разговоров друг с другом.',
  'После университета Вера всё чаще думает о профессии и семье. Дедовская мастерская напоминает ей о терпении и труде.',
  'Вера и Михаил уже семья. Вечера у бабушки помогают им сохранять связь со старшими поколениями.',
  'Вера становится мамой. Рождение Даши меняет её повседневную жизнь и взгляд на собственных родителей.',
  'Даша подрастает. Вера видит, как дочь узнаёт семейные места через рисунки и рассказы.',
  'Даше одиннадцать лет. Вера возвращается с ней в знакомый парк и делится частью своего детства.',
  'Даша уже взрослая. Вера собирает семейные фотографии и хочет, чтобы имена и истории сохранились для следующих поколений.'
];
demoMemories.forEach((memory,i)=>{memory.lifeContext=lifeContexts[i]||'';});

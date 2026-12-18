import {relationNames,demoPeople,demoMemories,memoryGraph,familyGraph,graphPositions} from './map-data.js?v=37';
import {drawTimeline,highlightTimeline} from './timeline.js?v=39';
import {photoElement,photoCredit} from './media.js?v=25';
import {buildTemporalModel} from './temporal-model.js?v=39';
const by=id=>document.getElementById(id);
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const guideAction=(type,id)=>{if(demo&&window.veraGuideActive)window.dispatchEvent(new CustomEvent('vera:action',{detail:{type,id}}));};
const norm=s=>String(s||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ');
let mode='spatial',period=null,periodChoice='all';
let demo=false,scope='memories',relation='same_person',selected=null,back='libraryView',graph={nodes:[],edges:[]};
let THREE,renderer,scene,camera,objects,ground,groundBounds,positions=new Map(),labels=[],frame=0,observer;
const FLOOR_Y=-1.8,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let yaw=.24,pitch=.38,distance=15,fitDistance=15,focus=[0,0,0],active=false;
let pointers=new Map(),pinch=0,realEntries=[],realPeople=[],loading=0,temporal=null,timeLabels=[];
const stage=by('mapStage'),canvasHost=by('mapCanvas'),labelHost=by('mapLabels');
function options(select,items,chosen){
  select.replaceChildren(...items.map(([value,label])=>{const o=node('option','',label);o.value=value;return o;}));
  if(chosen!=null&&items.some(([value])=>value===chosen))select.value=chosen;
}
function updateGraph(){
  const entries=demo?demoMemories:realEntries,people=demo?demoPeople:realPeople;
  const full=scope==='family'?familyGraph(people):memoryGraph(entries,relation);
  graph=full;
  if(scope==='memories'&&period){
    const nodes=full.nodes.filter(n=>Number.isInteger(+n.year)&&n.year&&+n.year>=period.start&&+n.year<=period.end);
    const ids=new Set(nodes.map(n=>n.id));
    graph={nodes,edges:full.edges.filter(e=>ids.has(e.a)&&ids.has(e.b))};
  }
  by('mapPeriodControls').classList.toggle('hidden',scope==='family');
  refreshPeriodOptions(entries);
  if(!graph.nodes.some(n=>n.id===selected))selected=graph.nodes[0]?.id||null;
  temporal=scope==='memories'?buildTemporalModel(graph,relation,period):null;
  positions=temporal?temporal.positions:graphPositions(graph,true);
  by('mapRelationWrap').classList.toggle('hidden',scope==='family');
  by('mapSubtitle').textContent=scope==='family'?'Линии показывают родителей, детей и партнёров.':'Вдоль пола идёт время. Линии соединяют воспоминания об одном человеке или месте. Записи без даты вынесены отдельно.';
  by('mapHeading').textContent=scope==='family'?(demo?'Семейное древо Веры':'Семейное древо'):'Карта во времени';
  by('showFamily').textContent=demo?'Древо Веры':'Семейное древо';
  if(scope==='family'){renderFamily2D();requestAnimationFrame(()=>centerFamily());}
  by('mapCount').textContent=graph.nodes.length+' узлов · '+graph.edges.length+' связей';
  by('mapDemoNotice').classList.toggle('hidden',!demo);
  by('mapTimelineSection').classList.toggle('hidden',scope!=='memories');
  if(temporal)drawTimeline(by('mapTimeline'),temporal,graph.edges,selected,id=>selectNode(id,true,'timeline'));
  by('mapMemories').classList.toggle('hidden',scope!=='memories');
  by('showVera').textContent=demo?'Архив Татьяны':'Пример Веры';
  applyMode();rebuildScene();renderSelection();renderList();resetCamera();
  if(temporal&&selected)requestAnimationFrame(()=>highlightTimeline(by('mapTimeline'),selected,true));
}
function renderList(){
  const list=by('mapList');list.replaceChildren();
  if(scope!=='memories')return;
  for(const n of temporal.ordered){
    const b=node('button','memory-list-card');b.type='button';
    const photo=photoElement(n.entry,'list-photo');if(photo)b.append(photo);
    const body=node('span','memory-list-body');body.append(node('strong','',n.label));
    if(n.year)body.append(node('small','',String(n.year)));
    if(n.detail)body.append(node('span','memory-list-excerpt',n.detail));
    b.append(body);b.onclick=()=>selectNode(n.id,true);list.append(b);
  }
  if(!graph.nodes.length)list.append(node('p','helper-text','Пока нет воспоминаний. Первая запись появится здесь.'));
}
function selectNode(id,inspect=false,origin='map'){
  if(!graph.nodes.some(n=>n.id===id))return;
  selected=id;updateColors();highlightFamily2D();renderSelection();
  if(temporal){
    highlightTimeline(by('mapTimeline'),id,origin!=='timeline');
    if(origin==='timeline'&&camera&&THREE&&positions.has(id)){
      const projected=new THREE.Vector3(...positions.get(id)).project(camera);
      if(Math.abs(projected.x)>.85||Math.abs(projected.y)>.85||projected.z>1){focus[0]=positions.get(id)[0];animate();}
    }
  }
  if(inspect&&scope==='memories')inspectMemory(id);
  if(scope==='family')guideAction('person',id);
}
const inspector=node('dialog','map-inspector');inspector.setAttribute('aria-label','Сведения о воспоминании');
by('mapView').append(inspector);
function inspectMemory(id){
  const n=graph.nodes.find(x=>x.id===id);if(!n)return;
  inspector.replaceChildren();
  const close=node('button','text-button','Закрыть');close.type='button';close.onclick=()=>inspector.close();
  inspector.append(close);
  if(demo&&n.entry?.lifeContext){
    const context=node('section','life-context');
    context.append(node('span','life-context-label','Из жизни Веры'+(n.year?' · '+n.year:'')),node('p','',n.entry.lifeContext));
    inspector.append(context);
  }
  inspector.append(node('h3','',n.label));
  if(n.year)inspector.append(node('p','helper-text',String(n.year)));
  inspector.append(node('p','map-detail-text',n.detail||(n.entry?.kind==='audio'?'Голосовое воспоминание.':n.entry?.partial?'Пока сохранены отдельные детали.':'Текст не добавлен.')));
  const photos=n.entry?.demoPhoto?[n.entry]:((n.entry?.images||[]).map(im=>({images:[im]})));
  for(const entry of photos){const img=photoElement(entry,'inspector-photo');if(img)inspector.append(img);}
  const credit=photoCredit(n.entry);if(credit)inspector.append(credit);
  if(n.entry?.audio instanceof Blob){const audio=node('audio','audio-player');audio.controls=true;audio.src=URL.createObjectURL(n.entry.audio);audio.addEventListener('emptied',()=>URL.revokeObjectURL(audio.src),{once:true});inspector.append(audio);}
  if(n.entry?.partial)inspector.append(node('p','helper-text','Частичная запись'));
  const period=[n.entry?.periodStart,n.entry?.periodEnd].filter(Boolean).join(' — ');
  if(period)inspector.append(node('p','helper-text',period));
  if(n.entry?.place)inspector.append(node('p','helper-text','Место · '+n.entry.place));
  const names=(n.entry?.people||[]).map(p=>p.name).filter(Boolean);
  if(names.length)inspector.append(node('p','helper-text','Люди · '+names.join(', ')));
  const actions=node('details','memory-actions');actions.append(node('summary','','Действия'));
  if(!demo){
    const input=node('input');input.type='file';input.accept='image/*';input.multiple=true;input.hidden=true;
    const addPhoto=node('button','secondary-button','Добавить фото');addPhoto.type='button';addPhoto.onclick=()=>input.click();
    input.onchange=async()=>{
      const files=[...input.files].filter(f=>f.type.startsWith('image/'));if(!files.length)return;
      addPhoto.disabled=true;
      try{
        const entry=await getRecord(id);if(!entry)throw Error('missing');
        entry.images=[...(entry.images||[]),...files.map(f=>({name:f.name,type:f.type,blob:f}))];
        entry.updatedAt=Date.now();await saveRecord(entry);realEntries=await getAllRecords();
        updateGraph();inspectMemory(id);toast('Фотографии добавлены.');
      }catch(_){toast('Не удалось сохранить фото. Проверьте свободное место.');}
      finally{addPhoto.disabled=false;input.value='';}
    };
    actions.append(addPhoto,input);
    const open=node('button','text-button','Изменить запись');open.type='button';
    open.onclick=()=>{inspector.close();active=false;openEntry(id);};actions.append(open);
    const partial=node('button','text-button','Дополнить по частям');partial.type='button';
    partial.onclick=()=>{inspector.close();active=false;window.openPartial?.(id,null,async()=>{await openMap('memories',false,id);inspectMemory(id);});};actions.append(partial);
  }
  window.MemoryNotes?.mount(inspector,n.entry,demo);
  window.mountReflection(actions,n.entry,demo,{contextEntries:demo?demoMemories:undefined});
  const linked=new Map();
  for(const e of graph.edges.filter(e=>e.a===id||e.b===id)){
    const other=graph.nodes.find(x=>x.id===(e.a===id?e.b:e.a));if(other)linked.set(other.id,other);
  }
  for(const r of n.entry?.relations||[]){const other=graph.nodes.find(x=>x.id===r.to);if(other)linked.set(other.id,other);}
  if(linked.size){
    const detail=node('div','map-inspector-links');detail.hidden=true;
    const toggle=node('button','text-button','Связанные воспоминания');toggle.type='button';toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>{detail.hidden=!detail.hidden;toggle.setAttribute('aria-expanded',String(!detail.hidden));if(!detail.hidden)guideAction('links',id);};
    for(const other of linked.values()){
      const b=node('button','map-list-item',other.label);b.type='button';
      b.onclick=()=>{selectNode(other.id);inspectMemory(other.id);};detail.append(b);
      const note=(n.entry?.relations||[]).find(r=>r.to===other.id&&r.note)?.note;
      if(note)detail.append(node('p','helper-text','Заметка о связи · '+note));
    }
    inspector.append(toggle,detail);
  }
  if(graph.nodes.length>1){
    const toggle=node('button','text-button','Связать с другим воспоминанием');toggle.type='button';
    const form=node('form','memory-link-form');form.hidden=true;
    const target=node('select','text-input');target.setAttribute('aria-label','Другое воспоминание');
    target.append(new Option('Выберите воспоминание',''));
    for(const other of graph.nodes)if(other.id!==id)target.append(new Option(other.label,other.id));
    const type=node('select','text-input');type.setAttribute('aria-label','Тип связи');
    type.append(new Option('О том же человеке','same_person'),new Option('О том же месте','same_place'),new Option('Общая тема','related_theme'));
    const save=node('button','secondary-button','Сохранить связь');save.type='submit';
    form.append(target,type,save);
    toggle.onclick=()=>{form.hidden=!form.hidden;toggle.setAttribute('aria-expanded',String(!form.hidden));};
    toggle.setAttribute('aria-expanded','false');
    form.onsubmit=async ev=>{
      ev.preventDefault();const to=target.value,t=type.value;if(!to||to===id)return;save.disabled=true;
      const link=(entry,other)=>{entry.relations=entry.relations||[];if(!entry.relations.some(r=>r.to===other&&r.type===t))entry.relations.push({to:other,type:t,createdAt:Date.now()});};
      try{
        if(demo){link(demoMemories.find(e=>e.id===id),to);link(demoMemories.find(e=>e.id===to),id);}
        else{const [a,b]=await Promise.all([getRecord(id),getRecord(to)]);if(!a||!b)throw Error();link(a,to);link(b,id);await Promise.all([saveRecord(a),saveRecord(b)]);realEntries=await getAllRecords();}
        updateGraph();inspectMemory(id);toast('Связь сохранена.');
      }catch(_){toast('Не удалось сохранить связь.');}finally{save.disabled=false;}
    };
    actions.append(toggle,form);
  }
  const suggestion=actions.querySelector('.connection-suggestions');
  if(suggestion)inspector.append(suggestion);
  inspector.append(actions);
  if(!inspector.open){if(demo&&window.veraGuideActive)inspector.show();else inspector.showModal();}
  guideAction('memory',id);
}
function renderSelection(){
  const box=by(scope==='family'&&mode==='timeline'?'mapFamilyDetail':'mapDetail');box.replaceChildren();
  const n=graph.nodes.find(x=>x.id===selected);
  box.classList.toggle('hidden',scope==='memories');
  if(n){
    if(scope==='family'){
      box.append(node('h3','',n.label));
      if(n.year)box.append(node('p','helper-text',String(n.year)));
      if(n.detail)box.append(node('p','map-detail-text',n.detail));
    }
    if(scope==='family'){
      if(!demo){const add=node('button','secondary-button','+ Добавить родителя');add.type='button';
        add.onclick=()=>{active=false;window.addFamilyParent(n.id);};box.append(add);}
      const entries=(demo?demoMemories:realEntries).filter(e=>(e.people||[]).some(p=>norm(p.name)===norm(n.label)));
      if(entries.length){
        const b=node('button','secondary-button','Показать связанные воспоминания ('+entries.length+')');b.type='button';
        b.onclick=()=>{scope='memories';relation='same_person';selected=entries[0].id;by('mapScope').value=scope;by('mapRelation').value=relation;updateGraph();};box.append(b);
      }
    }
  }else if(scope==='family')box.append(node('p','helper-text','Выберите узел на карте или в списке.'));
}
async function openMap(which='memories',isDemo=false,focus=null){
  const previous=views.find(v=>!$(v).classList.contains('hidden'))||'homeView';
  if(previous!=='mapView')back=previous==='familyView'?'homeView':previous;
  demo=isDemo;scope=which;mode=which==='family'?'timeline':'spatial';relation='same_person';period=null;periodChoice='all';selected=focus||(which==='family'&&isDemo?'p5':null);
  const token=++loading;
  try{
    if(!demo){[realEntries]=await Promise.all([getAllRecords()]);realPeople=(await getSetting('familyPeople'))?.value||[];}
    if(token!==loading)return;
    by('mapScope').value=scope;by('mapRelation').value=relation;
    showView('mapView');active=true;updateGraph();if(mode==='spatial')await init3D();
  }catch(_){toast('Не удалось прочитать архив.');}
}
function closeMap(){if(scope==='family'&&demo){openMap('memories',true);return;}if(demo){openMap('memories',false);return;}active=false;cancelAnimationFrame(frame);showView(back);}
let initializing=null;
async function init3D(){
  if(initializing)return initializing;
  initializing=build3D();try{return await initializing;}finally{initializing=null;}
}
async function build3D(){
  if(renderer){resize();animate();return;}
  try{
    THREE=await import('./vendor/three.module.min.js');
    if(!active)return;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}
    catch(_){renderer=softwareRenderer();}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    canvasHost.replaceChildren(renderer.domElement);
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(45,1,.1,10000);
    scene.add(new THREE.AmbientLight(0xffffff,1.7));
    const light=new THREE.DirectionalLight(0xe5d5ff,2.2);light.position.set(4,8,6);scene.add(light);
    ground=new THREE.Group();scene.add(ground);
    objects=new THREE.Group();scene.add(objects);
    rebuildScene();resize();resetCamera();
    observer=new ResizeObserver(resize);observer.observe(stage);
    bindGestures(renderer.domElement);animate();
  }catch(_){
    canvasHost.replaceChildren(node('p','map-fallback','3D недоступно в этом браузере. Выберите узел в списке ниже.'));
    labelHost.replaceChildren();
  }
}
// Project the same Three.js scene onto a 2D canvas when WebGL is unavailable.
function softwareRenderer(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Canvas unavailable');
  let ratio=1,w=1,h=1;
  const size=()=>{canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);};
  function project(p,cam){
    const v=p.clone().project(cam);
    return {x:(v.x+1)*w/2,y:(1-v.y)*h/2,z:v.z};
  }
  return {
    domElement:canvas,
    setPixelRatio(r){ratio=r;size();},
    setSize(width,height){w=width;h=height;size();},
    render(s,cam){
      s.updateMatrixWorld(true);
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      if(groundBounds){
        const {left,right,back,front,step}=groundBounds;
        const point=(x,z)=>project(new THREE.Vector3(x,FLOOR_Y,z),cam);
        const visible=p=>p.z>-1&&p.z<1;
        const corners=[point(left,back),point(right,back),point(right,front),point(left,front)];
        if(corners.every(visible)){
          ctx.beginPath();ctx.moveTo(corners[0].x,corners[0].y);
          corners.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
          ctx.fillStyle='rgba(82,65,98,.34)';ctx.fill();
        }
        function line(a,b){if(!visible(a)||!visible(b))return;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='rgba(159,137,181,.38)';ctx.lineWidth=1;ctx.stroke();}
        for(let x=left;x<=right+step*.01;x+=step)line(point(x,back),point(x,front));
        for(let z=back;z<=front+step*.01;z+=step)line(point(left,z),point(right,z));
        if(temporal&&temporal.ordered.length){
          const z=temporal.axisZ;ctx.strokeStyle='#a2dfb6';ctx.lineWidth=2;
          const axisLine=(a,b)=>{if(!visible(a)||!visible(b))return;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();};
          axisLine(point(temporal.minX-1,z),point(temporal.maxX+1,z));
          for(const x of [...temporal.ticks.map(t=>t.x),...(temporal.undatedX===null?[]:[temporal.undatedX])])axisLine(point(x,z-.22),point(x,z+.22));
        }
      }
      for(const obj of objects.children){
        const e=obj.userData.edge;if(!e)continue;
        const a=positions.get(e.a),b=positions.get(e.b);if(!a||!b)continue;
        const p=project(new THREE.Vector3(...a),cam),q=project(new THREE.Vector3(...b),cam);
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
        ctx.strokeStyle='#'+obj.material.color.getHexString();ctx.globalAlpha=obj.material.opacity;ctx.lineWidth=1.4;ctx.stroke();
      }
      ctx.globalAlpha=1;
      const dots=labels.map(l=>{
        const p=project(l.point,cam),v=l.point.clone().applyMatrix4(cam.matrixWorldInverse);
        const radius=Math.max(2,.48*l.mesh.scale.x*h/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(.1,-v.z)));
        return {p,radius,mesh:l.mesh,depth:v.z};
      }).sort((a,b)=>a.depth-b.depth);
      for(const {p,radius:r,mesh} of dots){
        if(p.z<-1||p.z>1)continue;
        const color='#'+mesh.material.color.getHexString(),g=ctx.createRadialGradient(p.x-r*.35,p.y-r*.4,r*.08,p.x,p.y,r);
        g.addColorStop(0,'#f5eaff');g.addColorStop(.45,color);g.addColorStop(1,'#493756');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
      }
    }
  };
}
function disposeGroup(){
  if(!objects)return;
  objects.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
  objects.clear();
}
function rebuildGround(){
  if(!ground)return;
  ground.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});ground.clear();
  const ps=[...positions.values()];
  const extent=Math.max(6,...ps.flatMap(p=>[Math.abs(p[0])+2,Math.abs(p[2])+2]));
  const step=Math.pow(2,Math.ceil(Math.log2(extent/8))),half=Math.ceil(extent/step)*step;
  const zs=ps.map(p=>p[2]);
  const bounds=temporal&&ps.length?{
    left:Math.floor((temporal.minX-2)/step)*step,right:Math.ceil((temporal.maxX+2)/step)*step,
    back:Math.floor((Math.min(...zs)-2)/step)*step,front:Math.ceil((temporal.axisZ+1.5)/step)*step,step
  }:{left:-half,right:half,back:-half,front:half,step};
  groundBounds=bounds;
  const {left,right,back,front}=bounds;
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(right-left,front-back),
    new THREE.MeshBasicMaterial({color:0x514264,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));
  plane.rotation.x=-Math.PI/2;plane.position.set((left+right)/2,FLOOR_Y-.01,(back+front)/2);ground.add(plane);
  const vertices=[];
  for(let x=left;x<=right+step*.01;x+=step)vertices.push(x,FLOOR_Y,back,x,FLOOR_Y,front);
  for(let z=back;z<=front+step*.01;z+=step)vertices.push(left,FLOOR_Y,z,right,FLOOR_Y,z);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  ground.add(new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x9f89b5,transparent:true,opacity:.38,depthWrite:false})));
  if(temporal&&temporal.ordered.length){
    const z=temporal.axisZ,y=FLOOR_Y+.025,vs=[temporal.minX-1,y,z,temporal.maxX+1,y,z];
    for(const t of temporal.ticks)vs.push(t.x,y,z-.22,t.x,y,z+.22);
    if(temporal.undatedX!==null)vs.push(temporal.undatedX,y,z-.22,temporal.undatedX,y,z+.22);
    const axisGeo=new THREE.BufferGeometry();axisGeo.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));
    ground.add(new THREE.LineSegments(axisGeo,new THREE.LineBasicMaterial({color:0xa2dfb6,transparent:true,opacity:.95})));
  }
}
function rebuildScene(){
  labelHost.replaceChildren();labels=[];timeLabels=[];
  if(!objects)return;
  disposeGroup();rebuildGround();
  if(temporal&&temporal.ordered.length){
    const marks=[...temporal.ticks.map(t=>({x:t.x,label:String(t.year)})),...(temporal.undatedX===null?[]:[{x:temporal.undatedX,label:'Без даты'}])];
    for(const mark of marks){const el=node('span','map-time-label',mark.label);labelHost.append(el);timeLabels.push({el,point:new THREE.Vector3(mark.x,FLOOR_Y+.04,temporal.axisZ+.45)});}
  }
  const V=p=>new THREE.Vector3(...p);
  for(const e of graph.edges){
    const a=positions.get(e.a),b=positions.get(e.b);if(!a||!b)continue;
    const geo=new THREE.BufferGeometry().setFromPoints([V(a),V(b)]);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:e.kind==='partner'?0x9fcbad:0x9b80b7,transparent:true,opacity:.66}));
    line.userData.edge=e;objects.add(line);
  }
  for(const n of graph.nodes){
    const p=positions.get(n.id);if(!p)continue;
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(.48,20,14),new THREE.MeshStandardMaterial({color:0xb89cd7,roughness:.34,metalness:.12}));
    mesh.position.set(...p);mesh.userData.id=n.id;objects.add(mesh);
    const b=node('button','map-node-label');b.type='button';b.title=n.label;b.setAttribute('aria-label',n.label);
    const photo=scope==='memories'?photoElement(n.entry,'map-node-photo'):null;
    if(photo){b.classList.add('has-photo');b.append(photo);photo.addEventListener('error',()=>{b.classList.remove('has-photo');b.textContent=n.label;});}
    else b.textContent=n.label;
    b.onclick=()=>selectNode(n.id,true);
    labelHost.append(b);labels.push({id:n.id,button:b,point:V(p),mesh});
  }
  updateColors();
}
function updateColors(){
  const adjacent=new Set([selected]);
  for(const e of graph.edges)if(e.a===selected||e.b===selected){adjacent.add(e.a);adjacent.add(e.b);}
  for(const l of labels){
    const on=l.id===selected;
    l.mesh.material.color.setHex(on?0xa2dfb6:0xb89cd7);l.mesh.scale.setScalar(on?1.45:1);
    l.button.classList.toggle('selected',on);l.button.classList.toggle('nearby',adjacent.has(l.id));
  }
  for(const obj of objects?.children||[]){
    const e=obj.userData.edge;if(!e)continue;
    const on=e.a===selected||e.b===selected;
    obj.material.color.setHex(on?0xa2dfb6:e.kind==='partner'?0x9fcbad:0x9b80b7);
    obj.material.opacity=on ? .95 : .42;
  }
  animate();
}
function resize(){
  if(!renderer||!camera||!active)return;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  animate();
}
function resetCamera(){
  yaw=.24;pitch=.38;
  const ps=[...positions.values()];
  if(temporal&&ps.length)ps.push([temporal.minX-1,FLOOR_Y,temporal.axisZ],[temporal.maxX+1,FLOOR_Y,temporal.axisZ]);
  let radius=3;focus=[0,0,0];
  if(ps.length){
    const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),zs=ps.map(p=>p[2]);
    focus=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2,(Math.max(...zs)+Math.min(...zs))/2];
    radius=Math.max(3,Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),Math.max(...zs)-Math.min(...zs))/2);
  }
  fitDistance=Math.max(9,radius*2.9/(Math.min(1,stage.clientWidth/Math.max(1,stage.clientHeight))||1));distance=fitDistance;
  animate();
}
function animate(){
  cancelAnimationFrame(frame);if(!active||(scope==='memories'&&mode!=='spatial')||!renderer||!camera)return;
  frame=requestAnimationFrame(()=>{
  camera.position.set(focus[0]+distance*Math.cos(pitch)*Math.sin(yaw),focus[1]+distance*Math.sin(pitch),focus[2]+distance*Math.cos(pitch)*Math.cos(yaw));
  camera.lookAt(...focus);camera.updateMatrixWorld();
  renderer.render(scene,camera);
  const w=stage.clientWidth,h=stage.clientHeight,occupied=[];
  const ordered=[...labels].sort((a,b)=>priority(b)-priority(a));
  function priority(l){return l.id===selected?2:l.button.classList.contains('nearby')?1:0;}
  for(const l of ordered){
    const p=l.point.clone().project(camera),visible=p.z>-1&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1;
    l.button.style.visibility='hidden';if(!visible)continue;
    const bw=l.button.offsetWidth,bh=l.button.offsetHeight;
    const x=Math.max(bw/2+2,Math.min(w-bw/2-2,(p.x+1)*w/2)),y=(-p.y+1)*h/2-12;
    const rect={left:x-bw/2-3,right:x+bw/2+3,top:y-bh-3,bottom:y+3};
    if(rect.top<0||rect.bottom>h||occupied.some(r=>rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top))continue;
    occupied.push(rect);l.button.style.left=x+'px';l.button.style.top=y+'px';
    l.button.style.zIndex=l.id===selected?4:2;l.button.style.visibility='visible';
  }
  for(const l of timeLabels){
    const p=l.point.clone().project(camera);l.el.style.visibility='hidden';
    if(p.z<=-1||p.z>=1||Math.abs(p.x)>=1||Math.abs(p.y)>=1)continue;
    const bw=l.el.offsetWidth,bh=l.el.offsetHeight,x=(p.x+1)*w/2,y=(1-p.y)*h/2;
    const rect={left:x-bw/2-2,right:x+bw/2+2,top:y-bh/2-2,bottom:y+bh/2+2};
    if(rect.left<0||rect.right>w||rect.top<0||rect.bottom>h||occupied.some(r=>rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top))continue;
    occupied.push(rect);l.el.style.left=x+'px';l.el.style.top=y+'px';l.el.style.visibility='visible';
  }
  });
}
function zoom(factor){distance=Math.max(3,Math.min(fitDistance*5,distance*factor));animate();}
function bindGestures(canvas){
  let tap=null;
  const ray=new THREE.Raycaster();
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;tap=pointers.size===1?[e.clientX,e.clientY]:null;});
  const end=e=>{
    if(e.type==='pointerup'&&tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<6){
      const r=canvas.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
      ray.setFromCamera(v,camera);
      const hit=ray.intersectObjects(labels.map(l=>l.mesh),false)[0];if(hit)selectNode(hit.object.userData.id,true);
    }
    pointers.delete(e.pointerId);pinch=0;tap=null;
  };
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>=6)tap=null;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size>1){
      const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(pinch&&d)zoom(pinch/d);pinch=d;
    }else{yaw=clamp(yaw-(e.clientX-old[0])*.008,-.72,.72);pitch=clamp(pitch+(e.clientY-old[1])*.008,.2,1.1);animate();}
  });
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
}
// The family view uses the same people and relationships in both perspectives.
function renderFamily2D(){
  const host=by('familyTreeCanvas');host.replaceChildren();
  if(!graph.nodes.length)return;
  const rows=new Map();
  for(const n of graph.nodes){if(!rows.has(n.level))rows.set(n.level,[]);rows.get(n.level).push(n);}
  const levels=[...rows.keys()].sort((a,b)=>a-b),card=180,gap=34,rowHeight=140;
  const width=Math.max(320,Math.max(...[...rows.values()].map(r=>r.length))*(card+gap)+40);
  const height=levels.length*rowHeight+30,coords=new Map();
  host.style.width=width+'px';host.style.height=height+'px';
  for(const [i,level] of levels.entries()){
    const row=rows.get(level).sort((a,b)=>(positions.get(a.id)?.[0]||0)-(positions.get(b.id)?.[0]||0));
    row.forEach((n,j)=>coords.set(n.id,[width/2+(j-(row.length-1)/2)*(card+gap),45+i*rowHeight]));
  }
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('aria-hidden','true');
  function path(d,kind){
    const line=document.createElementNS(svg.namespaceURI,'path');
    line.setAttribute('d',d);line.setAttribute('class','family-line '+kind);svg.append(line);
  }
  for(const e of graph.edges.filter(e=>e.kind==='partner')){
    const a=coords.get(e.a),b=coords.get(e.b);if(!a||!b)continue;
    const left=a[0]<b[0]?a:b,right=a[0]<b[0]?b:a;
    path('M '+(left[0]+card/2)+' '+left[1]+' H '+(right[0]-card/2),'partner');
  }
  // Siblings with the same parents share one branch.
  const families=new Map();
  for(const n of graph.nodes){
    const parents=graph.edges.filter(e=>e.kind==='parent'&&e.b===n.id&&coords.has(e.a)).map(e=>e.a).sort();
    if(!parents.length)continue;
    const key=parents.join('|');if(!families.has(key))families.set(key,{parents,children:[]});
    families.get(key).children.push(n.id);
  }
  for(const {parents,children} of families.values()){
    const ps=parents.map(id=>coords.get(id)),cs=children.map(id=>coords.get(id));
    const top=Math.max(...ps.map(p=>p[1])),bottom=Math.min(...cs.map(p=>p[1]));
    const bus=(top+bottom)/2+5;
    const pair=ps.length===2&&Math.abs(ps[0][1]-ps[1][1])<1&&graph.edges.some(e=>e.kind==='partner'&&parents.includes(e.a)&&parents.includes(e.b));
    const origin=ps.reduce((sum,p)=>sum+p[0],0)/ps.length;
    if(pair)path('M '+origin+' '+top+' V '+bus,'parent');
    else{
      for(const p of ps)path('M '+p[0]+' '+(p[1]+30)+' V '+bus,'parent');
      path('M '+Math.min(origin,...ps.map(p=>p[0]))+' '+bus+' H '+Math.max(origin,...ps.map(p=>p[0])),'parent');
    }
    path('M '+Math.min(origin,...cs.map(p=>p[0]))+' '+bus+' H '+Math.max(origin,...cs.map(p=>p[0])),'parent');
    for(const c of cs)path('M '+c[0]+' '+bus+' V '+(c[1]-30),'parent');
  }
  host.append(svg);
  for(const n of graph.nodes){
    const [x,y]=coords.get(n.id),b=node('button','family-2d-person');b.type='button';
    b.append(node('strong','',n.label));if(n.year)b.append(node('small','',String(n.year)));
    b.dataset.id=n.id;b.style.left=x+'px';b.style.top=y+'px';b.onclick=()=>selectNode(n.id);
    host.append(b);
  }
  highlightFamily2D();
}
function centerFamily(){
  const host=by('familyTreeCanvas'),scroll=by('mapFamily2D');
  const person=[...host.querySelectorAll('button')].find(b=>b.dataset.id===selected);
  if(person){scroll.scrollLeft=Math.max(0,person.offsetLeft-scroll.clientWidth/2);scroll.scrollTop=Math.max(0,person.offsetTop-scroll.clientHeight/2);}
}
function highlightFamily2D(){
  for(const b of by('familyTreeCanvas').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===selected));
}
function applyMode(){
  const family=scope==='family',spatial=mode==='spatial';
  by('mapRelationWrap').classList.toggle('hidden',family||!spatial);
  by('mapMore').classList.toggle('hidden',family);
  by('mapTimelineSection').classList.toggle('hidden',family||spatial);
  by('mapFamily2D').classList.toggle('hidden',!family||spatial);
  by('mapSpatial').classList.toggle('hidden',!spatial);
  by('modeTimeline').setAttribute('aria-pressed',String(!spatial));
  by('modeSpatial').setAttribute('aria-pressed',String(spatial));
  if(!spatial)cancelAnimationFrame(frame);
}
async function changeMode(next){
  if(mode===next)return;
  mode=next;applyMode();renderSelection();
  if(mode==='spatial'){await init3D();resize();resetCamera();}
}
function refreshPeriodOptions(entries){
  const select=by('mapPeriod');
  const decades=[...new Set(entries.map(e=>Number(e.year)).filter(y=>Number.isInteger(y)&&y>=1500&&y<=2100).map(y=>Math.floor(y/10)*10))].sort((a,b)=>a-b);
  const items=[['all','Все годы'],...decades.map(y=>[String(y),y+'–'+(y+9)]),['custom','Выбрать 10 лет']];
  options(select,items,periodChoice);select.value=periodChoice;
  by('customPeriodLabel').hidden=periodChoice!=='custom';
}
by('mapPeriod').onchange=()=>{
  periodChoice=by('mapPeriod').value;
  if(periodChoice==='all')period=null;
  else{
    const start=periodChoice==='custom'?Number(by('customPeriod').value):Number(periodChoice);
    if(!Number.isInteger(start)||start<1500||start>2091)return;
    period={start,end:start+9};
  }
  updateGraph();
};
by('customPeriod').onchange=()=>{
  const start=Number(by('customPeriod').value);
  if(periodChoice!=='custom'||!Number.isInteger(start)||start<1500||start>2091)return;
  period={start,end:start+9};updateGraph();
};
by('modeTimeline').onclick=async()=>{await changeMode('timeline');guideAction('timeline');};
by('modeSpatial').onclick=async()=>{await changeMode('spatial');guideAction('spatial');};
by('mapBack').onclick=()=>{if(window.veraGuideActive){guideAction('exit');return;}closeMap();};
by('mapRelation').onchange=e=>{relation=e.target.value;updateGraph();};
by('showVera').onclick=()=>{
  by('mapMore').open=false;
  if(window.veraGuideActive){if(inspector.open)inspector.close();guideAction('exit');openMap('memories',false);return;}
  openMap('memories',!demo);
};
by('showFamily').onclick=async()=>{by('mapMore').open=false;if(demo){if(inspector.open)inspector.close();await openMap('family',true,'p5');guideAction('family');}else $('familyTreeButton').click();};
by('showSettings').onclick=()=>{by('mapMore').open=false;by('settingsDialog').showModal();};
by('closeSettings').onclick=()=>by('settingsDialog').close();
$('familyBack').onclick=()=>openMap('memories',demo);
window.openMemoryMap=id=>openMap('memories',false,id||null);
by('mapZoomIn').onclick=()=>zoom(.8);by('mapZoomOut').onclick=()=>zoom(1.25);by('mapReset').onclick=resetCamera;
by('openMemoryMap').onclick=()=>openMap('memories');
by('openFamilyMap').onclick=()=>openMap('family');
by('openDemoMap').onclick=()=>openMap('memories',true);
by('entryMapButton').onclick=()=>openMap('memories',false,activeEntryId);



// Guided examples never read or modify the personal archive.
window.tourOpenMap=async()=>{if(inspector.open)inspector.close();await openMap('memories',true,'m1');};
window.tourOpenMemory=async(showLinks=false)=>{
  if(inspector.open)inspector.close();
  await openMap('memories',true,'m1');inspectMemory('m1');
  if(showLinks){const toggle=[...inspector.querySelectorAll('button')].find(b=>b.textContent==='Связанные воспоминания');toggle?.click();}
};
window.tourOpenSpatial=async()=>{if(inspector.open)inspector.close();await openMap('memories',true,'m1');await changeMode('spatial');};
window.tourOpenFamily=async()=>{if(inspector.open)inspector.close();await openMap('family',true,'p5');};
window.tourFinish=()=>{if(inspector.open)inspector.close();active=false;cancelAnimationFrame(frame);showView('homeView');};

// The fictional workshop only changes Vera's example, never the personal archive.
const winter=demoMemories.find(e=>e.id==='m6');
const winterBase={...winter,people:[...winter.people],relations:[...winter.relations]};
function applyWorkshop(stage){
  const source='vera-workshop';
  for(const memory of demoMemories)memory.relations=(memory.relations||[]).filter(r=>r.source!==source);
  Object.assign(winter,winterBase,{people:[...winterBase.people],relations:[...winterBase.relations]});
  if(stage>=1)Object.assign(winter,{title:'Зимний день',year:1975,text:'Помню только, что зимой 1975 года случилось что-то важное.',partial:true});
  if(stage>=2)Object.assign(winter,{text:'Кажется, я была у бабушки. Помню её руки и книгу.',people:[{name:'Анна Лебедева'}],place:'Дом бабушки'});
  if(stage>=3)Object.assign(winter,{title:'Зимнее чтение',text:'Мы с бабушкой сидели у окна. Она читала мне вслух, а потом разрешила оставить книгу у себя. Мне казалось, что мне доверили что-то очень ценное.',partial:false,yearCertainty:'approximate'});
  if(stage>=4){
    for(const otherId of ['m2','m16']){
      const other=demoMemories.find(e=>e.id===otherId);
      winter.relations.push({to:otherId,type:'same_person',source});
      other.relations.push({to:winter.id,type:'same_person',source});
    }
  }
}
applyWorkshop(window.MemoryNotes?.stage()||0);
window.applyVeraWorkshop=stage=>{
  applyWorkshop(stage);window.MemoryNotes?.setStage(stage);
  if(demo&&scope==='memories'){selected='m6';updateGraph();}
};

window.addEventListener('memory:connections-changed',async e=>{
  if(!active||scope!=='memories'||demo!==e.detail.demo)return;
  if(!demo)realEntries=await getAllRecords();
  updateGraph();
});

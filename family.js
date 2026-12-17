(() => {
  const el=id=>document.getElementById(id);
  let people=[], editing=null, parentOf=null, bookUrl=null;
  const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  async function load(){
    people=(await getSetting('familyPeople'))?.value||[];
    render();await renderBook();
  }
  function render(){
    const root=el('familyTree');root.replaceChildren();
    if(!people.length){root.append(make('p','empty-state','Добавьте первого родственника или сохраните книгу об истории рода.'));return;}
    const byId=new Map(people.map(p=>[p.id,p]));
    const depth=(id,seen=new Set())=>{
      if(seen.has(id))return 0;
      const p=byId.get(id);if(!p)return 0;
      const next=new Set(seen);next.add(id);
      const parents=(p.parents||[]).filter(x=>byId.has(x));
      return parents.length?1+Math.max(...parents.map(x=>depth(x,next))):0;
    };
    const levels=new Map();
    for(const p of people){const d=depth(p.id);if(!levels.has(d))levels.set(d,[]);levels.get(d).push(p);}
    for(const [level,members] of [...levels].sort((a,b)=>a[0]-b[0])){
      const group=make('section','family-generation');
      group.append(make('p','eyebrow','ПОКОЛЕНИЕ '+(level+1)));
      const cards=make('div','family-cards');
      for(const p of members){
        const card=make('article','family-person');
        card.append(make('h3','',p.name));
        if(p.years)card.append(make('p','helper-text',p.years));
        if(p.story){const detail=make('details','');detail.append(make('summary','','История человека'),make('p','family-story',p.story));card.append(detail);}
        const parents=(p.parents||[]).map(id=>byId.get(id)?.name).filter(Boolean);
        const partners=people.filter(o=>(p.partners||[]).includes(o.id)||(o.partners||[]).includes(p.id)).map(o=>o.name);
        if(parents.length)card.append(make('p','family-relation','Родители · '+parents.join(', ')));
        if(partners.length)card.append(make('p','family-relation','Партнёры · '+partners.join(', ')));
        const edit=make('button','text-button','Изменить');edit.type='button';edit.onclick=()=>editPerson(p.id);card.append(edit);
        const parent=make('button','text-button','+ Добавить родителя');parent.type='button';parent.onclick=()=>editPerson(null,p.id);card.append(parent);
        cards.append(card);
      }
      group.append(cards);root.append(group);
    }
  }
  function options(container,selected,exclude){
    container.replaceChildren();
    const available=people.filter(p=>p.id!==exclude);
    if(!available.length){container.append(make('p','helper-text','Сначала добавьте других родственников.'));return;}
    for(const p of available){
      const label=make('label','category-option');const check=make('input');
      check.type='checkbox';check.value=p.id;check.checked=selected.includes(p.id);
      label.append(check,document.createTextNode(p.name));container.append(label);
    }
  }
  function editPerson(id=null,childId=null){
    const p=people.find(x=>x.id===id);
    parentOf=childId;editing=p?.id||null;
    el('relativeHeading').textContent=childId?'Родитель · '+(people.find(x=>x.id===childId)?.name||''):p?'Изменить сведения':'Новый родственник';
    el('relativeName').value=p?.name||'';el('relativeYears').value=p?.years||'';el('relativeStory').value=p?.story||'';
    const partners=people.filter(o=>(p?.partners||[]).includes(o.id)||(o.partners||[]).includes(id)).map(o=>o.id);
    options(el('relativeParents'),p?.parents||[],id);options(el('relativePartners'),partners,id);
    el('deleteRelative').classList.toggle('hidden',!p);el('relativeForm').classList.remove('hidden');
    el('relativeName').focus();el('relativeForm').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function close(){editing=null;parentOf=null;el('relativeForm').classList.add('hidden');}
  const checked=id=>[...el(id).querySelectorAll('input:checked')].map(x=>x.value);
  function cyclic(list){
    const map=new Map(list.map(p=>[p.id,p]));
    const visiting=new Set(),done=new Set();
    function visit(id){if(visiting.has(id))return true;if(done.has(id))return false;visiting.add(id);
      for(const parent of map.get(id)?.parents||[])if(map.has(parent)&&visit(parent))return true;
      visiting.delete(id);done.add(id);return false;}
    return list.some(p=>visit(p.id));
  }
  el('relativeForm').onsubmit=async e=>{
    e.preventDefault();const name=el('relativeName').value.trim();if(!name)return;
    const id=editing||makeId(),parents=checked('relativeParents'),partners=checked('relativePartners');
    const person={id,name,years:el('relativeYears').value.trim(),story:el('relativeStory').value.trim(),parents,partners};
    const next=people.filter(p=>p.id!==id).map(p=>({...p,partners:[...(p.partners||[]).filter(x=>x!==id),...(partners.includes(p.id)?[id]:[])]}));
    if(parentOf){const child=next.find(p=>p.id===parentOf);if(!child)return;child.parents=[...new Set([...(child.parents||[]),id])];}
    next.push(person);if(cyclic(next)){toast('Эти связи создают замкнутую цепочку родителей. Проверьте поколения.');return;}
    try{await saveSetting('familyPeople',next);people=next;close();render();toast('Сведения сохранены.');}catch(_){toast('Не удалось сохранить сведения.');}
  };
  el('deleteRelative').onclick=async()=>{
    if(!editing||!confirm('Удалить родственника и его связи из древа?'))return;
    const next=people.filter(p=>p.id!==editing).map(p=>({...p,parents:(p.parents||[]).filter(x=>x!==editing),partners:(p.partners||[]).filter(x=>x!==editing)}));
    try{await saveSetting('familyPeople',next);people=next;close();render();toast('Родственник удалён из древа.');}catch(_){toast('Не удалось сохранить изменения.');}
  };
  async function renderBook(){
    const box=el('bookInfo');box.replaceChildren();if(bookUrl){URL.revokeObjectURL(bookUrl);bookUrl=null;}
    const book=(await getSetting('familyBook'))?.value;if(!book?.blob)return;
    box.append(make('p','family-relation',book.name||'Семейная книга'));
    bookUrl=URL.createObjectURL(book.blob);
    const link=make('a','secondary-button','Открыть PDF');link.href=bookUrl;link.target='_blank';link.rel='noopener';box.append(link);
    const remove=make('button','text-button','Убрать книгу');remove.type='button';remove.onclick=async()=>{
      if(!confirm('Убрать PDF из этого браузера?'))return;
      await saveSetting('familyBook',null);await renderBook();
    };box.append(remove);
  }
  el('familyPdf').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(!(await file.slice(0,5).text()).startsWith('%PDF-'))throw new Error('Выберите файл PDF.');
      if((await getSetting('familyBook'))?.value&&!confirm('Заменить сохранённую книгу?'))return;
      await saveSetting('familyBook',{name:file.name,blob:new Blob([file],{type:'application/pdf'})});
      await renderBook();toast('Книга сохранена на устройстве.');
    }catch(err){toast(err.message==='Выберите файл PDF.'?err.message:'Не удалось сохранить PDF. Проверьте свободное место.');}
    finally{e.target.value='';}
  };
  el('familyTreeButton').onclick=async()=>{close();await load();showView('familyView');};
  el('addRelative').onclick=()=>editPerson();
  el('cancelRelative').onclick=close;
  window.addFamilyParent=async childId=>{close();await load();showView('familyView');editPerson(null,childId);};
})();
async function exportFamilyBook(){
  const book=(await getSetting('familyBook'))?.value;
  return book?.blob?{name:book.name,data:await blobToDataUrl(book.blob)}:null;
}

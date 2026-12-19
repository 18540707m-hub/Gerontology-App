const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function setup(){
  const revoked=[];let counter=0;
  class Element {
    constructor(tag){this.tag=tag;this.children=[];this.events={};}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    addEventListener(name,fn){this.events[name]=fn;}
  }
  const window={};
  vm.runInNewContext(read('attachments.js'),{window,Blob,document:{createElement:tag=>new Element(tag)},URL:{createObjectURL:()=> 'blob:test-'+(++counter),revokeObjectURL:url=>revoked.push(url)}});
  return {api:window.ArchiveAttachments,host:new Element('div'),revoked};
}
test('multiple photos and videos are classified and retained as blobs',()=>{
  const {api}=setup(),images=[],videos=[];
  const photo=new Blob(['image'],{type:'image/png'}),video=new Blob(['video'],{type:'video/mp4'});
  assert.equal(api.append([photo,video,new Blob([]),new Blob(['text'],{type:'text/plain'})],images,videos),2);
  assert.equal(images[0].blob,photo);assert.equal(videos[0].blob,video);
  assert.equal(api.kind({name:'clip.MOV',type:''}),'video');
});
test('map and editor previews include video controls and release URLs',()=>{
  const {api,host,revoked}=setup(),images=[],videos=[];
  api.append([new Blob(['image'],{type:'image/png'}),new Blob(['video'],{type:'video/mp4'})],images,videos);
  api.render(host,images,videos);
  assert.equal(host.children.length,2);
  assert.equal(host.children[0].children[0].tag,'img');
  assert.equal(host.children[1].children[0].tag,'video');
  assert.equal(host.children[1].children[0].controls,true);
  api.clear(host);assert.equal(revoked.length,2);assert.equal(host.children.length,0);
});
test('Vera example has linked memories across years',async()=>{
  const mod=await import('data:text/javascript;base64,'+Buffer.from(read('map-data.js')).toString('base64'));
  const graph=mod.memoryGraph(mod.demoMemories,'same_person');
  assert.ok(graph.nodes.length>=20);
  assert.ok(graph.edges.some(e=>e.explicit&&[e.a,e.b].includes('m6')&&[e.a,e.b].includes('m2')));
  assert.ok(mod.demoMemories.find(e=>e.id==='m6').text.includes('бабушкой'));
});

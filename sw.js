const CACHE='family-memories-shell-v24';
const FILES=['./','./index.html','./styles.css?v=15','./app.js?v=24','./family.js?v=19','./chat.js?v=16','./chat.css','./map.css?v=24','./map-view.js?v=24','./map-data.js?v=20','./timeline.js?v=24','./temporal-model.js?v=24','./partial.js?v=21','./reflection.js?v=23','./vendor/three.module.min.js','./manifest.webmanifest','./icons/book.svg','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('family-memories-shell-')||k.startsWith('tatyana-diary-shell-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||new URL(r.url).pathname.includes('/api/'))return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;
  }
  e.respondWith(caches.open(CACHE).then(async c=>(await c.match(r))||fetch(r)));
});


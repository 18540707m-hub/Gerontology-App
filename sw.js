const CACHE='family-memories-shell-v31';
const VIDEOS=['intro','step-0','step-1','step-2','step-3','step-4','step-5'].flatMap(n=>['webm','mp4'].map(ext=>'./john-video/'+n+'.'+ext));
const FILES=[...VIDEOS,'./','./index.html','./record.html','./focus-ui.css?v=29','./john-avatar.css?v=31','./john-avatar.js?v=31','./tour.css?v=31','./tour.js?v=31','./styles.css?v=15','./app.js?v=31','./family.js?v=19','./composer.js?v=31','./media.js?v=25','./chat.css','./map.css?v=25','./map-view.js?v=30','./map-data.js?v=29','./timeline.js?v=25','./temporal-model.js?v=24','./partial.js?v=25','./reflection.js?v=30','./vendor/three.module.min.js','./manifest.webmanifest','./icons/book.svg','./icons/icon-192.png','./icons/icon-512.png'];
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



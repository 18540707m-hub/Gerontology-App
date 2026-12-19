const CACHE='family-memories-shell-v40';
const FILES=["./","./index.html","./record.html","./focus-ui.css?v=40","./tour.css?v=40","./tour.js?v=40","./styles.css?v=40","./app.js?v=40","./family.js?v=19","./attachments.js?v=40","./media.js?v=25","./map.css?v=40","./map-view.js?v=40","./map-data.js?v=40","./timeline.js?v=39","./temporal-model.js?v=39","./partial.js?v=25","./vera-notes.js?v=39","./reactions.css?v=39","./profile.js?v=40","./guide-books.svg","./vendor/three.module.min.js","./manifest.webmanifest","./icons/book.svg","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('family-memories-shell-')||k.startsWith('tatyana-diary-shell-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||new URL(r.url).pathname.includes('/api/'))return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;
  }
  e.respondWith(caches.open(CACHE).then(async c=>{
    const cached=await c.match(r);
    if(!cached)return fetch(r);
    return cached;
  }));
});




const CACHE='share-display-shell-v1';
const SHELL=['/index.html','/style.css','/app.js','/ui.js','/pwa.js','/rtc.js','/quality.js','/broadcast.js','/vendor/peerjs.min.js','/manifest.webmanifest','/icons/app-192.png','/icons/app-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('share-display-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(r.mode==='navigate'){
  e.respondWith(fetch(r).catch(()=>caches.open(CACHE).then(c=>c.match('/index.html'))));return;
 }
 if(!SHELL.includes(u.pathname)||u.search)return;
 e.respondWith(fetch(r).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(r,copy));}
  return response;
 }).catch(()=>caches.open(CACHE).then(c=>c.match(r))));
});

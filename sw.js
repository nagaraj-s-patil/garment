/* Network first, so updates show at once; saved copy is used only when offline. */
const C='glh-v3';
const SHELL=['./','styles.css','app.js','course.js','data/content.js','lib/xlsx.mini.min.js','data/Fabric_Inventory.xlsx'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  e.respondWith(fetch(r).then(res=>{if(res.status===200){const copy=res.clone(),k=u.origin+u.pathname;e.waitUntil(caches.open(C).then(c=>c.put(k,copy)))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||Response.error())));
});

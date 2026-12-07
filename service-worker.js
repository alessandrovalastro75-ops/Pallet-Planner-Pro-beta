const CACHE='3p-beta-offline-r10-test2-xlsm-20261207';
const ROOT=self.registration.scope;
const ASSETS=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const INDEX=new URL('index.html',ROOT).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(p=>new Request(new URL(p,ROOT),{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('3p-beta-offline-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||!r.url.startsWith(ROOT))return;
 const u=new URL(r.url);
 if(r.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL(INDEX).pathname)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE), cached=await cache.match(INDEX);
   if(cached)return cached;
   const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),5000);
   try{const response=await fetch(r,{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);await cache.put(INDEX,response.clone());return response;}
   catch{return new Response('Prima apertura online necessaria. Riprova con una connessione attiva.',{status:503});}finally{clearTimeout(timer);}
  })());
 }else if(ASSETS.some(p=>u.pathname===new URL(p,ROOT).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(new URL(u.pathname,u.origin)))||fetch(r);})());
 }
});

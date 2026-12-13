const CACHE='3p-beta-offline-v19-beta-r5-20261213';
const ROOT=self.registration.scope;
const ASSETS=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const INDEX=new URL('index.html',ROOT).href;
const SHA256={
  "index.html": "9d397f86f113780c612e54fb24ff29d77652d2fc380e7db76d3c3c908ed7b93e",
  "manifest.webmanifest": "280076ae59f15ce84bbac49c4608515b393099b5f2f719621a79019ac49fb38a",
  "icon-192.png": "f4a138bf40260096344124c4877ae1c9d95fbd0c28bba1b4beaf07a11776ac80",
  "icon-512.png": "b23b27e2aa5076d8b775a4feda9296a4198e2730863264a1a22e1933bd202c09"
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const entries=await Promise.all(ASSETS.map(async path=>{
  const url=new URL(path,ROOT).href;
  const response=await fetch(url,{cache:'reload'});
  if(!response.ok)throw Error('HTTP '+response.status+' '+path);
  const bytes=await response.clone().arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(hex!==SHA256[path])throw Error('SHA-256 '+path);
  return [url,response];
 }));
 const cache=await caches.open(CACHE);
 for(const [url,response] of entries)await cache.put(url,response);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key==='3p-beta-offline-v19-beta-r4-20261213')await caches.delete(key);await self.clients.claim();})()));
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

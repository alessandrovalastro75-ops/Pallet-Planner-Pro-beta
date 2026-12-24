const BUILD='LAB-MAIN-f1ab5724d73d';
const CACHE='3p-r6:'+self.registration.scope+':'+BUILD;
const ROOT=self.registration.scope;
const ASSETS=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const INDEX=new URL('index.html',ROOT).href;
const SHA256={
  "index.html": "539190ecb67a8f4911154814e17e6c7e53bc47062c9de236c9c6d9034e0348fd",
  "manifest.webmanifest": "fd752d8b5385241cf84e3a410136636ff9a356518b973be319e37f7803ab1e62",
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
self.addEventListener('message',event=>{
 if(event.data?.type==='3p-version')event.source?.postMessage({type:'3p-version',build:BUILD})
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 const path=new URL(ROOT).pathname;
 for(const key of await caches.keys()){
  if(key===CACHE)continue;
  const scoped=key.startsWith('3p-r6:'+ROOT+':');
  const previous=path.endsWith('/post-lab/')&&/^3p-post-lab-[0-9a-f]{16}$/.test(key);
  const production=path==='/Pallet-Planner-Pro-beta/'&&/^3p-beta-offline-v19-beta-r6-2026121[45]$/.test(key);
  if(scoped||((previous||production)&&await (await caches.open(key)).match(INDEX)))await caches.delete(key)
 }
})()));

self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||!r.url.startsWith(ROOT))return;
 const u=new URL(r.url);
 if(r.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL(INDEX).pathname)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE), cached=await cache.match(INDEX);
   if(cached)return cached;
   const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),5000);
   try{const response=await fetch(r,{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==SHA256['index.html'])throw Error('SHA-256');await cache.put(INDEX,response.clone());return response;}
   catch{return new Response('Prima apertura online necessaria. Riprova con una connessione attiva.',{status:503});}finally{clearTimeout(timer);}
  })());
 }else if(ASSETS.some(p=>u.pathname===new URL(p,ROOT).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(new URL(u.pathname,u.origin)))||fetch(r);})());
 }
});

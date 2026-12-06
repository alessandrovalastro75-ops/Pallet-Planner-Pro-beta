self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method==='GET' && e.request.mode==='navigate' && e.request.url.startsWith(self.registration.scope))e.respondWith(fetch(e.request));});

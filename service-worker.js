const BUILD='R12.2-33e58667a290'
const SHA256={"index.html":"0c0587c649464248c8376e94505d6f7b1e3a183870046d1bb332a62e942363a7","manifest.webmanifest":"e9e4877f3b2d5c56964f7ea6bfff24f857c7ade62da42e1ecc37d708bf6836c7","icon-192.png":"f4a138bf40260096344124c4877ae1c9d95fbd0c28bba1b4beaf07a11776ac80","icon-512.png":"b23b27e2aa5076d8b775a4feda9296a4198e2730863264a1a22e1933bd202c09"}
const ROOT=self.registration.scope
const PREFIX='3p-r6:'+ROOT+':'
const CACHE=PREFIX+BUILD
const assets=new Map(Object.entries(SHA256).map(([name,hash])=>[new URL(name,ROOT).href,hash]))
const index=new URL('index.html',ROOT).href

async function verified(url){
 const response=await fetch(url,{cache:'reload'})
 if(!response.ok)throw Error('HTTP '+response.status)
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())
 const actual=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 if(actual!==assets.get(url))throw Error('SHA-256 '+url)
 return response
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const entries=await Promise.all([...assets.keys()].map(async url=>[url,await verified(url)]))
 const cache=await caches.open(CACHE)
 for(const [url,response] of entries)await cache.put(url,response)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys()){
  if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name)
 }
})()))
self.addEventListener('message',event=>{
 if(event.data?.type==='3p-version')event.source?.postMessage({type:'3p-version',build:BUILD})
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search='';url.hash=''
 const key=url.href===ROOT&&event.request.mode==='navigate'?index:url.href
 if(!assets.has(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE)
  const cached=await cache.match(key)
  if(cached)return cached
  try{
   const response=await verified(key)
   await cache.put(key,response.clone())
   return response
  }catch{return new Response('Riapri online per completare l’aggiornamento.',{status:503})}
 })())
})

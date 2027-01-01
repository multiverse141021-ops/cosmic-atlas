// COSMIC ATLAS service worker. Only static, same-origin application assets are cached.
const CACHE_PREFIX="cosmic-atlas-app-";
const CACHE=CACHE_PREFIX+"alpha094-v1";
const FILES=["./index.html","./style.css?v=094","./script.js?v=094","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable.png","./icons/apple-touch-icon.png"];
const ASSETS=new Set(FILES.map(name=>new URL(name,self.registration.scope).href));
const HOME=new URL("./index.html",self.registration.scope).href;
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(CACHE_PREFIX)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin || !url.href.startsWith(self.registration.scope))return;
  // Keep the HTML and versioned static assets consistent, even offline.
  if(event.request.mode==="navigate"){
    const root=new URL("./",self.registration.scope);
    if(url.pathname!==root.pathname && url.pathname!==new URL(HOME).pathname)return;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const saved=await cache.match(HOME);
      if(saved)return saved;
      return fetch(event.request);
    })());return;
  }
  if(ASSETS.has(url.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return (await cache.match(event.request))||fetch(event.request);
    })());
  }
});

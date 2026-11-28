// Martini Scan offline support: the app keeps working without internet after it has been opened once.
const CORE="martini-core-v3",AI="martini-ai-v1";
const CORE_FILES=["./","./index.html","./manifest.webmanifest","./apple-touch-icon.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CORE).then(c=>c.addAll(CORE_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("martini-")&&k!==CORE&&k!==AI).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==location.origin)return;
  // The page itself: newest version when online, the saved copy when offline.
  if(req.mode==="navigate"||url.pathname.endsWith("/index.html")){
    e.respondWith((async()=>{
      try{
        const fresh=await fetch(req,{cache:"no-cache"});
        if(fresh.ok){const c=await caches.open(CORE);c.put("./index.html",fresh.clone());}
        return fresh;
      }catch(err){
        return (await caches.match("./index.html"))||(await caches.match("./"))||Response.error();
      }
    })());
    return;
  }
  // AI files are large: once saved they are served from the phone, never downloaded again.
  if(url.pathname.includes("/ai/")){
    e.respondWith((async()=>{
      const hit=await caches.match(req,{ignoreSearch:true});if(hit)return hit;
      const res=await fetch(req);
      if(res.ok){const c=await caches.open(AI);c.put(req,res.clone());}
      return res;
    })());
    return;
  }
  e.respondWith((async()=>{
    const hit=await caches.match(req,{ignoreSearch:true});
    const net=fetch(req).then(async res=>{if(res.ok){const c=await caches.open(CORE);c.put(req,res.clone());}return res}).catch(()=>null);
    return hit||(await net)||Response.error();
  })());
});

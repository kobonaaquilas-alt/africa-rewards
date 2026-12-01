const CACHE="afriareach-shell-v10";
const BASE=new URL(".",self.registration.scope);
const ASSETS=["","index.html","styles.css","simple.css","app.js","manifest.webmanifest","icon.svg","conditions.html","confidentialite.html"].map(path=>new URL(path,BASE).toString());
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
    return response;
  }).catch(()=>caches.match(new URL("index.html",BASE)))));
});
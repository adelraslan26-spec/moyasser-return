'use strict';
// A narrow allowlist: no accounts, API responses, downloads, APK, or OAuth pages.
const scope=self.registration.scope;
const prefix='moyasser-mobile-'+new URL(scope).pathname+'-';
const cacheName=prefix+'81221fa081717c8e';
const files=['./','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','maskable.png'];
const href=file=>new URL(file,scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const entries=await Promise.all(files.map(async name=>{
    const url=href(name),resp=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
    if(!resp.ok)throw new Error('Missing offline asset');
    if(name==='./'&&!(await resp.clone().text()).includes('name="moyasser-release" content="81221fa081717c8e"'))throw new Error('Version mismatch');
    return [url,resp];
  }));
  await Promise.all(entries.map(([url,response])=>cache.put(url,response)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.headers.has('Authorization'))return;
 const url=new URL(req.url);
 url.hash="";
 if(url.origin!==self.location.origin || !url.href.startsWith(scope))return;
 if(url.search==='?install=1'&&req.mode==='navigate')url.search='';
 if(url.href===href('index.html'))url.href=scope;
 if(!files.some(file=>href(file)===url.href))return;
 event.respondWith((async()=>{
    const cached=await (await caches.open(cacheName)).match(url.href);
    return cached||fetch(req);
 })());
});

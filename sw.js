/* V43: the entire training engine and card library are in index.html.
   A worker update must not compete with initial download or reload the UI. */
const CACHE='hk-shell-v45',PREFIX='hk-shell-';
const ENTRY='index.html';
const isAsset=url=>/\/(icons|vendor|fonts|img)\//.test(url.pathname);
function valid(req,res){
 if(!res||!res.ok||res.headers.get('content-length')==='0')return false;
 const mime=res.headers.get('content-type')||'';
 const u=new URL(typeof req==='string'?new URL(req,self.registration.scope):req.url);
 return !(/\.(js|css|json|webmanifest)$/.test(u.pathname)&&/text\/html/i.test(mime));
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const url=new URL(ENTRY,self.registration.scope);
  const response=await fetch(url,{cache:'reload'});
  if(!response.ok||!(/text\/html/i.test(response.headers.get('content-type')||'')))throw new Error('Bundled document unavailable');
  const cache=await caches.open(CACHE);
  await cache.put(ENTRY,response);await cache.add(new Request(new URL('family-v1.js',self.registration.scope),{cache:'reload'}));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 // Keep previous static caches: they may contain offline rink images.
 event.waitUntil(self.clients.claim());
});
async function fetchStore(req){
 const res=await fetch(req);
 if(valid(req,res)){const dup=res.clone();caches.open(CACHE).then(c=>c.put(req,dup)).catch(()=>{})}
 return res;
}
async function cachedAsset(req){
 const current=await caches.open(CACHE);
 let hit=await current.match(req,{ignoreSearch:true});
 if(valid(req,hit))return hit;
 // Only static assets, never old program files or documents.
 const names=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).reverse();
 for(const n of names){hit=await (await caches.open(n)).match(req,{ignoreSearch:true});if(valid(req,hit))return hit;}
 return null;
}
async function navigation(req){
 const cache=await caches.open(CACHE);
 const entry=await cache.match(ENTRY);
 const net=fetchStore(req).then(r=>valid(req,r)?r:null).catch(()=>null);
 // If internet is slow, use the known complete bundled document (not an old page).
 if(entry){
  const res=await Promise.race([net,new Promise(resolve=>setTimeout(()=>resolve(null),3000))]);
  return res||entry;
 }
 return await net||Response.error();
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==location.origin)return;
 if(req.mode==='navigate'){event.respondWith(navigation(req));return}
 if(isAsset(u)){event.respondWith(cachedAsset(req).then(hit=>hit||fetchStore(req)));return}
 event.respondWith(fetchStore(req).catch(async()=>{
  const hit=await (await caches.open(CACHE)).match(req);
  return valid(req,hit)?hit:Response.error();
 }));
});

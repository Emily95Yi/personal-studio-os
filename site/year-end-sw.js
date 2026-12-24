/* Only allowlisted static resources. Never cache APIs, photos, Memo, or exports. */
importScripts('./year-end-exploration-preload.js');
const CACHE='yiqiyihui-year-end-static-v44';
const CORE=['./year-end-projective-cards.png','./','./index.html','./entry.js','./html.js','./style.css','./tokyo.css','./year-end.css','./year-end-closing-cards.png','./year-end-config.js','./year-end-participant-config.js','./year-end-participant-model.js','./year-end-participant-navigation.js','./year-end-participant-view.js','./year-end-participant.css','./year-end-host.js','./year-end-host-player.js','./year-end-exploration-model.js','./year-end-exploration-assets.js','./year-end-exploration-preload.js','./year-end-exploration-art.js','./year-end-exploration-view.js','./year-end-exploration.js','./year-end-exploration.css','./year-end-host-timer.js','./year-end-host-config.js','./year-end-app.js','./year-end-wall.js','./year-end-view.js','./year-end-store.js','./year-end-photos.js','./year-end-export.js','./year-end-pdf-lib.js','./year-end-qrcode.js','./yiqiyihui-web-logo-dark.svg','./year-end-welcome-title.png','./year-end-welcome-poster.png',...self.EXPLORATION_ASSET_URLS];
const allowed=new Set(CORE.map(p=>new URL(p,self.registration.scope).pathname));
for(let i=1;i<=36;i++)for(const prefix of ['card','thumb'])allowed.add(new URL('./year-end-'+prefix+'-'+String(i).padStart(2,'0')+'.jpg',self.registration.scope).pathname);
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('yiqiyihui-year-end-static-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('message',e=>{
  if(e.data?.type!=='CACHE_EXPERIENCE')return;
  e.waitUntil((async()=>{
    try{
      const urls=[...CORE,...(e.data.cards||[])].map(p=>new URL(p,self.registration.scope));
      if(urls.some(u=>u.origin!==self.location.origin||!allowed.has(u.pathname)))throw new Error('图卡资源不在离线白名单中，请检查配置。');
      const cache=await caches.open(CACHE);
      for(const url of urls){
        const response=await fetch(url.href,{cache:'reload'});
        if(!response.ok||response.redirected||!response.headers.get('content-type')?.match(/javascript|text\/html|text\/css|image\/svg\+xml|image\/(jpeg|png|webp)/))throw new Error('有静态资源未能完整下载，请联网后重试。');
        await cache.put(url.href,response);
      }
      for(const url of urls)if(!(await cache.match(url.href)))throw new Error('缓存校验未通过，请重试。');
      e.ports[0].postMessage({ok:true});
    }catch(error){e.ports[0].postMessage({ok:false,error:error.message});}
  })());
});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||url.search||!allowed.has(url.pathname))return;
  // Network first keeps new versions visible. Cache is a fallback for these static assets only.
  e.respondWith(fetch(e.request).then(response=>{
    if(!response.ok)throw new Error('Static fetch failed');return response;
  }).catch(async()=>{const cached=await caches.match(e.request,{cacheName:CACHE});return cached||Response.error();}));
});

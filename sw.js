// Bump this together with the asset query strings in every HTML entry point.
const version = '75';
const prefix = 'enpage:' + self.registration.scope + ':';
const cacheName = prefix + version;
const pages = ['','features/','how-it-works/','faq/','pricing/','demo/','creator/',
  'dashboard/','signin/','about/','contact/','privacy/','terms/'];
const files = ['footer.css','styles.css','makeup.svg','review.css','app.js','platform.js','profile.js','store.js',
  'qr.js','creator-tools.js','share.js','portfolio.js','dashboard.js','firebase-db.js','release.js'].map(file => 'assets/'+file+'?v='+version);
const absolute = path => new URL(path,self.registration.scope).href;

self.addEventListener('install', event => event.waitUntil((async () => {
  // Finish the entire public shell before switching any tab to this release.
  const cache = await caches.open(cacheName);
  await Promise.all([...pages,...files].map(async path => {
    const url = new URL(absolute(path));
    url.searchParams.set('release',version);
    const response = await fetch(url,{cache:'no-store',credentials:'omit'});
    if (!response.ok || response.redirected) throw Error('Incomplete release: '+path);
    if (pages.includes(path) && !(await response.clone().text()).includes('assets/release.js?v='+version)) {
      throw Error('Mismatched release: '+path);
    }
    await cache.put(absolute(path),response);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for (const key of await caches.keys()) {
    if(key.startsWith(prefix) && key!==cacheName) await caches.delete(key);
  }
})()));

self.addEventListener('message',event=>{
  if(event.data==='enpage-version') event.source?.postMessage({type:'enpage-version',version});
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return;
  const path=request.url.slice(self.registration.scope.length);
  if(request.mode==='navigate'){
    const key=path.split(/[?#]/)[0].replace(/index\.html$/,'');
    if(!pages.includes(key)) return;
    // Network-first for HTML navigations so page switches never revert to stale cached HTML.
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      try{
        const fresh=await fetch(request,{cache:'no-store'});
        if(fresh&&fresh.ok) cache.put(absolute(key),fresh.clone()).catch(()=>{});
        return fresh;
      }catch{
        return (await cache.match(absolute(key))) || Response.error();
      }
    })());
    return;
  }
  if(!files.includes(path)) return;
  // Versioned static assets (?v=...) are immutable per release.
  event.respondWith(caches.open(cacheName).then(async cache=>
    (await cache.match(absolute(path))) || fetch(request,{cache:'no-store'})));
});

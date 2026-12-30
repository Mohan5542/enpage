// Only new, device-local accounts have this marker. A local flag cannot prove payment.
// The server handles its own identities, including verified settlements.
(() => {
  const week=7*86400000;
  let wake;
  function sweep(){
    clearTimeout(wake);
    try {
      const users=JSON.parse(localStorage.getItem('enpage_users')||'{}');
      const now=Date.now();
      let next=Infinity,changed=false,signedOut=false;
      for(const [email,user] of Object.entries(users)){
        if(user?.serverId || !Number.isSafeInteger(user?.localRegistration)) continue;
        const due=user.localRegistration+week;
        if (due>now) { next=Math.min(next,due); continue; }
        const pages=JSON.parse(localStorage.getItem('enpage_pages')||'{}');
        for (const [slug,page] of Object.entries(pages)){
          if(page?.email!==email || page.serverId) continue;
          for(const key of ['enpage_orders_v2','enpage_analytics_v2']){
            const records=JSON.parse(localStorage.getItem(key)||'{}');
            if(Object.hasOwn(records,slug)){
              delete records[slug];
              localStorage.setItem(key,JSON.stringify(records));
            }
          }
          delete pages[slug];
          localStorage.setItem('enpage_pages',JSON.stringify(pages));
        }
        delete users[email];
        changed=true;
        if(JSON.parse(localStorage.getItem('enpage_session')||'null')===email) signedOut=true;
      }
      if(changed) localStorage.setItem('enpage_users',JSON.stringify(users));
      if(signedOut){
        localStorage.removeItem('enpage_session');
        if(location.pathname.includes('/dashboard/')) location.replace('../signin/?expired=1');
      }
      if(Number.isFinite(next)) wake=setTimeout(sweep,Math.min(week,Math.max(1,next-Date.now())));
    } catch { /* Storage unavailable. Never clear unrelated data. */ }
  }
  window.enpageCheckExpiry=sweep;
  sweep();
  window.addEventListener('pageshow',sweep);
  document.addEventListener('visibilitychange',sweep);
  window.addEventListener('storage',event=>{if(event.key==='enpage_users') sweep();});
})();

// Check for a site-wide release on entry and on return from browser history.
(() => {
  if (!('serviceWorker' in navigator)) return;
  const script = new URL(document.currentScript.src);
  const version = script.searchParams.get('v');
  const root = new URL('../', script);
  const workers = navigator.serviceWorker;
  let editing = false;
  let reloading = false;
  document.addEventListener('input', e => {
    if (e.target.closest('form, [contenteditable], #liveWorkspace')) editing = true;
  }, true);
  function checkVersion() {
    workers.controller?.postMessage('enpage-version');
  }
  workers.addEventListener('message', event => {
    const data = event.data;
    if (data?.type !== 'enpage-version' || Number(data.version) <= Number(version) || reloading || editing) return;
    reloading = true;
    location.reload();
  });
  workers.addEventListener('controllerchange', checkVersion);
  window.addEventListener('pageshow', e => {
    if (e.persisted) checkVersion();
  });
  const adminUrl = new URL('admin/', root).href;
  document.addEventListener('click', e => {
    if (e.target && e.target.closest && e.target.closest('.ep-foot-c')) {
      location.href = adminUrl;
    }
  });
  workers.register(new URL('sw.js', root), {scope:root.href, updateViaCache:'none'})
    .then(reg => {
      if (!reg.installing && !reg.waiting) checkVersion();
    }).catch(() => {}); // Ordinary links still work without worker support.
})();

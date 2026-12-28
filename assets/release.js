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
  workers.register(new URL('sw.js', root), {scope:root.href, updateViaCache:'none'})
    .then(reg => {
      if (!reg.installing && !reg.waiting) checkVersion();
    }).catch(() => {}); // Ordinary links still work without worker support.
})();

// Don't hydrate an editor from a stale account hint on a shared browser.
(async () => {
  const main = document.querySelector('main');
  const status = document.getElementById('sessionCheck');
  const signIn = () => {
    localStorage.removeItem('enpage_session');
    location.replace('../signin/'+location.search);
  };
  const load = file => new Promise((resolve,reject)=>{
    const script = document.createElement('script');
    script.src = '../assets/'+file+'.js?v=61';
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  });
  try {
    const email = JSON.parse(localStorage.getItem('enpage_session'));
    const user = JSON.parse(localStorage.getItem('enpage_users') || '{}')[email];
    if (!email || !user) return signIn();
    if (user.serverId) {
      const owner = await epRequest('session');
      if (owner.id !== user.serverId) return signIn();
      window.enpageReservedSlug = owner.slug;
      window.enpagePaid = owner.paid===true;
      window.enpageCheckout = owner.checkout;
      window.enpageMethods = owner.methods || [];
      window.enpagePendingPlan = owner.pendingPlan;
      // A gateway return can arrive before its server notification.
      if (!owner.paid && owner.pendingPlan) {
        let attempts=0;
        async function checkSettlement(){
          if(document.hidden) return;
          try {
            const fresh=await epRequest('session');
            if(fresh.id!==user.serverId) return signIn();
            if(fresh.paid===true) return location.replace(location.pathname);
          } catch(error) {
            if(error.status===401) return signIn();
          }
          if(++attempts<40) timer=setTimeout(checkSettlement,3000);
          else {
            const notice=document.getElementById('paymentNotice');
            if(notice) notice.textContent='Payment not confirmed yet. If you paid, refresh to check again before making another payment.';
          }
        }
        let timer=setTimeout(checkSettlement,2000);
        document.addEventListener('visibilitychange',()=>{
          clearTimeout(timer);
          if(!document.hidden) checkSettlement();
        });
      }
      window.enpageExpires = owner.expires;
      if (!owner.paid && owner.expires) {
        const verifyExpiry=async()=>{
          try {
            const fresh=await epRequest('session');
            if (fresh.paid) location.reload();
          } catch(error) {
            if(error.status===401) signIn();
          }
        };
        setTimeout(verifyExpiry, Math.max(1000,owner.expires-Date.now()+1000));
      }
    } else {
      if (Number.isSafeInteger(user.localRegistration)) {
        window.enpageExpires=user.localRegistration+7*86400000;
        if(Date.now()>=window.enpageExpires){window.enpageCheckExpiry?.();return signIn();}
      }
      try {
        await epRequest('status');
        return signIn();
      } catch(error) {
        if(error.status!==404) throw error;
      }
    }
    window.addEventListener('storage',event=>{
      if (!event.key || event.key==='enpage_session') location.reload();
    });
    window.addEventListener('pageshow',event=>{
      if(event.persisted) location.reload();
    });
    await load('platform');
    await load('portfolio');
    main.hidden=false;
    status.remove();
  } catch(error) {
    if(error.status===401) return signIn();
    status.textContent='Unable to open the dashboard. Please reload to retry.';
  }
})();

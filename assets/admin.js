(()=>{
  const $=id=>document.getElementById(id);
  const login=$('adminLogin'),panel=$('panel'),list=$('requests'),status=$('status');
  const resetBox=$('resetBox'),changePassBox=$('changePassBox');
  let generation=0,records=[],stopWatching,hasServerCached=false;

  async function checkBackend(){
    if(location.hostname.endsWith('.github.io'))return false;
    try{
      await epRequest('status');
      return true;
    }catch(e){
      if(e.status===404)return false;
      throw e;
    }
  }
  let backendPromise=checkBackend();
  function getBackend(){
    return backendPromise.catch(err=>{
      backendPromise=checkBackend();
      return backendPromise.catch(()=>{throw err;});
    });
  }

  async function getFirebase(){
    try{
      return await Promise.race([
        Promise.resolve(window.EnpageFirebaseReady),
        new Promise(resolve=>setTimeout(()=>resolve(null),5000))
      ]);
    }catch{return null;}
  }

  function wirePasswordEyes(){
    document.querySelectorAll('[data-toggle-pass]').forEach(btn=>{
      btn.onclick=()=>{
        const input=$(btn.dataset.togglePass);
        if(!input)return;
        const show=input.type==='password';
        input.type=show?'text':'password';
        btn.classList.toggle('off',show);
        btn.setAttribute('aria-label',show?'Hide password':'Show password');
        const label=btn.querySelector('span');
        if(label)label.textContent=show?'Hide':'Show';
      };
    });
  }
  wirePasswordEyes();

  function maskAllPasswords(){
    document.querySelectorAll('[data-toggle-pass]').forEach(btn=>{
      const input=$(btn.dataset.togglePass);
      if(input)input.type='password';
      btn.classList.remove('off');
      btn.setAttribute('aria-label','Show password');
      const label=btn.querySelector('span');
      if(label)label.textContent='Show';
    });
  }

  function sortRows(rows){
    return [...rows].sort((a,b)=>
      (b.state==='pending')-(a.state==='pending') ||
      (b.submitted||b.last||b.created||0)-(a.submitted||a.last||a.created||0)
    );
  }

  function display(){
    const term=$('findUser').value.trim().toLowerCase(),filter=$('paymentFilter').value;
    const rows=records.filter(r=>(!filter||r.state===filter)&&[r.name,r.slug,r.email,r.phone,r.utr,r.payer,...(r.history||[]).map(h=>h.utr)].join(' ').toLowerCase().includes(term));
    $('totals').textContent=records.length+' accounts · '+records.filter(r=>r.state==='pending').length+' awaiting review · '+records.filter(r=>r.state==='approved').length+' approved';
    list.replaceChildren(...rows.map(card));
    if(!rows.length)list.textContent='No matching accounts.';
  }
  $('findUser').oninput=$('paymentFilter').onchange=display;

  const date=value=>value?new Date(value).toLocaleString():'—';
  function hide(message){
    stopWatching?.();stopWatching=null;
    generation++;records=[];$('totals').textContent='';
    if($('adminWho'))$('adminWho').textContent='';
    if($('linkGoogleWrap'))$('linkGoogleWrap').hidden=true;
    if(changePassBox)changePassBox.hidden=true;
    panel.hidden=true;
    list.replaceChildren();
    login.reset();
    maskAllPasswords();
    login.hidden=false;
    if(resetBox)resetBox.hidden=true;
    status.textContent=message;
  }

  async function submitDecision(r,decision){
    if(r.source==='firebase'){
      const fb=await getFirebase();
      if(!fb?.available)throw Error('Firebase unavailable');
      return fb.reviewer('review',{id:r.id,decision,utr:r.utr});
    }
    return epRequest('admin/review','POST',{id:r.id,decision,utr:r.utr});
  }

  function card(r){
    const article=document.createElement('article');
    const title=document.createElement('h2');
    title.textContent=(r.name||r.email||'Account')+' · '+r.state;
    article.append(title);
    const total=r.amount!=null && Number.isFinite(Number(r.amount))?'₹'+Number(r.amount).toLocaleString('en-IN'):'—';
    const fields=document.createElement('dl');
    for(const [label,value] of Object.entries({
      'Email':r.email,'Username':r.slug,'Mobile':r.phone,'Location':r.address,
      'Payer UPI ID':r.payer,'Plan':r.plan,'Total':total,
      'UTR':r.utr,'Submitted':date(r.submitted),'Reviewed':date(r.reviewed),
      'Registered':date(r.created),'Last login':date(r.last),
      'Sign-in method':r.provider || (r.source==='server'?'server account':'')
    })){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value||'—';fields.append(dt,dd);
    }
    article.append(fields);
    if(r.history?.length){
      const more=document.createElement('details'),head=document.createElement('summary');
      head.textContent='Previous references ('+r.history.length+')';more.append(head);
      for(const old of r.history){
        const line=document.createElement('p');
        line.textContent=[date(old.submitted),old.plan,old.amount?'₹'+old.amount:'',old.utr].filter(Boolean).join(' · ');
        more.append(line);
      }
      article.append(more);
    }
    if(r.state==='pending') for(const decision of ['approve','reject']){
      const button=document.createElement('button');
      button.className='btn '+(decision==='approve'?'btn-clay':'btn-ghost');
      button.textContent=decision==='approve'?'Approve payment':'Reject reference';
      button.onclick=async()=>{
        if(!confirm(decision==='approve'?'Verified ₹'+r.amount+' and UTR '+r.utr+' in your bank account? Activate '+r.email+'?':'Reject this reference? The original deadline applies. No refund is sent automatically.'))return;
        article.inert=true;
        try{
          await submitDecision(r,decision);
          await refresh();
        }catch(e){
          article.inert=false;
          if(e.status===401)hide('Session expired.');
          else alert('Unable to update this payment. Refresh and check its status.');
        }
      };
      article.append(button);
    }
    return article;
  }

  function showPanel({rows,signedEmail,serverOk,fbOk,hasServer,fbAvailable,fbError}){
    $('rulesHelp').hidden=fbError?.code!=='permission-denied';
    $('adminSetup').hidden=true;
    if(resetBox)resetBox.hidden=true;
    login.hidden=true;login.reset();
    maskAllPasswords();
    panel.hidden=false;
    if($('adminWho'))$('adminWho').textContent=signedEmail?'Signed in as '+signedEmail:'';
    if($('linkGoogleWrap'))$('linkGoogleWrap').hidden=!(hasServer && fbAvailable && !fbOk);
    if($('toggleChangePass'))$('toggleChangePass').hidden=!serverOk;
    if(changePassBox && !serverOk)changePassBox.hidden=true;
    status.textContent='';
    records=sortRows(rows);
    display();
  }

  async function refresh({justSignedIn=false}={}){
    const current=++generation;
    try{
      const hasServer=await getBackend();
      hasServerCached=Boolean(hasServer);
      let serverRows=[],serverOk=false,signedEmail='';

      if(hasServer){
        try{
          const res=await epRequest('admin/reviews');
          if(current!==generation)return false;
          serverOk=true;
          serverRows=Array.isArray(res.rows)?res.rows:[];
          signedEmail=res.adminEmail||'';
          showPanel({rows:serverRows,signedEmail,serverOk:true,fbOk:false,hasServer,fbAvailable:false,fbError:null});
        }catch(e){
          if(e.status!==401)throw e;
        }
      }

      const fb=await getFirebase();
      if(current!==generation)return serverOk;
      let fbRows=[],fbOk=false,fbError=null;

      if(fb?.available){
        if($('linkGoogleWrap') && serverOk)$('linkGoogleWrap').hidden=false;
        try{
          const fbUser=await fb.waitForAuth();
          if(current!==generation)return serverOk;
          if(fbUser && fb.isAdminEmail?.(fbUser.email)){
            if(hasServer && !serverOk){
              try{
                const idToken=await fbUser.getIdToken();
                await epRequest('admin/login','POST',{google:true,idToken});
                const res=await epRequest('admin/reviews');
                if(current!==generation)return false;
                serverOk=true;
                serverRows=Array.isArray(res.rows)?res.rows:[];
                signedEmail=res.adminEmail||fbUser.email;
              }catch{}
            }
            try{
              const fbRes=await fb.reviewer('reviews');
              if(current!==generation)return serverOk;
              fbOk=true;
              fbRows=Array.isArray(fbRes.rows)?fbRes.rows:[];
              signedEmail=signedEmail||fbUser.email;
            }catch(e){
              fbError=e;
              if(!hasServer && !serverOk)throw e;
            }
          }
        }catch(e){
          fbError=e;
          if(!hasServer && !serverOk)throw e;
        }
      }

      if(current!==generation)return serverOk || fbOk;
      if(!serverOk && !fbOk){
        $('rulesHelp').hidden=fbError?.code!=='permission-denied';
        if(justSignedIn){
          status.textContent='Sign-in verified, but the browser blocked the session cookie in this preview frame. Open /admin/ in a full browser tab or enable cookies for this site.';
          return false;
        }
        if(!login.hidden){status.textContent='';return false;}
        hide(fbError?.code==='permission-denied'?'Signed in, but Firestore has not granted admin access. Check the rules for the named database.':'');
        return false;
      }

      showPanel({
        rows:[...serverRows,...fbRows],
        signedEmail,
        serverOk,
        fbOk,
        hasServer,
        fbAvailable:Boolean(fb?.available),
        fbError
      });

      if(!stopWatching && fbOk && fb?.watchAdmin) stopWatching=fb.watchAdmin(()=>refresh());
      return true;
    }catch(e){
      if(current!==generation)return false;
      if(e.status!==401)console.error('Review loading failed',e.code||e.name);
      $('rulesHelp').hidden=e.code!=='permission-denied';
      if(e.status===401 && !login.hidden){
        status.textContent=justSignedIn?'Session verification failed. Open /admin/ in a new browser tab or retry.':'';
        return false;
      }
      hide(e.status===401?'':e.code==='permission-denied'?'Signed in, but Firestore has not granted admin access. Check the rules for the named database.':'Cannot load accounts. Please retry.');
      return false;
    }
  }

  async function enter(google=false){
    const password=$('adminPass').value;
    const email=$('adminMail').value.trim().toLowerCase();
    const signInBtn=$('adminSignInBtn'),googleBtn=$('googleAdmin');
    if(signInBtn)signInBtn.disabled=true;
    if(googleBtn)googleBtn.disabled=true;
    status.textContent='Signing in…';
    try{
      const hasServer=await getBackend();
      if(google){
        const fb=await getFirebase();
        if(!fb?.available)throw Error('Google sign-in is currently unavailable. Check your connection or sign in with email and password.');
        const res=await fb.reviewer('login',{google:true});
        if(hasServer) await epRequest('admin/login','POST',{google:true,idToken:res.idToken});
        await refresh({justSignedIn:true});
        return;
      }

      if(hasServer){
        await epRequest('admin/login','POST',{email,password});
        $('adminPass').value='';
        await refresh({justSignedIn:true});
        return;
      }

      const fb=await getFirebase();
      if(!fb?.available)throw Error('Cannot reach Firebase. Please retry.');
      await fb.reviewer('login',{email,password});
      $('adminPass').value='';
      await refresh({justSignedIn:true});
    }catch(err){
      $('domainHelp').hidden=err?.code!=='auth/unauthorized-domain';
      if(err?.status===401){
        status.textContent='Wrong administrator email or password. Use the eye button to verify your password, or use Google sign-in.';
        return;
      }
      if(err?.code==='auth/invalid-credential'||err?.code==='auth/user-not-found'||err?.code==='auth/wrong-password'){
        status.textContent='Check your administrator email and password. Use Set or reset password or Google sign-in.';
        return;
      }
      status.textContent=err?.status===429?'Too many attempts. Wait a few minutes and retry.':err?.status===503?'Server admin credentials are not configured yet.':err?.code==='auth/unauthorized-domain'?'Add this site to Firebase Authentication authorized domains.':err?.code==='auth/operation-not-allowed'?'Enable Google sign-in in Firebase Authentication.':err?.message?.startsWith('Use ')||err?.message?.startsWith('Google sign-in')?err.message:'Check your administrator email and password, or continue with Google.';
    }finally{
      if(signInBtn)signInBtn.disabled=false;
      if(googleBtn)googleBtn.disabled=false;
    }
  }

  login.onsubmit=e=>{e.preventDefault();enter(false);};
  $('googleAdmin').onclick=()=>enter(true);

  if($('linkGoogleBtn')){
    $('linkGoogleBtn').onclick=()=>enter(true);
  }

  $('resetAdmin').onclick=()=>{
    if(!resetBox)return;
    const show=resetBox.hidden;
    resetBox.hidden=!show;
    if(show){
      const typed=$('adminMail').value.trim();
      $('resetMail').value=typed||'saimohan5942@gmail.com';
      $('resetNewPass').value='';
      $('resetConfirmPass').value='';
      status.textContent='';
    }
  };
  if($('resetCancelBtn'))$('resetCancelBtn').onclick=()=>{resetBox.hidden=true;};

  if($('resetGoogleBtn')){
    $('resetGoogleBtn').onclick=async()=>{
      const hasServer=await getBackend();
      const email=$('resetMail').value.trim().toLowerCase();
      const newPassword=$('resetNewPass').value;
      const confirmPass=$('resetConfirmPass').value;
      if(!hasServer){
        status.textContent='Server password reset is only needed when running with the backend. Use Firebase reset email for static hosting.';
        return;
      }
      if(newPassword.length<8){status.textContent='New password must be at least 8 characters.';return;}
      if(newPassword!==confirmPass){status.textContent='Passwords do not match.';return;}
      const fb=await getFirebase();
      if(!fb?.available){status.textContent='Google sign-in is unavailable. Check your connection.';return;}
      status.textContent='Verifying Google account…';
      try{
        const res=await fb.reviewer('login',{google:true});
        await epRequest('admin/reset','POST',{email:email||res.email,newPassword,idToken:res.idToken});
        $('resetNewPass').value='';$('resetConfirmPass').value='';
        resetBox.hidden=true;
        status.textContent='Password updated and signed in.';
        await refresh({justSignedIn:true});
      }catch(err){
        status.textContent=err?.status===403?'Only authorized administrator emails can be reset.':err?.message||'Could not reset password via Google.';
      }
    };
  }

  if($('resetEmailBtn')){
    $('resetEmailBtn').onclick=async()=>{
      const fb=await getFirebase();
      if(!fb?.available){status.textContent='Firebase is unavailable right now.';return;}
      const email=$('resetMail').value.trim();
      status.textContent='Sending reset email…';
      try{
        await fb.reviewer('reset',{email});
        status.textContent='Check your administrator inbox and spam folder for the Firebase password reset email.';
      }catch{
        status.textContent='Could not send reset email. Try Continue with Google instead.';
      }
    };
  }

  if($('toggleChangePass')){
    $('toggleChangePass').onclick=()=>{
      if(!changePassBox)return;
      changePassBox.hidden=!changePassBox.hidden;
      if(!changePassBox.hidden){$('cpNewPass').value='';$('cpConfirmPass').value='';}
    };
  }
  if($('cpCancelBtn'))$('cpCancelBtn').onclick=()=>{changePassBox.hidden=true;};
  if($('cpSaveBtn')){
    $('cpSaveBtn').onclick=async()=>{
      const newPassword=$('cpNewPass').value,confirmPass=$('cpConfirmPass').value;
      if(newPassword.length<8){status.textContent='New password must be at least 8 characters.';return;}
      if(newPassword!==confirmPass){status.textContent='Passwords do not match.';return;}
      status.textContent='Updating password…';
      try{
        await epRequest('admin/reset','POST',{newPassword});
        $('cpNewPass').value='';$('cpConfirmPass').value='';
        changePassBox.hidden=true;
        status.textContent='Admin password updated.';
      }catch(err){
        status.textContent=err?.status===401?'Session expired. Sign in again.':'Could not update password.';
      }
    };
  }

  if($('purgeExpiredBtn')){
    $('purgeExpiredBtn').onclick=async()=>{
      if(!confirm('Delete all unpaid accounts whose 7-day setup window has expired?'))return;
      status.textContent='Checking and deleting expired unpaid accounts…';
      let total=0;
      try{
        const hasServer=await getBackend();
        if(hasServer){
          const res=await epRequest('admin/purge','POST');
          total+=Number(res?.removed||0);
        }
        const fb=await getFirebase();
        const fbUser=fb?.available?await fb.waitForAuth():null;
        if(fbUser && fb.isAdminEmail?.(fbUser.email)){
          const fbRes=await fb.reviewer('purge');
          total+=Number(fbRes?.removed||0);
        }
        await refresh();
        status.textContent=total?total+' expired unpaid account(s) deleted.':'No expired unpaid accounts found.';
      }catch(err){
        status.textContent=err?.status===401?'Session expired. Sign in again.':'Could not purge expired accounts.';
      }
    };
  }

  $('copyRules').onclick=async()=>{
    try{
      const response=await fetch('../firestore.rules',{cache:'no-store'});
      const rules=await response.text();
      if(!response.ok||!rules.startsWith('rules_version'))throw Error();
      await navigator.clipboard.writeText(rules);
      $('copyRules').textContent='Rules copied';
    }catch{status.textContent='Use the rules file link below.';}
  };
  $('refresh').onclick=()=>refresh();
  $('exit').onclick=async()=>{
    hide('Signing out…');
    try{
      if(hasServerCached)await epRequest('admin/logout','POST').catch(()=>{});
      const fb=await getFirebase();
      if(fb?.available)await fb.reviewer('logout').catch(()=>{});
      hide('Signed out.');
    }catch{status.textContent='Could not end this session. Reload and sign out again.';}
  };
  window.addEventListener('pagehide',()=>hide(''));
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});

  getBackend().then(async server=>{
    hasServerCached=Boolean(server);
    if(server) await refresh();
    else{
      $('adminSetup').hidden=false;
      status.textContent='';
      const fb=await getFirebase();
      if(fb?.available && await fb.waitForAuth()) await refresh();
    }
  }).catch(()=>{status.textContent='Account service unavailable. Retry shortly.';});
})();
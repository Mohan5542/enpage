(()=>{
  const $=id=>document.getElementById(id);
  const login=$('adminLogin'),panel=$('panel'),list=$('requests'),status=$('status');
  const resetBox=$('resetBox'),changePassBox=$('changePassBox');
  let generation=0,records=[],stopWatching,hasServerCached=false,fbCached=null;

  async function checkBackend(){
    const host=location.hostname.toLowerCase();
    if(host.endsWith('.github.io')||host.endsWith('.vercel.app'))return false;
    try{
      const res=await epRequest('status');
      return Boolean(res && res.ok===true);
    }catch(e){
      if(e?.status===403||e?.status===404||e?.status===405||e?.status===501||e?.nonJson)return false;
      if(e?.name==='SyntaxError'||/not valid JSON|Unexpected token|HTML instead of JSON|invalid JSON/i.test(String(e?.message||'')))return false;
      return false;
    }
  }
  let backendPromise=checkBackend();
  function getBackend(){
    return backendPromise;
  }

  async function getFirebase(){
    if(fbCached?.available)return fbCached;
    try{
      const api=await Promise.race([
        Promise.resolve(window.EnpageFirebaseReady),
        new Promise(resolve=>setTimeout(()=>resolve(null),15000))
      ]);
      if(api?.available)fbCached=api;
      return api;
    }catch(err){
      return {available:false,error:err};
    }
  }

  function showDomainHelp(){
    const box=$('domainHelp');
    if(!box)return;
    box.hidden=false;
    if(!box.dataset.hostShown && location.hostname){
      const note=document.createElement('span');
      note.textContent=' Current domain: '+location.hostname+'.';
      box.append(note);
      box.dataset.hostShown='1';
    }
  }

  function formatLoginError(err,{google=false,hasServer=false,email=''}={}){
    const code=String(err?.code||'');
    const msg=String(err?.message||'');
    if(err?.status===401){
      return google
        ? 'Google account verification failed on the server. Make sure you chose saimohan5942@gmail.com or saimohan5542@gmail.com.'
        : 'Wrong administrator email or password. Use the eye button to check your password, or continue with Google.';
    }
    if(err?.status===403) return 'Sign-in request was blocked (403). Open /admin/ in a normal browser tab and try again.';
    if(err?.status===429) return 'Too many attempts. Wait a few minutes and retry.';
    if(err?.status===503) return 'Server admin credentials are not configured yet.';
    if(err?.status>=500) return 'Server error ('+err.status+') during sign-in. Please retry shortly.';
    if(code==='auth/popup-blocked') return 'Your browser blocked the Google sign-in popup. Allow popups for this site and click Continue with Google again (or open /admin/ in a new browser tab).';
    if(code==='auth/popup-closed-by-user') return 'Google sign-in popup was closed before finishing. Click Continue with Google and complete sign-in.';
    if(code==='auth/cancelled-popup-request') return 'Another sign-in popup interrupted this one. Click Continue with Google again.';
    if(code==='auth/unauthorized-domain') return 'Add this domain ('+(location.hostname||'current site')+') to Firebase Authentication Authorized domains below.';
    if(code==='auth/operation-not-allowed'){
      return google
        ? 'Google sign-in is disabled in Firebase Authentication. Enable Google under Sign-in method.'
        : 'Email/password sign-in is disabled in Firebase Authentication. Enable Email/Password under Sign-in method, or continue with Google.';
    }
    if(code==='auth/network-request-failed') return 'Network error contacting Firebase. Check your internet connection and retry.';
    if(code==='auth/too-many-requests') return 'Too many failed attempts. Wait a few minutes, or use Set or reset password / Continue with Google.';
    if(code==='auth/user-disabled') return 'This administrator account is disabled in Firebase Authentication.';
    if(code==='auth/invalid-email') return 'Enter a valid administrator email address.';
    if(code==='auth/web-storage-unsupported'||code==='auth/operation-not-supported-in-this-environment'){
      return 'This browser window blocks sign-in storage. Open /admin/ in a regular browser tab and retry.';
    }
    if(code==='auth/invalid-api-key'||code.startsWith('auth/api-key-not-valid')){
      return 'Firebase configuration error ('+code+'). Check firebase-applet-config.json.';
    }
    if(code==='auth/invalid-credential'||code==='auth/user-not-found'||code==='auth/wrong-password'){
      return hasServer
        ? 'Wrong administrator email or password. Use the eye button to check your password, or continue with Google.'
        : 'Firebase could not match that email and password. If you have not set a Firebase password for '+(email||'this admin email')+' yet, click "Set or reset password" → "Send Firebase reset email", or use Continue with Google.';
    }
    if(err?.nonJson||err?.name==='SyntaxError'||/not valid JSON|Unexpected token|HTML instead of JSON|invalid JSON/i.test(msg)){
      return 'This site does not have an API backend. Refresh and sign in with Continue with Google or your Firebase admin password.';
    }
    if(/^(Use |Verify |Google |Firebase |Cannot reach )/.test(msg)) return msg;
    const detail=code||err?.status||msg;
    return detail
      ? 'Sign-in failed ('+detail+'). Please retry or continue with Google.'
      : 'Check your administrator email and password, or continue with Google.';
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

  const PLAN_BREAKDOWN={
    starter:'Launch (₹14,999 + ₹1,499/mo IN · $299 + $29/mo Global)',
    complete:'Complete (₹29,999 + ₹2,499/mo IN · $599 + $49/mo Global)',
    growth:'Growth (₹59,999 + ₹4,999/mo IN · $1,199 + $99/mo Global)'
  };
  const AUDIT_KEY='enpage_admin_audit';
  function readAudit(){
    try{const list=JSON.parse(localStorage.getItem(AUDIT_KEY)||'[]');return Array.isArray(list)?list:[];}catch{return [];}
  }
  function renderAudit(){
    const ul=$('auditLogList');if(!ul)return;
    const entries=readAudit();
    if(!entries.length){ul.innerHTML='<li>No actions logged on this device yet.</li>';return;}
    ul.replaceChildren(...entries.slice(0,30).map(e=>{
      const li=document.createElement('li');
      li.textContent=new Date(e.at).toLocaleString()+' — '+e.action+(e.detail?' ('+e.detail+')':'');
      return li;
    }));
  }
  function logAudit(action,detail=''){
    try{
      const next=[{at:Date.now(),action,detail},...readAudit()].slice(0,50);
      localStorage.setItem(AUDIT_KEY,JSON.stringify(next));
      renderAudit();
    }catch{}
  }
  function csvCell(v){
    let s=String(v??'').replace(/\r?\n/g,' ');
    if(/^[=+\-@\t]/.test(s)) s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function exportCsv(){
    const headers=['Name','Email','Username','Mobile','Location','Status','Method','Plan','Currency','Amount','Reference','Submitted','Reviewed','Registered'];
    const lines=[headers.map(csvCell).join(',')];
    for(const r of records){
      lines.push([r.name,r.email,r.slug,r.phone,r.address,r.state,r.method||'upi',r.plan,r.currency||'INR',r.amount??'',r.utr,date(r.submitted),date(r.reviewed),date(r.created)].map(csvCell).join(','));
    }
    const blob=new Blob([lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='enpage-accounts-'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    logAudit('Exported CSV',records.length+' accounts');
  }

  function display(){
    const term=$('findUser').value.trim().toLowerCase(),filter=$('paymentFilter').value;
    const rows=records.filter(r=>(!filter||r.state===filter)&&[r.name,r.slug,r.email,r.phone,r.utr,r.payer,...(r.history||[]).map(h=>h.utr)].join(' ').toLowerCase().includes(term));
    const pending=records.filter(r=>r.state==='pending').length;
    const approvedRows=records.filter(r=>r.state==='approved');
    const expiredCount=records.filter(r=>r.state==='expired').length;
    $('totals').textContent=records.length+' accounts · '+pending+' awaiting review · '+approvedRows.length+' approved'+(expiredCount?' · '+expiredCount+' expired':'');
    if($('revenueSummary')){
      const sumInr=approvedRows.filter(r=>String(r.currency||'INR').toUpperCase()!=='USD').reduce((s,r)=>s+(Number(r.amount)||0),0);
      const sumUsd=approvedRows.filter(r=>String(r.currency||'').toUpperCase()==='USD').reduce((s,r)=>s+(Number(r.amount)||0),0);
      $('revenueSummary').textContent='Approved revenue totals: ₹'+sumInr.toLocaleString('en-IN')+' INR · $'+sumUsd.toLocaleString('en-US')+' USD';
    }
    list.replaceChildren(...rows.map(card));
    if(!rows.length)list.textContent='No matching accounts.';
    renderAudit();
  }
  $('findUser').oninput=$('paymentFilter').onchange=display;
  if($('exportCsvBtn'))$('exportCsvBtn').onclick=exportCsv;

  const date=value=>value?new Date(value).toLocaleString():'—';
  function hide(message){
    stopWatching?.();stopWatching=null;
    generation++;records=[];$('totals').textContent='';
    if($('revenueSummary'))$('revenueSummary').textContent='';
    if($('adminWho'))$('adminWho').textContent='';
    if($('linkGoogleWrap'))$('linkGoogleWrap').hidden=true;
    if(changePassBox)changePassBox.hidden=true;
    if($('paymentSettingsBox'))$('paymentSettingsBox').hidden=true;
    if($('purgeConfirmBox'))$('purgeConfirmBox').hidden=true;
    panel.hidden=true;
    list.replaceChildren();
    login.reset();
    maskAllPasswords();
    login.hidden=false;
    if(resetBox)resetBox.hidden=true;
    status.textContent=message;
  }

  async function submitDecision(r,decision,reason=''){
    if(r.source==='firebase'){
      const fb=await getFirebase();
      if(!fb?.available)throw Error('Firebase unavailable');
      return fb.reviewer('review',{id:r.id,decision,utr:r.utr,reason});
    }
    return epRequest('admin/review','POST',{id:r.id,decision,utr:r.utr,reason});
  }

  const METHOD_LABELS={upi:'UPI',paypal:'PayPal',card:'Card / Link',bank:'Bank / Wise'};
  function fmtReceiptAmount(amount,currency){
    if(amount==null || !Number.isFinite(Number(amount))) return '—';
    const isUsd=String(currency||'INR').toUpperCase()==='USD';
    return isUsd?'$'+Number(amount).toLocaleString('en-US')+' USD':'₹'+Number(amount).toLocaleString('en-IN');
  }
  function populatePaySettings(cfg){
    if(!cfg)return;
    if($('psUpiVpa'))$('psUpiVpa').value=cfg.upiVpa||'';
    if($('psUpiPayee'))$('psUpiPayee').value=cfg.upiPayee||'';
    if($('psPaypalMe'))$('psPaypalMe').value=cfg.paypalMe||'';
    if($('psPaypalEmail'))$('psPaypalEmail').value=cfg.paypalEmail||'';
    if($('psCardLink'))$('psCardLink').value=cfg.cardLink||'';
    if($('psBankInstructions'))$('psBankInstructions').value=cfg.bankInstructions||'';
  }
  function card(r){
    const article=document.createElement('article');
    const title=document.createElement('h2');
    title.textContent=(r.name||r.email||'Account')+' · '+r.state;
    article.append(title);
    const payCur=String(r.currency||'INR').toUpperCase();
    const payMethod=METHOD_LABELS[r.method]||METHOD_LABELS.upi;
    const total=fmtReceiptAmount(r.amount,payCur);
    const fields=document.createElement('dl');
    const BILLING_LABELS={monthly:'Monthly care',split50:'50% setup deposit (India)',founding:'Founding Coach Offer'};
    const planText=PLAN_BREAKDOWN[String(r.plan||'').toLowerCase()]||r.plan;
    const entries = {
      'Email':r.email,'Username':r.slug,'Mobile':r.phone,'Location':r.address,
      'Payment method':payMethod,'Payer ID / Email':r.payer,'Plan':planText,
      'Billing option':BILLING_LABELS[String(r.billingOption||'monthly').toLowerCase()]||'Monthly care',
      'Total':total,
      'Reference / UTR':r.utr
    };
    if(r.rejectReason || r.reason) entries['Rejection reason'] = r.rejectReason || r.reason;
    Object.assign(entries, {
      'Submitted':date(r.submitted),'Reviewed':date(r.reviewed),
      'Registered':date(r.created),'Last login':date(r.last),
      'Sign-in method':r.provider || (r.source==='server'?'server account':'')
    });
    for(const [label,value] of Object.entries(entries)){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value||'—';fields.append(dt,dd);
    }
    article.append(fields);
    if(r.history?.length){
      const more=document.createElement('details'),head=document.createElement('summary');
      head.textContent='Previous references ('+r.history.length+')';more.append(head);
      for(const old of r.history){
        const line=document.createElement('p');
        line.textContent=[date(old.submitted),old.plan,old.amount?fmtReceiptAmount(old.amount,old.amount<=1200?'USD':'INR'):'',old.utr].filter(Boolean).join(' · ');
        more.append(line);
      }
      article.append(more);
    }
    if(r.state==='pending') for(const decision of ['approve','reject']){
      const button=document.createElement('button');
      button.className='btn '+(decision==='approve'?'btn-clay':'btn-ghost');
      button.textContent=decision==='approve'?'Approve payment':'Reject reference';
      button.onclick=async()=>{
        let reason = '';
        if(decision==='approve'){
          if(!confirm('Verified '+total+' via '+payMethod+' (ref '+r.utr+') in your account? Activate '+r.email+'?'))return;
        }else{
          reason = prompt('Enter rejection reason for customer (e.g. Reference not found in bank account / Invalid amount):', 'Reference / UTR not found in bank account');
          if(reason === null) return;
        }
        article.inert=true;
        try{
          await submitDecision(r,decision,reason);
          logAudit(decision==='approve'?'Approved payment':'Rejected reference',(r.email||r.slug)+' · '+total+(reason?' · Reason: '+reason:''));
          if(decision==='reject' && r.email){
            const mailSubject = encodeURIComponent('Update on your Enpage payment verification');
            const mailBody = encodeURIComponent(`Hi ${r.name || 'Creator'},\n\nWe were unable to verify your payment reference (${r.utr || '—'}).\nReason: ${reason || 'Reference not found in account'}\n\nPlease check your transaction receipt or reply with a payment screenshot so we can help activate your account.\n\nBest regards,\nEnpage Admin Team`);
            const mailLink = `mailto:${encodeURIComponent(r.email)}?subject=${mailSubject}&body=${mailBody}`;
            if(confirm(`Reference marked as rejected.\nWould you like to send an email notification to ${r.email} now?`)){
              window.open(mailLink, '_blank');
            }
          }
          await refresh();
        }catch(e){
          article.inert=false;
          if(e.status===401)hide('Session expired.');
          else alert('Unable to update this payment. Refresh and check its status.');
        }
      };
      article.append(button);
    }
    if(r.state==='approved'){
      const upWrap=document.createElement('div');
      upWrap.style.cssText='display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.75rem;padding-top:.75rem;border-top:1px solid rgba(40,35,30,.12)';
      const sel=document.createElement('select');
      sel.setAttribute('aria-label','Change plan');
      sel.style.cssText='padding:.45rem .65rem;border:1px solid rgba(40,35,30,.22);border-radius:6px;background:#fff;font:inherit;font-size:.9rem';
      [['starter','Launch (₹14,999+₹1,499/mo · $299+$29/mo)'],['complete','Complete (₹29,999+₹2,499/mo · $599+$49/mo)'],['growth','Growth (₹59,999+₹4,999/mo · $1,199+$99/mo)']].forEach(([val,lbl])=>{
        const opt=document.createElement('option');opt.value=val;opt.textContent=lbl;
        if(String(r.plan||'complete').toLowerCase()===val) opt.selected=true;
        sel.append(opt);
      });
      const upBtn=document.createElement('button');
      upBtn.type='button';
      upBtn.className='btn btn-ghost';
      upBtn.textContent='Update plan';
      upBtn.onclick=async()=>{
        const nextPlan=sel.value;
        if(nextPlan===String(r.plan||'').toLowerCase()) return;
        if(!confirm('Switch '+(r.email||r.slug)+' to '+nextPlan.toUpperCase()+' plan? This updates their live feature access immediately.')) return;
        article.inert=true;
        try{
          if(r.source==='firebase'){
            const fb=await getFirebase();
            if(!fb?.available) throw Error('Firebase unavailable');
            await fb.reviewer('upgradePlan',{id:r.id,plan:nextPlan});
          }else{
            await epRequest('admin/upgrade-plan','POST',{id:r.owner||r.id,plan:nextPlan});
          }
          logAudit('Updated plan',(r.email||r.slug)+' -> '+nextPlan);
          await refresh();
        }catch(e){
          article.inert=false;
          if(e.status===401) hide('Session expired.');
          else alert(e?.message || 'Unable to update plan.');
        }
      };
      upWrap.append(sel,upBtn);
      article.append(upWrap);
    }
    return article;
  }

  function showPanel({rows,signedEmail,serverOk,fbOk,hasServer,fbAvailable,fbError}){
    if($('rulesHelp'))$('rulesHelp').hidden=fbError?.code!=='permission-denied';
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
      let hasServer=await getBackend();
      hasServerCached=Boolean(hasServer);
      let serverRows=[],serverOk=false,signedEmail='';

      if(hasServer){
        try{
          const res=await epRequest('admin/reviews');
          if(current!==generation)return false;
          serverOk=true;
          serverRows=Array.isArray(res.rows)?res.rows:[];
          signedEmail=res.adminEmail||'';
          if(res.paymentSettings) populatePaySettings(res.paymentSettings);
          showPanel({rows:serverRows,signedEmail,serverOk:true,fbOk:false,hasServer,fbAvailable:false,fbError:null});
        }catch(e){
          if(e.status!==401 && !e.nonJson && e.status!==404)throw e;
          if(e.nonJson||e.status===404){hasServer=false;hasServerCached=false;}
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
              if(fbRes.paymentSettings) populatePaySettings(fbRes.paymentSettings);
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
        if($('rulesHelp'))$('rulesHelp').hidden=fbError?.code!=='permission-denied';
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
      if($('rulesHelp'))$('rulesHelp').hidden=e.code!=='permission-denied';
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
    status.textContent=google?'Opening Google sign-in…':'Signing in…';
    let hasServer=hasServerCached;
    try{
      if(google){
        const backendWait=getBackend();
        let res;
        if(fbCached?.available){
          // Invoke popup before any await so browsers do not block it.
          res=await fbCached.reviewer('login',{google:true});
        }else{
          const fb=await getFirebase();
          if(!fb?.available){
            const reason=fb?.error?.code||fb?.error?.message||'';
            throw Error('Google sign-in is currently unavailable'+(reason?' ('+reason+')':'')+'. Check your connection and reload.');
          }
          res=await fb.reviewer('login',{google:true});
        }
        hasServer=await backendWait.catch(()=>false);
        hasServerCached=Boolean(hasServer);
        if(hasServer){
          try{
            await epRequest('admin/login','POST',{google:true,idToken:res.idToken});
          }catch(serverErr){
            if(!serverErr?.nonJson && serverErr?.status!==404 && serverErr?.status!==405)throw serverErr;
            hasServer=false;
            hasServerCached=false;
          }
        }
        await refresh({justSignedIn:true});
        return;
      }

      hasServer=await getBackend();
      hasServerCached=Boolean(hasServer);
      if(hasServer){
        try{
          await epRequest('admin/login','POST',{email,password});
          $('adminPass').value='';
          await refresh({justSignedIn:true});
          return;
        }catch(serverErr){
          if(!serverErr?.nonJson && serverErr?.status!==404 && serverErr?.status!==405)throw serverErr;
          hasServer=false;
          hasServerCached=false;
        }
      }

      const fb=await getFirebase();
      if(!fb?.available){
        const reason=fb?.error?.code||fb?.error?.message||'';
        throw Error('Cannot reach Firebase'+(reason?' ('+reason+')':'')+'. Check your connection and retry.');
      }
      await fb.reviewer('login',{email,password});
      $('adminPass').value='';
      await refresh({justSignedIn:true});
    }catch(err){
      if(err?.code==='auth/unauthorized-domain') showDomainHelp();
      else $('domainHelp').hidden=true;
      status.textContent=formatLoginError(err,{google,hasServer,email});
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
      const email=$('resetMail').value.trim().toLowerCase();
      const newPassword=$('resetNewPass').value;
      const confirmPass=$('resetConfirmPass').value;
      if(newPassword.length<8){status.textContent='New password must be at least 8 characters.';return;}
      if(newPassword!==confirmPass){status.textContent='Passwords do not match.';return;}
      status.textContent='Verifying Google account…';
      try{
        const backendWait=getBackend();
        const fb=fbCached?.available?fbCached:await getFirebase();
        if(!fb?.available){status.textContent='Google sign-in is unavailable. Check your connection.';return;}
        const res=await fb.reviewer('login',{google:true});
        const hasServer=await backendWait.catch(()=>false);
        hasServerCached=Boolean(hasServer);
        if(!hasServer){
          status.textContent='Server password reset is only needed when running with the backend. Use Firebase reset email for static hosting.';
          return;
        }
        await epRequest('admin/reset','POST',{email:email||res.email,newPassword,idToken:res.idToken});
        $('resetNewPass').value='';$('resetConfirmPass').value='';
        resetBox.hidden=true;
        status.textContent='Password updated and signed in.';
        await refresh({justSignedIn:true});
      }catch(err){
        if(err?.code==='auth/unauthorized-domain') showDomainHelp();
        status.textContent=formatLoginError(err,{google:true,hasServer:hasServerCached,email});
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

  if($('togglePaySettings')){
    $('togglePaySettings').onclick=()=>{
      const box=$('paymentSettingsBox');
      if(!box)return;
      box.hidden=!box.hidden;
    };
  }
  if($('psCancelBtn'))$('psCancelBtn').onclick=()=>{$('paymentSettingsBox').hidden=true;};
  if($('psSaveBtn')){
    $('psSaveBtn').onclick=async()=>{
      const payload={
        upiVpa:$('psUpiVpa').value.trim(),
        upiPayee:$('psUpiPayee').value.trim(),
        paypalMe:$('psPaypalMe').value.trim(),
        paypalEmail:$('psPaypalEmail').value.trim(),
        cardLink:$('psCardLink').value.trim(),
        bankInstructions:$('psBankInstructions').value.trim()
      };
      status.textContent='Saving payment methods…';
      let savedAny=false;
      try{
        const hasServer=await getBackend();
        if(hasServer){
          const res=await epRequest('admin/payment-settings','POST',payload);
          if(res?.settings) populatePaySettings(res.settings);
          savedAny=true;
        }
        const fb=await getFirebase();
        const fbUser=fb?.available?await fb.waitForAuth():null;
        if(fbUser && fb.isAdminEmail?.(fbUser.email)){
          const fbRes=await fb.reviewer('savePaymentSettings',payload);
          if(fbRes?.settings) populatePaySettings(fbRes.settings);
          savedAny=true;
        }
        if(!savedAny) throw Error('Sign in again to save payment settings.');
        $('paymentSettingsBox').hidden=true;
        logAudit('Updated payment methods');
        status.textContent='Payment methods saved (UPI / PayPal / Card / Bank).';
      }catch(err){
        status.textContent=err?.status===400?'Check your UPI ID, PayPal email, PayPal.Me handle, or https:// card link.':err?.status===401?'Session expired. Sign in again.':(err?.message||'Could not save payment settings.');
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
        logAudit('Changed admin password');
        status.textContent='Admin password updated.';
      }catch(err){
        status.textContent=err?.status===401?'Session expired. Sign in again.':'Could not update password.';
      }
    };
  }

  if($('purgeExpiredBtn')){
    $('purgeExpiredBtn').onclick=()=>{
      const box=$('purgeConfirmBox');
      if(!box)return;
      const expiredCount=records.filter(r=>r.state==='expired').length;
      if($('purgeCountText')) $('purgeCountText').textContent=expiredCount?expiredCount+' expired unpaid account(s) currently listed will be permanently deleted.':'No expired unpaid accounts are currently listed (checking server & Firebase will confirm).';
      if($('purgeConfirmInput'))$('purgeConfirmInput').value='';
      box.hidden=false;
      $('purgeConfirmInput')?.focus();
    };
  }
  if($('purgeCancelBtn'))$('purgeCancelBtn').onclick=()=>{$('purgeConfirmBox').hidden=true;};
  if($('purgeConfirmBtn')){
    $('purgeConfirmBtn').onclick=async()=>{
      if($('purgeConfirmInput')?.value.trim()!=='DELETE'){
        status.textContent='Type DELETE in capitals to confirm deletion.';
        return;
      }
      $('purgeConfirmBox').hidden=true;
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
        logAudit('Purged expired unpaid accounts',total+' removed');
        await refresh();
        status.textContent=total?total+' expired unpaid account(s) deleted.':'No expired unpaid accounts found.';
      }catch(err){
        status.textContent=err?.status===401?'Session expired. Sign in again.':'Could not purge expired accounts.';
      }
    };
  }

  if($('copyRules'))$('copyRules').onclick=async()=>{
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

  getFirebase().then(fb=>{
    if(fb?.available)fbCached=fb;
  });

  getBackend().then(async server=>{
    hasServerCached=Boolean(server);
    if(server) await refresh();
    else{
      status.textContent='';
      const fb=await getFirebase();
      if(fb?.available && await fb.waitForAuth()) await refresh();
    }
  }).catch(async()=>{
    hasServerCached=false;
    status.textContent='';
    const fb=await getFirebase();
    if(fb?.available && await fb.waitForAuth()) await refresh();
  });
})();
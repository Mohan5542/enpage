(()=>{
  const $=id=>document.getElementById(id);
  const login=$('adminLogin'),panel=$('panel'),list=$('requests'),status=$('status');
  let generation=0,records=[],stopWatching;
  const backend=location.hostname.endsWith('.github.io')?Promise.resolve(false):epRequest('status').then(()=>true,e=>{if(e.status===404)return false;throw e;});
  async function request(path,method,data){
    if(await backend)return epRequest(path,method,data);
    const fb=await window.EnpageFirebaseReady;
    if(!fb?.available)throw Error('Cannot reach Firebase. Please retry.');
    return fb.reviewer(path.split('/')[1],data);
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
    panel.hidden=true;
    list.replaceChildren();
    login.reset();
    login.hidden=false;
    status.textContent=message;
  }
  function card(r){
    const article=document.createElement('article');
    const title=document.createElement('h2');
    title.textContent=r.name+' · '+r.state;
    article.append(title);
    const fields=document.createElement('dl');
    for(const [label,value] of Object.entries({
      'Email':r.email,'Username':r.slug,'Mobile':r.phone,'Location':r.address,
      'Payer UPI ID':r.payer,'Plan':r.plan,'Total':'₹'+r.amount.toLocaleString('en-IN'),
      'UTR':r.utr,'Submitted':date(r.submitted),'Reviewed':date(r.reviewed),'Registered':date(r.created),'Last login':date(r.last),'Sign-in method':r.provider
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
        line.textContent=[date(old.submitted),old.plan,old.amount?'₹'+old.amount:'',old.utr].join(' · ');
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
          await request('admin/review','POST',{id:r.id,decision,utr:r.utr});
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
  async function refresh(){
    const current=++generation;
    try{
      const {rows}=await request('admin/reviews');
      if(current!==generation)return;
      $('rulesHelp').hidden=true;
      $('adminSetup').hidden=true;
      login.hidden=true;login.reset();panel.hidden=false;status.textContent='';
      records=rows;display();
      if(!stopWatching && !(await backend))stopWatching=window.EnpageFirebase.watchAdmin(refresh);
    }catch(e){
      if(current!==generation)return;
      if(e.status!==401)console.error('Review loading failed',e.code||e.name);
      $('rulesHelp').hidden=e.code!=='permission-denied';
      if(e.status===401 && !login.hidden){status.textContent='';return;}
      hide(e.status===401?'':e.code==='permission-denied'?'Signed in, but Firestore has not granted admin access. Check the rules for the named database.':'Cannot load accounts. Please retry.');
    }
  }
  async function enter(google=false){
    const password=$('adminPass').value,email=$('adminMail').value;
    $('adminPass').value='';
    status.textContent='Signing in…';
    try{
      await request('admin/login','POST',{email,password,google});
      await refresh();
    }catch(err){
      $('domainHelp').hidden=err.code!=='auth/unauthorized-domain';
      if(err.code==='auth/invalid-credential'||err.code==='auth/user-not-found'){
        status.textContent='Check your administrator email. Use Set or reset password to choose your Firebase password.';
        return;
      }
      status.textContent=err.status===429?'Too many attempts. Try later.':err.code==='auth/unauthorized-domain'?'Add this site to Firebase Authentication authorized domains.':err.code==='auth/operation-not-allowed'?'Enable this sign-in method in Firebase Authentication.':err.message?.startsWith('Use the')?err.message:'Check your administrator email and password, or continue with Google.';
    }
  }
  login.onsubmit=e=>{e.preventDefault();enter();};
  $('googleAdmin').onclick=()=>enter(true);
  $('resetAdmin').onclick=async()=>{
    try{await request('admin/reset');status.textContent='Check your administrator inbox and spam folder. If no message arrives, complete Firebase setup first.';}
    catch{status.textContent='Could not request a reset. Try Google sign-in.';}
  };
  $('copyRules').onclick=async()=>{
    try{
      const response=await fetch('../firestore.rules',{cache:'no-store'});
      const rules=await response.text();
      if(!response.ok||!rules.startsWith('rules_version'))throw Error();
      await navigator.clipboard.writeText(rules);
      $('copyRules').textContent='Rules copied';
    }catch{status.textContent='Use the rules file link below.';}
  };
  $('refresh').onclick=refresh;
  $('exit').onclick=async()=>{
    hide('Signing out…');
    try{await request('admin/logout','POST');hide('Signed out.');}
    catch{status.textContent='Could not end this session. Reload and sign out again.';}
  };
  window.addEventListener('pagehide',()=>hide(''));
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  backend.then(server=>{
    $('firebaseAdmin').hidden=server;
    $('adminSetup').hidden=server;
    if(server)refresh();
    else{
      status.textContent='';
      Promise.resolve(window.EnpageFirebaseReady).then(async fb=>{
        if(fb?.available && await fb.waitForAuth())refresh();
      });
    }
  }).catch(()=>{status.textContent='Account service unavailable. Retry shortly.';});
})();
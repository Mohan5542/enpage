(()=>{
  const $=id=>document.getElementById(id);
  const login=$('adminLogin'),panel=$('panel'),list=$('requests'),status=$('status');
  let generation=0;
  function hide(message){
    generation++;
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
      'UTR':r.utr,'Submitted':new Date(r.submitted).toLocaleString()
    })){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value||'—';fields.append(dt,dd);
    }
    article.append(fields);
    if(r.state==='pending') for(const decision of ['approve','reject']){
      const button=document.createElement('button');
      button.className='btn '+(decision==='approve'?'btn-clay':'btn-ghost');
      button.textContent=decision==='approve'?'Approve payment':'Reject reference';
      button.onclick=async()=>{
        if(!confirm(decision==='approve'?'Verified ₹'+r.amount+' and UTR '+r.utr+' in your bank account? Activate '+r.email+'?':'Reject this reference? The original deadline applies. No refund is sent automatically.'))return;
        article.inert=true;
        try{
          await epRequest('admin/review','POST',{id:r.id,decision});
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
      const {rows}=await epRequest('admin/reviews');
      if(current!==generation)return;
      login.hidden=true;login.reset();panel.hidden=false;status.textContent='';
      list.replaceChildren(...rows.map(card));
      if(!rows.length)list.textContent='No payments submitted yet.';
    }catch(e){
      if(current!==generation)return;
      hide(e.status===401?'':'Admin server unavailable.');
      if(e.status!==401)login.querySelectorAll('input,button').forEach(el=>el.disabled=true);
    }
  }
  login.onsubmit=async e=>{
    e.preventDefault();
    const password=$('adminPass').value;
    $('adminPass').value='';
    try{
      await epRequest('admin/login','POST',{email:$('adminMail').value,password});
      await refresh();
    }catch(err){hide(err.status===429?'Too many attempts. Try later.':err.status===503?'Administrator access is not configured.':'Check your email and password.');}
  };
  $('refresh').onclick=refresh;
  $('exit').onclick=async()=>{
    hide('Signing out…');
    try{await epRequest('admin/logout','POST');hide('Signed out.');}
    catch{status.textContent='Could not end this session. Reload and sign out again.';}
  };
  window.addEventListener('pagehide',()=>hide(''));
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  if(location.hostname.endsWith('.github.io')){
    hide('Admin server unavailable.');
    login.querySelectorAll('input,button').forEach(el=>el.disabled=true);
  }else refresh();
})();
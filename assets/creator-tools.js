// A fresh, read-only answer function for the current public projection.
globalThis.CreatorTools = (() => {
  const normalize = text=>String(text||'').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
  const join = values=>values.filter(Boolean).join(' · ');
  function greeting(p){
    if(p.botGreeting) return p.botGreeting;
    if(p.botTone==='energetic') return 'Welcome! What would you like to explore with '+p.name+'?';
    if(p.botTone==='pro') return 'What would you like to know about '+p.name+'?';
    return 'Hi! Ask me about '+p.name+'’s profile.';
  }
  function assistant(input,formatPrice){
    const p=ProfilePolicy.project(input);
    const contact=join([p.publicPhone,p.publicEmail,p.whatsapp,p.calendar,p.website,p.instagram,p.linkedin,p.youtube]);
    const missing='This profile does not include that information.'+(contact?' See Discovery call for contact options.':'');
    const offer=s=>join([s.title,formatPrice(s),s.duration,s.timeline,s.spotsLabel,s.shortDesc,s.idealFor,...s.deliverables,s.note]);
    const keywords=text=>normalize(text).split(' ').filter(w=>w.length>2&&!/^(the|and|how|can|for|what|are|your|you|does|with|from|this|that|about|have|tell|please|which|will|where|when)$/.test(w));
    function best(items,field,q){
      const terms=new Set(q.split(' '));
      return items.map(item=>{
        const words=keywords(item[field]);
        const hits=words.filter(word=>terms.has(word)).length;
        const exact=normalize(item[field]);
        const score=exact && (' '+q+' ').includes(' '+exact+' ')?100:
          hits>=Math.min(words.length,field==='q'?2:1)?hits/Math.max(words.length,1):0;
        return {item,score};
      }).filter(x=>x.score).sort((a,b)=>b.score-a.score)[0]?.item;
    }
    return text=>{
      const q=normalize(text);
      const handoff=p.whatsapp
        ?'You can also ask '+p.name+' directly via WhatsApp or the enquiry form below.'
        :'You can send a message using the enquiry form below to reach '+p.name+' directly.';
      const parts=[];
      const faq=best(p.customQa,'q',q);
      if(faq) parts.push(faq.a);
      if(/refund|cancel|emi\b|installment|payment policy|money back/.test(q) && p.botPaymentInfo) parts.push(p.botPaymentInfo);
      if(/guarantee|commitment|risk/.test(q) && p.guarantees.length) parts.push(join(p.guarantees.map(g=>join([g.title,g.detail]))));
      const svc=best(p.services,'title',q);
      if(svc) parts.push(offer(svc));
      else if(/services?|products?|packages?|offer|price|pricing|cost|how much|fee|ధర|సేవ|entha|ent[h]?a|em unnayi|emi unnayi/.test(q) && p.services.length)
        parts.push('Current offers: '+p.services.map(s=>join([s.title,formatPrice(s),s.duration])).join(' • '));
      if(/duration|how long|timeline|slots|spots|ఎంత సమయం/.test(q) && !svc){
        const dur=join(p.services.filter(s=>s.duration||s.timeline||s.spotsLabel).map(s=>join([s.title,s.duration,s.timeline,s.spotsLabel])));
        if(dur) parts.push('Duration & timeline: '+dur);
      }
      if(/schedule|book|booking|availability|available|openings|hours|timing|appointment|call|సమయం/.test(q)){
        const sched=join([p.availabilityStatus,p.nextOpening,p.botHours,p.responseTime,p.botSchedule,p.calendar||'' ]);
        if(sched) parts.push(sched);
        else if(!input.sharedCopy) parts.push('Use Request a call to suggest a time. A time is only confirmed after the creator responds.');
      }
      if(/phone|mobile|whatsapp|email|contact|reach|social|instagram|సంప్రద|ఫోన్/.test(q) && contact) parts.push(contact);
      if(/video|youtube|walkthrough/.test(q)){
        const vids=join(p.videos.map(v=>join([v.title,v.youtubeUrl])))||p.youtube;
        if(vids) parts.push(vids);
      }
      if(/location|based|address|city/.test(q) && (p.location||p.city)) parts.push(p.location||p.city);
      if(/language|speak/.test(q) && p.botLanguages) parts.push(p.botLanguages);
      if(/credential|qualification|experience|certifi/.test(q)){
        const creds=join([p.yearsExp,...p.credentials.map(c=>join([c.label,c.detail]))]);
        if(creds) parts.push(creds);
      }
      if(/result|testimonial|review/.test(q) && p.resultsList.length) parts.push(join(p.resultsList.map(r=>join([r.client,r.outcome,r.timeframe]))));
      if(/process|how it works/.test(q) && p.processSteps.length) parts.push(join(p.processSteps.map(s=>join([s.title,s.detail]))));
      if(/portfolio|projects?|case stud|previous work/.test(q) && p.portfolioItems.length) parts.push(join(p.portfolioItems.map(w=>join([w.title,w.summary,w.outcome]))));
      if(/prerequisite|requirement/.test(q) && p.botPrereq) parts.push(p.botPrereq);
      if(/ideal for|best for|who is this for/.test(q) && p.botIdeal) parts.push(p.botIdeal);
      if(/include|deliverable/.test(q) && p.botIncluded && !svc) parts.push(p.botIncluded);
      const guide=best(p.guides,'title',q);
      if(guide) parts.push(join([guide.title,guide.steps,guide.tip]));
      else if(/guide|learn|practice|lesson|start/.test(q) && p.guides.length) parts.push(join(p.guides.map(g=>g.title)));
      if(parts.length){
        const unique=[...new Set(parts)];
        if(/refund|cancel|guarantee/.test(q) && !p.botPaymentInfo && !p.guarantees.length){
          unique.push('No refund or guarantee policy is listed on this profile. '+handoff);
        }
        return unique.join('\n\n');
      }
      if(/^(hi|hello|hey|namaste|హాయ్)\b/.test(q)) return p.botGreeting||'Hello! Ask about '+p.name+'’s profile.';
      if(/\b(who are you|who is|tell me about (you|yourself|this)|specialty|introduce|what do you do)\b|^(about|bio|profile)\b/.test(q)) return join([p.name,p.role,p.headline,p.about]);
      return 'This profile does not list that specific detail yet. '+handoff;
    };
  }

  function setupVisitor(page,siteUrl){
    const button=document.getElementById('chatBtn');
    button.classList.add('creator-bot');
    button.setAttribute('aria-label','Chat with '+page.name+'’s assistant');
    button.innerHTML='<svg width="29" height="29" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4v4M2 14v4m24-4v4"/><rect x="5" y="8" width="18" height="15" rx="5"/><path d="M10 14v1m8-1v1m-6 4h4"/></svg>';
    button.hidden=false;
    const quick=document.querySelector('#chat .quick');
    quick.replaceChildren();
    const questions=[...(page.services.length?['Services?']:[]),...page.guides.map(g=>g.title),...(page.videos.length?['Videos?']:[]),
      ...page.customQa.map(f=>f.q),'About','Contact'];
    for(const title of questions.slice(0,5)){
      const option=document.createElement('button');
      option.textContent=title;
      option.onclick=()=>window.ask(title);
      quick.append(option);
    }
    document.getElementById('chatHeadName').textContent=page.name;
    document.getElementById('cin').placeholder='Ask about this profile…';
    document.querySelector('#chat .chat-head small').textContent='Answers from this profile';
    const key='enpage:visitor-invite:'+location.pathname;
    function invite(){
      try { if(sessionStorage.getItem(key)) return; } catch {}
      if(document.hidden||document.querySelector('#chat.open,dialog[open],.pf-modal-backdrop')||
         document.activeElement?.matches('input,textarea,select,[contenteditable]')||document.querySelector('.pf-modal iframe')){
        setTimeout(invite,1500);
        return;
      }
      const popup=document.createElement('dialog');
      popup.className='ep-share ep-invite';
      popup.setAttribute('aria-labelledby','inviteTitle');
      popup.innerHTML=`<button type="button" class="db-row-act" aria-label="Close">✕</button>
        <div class="kicker">Build your own Enpage</div>
        <h2 id="inviteTitle">Want a page for your products or services?</h2>
        <p>Create an account, add your offers and choose a plan. Your profile dashboard unlocks after payment.</p>
        <label for="inviteName">Choose a username (optional)</label>
        <input id="inviteName" placeholder="your-name" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false">
        <a class="btn btn-clay" href="${siteUrl('signin/#up')}">Continue to signup →</a>
        <a class="btn btn-ghost" href="${siteUrl('signin/')}">Sign in</a>
        <button type="button" class="ep-later">Keep browsing</button>`;
      document.body.append(popup);
      const handle=popup.querySelector('input'), signup=popup.querySelector('a');
      signup.onclick=()=>{try {sessionStorage.setItem('enpage:suggested-name',handle.value.trim());} catch {}};
      handle.onkeydown=e=>{if(e.key==='Enter' && !e.isComposing) signup.click();};
      popup.querySelectorAll('button').forEach(b=>b.onclick=()=>popup.close());
      popup.onclick=e=>{
        const r=popup.getBoundingClientRect();
        if(e.target===popup && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) popup.close();
      };
      popup.onclose=()=>popup.remove();
      popup.showModal();
      try {sessionStorage.setItem(key,'1');} catch {}
    }
    if (typeof HTMLDialogElement!=='undefined') setTimeout(invite,10000);
  }
  return {assistant,setupVisitor,greeting};
})();

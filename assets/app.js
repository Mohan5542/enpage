// Enpage demo chatbot + lead capture
const msgs = document.getElementById('msgs');
let greeted = false;

function toggleChat() {
  const c = document.getElementById('chat');
  c.classList.toggle('open');
  if (c.classList.contains('open') && !greeted) {
    greeted = true;
    addMsg("Hi! I'm Sarah's assistant. Ask me about the price, the program, or how to join.", 'bot');
  }
}

function addMsg(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who;
  d.textContent = text;
  msgs.appendChild(d); return d;
  msgs.scrollTop = msgs.scrollHeight;
}

function botReply(q) {
  q = q.toLowerCase();
  if (q.includes('price') || q.includes('cost') || q.includes('much') || q.includes('pay'))
    return "The 12-Week Reset is $499, or 2 payments of $260. Want me to save your spot? Just fill the short form on this page.";
  if (q.includes('long') || q.includes('duration') || q.includes('week'))
    return "The program runs for 12 weeks, with weekly check-ins and daily message support from Sarah.";
  if (q.includes('join') || q.includes('book') || q.includes('start') || q.includes('spot') || q.includes('sign'))
    return "Easy — fill the form on this page with your name and number, and Sarah will message you with the next steps. Only 5 spots are left in this batch.";
  if (q.includes('food') || q.includes('diet') || q.includes('eat') || q.includes('meal'))
    return "No starving and no crash diet. Sarah builds a simple food plan around meals you already like.";
  if (q.includes('result') || q.includes('lose') || q.includes('kg') || q.includes('weight'))
    return "Most clients lose 6 to 10 kg in the 12 weeks when they follow the plan. Emily lost 9 kg in 10 weeks.";
  if (q.includes('workout') || q.includes('gym') || q.includes('exercise') || q.includes('train'))
    return "Workouts are 30–45 minutes, at home or in the gym — your choice. Sarah adjusts them to your level.";
  if (q.includes('hi') || q.includes('hello') || q.includes('hey'))
    return "Hello! Ask me about the price, the program length, or how to join.";
  return "Good question — Sarah can answer that personally. Leave your name and number in the form on this page and she will message you. Or ask me about price, duration, or joining.";
}

function ask(q) {
  addMsg(q, 'me');
  const tp=addMsg('•••','bot typing'); setTimeout(()=>{tp.remove();addMsg(botReply(q),'bot');},650);
}

function sendMsg() {
  const i = document.getElementById('cin');
  if (!i.value.trim()) return;
  ask(i.value.trim());
  i.value = '';
}

const form = document.getElementById('leadForm');
if (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const lead = {
      name: document.getElementById('lname').value,
      phone: document.getElementById('lphone').value,
      email: document.getElementById('lemail').value,
      goal: document.getElementById('lgoal').value
    };
    const all = JSON.parse(localStorage.getItem('enpage_leads') || '[]');
    all.push(lead);
    localStorage.setItem('enpage_leads', JSON.stringify(all));
    document.getElementById('leads').innerHTML =
      "<b style='color:var(--clay)'>Done, " + lead.name + ".</b> Your details are saved. Sarah will message you soon.<br><br>" +
      "<b>Coach leads list (demo):</b><br>" +
      all.map((l, i) => (i + 1) + ". " + l.name + " · " + l.phone + " · " + l.email + " · " + l.goal).join("<br>");
    this.reset();
  });
}

// Scroll reveal + animated counters (landing page)
document.querySelectorAll('section .card, section h2, .dash, .compare, .price-card, .big-quote').forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(n => {
      const target = +n.dataset.count; let cur = 0;
      const step = Math.max(1, Math.round(target / 40));
      const t = setInterval(() => { cur += step; if (cur >= target) { cur = target; clearInterval(t); } n.textContent = cur; }, 28);
    });
    io.unobserve(e.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Fast navigation: prefetch pages + active link + mobile bottom nav
(function () {
  const pages = ['./','how-it-works/','features/','pricing/','faq/','demo/','signin/'];
  const here = location.pathname.split('/').pop() || './';
  document.querySelectorAll('.nav-links a').forEach(a => {
    if (a.getAttribute('href') === here) a.classList.add('active');
  });
  const prefetch = href => {
    if (document.querySelector(`link[rel="prefetch"][href="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
  };
  // prefetch everything when browser is idle -> clicks feel instant
  const idle = window.requestIdleCallback || (f => setTimeout(f, 400));
  idle(() => pages.forEach(p => { if (p !== here) prefetch(p); }));
  document.querySelectorAll('a[href$=".html"]').forEach(a => {
    const go = () => prefetch(a.getAttribute('href'));
    a.addEventListener('pointerenter', go, { once: true });
    a.addEventListener('touchstart', go, { once: true, passive: true });
  });
  // mobile bottom navigation (app-like)
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.innerHTML = [
    ['./','⌂','Home'],['features/','✦','Features'],
    ['pricing/','◈','Pricing'],['demo/','▶','Demo'],['signin/','◉','Sign in']
  ].map(([h,i,t]) => `<a href="${h}" class="${h === here ? 'active' : ''}"><b>${i}</b>${t}</a>`).join('');
  document.body.appendChild(nav);
})();


// Language + currency selectors (header), country-based pricing
(function () {
  const LANGS = [['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['it','Italiano'],['nl','Nederlands'],['ru','Русский'],['tr','Türkçe'],['ar','العربية'],['hi','हिन्दी'],['bn','বাংলা'],['ta','தமிழ்'],['te','తెలుగు'],['ur','اردو'],['id','Bahasa Indonesia'],['ja','日本語'],['ko','한국어'],['zh-CN','中文'],['vi','Tiếng Việt'],['th','ไทย'],['pl','Polski'],['sv','Svenska'],['da','Dansk'],['no','Norsk'],['fi','Suomi'],['el','Ελληνικά'],['he','עברית'],['fa','فارسی'],['ms','Bahasa Melayu']];
  // currency: [code, symbol, approx rate per USD, label]
  const CUR = {
    USD:['$','1','USA $'], EUR:['€','0.92','Europe €'], GBP:['£','0.79','UK £'],
    INR:['₹','84','India ₹'], AUD:['A$','1.52','Australia A$'], CAD:['C$','1.36','Canada C$'],
    AED:['د.إ','3.67','UAE د.إ'], SGD:['S$','1.34','Singapore S$'], JPY:['¥','155','Japan ¥'],
    BRL:['R$','5.1','Brazil R$'], ZAR:['R','18.2','South Africa R'], NZD:['NZ$','1.66','New Zealand NZ$'],
    CHF:['CHF','0.88','Switzerland CHF'], KRW:['₩','1360','Korea ₩'], MXN:['MX$','17.1','Mexico MX$']
  };
  const TZ_CUR = {'Asia/Kolkata':'INR','Europe/London':'GBP','Australia/Sydney':'AUD','Australia/Melbourne':'AUD','Asia/Dubai':'AED','Asia/Singapore':'SGD','Asia/Tokyo':'JPY','America/Toronto':'CAD','America/Sao_Paulo':'BRL','Africa/Johannesburg':'ZAR','Pacific/Auckland':'NZD','Europe/Zurich':'CHF','Asia/Seoul':'KRW','America/Mexico_City':'MXN'};
  let cur = localStorage.getItem('enpage_currency');
  if (!cur) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    cur = TZ_CUR[tz] || (tz.startsWith('Europe/') ? 'EUR' : 'USD');
  }
  const fmt = (usd, code) => {
    const [sym, rate] = CUR[code];
    let v = usd * parseFloat(rate);
    v = v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v);
    return sym + v.toLocaleString('en-US');
  };
  function applyCurrency(code) {
    localStorage.setItem('enpage_currency', code);
    document.querySelectorAll('[data-usd]').forEach(el => {
      el.textContent = fmt(parseFloat(el.dataset.usd), code) + (el.dataset.suffix || '');
    });
  }
  // tag price texts for conversion
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (/\$[0-9][0-9,]*\b/.test(walker.currentNode.textContent)) nodes.push(walker.currentNode);
  nodes.forEach(n => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\$[0-9][0-9,]*)/g).forEach(part => {
      const m = part.match(/^\$([0-9][0-9,]*)$/);
      if (m) {
        const s = document.createElement('span');
        s.dataset.usd = m[1]; s.textContent = part; frag.appendChild(s);
      } else frag.appendChild(document.createTextNode(part));
    });
    n.parentNode.replaceChild(frag, n);
  });

  // header selectors
  const navLinks = document.querySelector('.nav-links');
  if (navLinks) {
    const box = document.createElement('div');
    box.className = 'head-selects notranslate';
    const langSel = document.createElement('select');
    langSel.title = 'Language';
    LANGS.forEach(([c, n]) => { const o = document.createElement('option'); o.value = c; o.textContent = n; langSel.appendChild(o); });
    const curLang = (document.cookie.match(/googtrans=\/en\/([a-zA-Z-]+)/) || [])[1] || 'en';
    langSel.value = curLang;
    langSel.onchange = () => {
      const v = langSel.value;
      document.cookie = 'googtrans=/en/' + v + ';path=/';
      document.cookie = 'googtrans=/en/' + v + ';path=/;domain=' + location.hostname;
      location.reload();
    };
    const curSel = document.createElement('select');
    curSel.title = 'Country / currency';
    Object.entries(CUR).forEach(([code, v]) => {
      const o = document.createElement('option'); o.value = code; o.textContent = v[2]; curSel.appendChild(o);
    });
    curSel.value = cur;
    curSel.onchange = () => applyCurrency(curSel.value);
    box.append(langSel, curSel);
    navLinks.insertBefore(box, navLinks.querySelector('.btn'));
  }
  applyCurrency(cur);

  // Google Translate engine (full-page, every language above)
  const holder = document.createElement('div');
  holder.id = 'google_translate_element';
  holder.style.display = 'none';
  document.body.appendChild(holder);
  window.googleTranslateElementInit = function () {
    new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
  };
  const s = document.createElement('script');
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  document.head.appendChild(s);
})();


// v11: compact selectors, account chip when logged in, password eye
(function () {
  // shorten selector labels after they are built
  setTimeout(() => {
    document.querySelectorAll('.head-selects select').forEach(sel => {
      [...sel.options].forEach(o => {
        if (/^[A-Z]{3}$/.test(o.value) || o.value.length <= 5 && /^[a-z-]+$/.test(o.value)) {
          o.dataset.full = o.textContent;
          o.textContent = o.value.toUpperCase().replace('ZH-CN', '中文');
        }
      });
    });
  }, 60);

  // logged-in header: Account chip instead of Sign in
  try {
    const email = JSON.parse(localStorage.getItem('enpage_session') || 'null');
    const users = JSON.parse(localStorage.getItem('enpage_users') || '{}');
    if (email && users[email]) {
      const name = users[email].name || 'Account';
      document.querySelectorAll('.nav-links a[href="signin/"]').forEach(a => {
        const chip = document.createElement('a');
        chip.href = 'dashboard/';
        chip.className = 'account-chip notranslate';
        chip.innerHTML = '<i>' + name.trim()[0].toUpperCase() + '</i><span>' + name.split(' ')[0] + '</span>';
        a.replaceWith(chip);
      });
      document.querySelectorAll('.bottom-nav a[href="signin/"]').forEach(a => {
        a.href = 'dashboard/';
        a.innerHTML = 'Account';
      });
    }
  } catch (e) {}

  // password eye toggle
  const eye = document.getElementById('eyeBtn');
  const pass = document.getElementById('pass');
  if (eye && pass) {
    eye.onclick = () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      eye.querySelector('span').textContent = show ? 'Hide' : 'Show'; eye.classList.toggle('off', show);
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    };
  }
})();

// v13: custom pill menus, mobile account icon, bottom nav hides near footer
(function () {
  const GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg>';
  const USER = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  const SYM = {USD:'$',EUR:'€',GBP:'£',INR:'₹',AUD:'A$',CAD:'C$',AED:'د.إ',SGD:'S$',JPY:'¥',BRL:'R$',ZAR:'R',NZD:'NZ$',CHF:'CHF',KRW:'₩',MXN:'MX$'};

  function buildPills() {
    const box = document.querySelector('.head-selects');
    if (!box || box.dataset.pills) return;
    const selects = box.querySelectorAll('select');
    if (selects.length < 2) return;
    box.dataset.pills = '1';
    selects.forEach((sel, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'pill-wrap';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pill-btn';
      const menu = document.createElement('div');
      menu.className = 'pill-menu';
      const paintBtn = () => {
        const v = sel.value;
        btn.innerHTML = idx === 0
          ? GLOBE + '<span>' + v.toUpperCase().replace('ZH-CN','中文') + '</span><span class="chev">▾</span>'
          : '<span>' + (SYM[v] || '') + ' ' + v + '</span><span class="chev">▾</span>';
      };
      [...sel.options].forEach(o => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'pill-item' + (o.value === sel.value ? ' sel' : '');
        const full = o.dataset.full || o.textContent;
        item.innerHTML = '<span class="tick">✓</span><span>' + full + '</span><span class="code">' +
          (idx === 0 ? o.value.toUpperCase() : (SYM[o.value] || '') + ' ' + o.value) + '</span>';
        item.onclick = () => {
          menu.classList.remove('open');
          if (sel.value !== o.value) {
            sel.value = o.value;
            sel.dispatchEvent(new Event('change'));
            paintBtn();
            menu.querySelectorAll('.pill-item').forEach(x => x.classList.remove('sel'));
            item.classList.add('sel');
          }
        };
        menu.appendChild(item);
      });
      btn.onclick = e => {
        e.stopPropagation();
        document.querySelectorAll('.pill-menu.open').forEach(m => { if (m !== menu) m.classList.remove('open'); });
        menu.classList.toggle('open');
      };
      paintBtn();
      wrap.appendChild(btn); wrap.appendChild(menu);
      box.appendChild(wrap);
    });
    document.addEventListener('click', () =>
      document.querySelectorAll('.pill-menu.open').forEach(m => m.classList.remove('open')));
    // mobile account icon after selectors
    if (!box.querySelector('.mob-account')) {
      let name = null;
      try {
        const email = JSON.parse(localStorage.getItem('enpage_session') || 'null');
        const users = JSON.parse(localStorage.getItem('enpage_users') || '{}');
        if (email && users[email]) name = users[email].name || 'Account';
      } catch (e) {}
      const a = document.createElement('a');
      a.className = 'mob-account notranslate';
      a.href = name ? 'dashboard/' : 'signin/';
      a.title = name ? 'Account' : 'Sign in';
      a.setAttribute('aria-label', a.title);
      a.innerHTML = name ? '<b>' + name.trim()[0].toUpperCase() + '</b>' : USER;
      (document.querySelector('.nav')||box).appendChild(a);
    }
  }
  setTimeout(buildPills, 140);

  // bottom nav hides when footer is visible
  const nav = document.querySelector('.bottom-nav');
  const footer = document.querySelector('footer');
  if (nav && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e =>
      nav.classList.toggle('hide', e.isIntersecting)), {threshold: 0.08}).observe(footer);
  }
})();

// v27 RTL direction for Arabic/Urdu/Hebrew/Persian
(function(){
  const m=document.cookie.match(/googtrans=\/en\/([a-z-]+)/);
  if(m&&['ar','ur','he','fa'].includes(m[1]))document.documentElement.dir='rtl';
})();

// v28 header shadow on scroll
addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>24),{passive:true});

// v31 Escape closes chat/menus, active nav, hamburger sheet
addEventListener('keydown',e=>{if(e.key==='Escape'){
  document.querySelectorAll('.pill-menu.open').forEach(m=>m.classList.remove('open'));
  const p=document.getElementById('chatPanel');
  if(p&&p.classList.contains('open'))toggleChat();
}});
(function(){
  const path=location.pathname;
  document.querySelectorAll('.nav-links a').forEach(a=>{
    const href=a.getAttribute('href')||'';
    if(href&&href!=='./'&&path.includes(href.replace('../','')))a.classList.add('active');
  });
  // hamburger for mobile
  const nav=document.querySelector('.nav');
  if(nav&&!nav.querySelector('.hamburger')){
    const b=document.createElement('button');b.className='hamburger';b.setAttribute('aria-label','Menu');
    b.setAttribute('aria-expanded','false');
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    const sheet=document.createElement('div');sheet.className='menu-sheet';
    const base=location.pathname.includes('/enpage/')&&document.querySelector('.nav-links a[href^="../"]')?'../':'';
    sheet.innerHTML=['','how-it-works/','features/','pricing/','faq/','demo/','signin/','contact/']
      .map((h,i)=>'<a href="'+(base+h||base||'./')+'">'+['Home','How it works','Features','Pricing','FAQ','Live demo','Sign in','Contact'][i]+'</a>').join('');
    b.onclick=()=>{const open=sheet.classList.toggle('open');b.setAttribute('aria-expanded',open);};
    nav.appendChild(b);document.body.appendChild(sheet);
  }
})();

// v32 move language/currency pills into menu sheet on mobile
(function(){
  function move(){
    const sheet=document.querySelector('.menu-sheet');
    const box=document.querySelector('.head-selects');
    if(!sheet||!box||sheet.dataset.moved)return;
    if(window.innerWidth>860)return;
    sheet.dataset.moved='1';
    if(!sheet.querySelector('.sheet-title')){
      const t=document.createElement('div');t.className='sheet-title';t.remove();
      sheet.prepend(t);
    }
    const holder=document.createElement('div');holder.className='sheet-selects';
    box.querySelectorAll('.pill-wrap').forEach(p=>holder.appendChild(p));
    sheet.appendChild(holder);
  }
  setTimeout(move,350);addEventListener('resize',move);
})();

// v36 backdrop blur, animated menu, 3-column picker popup
(function(){
  const sheet=document.querySelector('.menu-sheet');
  const burger=document.querySelector('.hamburger');
  if(sheet&&burger&&!document.querySelector('.menu-backdrop')){
    const bd=document.createElement('div');bd.className='menu-backdrop';
    document.body.appendChild(bd);
    const sync=()=>bd.classList.toggle('open',sheet.classList.contains('open'));
    burger.addEventListener('click',()=>setTimeout(sync,10));
    bd.onclick=()=>{sheet.classList.remove('open');bd.classList.remove('open');};
    sheet.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
      sheet.classList.remove('open');bd.classList.remove('open');}));
  }
  // picker popup replaces dropdown menus
  function popupFor(sel,title){
    let pop=document.querySelector('.picker-popup');
    if(!pop){pop=document.createElement('div');pop.className='picker-popup';document.body.appendChild(pop);}
    pop.innerHTML='<div class="picker-card"><h3>'+title+'</h3><div class="picker-grid">'+
      [...sel.options].map(o=>'<button data-v="'+o.value+'" class="'+(o.value===sel.value?'sel':'')+'">'+
        (o.dataset.full||o.textContent)+'</button>').join('')+'</div></div>';
    pop.classList.add('open');
    pop.onclick=e=>{if(e.target===pop)pop.classList.remove('open');};
    pop.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      pop.classList.remove('open');
      if(sel.value!==b.dataset.v){sel.value=b.dataset.v;sel.dispatchEvent(new Event('change'));}
      document.querySelector('.menu-sheet')?.classList.remove('open');
      document.querySelector('.menu-backdrop')?.classList.remove('open');
      setTimeout(()=>location.reload(),60);
    });
  }
  setTimeout(()=>{
    const sels=document.querySelectorAll('.head-selects select');
    document.querySelectorAll('.pill-btn').forEach((btn,i)=>{
      btn.onclick=e=>{e.stopPropagation();popupFor(sels[i],i===0?'Choose language':'Choose country / currency');};
    });
  },600);
})();

// v37 reliable pill move into sheet (retry until ready)
(function(){
  let tries=0;
  const iv=setInterval(()=>{
    tries++;
    const sheet=document.querySelector('.menu-sheet');
    const pills=document.querySelectorAll('.head-selects .pill-wrap');
    if(sheet&&pills.length>=2){
      let holder=sheet.querySelector('.sheet-selects');
      if(!holder){holder=document.createElement('div');holder.className='sheet-selects';sheet.appendChild(holder);}
      pills.forEach(p=>holder.appendChild(p));
      clearInterval(iv);
    }
    if(tries>40)clearInterval(iv);
  },200);
})();

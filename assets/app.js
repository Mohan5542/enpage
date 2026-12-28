// Enpage demo chatbot + lead capture
const SITE_ROOT = (() => {
  const cs = document.currentScript && document.currentScript.src;
  if (cs) return cs.replace(/assets\/(app|platform)\.js.*$/i, '');
  const css = document.querySelector('link[href*="assets/styles.css"]');
  if (css && css.href) return css.href.replace(/assets\/styles\.css.*$/i, '');
  const m = location.pathname.match(/^\/enpage(\/|$)/);
  return location.origin + (m ? '/enpage/' : '/');
})();
const siteUrl = p => SITE_ROOT + String(p || '').replace(/^\/+/, '');
window.EnpageUrls = {
  siteRoot: SITE_ROOT,
  siteUrl,
  displayUrl: u => String(u || '').replace(/^https?:\/\//i, ''),
  creatorUrl: (u, query) => siteUrl('creator/?u=' + encodeURIComponent(String(u || 'your-name').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'your-name') + (query ? '&' + query : '')),
};
const msgs = document.getElementById('msgs');
let greeted = false;

function toggleChat() {
  const c = document.getElementById('chat');
  c.classList.toggle('open');
  document.getElementById('chatBtn')?.setAttribute('aria-expanded',String(c.classList.contains('open')));
  if(c.classList.contains('open')) document.getElementById('cin')?.focus();
  else document.getElementById('chatBtn')?.focus();
  if (c.classList.contains('open') && !greeted) {
    greeted = true;
    const greeting = typeof window.__enpageChatGreeting === 'function'
      ? window.__enpageChatGreeting()
      : "Hi! I'm Enpage's interactive preview assistant. Ask me about services, pricing, videos, or how booking works.";
    addMsg(greeting, 'bot');
  }
}

function addMsg(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who;
  d.textContent = text;
  msgs.appendChild(d);
  msgs.scrollTop = msgs.scrollHeight;
  return d;
}

function botReply(q) {
  if (typeof window.__enpageChatReply === 'function') {
    return window.__enpageChatReply(q);
  }
  q = q.toLowerCase();
  if (q.includes('price') || q.includes('cost') || q.includes('much') || q.includes('pay'))
    return "Every creator page lists clear packages with transparent pricing and a direct Buy Now checkout modal right on the page.";
  if (q.includes('video') || q.includes('youtube') || q.includes('watch'))
    return "Creators can paste any YouTube link to showcase a featured intro video in the hero plus a full Watch & Learn video gallery.";
  if (q.includes('join') || q.includes('book') || q.includes('start') || q.includes('spot') || q.includes('buy'))
    return "Visitors can click View details to inspect deliverables, click Buy now for instant checkout, or submit the discovery call form at the bottom.";
  if (q.includes('hi') || q.includes('hello') || q.includes('hey'))
    return "Hello! Ask me about the blueprint layout, services, YouTube videos, or booking flow.";
  return "Good question — this interactive blueprint shows how your personal assistant answers visitor questions 24/7 based on your services, videos, and FAQs.";
}

function ask(q) {
  addMsg(q, 'me');
  const tp=addMsg('•••','bot typing'); setTimeout(()=>{tp.remove();addMsg(botReply(q),'bot');},420);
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
    const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    document.getElementById('leads').innerHTML =
      "<b style='color:var(--clay)'>Done, " + escHtml(lead.name) + ".</b> Your details are saved. Your coach will message you soon.<br><br>" +
      "<b>Coach leads list (demo):</b><br>" +
      all.map((l, i) => (i + 1) + ". " + escHtml(l.name) + " · " + escHtml(l.phone) + " · " + escHtml(l.email) + " · " + escHtml(l.goal)).join("<br>");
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

// Clean active nav + subpath-safe mobile links (works on GitHub Pages /enpage/ and root domains)
(function () {
  const norm = p => {
    let s = (p || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '/');
    if (!s.endsWith('/')) s += '/';
    return s;
  };
  const here = norm(location.pathname);
  document.querySelectorAll('.nav-links a').forEach(a => {
    let target = '';
    try { target = norm(new URL(a.getAttribute('href') || './', location.href).pathname); } catch {}
    a.classList.toggle('active', target === here);
  });
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.innerHTML = [
    ['','⌂','Home'],['features/','✦','Features'],
    ['pricing/','◈','Pricing'],['demo/','▶','Demo'],['signin/','◉','Sign in']
  ].map(([h,i,t]) => {
    const full = siteUrl(h);
    const active = norm(new URL(full).pathname) === here;
    return `<a href="${full}" class="${active ? 'active' : ''}"><b>${i}</b>${t}</a>`;
  }).join('');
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
    if (!CUR[code]) code = 'USD';
    localStorage.setItem('enpage_currency', code);
    const dial = {USD:'+1',INR:'+91',EUR:'+33',GBP:'+44',AUD:'+61',CAD:'+1',AED:'+971',SGD:'+65',JPY:'+81',BRL:'+55',ZAR:'+27',NZD:'+64',CHF:'+41',KRW:'+82',MXN:'+52'};
    window.demoCurrency = {code, dial:dial[code], amount(usd){
      const value = usd * Number(CUR[code][1]);
      return value>=1000 ? Math.round(value/10)*10 : Math.round(value);
    }};
    window.dispatchEvent(new Event('enpage-currency'));
    document.querySelectorAll('[data-usd]').forEach(el => {
      el.textContent = fmt(parseFloat(String(el.dataset.usd).replace(/,/g, '')), code) + (el.dataset.suffix || '');
    });
  }
  // tag price texts for conversion (skip scripts, styles, and form controls)
  const skipTags = new Set(['SCRIPT','STYLE','NOSCRIPT','INPUT','TEXTAREA','SELECT','OPTION']);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (!p || skipTags.has(p.tagName)) return NodeFilter.FILTER_REJECT;
      return /\$[0-9][0-9,]*\b/.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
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
      if (v === 'en') {
        document.cookie = 'googtrans=;path=/;max-age=0';
        document.cookie = 'googtrans=;path=/;domain=' + location.hostname + ';max-age=0';
      } else {
        document.cookie = 'googtrans=/en/' + v + ';path=/;max-age=31536000';
      }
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
  // Keep currency synced across tabs & bfcache back/forward navigation
  window.addEventListener('storage', e => {
    if (e.key === 'enpage_currency' && e.newValue && CUR[e.newValue]) {
      applyCurrency(e.newValue);
      const curSel = document.querySelectorAll('.head-selects select')[1];
      if (curSel) curSel.value = e.newValue;
      const curPill = document.querySelectorAll('.pill-btn')[1];
      if (curPill) curPill.innerHTML = '<span>' + CUR[e.newValue][0] + ' ' + e.newValue + '</span><span class="chev">▾</span>';
    }
  });
  window.addEventListener('pageshow', () => {
    const saved = localStorage.getItem('enpage_currency');
    if (saved && CUR[saved]) applyCurrency(saved);
  });

  // Google Translate engine: load immediately only if a non-English language is active, otherwise on demand.
  const activeLang = (document.cookie.match(/googtrans=\/en\/([a-zA-Z-]+)/) || [])[1];
  window.__loadEnpageTranslate = function () {
    if (window.__enpageTranslateLoaded) return;
    window.__enpageTranslateLoaded = true;
    const holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.style.display = 'none';
    document.body.appendChild(holder);
    window.googleTranslateElementInit = function () {
      new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
    };
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    document.head.appendChild(s);
  };
  if (activeLang && activeLang !== 'en') window.__loadEnpageTranslate();
})();


// v11: compact selectors, account chip when logged in, password eye
(function () {
  // shorten selector labels immediately (no layout delay)
  document.querySelectorAll('.head-selects select').forEach(sel => {
    [...sel.options].forEach(o => {
      if (/^[A-Z]{3}$/.test(o.value) || o.value.length <= 5 && /^[a-z-]+$/.test(o.value)) {
        o.dataset.full = o.textContent;
        o.textContent = o.value.toUpperCase().replace('ZH-CN', '中文');
      }
    });
  });

  // logged-in header: Account chip instead of Sign in
  try {
    const email = JSON.parse(localStorage.getItem('enpage_session') || 'null');
    const users = JSON.parse(localStorage.getItem('enpage_users') || '{}');
    if (email && users[email]) {
      const name = users[email].name || 'Account';
      const escName = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      document.querySelectorAll('.nav-links a[href$="signin/"]').forEach(a => {
        const chip = document.createElement('a');
        chip.href = siteUrl('dashboard/');
        chip.className = 'account-chip notranslate';
        chip.innerHTML = '<i>' + escName(name.trim()[0].toUpperCase()) + '</i><span>' + escName(name.split(' ')[0]) + '</span>';
        a.replaceWith(chip);
      });
      document.querySelectorAll('.bottom-nav a[href$="signin/"]').forEach(a => {
        a.href = siteUrl('dashboard/');
        a.innerHTML = '<b>◉</b>Account';
      });
    }
  } catch (e) {}

  // Auto-detect live site domain for preview URLs (Home hero & Features page)
  try {
    const sampleUrl = window.EnpageUrls.displayUrl(window.EnpageUrls.creatorUrl('your-name'));
    document.querySelectorAll('[data-enpage-sample-url], .hs-url span').forEach(el => {
      el.textContent = sampleUrl;
    });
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
      a.href = siteUrl(name ? 'dashboard/' : 'signin/');
      a.title = name ? 'Account' : 'Sign in';
      a.setAttribute('aria-label', a.title);
      a.innerHTML = name ? '<b>' + String(name.trim()[0] || 'A').toUpperCase().replace(/[&<>"']/g, '') + '</b>' : USER;
      (document.querySelector('.nav')||box).appendChild(a);
    }
  }
  buildPills();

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
  document.querySelector('.menu-sheet')?.classList.remove('open');
  document.querySelector('.menu-backdrop')?.classList.remove('open');
  document.querySelector('.picker-popup')?.classList.remove('open');
  document.querySelector('.hamburger')?.setAttribute('aria-expanded','false');
  const p=document.getElementById('chat');
  if(p&&p.classList.contains('open'))toggleChat();
}});
(function(){
  const normPath = p => {
    let s = (p || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '/');
    if (!s.endsWith('/')) s += '/';
    return s;
  };
  const path = normPath(location.pathname);
  document.querySelectorAll('.nav-links a').forEach(a => {
    try {
      const target = normPath(new URL(a.getAttribute('href') || './', location.href).pathname);
      if (target === path) a.classList.add('active');
    } catch {}
  });
  // hamburger for mobile (subpath-safe for GitHub Pages /enpage/ and root domains)
  const nav=document.querySelector('.nav');
  if(nav&&!nav.querySelector('.hamburger')){
    const b=document.createElement('button');b.className='hamburger';b.setAttribute('aria-label','Menu');
    b.setAttribute('aria-expanded','false');
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    const sheet=document.createElement('div');sheet.className='menu-sheet';
    const routes=['','how-it-works/','features/','pricing/','faq/','demo/','signin/','contact/'];
    const labels=['Home','How it works','Features','Pricing','FAQ','Live demo','Sign in','Contact'];
    sheet.innerHTML=routes.map((h,i)=>'<a href="'+siteUrl(h)+'">'+labels[i]+'</a>').join('');
    b.onclick=()=>{const open=sheet.classList.toggle('open');b.setAttribute('aria-expanded',String(open));};
    nav.appendChild(b);document.body.appendChild(sheet);
  }
  // mobile stacked table labels & chat footer clearance
  document.querySelectorAll('table.compare').forEach(tbl=>{
    const headers=[...tbl.querySelectorAll('tr:first-child th')].map(th=>th.textContent.trim());
    tbl.querySelectorAll('tr').forEach((tr,ri)=>{
      if(ri===0)return;
      tr.querySelectorAll('td').forEach((td,ci)=>{
        if(ci>0&&headers[ci])td.setAttribute('data-label',headers[ci]);
      });
    });
  });
  if(document.getElementById('chatBtn'))document.querySelector('footer')?.classList.add('has-chat');
})();

// v43 backdrop blur, animated menu, picker popup with close btn, responsive pill sync (desktop stays in header!)
(function(){
  const sheet=document.querySelector('.menu-sheet');
  const burger=document.querySelector('.hamburger');
  if(sheet&&burger&&!document.querySelector('.menu-backdrop')){
    const bd=document.createElement('div');bd.className='menu-backdrop';
    document.body.appendChild(bd);
    const sync=()=>bd.classList.toggle('open',sheet.classList.contains('open'));
    burger.addEventListener('click',()=>setTimeout(sync,10));
    bd.onclick=()=>{sheet.classList.remove('open');bd.classList.remove('open');burger.setAttribute('aria-expanded','false');};
    sheet.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
      sheet.classList.remove('open');bd.classList.remove('open');burger.setAttribute('aria-expanded','false');}));
  }
  const SYM={USD:'$',EUR:'€',GBP:'£',INR:'₹',AUD:'A$',CAD:'C$',AED:'د.إ',SGD:'S$',JPY:'¥',BRL:'R$',ZAR:'R',NZD:'NZ$',CHF:'CHF',KRW:'₩',MXN:'MX$'};
  const GLOBE='<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg>';
  function paintPill(btn,sel,idx){
    const v=sel.value;
    btn.innerHTML=idx===0
      ? GLOBE+'<span>'+v.toUpperCase().replace('ZH-CN','中文')+'</span><span class="chev">▾</span>'
      : '<span>'+(SYM[v]||'')+' '+v+'</span><span class="chev">▾</span>';
  }
  function popupFor(sel,title,idx){
    let pop=document.querySelector('.picker-popup');
    if(!pop){pop=document.createElement('div');pop.className='picker-popup';document.body.appendChild(pop);}
    pop.innerHTML='<div class="picker-card"><div class="picker-head"><h3>'+title+'</h3><button type="button" class="picker-close" aria-label="Close">×</button></div><div class="picker-grid">'+
      [...sel.options].map(o=>'<button type="button" data-v="'+o.value+'" class="'+(o.value===sel.value?'sel':'')+'">'+
        (o.dataset.full||o.textContent)+'</button>').join('')+'</div></div>';
    pop.classList.add('open');
    pop.querySelector('.picker-close').onclick=()=>pop.classList.remove('open');
    pop.onclick=e=>{if(e.target===pop)pop.classList.remove('open');};
    pop.querySelectorAll('.picker-grid button').forEach(b=>b.onclick=()=>{
      pop.classList.remove('open');
      if(sel.value!==b.dataset.v){
        sel.value=b.dataset.v;
        sel.dispatchEvent(new Event('change'));
        const pills=document.querySelectorAll('.pill-btn');
        if(pills[idx])paintPill(pills[idx],sel,idx);
      }
      document.querySelector('.menu-sheet')?.classList.remove('open');
      document.querySelector('.menu-backdrop')?.classList.remove('open');
      burger?.setAttribute('aria-expanded','false');
    });
  }
  function syncPills(){
    const sheet=document.querySelector('.menu-sheet');
    const box=document.querySelector('.head-selects');
    const pills=[...document.querySelectorAll('.pill-wrap')];
    if(!sheet||!box||pills.length<2)return;
    const sels=box.querySelectorAll('select');
    document.querySelectorAll('.pill-btn').forEach((btn,i)=>{
      if(!btn.dataset.popBound&&sels[i]){
        btn.dataset.popBound='1';
        btn.onclick=e=>{e.stopPropagation();popupFor(sels[i],i===0?'Choose language':'Choose country / currency',i);};
      }
    });
    if(window.innerWidth<=860){
      let holder=sheet.querySelector('.sheet-selects');
      if(!holder){holder=document.createElement('div');holder.className='sheet-selects';sheet.appendChild(holder);}
      pills.forEach(p=>{if(p.parentElement!==holder)holder.appendChild(p);});
    } else {
      pills.forEach(p=>{if(p.parentElement!==box)box.appendChild(p);});
    }
  }
  syncPills();
  addEventListener('resize',syncPills);
})();

// v44 interactive hero showcase mini-chatbot (currency-synced)
(function(){
  const stage=document.getElementById('hsShowcase');
  if(!stage)return;
  const QA={
    price:{q:'How much is the program?',a:"It's $499 for 12 weeks, or 2 payments of $260. Want me to save your spot?"},
    duration:{q:'How long is the program?',a:'12 weeks with custom food & training, weekly check-ins, and daily chat support.'},
    spots:{q:'Are spots still open?',a:'Yes — 5 spots left in this batch. Tap Book my spot to lock yours in under 1 min.'}
  };
  const qEl=stage.querySelector('[data-hs-q]');
  const aEl=stage.querySelector('[data-hs-a]');
  function renderAnswer(el,text){
    el.innerHTML='';
    text.split(/(\$[0-9][0-9,]*)/g).forEach(part=>{
      const m=part.match(/^\$([0-9][0-9,]*)$/);
      if(m){const s=document.createElement('span');s.dataset.usd=m[1];s.textContent=part;el.appendChild(s);}
      else el.appendChild(document.createTextNode(part));
    });
    const sel=document.querySelectorAll('.head-selects select')[1];
    if(sel)sel.dispatchEvent(new Event('change'));
  }
  stage.querySelectorAll('[data-hs-chip]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const item=QA[btn.dataset.hsChip];
      if(!item||!qEl||!aEl)return;
      stage.querySelectorAll('[data-hs-chip]').forEach(b=>b.classList.remove('on'));
      btn.classList.add('on');
      qEl.textContent=item.q;
      aEl.style.opacity='0.45';
      setTimeout(()=>{renderAnswer(aEl,item.a);aEl.style.opacity='1';},120);
    });
  });
})();

// Instant navigation: hover/touch/idle prefetch + Chromium speculation rules (subpath-safe)
(function(){
  const prefetched = new Set();
  const norm = u => {
    try {
      const parsed = new URL(u, location.href);
      if (parsed.origin !== location.origin) return null;
      parsed.hash = '';
      return parsed.href;
    } catch { return null; }
  };
  const current = norm(location.href);
  function prefetchUrl(raw) {
    const url = norm(raw);
    if (!url || url === current || prefetched.has(url)) return;
    prefetched.add(url);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url;
    document.head.appendChild(link);
  }
  const onIntent = e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank') return;
    prefetchUrl(a.href);
  };
  document.addEventListener('pointerenter', onIntent, true);
  document.addEventListener('touchstart', onIntent, { capture: true, passive: true });
  document.addEventListener('focusin', onIntent, true);

  const conn = navigator.connection;
  const slow = conn && (conn.saveData || /2g/i.test(conn.effectiveType || ''));
  if (!slow) {
    const routes = ['', 'how-it-works/', 'features/', 'pricing/', 'faq/', 'demo/', 'signin/'];
    const urls = routes.map(r => siteUrl(r)).filter(u => norm(u) !== current);
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      const sr = document.createElement('script');
      sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({
        prefetch: [{ source: 'list', urls, eagerness: 'moderate' }],
        prerender: [{ source: 'list', urls, eagerness: 'moderate' }]
      });
      document.head.appendChild(sr);
    }
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 250));
    idle(() => urls.forEach(prefetchUrl));
  }
})();

// Enpage platform (demo build): sign in, creator details, payment step,
// publish, share link, public creator page with its own chatbot.
// Data lives in this browser until the free backend is connected.
const SITE_ROOT = (() => {
  const cs = document.currentScript && document.currentScript.src;
  if (cs) return cs.replace(/assets\/(app|platform)\.js.*$/i, '');
  const css = document.querySelector('link[href*="assets/styles.css"]');
  if (css && css.href) return css.href.replace(/assets\/styles\.css.*$/i, '');
  const m = location.pathname.match(/^\/enpage(\/|$)/);
  return location.origin + (m ? '/enpage/' : '/');
})();
const siteUrl = p => SITE_ROOT + String(p || '').replace(/^\/+/, '');
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
const users = () => store.get('enpage_users', {});
const pages = () => store.get('enpage_pages', {});
const session = () => store.get('enpage_session', null);
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

/* ---------- sign in page ---------- */
if ($('authForm')) {
  let mode = 'in';
  const setMode = m => {
    mode = m;
    $('tabIn').classList.toggle('on', m === 'in');
    $('tabUp').classList.toggle('on', m === 'up');
    $('nameRow').style.display = m === 'up' ? 'block' : 'none';
    $('authTitle').textContent = m === 'up' ? 'Create your Enpage — page, leads & share link' : 'Your page, leads & share link — all in one place';
    $('authSub').textContent = m === 'up'
      ? 'Sign up, fill your details, pay, and your page goes live with your own share link.'
      : 'Sign in to edit your page, check leads and share your link.';
    $('authBtn').textContent = m === 'up' ? 'Create account' : 'Sign in';
  };
  $('tabIn').onclick = () => setMode('in');
  $('tabUp').onclick = () => setMode('up');
  if (location.hash === '#up') setMode('up');

  $('authForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    const pass = $('pass').value;
    const all = users();
    const err = $('authErr');
    err.style.display = 'none';
    if (mode === 'up') {
      if (all[email]) { err.textContent = 'Account already exists. Please sign in.'; err.style.display = 'block'; return; }
      all[email] = { name: $('cname').value.trim(), pass, details: null, paid: false };
      store.set('enpage_users', all);
    } else {
      if (!all[email] || all[email].pass !== pass) {
        err.textContent = 'Wrong email or password. New here? Create an account.';
        err.style.display = 'block'; return;
      }
    }
    store.set('enpage_session', email);
    location.href = siteUrl('dashboard/');
  });
}

/* ---------- dashboard ---------- */
if ($('dashForm')) {
  const email = session();
  if (!email || !users()[email]) {
    location.href = siteUrl('signin/');
  } else {
  const me = () => users()[email];
  $('hello').textContent = 'Hello, ' + (me().name || 'Creator');
  $('signOut').onclick = () => { localStorage.removeItem('enpage_session'); location.href = siteUrl(''); };

  const F = ['name','username','role','city','headline','about','program','price','duration','spots','results','instagram','youtube','whatsapp','extra'];
  const d = me().details || {};
  F.forEach(f => { if ($(f)) $(f).value = d[f] || (f === 'name' ? me().name || '' : ''); });
  if (!$('username').value && me().name) $('username').value = slug(me().name);

  const shareUrl = () => siteUrl('creator/?u=' + slug($('username').value));
  const showShare = () => {
    if (me().paid && me().details) {
      $('sharePanel').style.display = 'block';
      $('shareLink').value = shareUrl();
      $('viewMine').href = shareUrl();
    }
  };
  showShare();

  $('copyBtn').onclick = async () => {
    const link = $('shareLink').value;
    try { await navigator.clipboard.writeText(link); }
    catch { $('shareLink').select(); document.execCommand('copy'); }
    $('copyBtn').textContent = 'Copied';
    setTimeout(() => $('copyBtn').textContent = 'Copy link', 1800);
  };

  $('dashForm').addEventListener('submit', e => {
    e.preventDefault();
    const details = {};
    F.forEach(f => details[f] = $(f).value.trim());
    details.username = slug(details.username || details.name);
    const all = users();
    all[email].details = details;
    all[email].name = details.name;
    store.set('enpage_users', all);
    $('payPanel').style.display = me().paid ? 'none' : 'block';
    $('savedOk').style.display = 'block';
    $('savedOk').textContent = me().paid
      ? 'Saved. Your live page is updated.'
      : 'Details saved. Complete payment below to publish your page.';
    if (me().paid) publish();
    $('payPanel').scrollIntoView({ behavior: 'smooth' });
  });

  function publish() {
    const all = users();
    const details = all[email].details;
    const p = pages();
    p[details.username] = { ...details, email, leads: (p[details.username] || {}).leads || [] };
    store.set('enpage_pages', p);
    showShare();
    renderLeads();
  }

  $('payForm').addEventListener('submit', e => {
    e.preventDefault();
    const all = users();
    all[email].paid = true;
    store.set('enpage_users', all);
    $('payPanel').style.display = 'none';
    publish();
    $('savedOk').style.display = 'block';
    $('savedOk').textContent = 'Payment done. Your page is live — copy your share link below.';
    $('sharePanel').scrollIntoView({ behavior: 'smooth' });
  });

  function renderLeads() {
    const u = me().details && me().details.username;
    const leads = (u && pages()[u] && pages()[u].leads) || [];
    $('leadsList').innerHTML = leads.length
      ? leads.map((l, i) => `<div class="lead-row"><div><b>${esc(l.name)}</b> <span>· ${esc(l.phone)}</span></div><span>${esc(l.email)}</span><span class="tag">New</span></div>`).join('')
      : '<p style="color:var(--muted)">No leads yet. Share your link — enquiries from your page will appear here.</p>';
  }
  renderLeads();
  }
}

/* ---------- public creator page ---------- */
if ($('creatorRoot')) {
  const u = slug(new URLSearchParams(location.search).get('u') || '');
  const page = pages()[u];
  if (!page) {
    document.querySelector('footer')?.remove();
    setInterval(()=>document.querySelector('.bottom-nav')?.remove(),300);
    $('creatorRoot').innerHTML = `<section><div class="wrap" style="text-align:center;padding:40px 0">
      <div class="logo" style="font-size:30px;margin-bottom:14px">En<span style="color:#C2410C">page</span></div>
      <h1 style="font-size:30px">This page is coming soon.</h1>
      <p class="lead" style="margin:14px auto 26px;font-size:16px">Please check the link, or message the coach for their latest page.</p>
      </div></section>`;
    $('chatBtn').style.display = 'none';
  } else {
    document.title = page.name + ' — ' + (page.program || 'Enpage');
    const initials = page.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const links = [
      page.instagram && `<a href="${esc(page.instagram)}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>`,
      page.youtube && `<a href="${esc(page.youtube)}" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg></a>`,
      page.whatsapp && `<a href="https://wa.me/${esc(page.whatsapp.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-16.6 4.2L3 21l4.9-1.3A9 9 0 0 1 21 12z"/></svg></a>`
    ].filter(Boolean).join('');
    $('creatorRoot').innerHTML = `
    <header class="coach-hero"><div class="wrap coach-grid">
      <div>
        <div class="eyebrow">${esc(page.role || 'Coach')}${page.city ? ' · ' + esc(page.city) : ''}</div>
        <h1>${esc(page.headline || page.name)}</h1>
        <p class="lead">${esc(page.about || '')}</p>
        <div class="hero-cta">
          <a class="btn btn-clay" href="#book">Book my spot</a>
          <a class="btn btn-ghost" href="#" onclick="toggleChat();return false;">Ask a question</a>
        </div>
        ${links ? `<div class="creator-links">${links}</div>` : ''}
      </div>
      <div class="coach-card">
        <div class="avatar">${esc(initials)}</div>
        <h2 style="font-size:30px;margin-bottom:4px">${esc(page.name)}</h2>
        <p style="color:var(--muted);margin-bottom:16px">${esc(page.role || '')}${page.city ? ' · ' + esc(page.city) : ''}</p>
        ${page.program ? `<div class="mrow"><span>Program</span><b>${esc(page.program)}</b></div>` : ''}
        ${page.price ? `<div class="mrow"><span>Price</span><b>${esc(page.price)}</b></div>` : ''}
        ${page.duration ? `<div class="mrow"><span>Duration</span><b>${esc(page.duration)}</b></div>` : ''}
        ${page.spots ? `<div class="mrow"><span>Spots</span><b>${esc(page.spots)}</b></div>` : ''}
      </div>
    </div></header>
    ${page.results ? `<section class="dark"><div class="wrap">
      <div class="kicker">Results</div>
      <h2>What clients <em>achieve.</em></h2>
      <p class="big-quote" style="text-align:left;margin:0">${esc(page.results)}</p>
    </div></section>` : ''}
    <section id="book"><div class="wrap">
      <div class="kicker">Book your spot</div>
      <h2>Start with <em>one short form.</em></h2>
      <p class="sub">Fill this in and ${esc(page.name.split(' ')[0])} will message you with the next steps.</p>
      <form id="leadForm">
        <input id="lname" placeholder="Your name" required>
        <input id="lphone" placeholder="Phone / WhatsApp number" required>
        <input id="lemail" type="email" placeholder="Email" required>
        <button type="submit">Send my details</button>
      </form>
      <div id="leads"></div>
    </div></section>`;

    // chatbot answers only for this creator
    window.__creator = page;
    $('chatHeadName').textContent = page.name.split(' ')[0] + "'s assistant";

    $('leadForm').addEventListener('submit', e => {
      e.preventDefault();
      const lead = { name: $('lname').value, phone: $('lphone').value, email: $('lemail').value };
      const p = pages();
      p[u].leads = p[u].leads || [];
      p[u].leads.push(lead);
      store.set('enpage_pages', p);
      $('leads').innerHTML = `<b style="color:var(--clay)">Done, ${esc(lead.name)}.</b> Your details are saved. ${esc(page.name.split(' ')[0])} will message you soon.`;
      e.target.reset();
    });
  }
}

/* chatbot (creator page) */
let greeted = false;
function toggleChat() {
  const c = $('chat'); if (!c) return;
  c.classList.toggle('open');
  if (c.classList.contains('open') && !greeted) {
    greeted = true;
    const p = window.__creator || {};
    addMsg(`Hi! I'm ${esc((p.name || 'the coach').split(' ')[0])}'s assistant. Ask me about the price, the program, or how to join.`, 'bot');
  }
}
function addMsg(t, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who; d.textContent = t;
  const m = $('msgs');
  m.appendChild(d);
  m.scrollTop = m.scrollHeight;
  return d;
}
function creatorReply(q) {
  const p = window.__creator || {};
  const first = (p.name || 'the coach').split(' ')[0];
  q = q.toLowerCase();
  if (/(price|cost|much|pay|fee)/.test(q))
    return p.price ? `The ${p.program || 'program'} is ${p.price}. Want me to save your spot? Fill the short form on this page.` : `Please leave your details in the form and ${first} will share the price personally.`;
  if (/(long|duration|week|month)/.test(q))
    return p.duration ? `The program runs for ${p.duration}.` : `Leave your details in the form and ${first} will explain the full schedule.`;
  if (/(join|book|start|spot|sign)/.test(q))
    return `Easy — fill the form on this page with your name and number, and ${first} will message you with the next steps.${p.spots ? ' ' + p.spots + '.' : ''}`;
  if (/(result|work|success|achiev)/.test(q))
    return p.results || `${first} will happily share client results — leave your details in the form.`;
  if (/(hi|hello|hey)/.test(q))
    return `Hello! Ask me about the price, the program, or how to join.`;
  if (p.extra) return p.extra + ` For anything else, leave your details in the form and ${first} will reply personally.`;
  return `Good question — ${first} can answer that personally. Leave your name and number in the form on this page. Or ask me about price, duration, or joining.`;
}
function ask(q) { addMsg(q, 'me'); const tp=addMsg('•••','bot typing'); setTimeout(()=>{tp.remove();addMsg(creatorReply(q),'bot');},650); }
function sendMsg() { const i = $('cin'); if (!i.value.trim()) return; ask(i.value.trim()); i.value = ''; }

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
    localStorage.setItem('enpage_currency', code);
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
  window.addEventListener('storage', e => {
    if (e.key === 'enpage_currency' && e.newValue && CUR[e.newValue]) {
      applyCurrency(e.newValue);
      const curSel = document.querySelectorAll('.head-selects select')[1];
      if (curSel) curSel.value = e.newValue;
      const curPill = document.querySelectorAll('.pill-btn')[1];
      if (curPill) curPill.innerHTML = '<span>' + CUR[e.newValue][0] + ' ' + e.newValue + '</span><span class="chev">▾</span>';
    }
  });
  window.addEventListener('pageshow', e => {
    const saved = localStorage.getItem('enpage_currency');
    if (saved && CUR[saved]) applyCurrency(saved);
    if (e.persisted) location.reload();
  });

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
      document.querySelectorAll('.nav-links a[href$="signin/"]').forEach(a => {
        const chip = document.createElement('a');
        chip.href = siteUrl('dashboard/');
        chip.className = 'account-chip notranslate';
        chip.innerHTML = '<i>' + esc(name.trim()[0].toUpperCase()) + '</i><span>' + esc(name.split(' ')[0]) + '</span>';
        a.replaceWith(chip);
      });
      document.querySelectorAll('.bottom-nav a[href$="signin/"]').forEach(a => {
        a.href = siteUrl('dashboard/');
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
      a.href = siteUrl(name ? 'dashboard/' : 'signin/');
      a.title = name ? 'Account' : 'Sign in';
      a.setAttribute('aria-label', a.title);
      a.innerHTML = name ? '<b>' + esc(name.trim()[0].toUpperCase()) + '</b>' : USER;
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

// v25 dashboard steps progress, sticky pay, toast + QR
(function(){
  const fill=document.getElementById('stepsFill');
  if(fill){
    const upd=()=>{
      const ids=['name','username','headline','instagram','extra'];
      const done=ids.filter(id=>{const e=document.getElementById(id);return e&&e.value.trim();}).length;
      fill.style.width=Math.max(12,done/ids.length*100)+'%';
      document.querySelectorAll('.steps-bar span').forEach((s,i)=>s.classList.toggle('on',i<=Math.floor(done/2)));
    };
    document.addEventListener('input',upd);setTimeout(upd,300);
  }
  const copy=document.getElementById('copyBtn');
  if(copy){
    copy.addEventListener('click',()=>{
      const t=document.createElement('div');t.className='toast';t.textContent='Link copied ✓';
      document.body.appendChild(t);setTimeout(()=>t.classList.add('show'),30);
      setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),350);},2200);
      const link=document.getElementById('shareLink').value;
      const qr=document.getElementById('qrBox');
      if(qr&&link)qr.innerHTML='<img alt="QR code for your Enpage link" width="150" height="150" style="border-radius:16px;border:1px solid #E7DED2" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data='+encodeURIComponent(link)+'"><p style="color:var(--muted);font-size:13px;margin-top:8px">Scan to open your page — print it, story it, share it.</p>';
    });
  }
  const pay=document.getElementById('payPanel');
  if(pay){
    const bar=document.createElement('button');bar.className='sticky-pay';bar.type='button';
    bar.textContent='Continue to payment — $548';
    bar.onclick=()=>pay.scrollIntoView({behavior:'smooth',block:'start'});
    document.body.appendChild(bar);
    setInterval(()=>{bar.style.display=(pay.style.display!=='none'&&window.innerWidth<760)?'block':'none';},600);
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
  let tries=0;
  const iv=setInterval(()=>{
    tries++;
    if(document.querySelectorAll('.pill-wrap').length>=2){syncPills();clearInterval(iv);}
    if(tries>30)clearInterval(iv);
  },150);
  addEventListener('resize',syncPills);
})();

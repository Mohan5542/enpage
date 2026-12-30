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
  creatorUrl: (u, query) => siteUrl('creator/' + encodeURIComponent(String(u || 'your-name').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'your-name') + (query ? '?' + query : '')),
};
const msgs = document.getElementById('msgs');
let greeted = false;

let chatTrigger;
function toggleChat() {
  const c = document.getElementById('chat');
  if(!c) return;
  if(!c.classList.contains('open')) chatTrigger = document.activeElement;
  c.classList.toggle('open');
  if (c.showPopover) {
    c.popover = 'manual';
    if (c.classList.contains('open')) c.showPopover();
    else c.hidePopover();
  }
  document.querySelectorAll('[aria-controls=chat]').forEach(btn=>btn.setAttribute('aria-expanded',String(c.classList.contains('open'))));
  if(c.classList.contains('open')) document.getElementById('cin')?.focus();
  else chatTrigger?.focus({preventScroll:true});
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
    return "See Services for the prices provided by the creator.";
  if (q.includes('video') || q.includes('youtube') || q.includes('watch'))
    return "Creators can paste any YouTube link to showcase a featured intro video in the hero plus a full Watch & Learn video gallery.";
  if (q.includes('join') || q.includes('book') || q.includes('start') || q.includes('spot') || q.includes('buy'))
    return "Open View details to review what is included. Demo checkout is a preview only.";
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
  const LANGS = [
    ['en','English'],
    ['te','తెలుగు'],
    ['hi','हिन्दी'],
    ['ta','தமிழ்'],
    ['es','Español'],
    ['fr','Français'],
    ['de','Deutsch'],
    ['ar','العربية']
  ];
  // currency: [symbol, approx rate per USD, label]
  const CUR = {
    USD:['$','1','USA $'], INR:['₹','84','India ₹'], EUR:['€','0.92','Europe €'],
    GBP:['£','0.79','UK £'], AED:['د.إ','3.67','UAE د.إ'], AUD:['A$','1.52','Australia A$'],
    CAD:['C$','1.36','Canada C$'], SGD:['S$','1.34','Singapore S$'], NZD:['NZ$','1.66','New Zealand NZ$'],
    CHF:['CHF','0.88','Switzerland CHF'], JPY:['¥','155','Japan ¥'], KRW:['₩','1360','Korea ₩'],
    BRL:['R$','5.1','Brazil R$'], MXN:['MX$','17.1','Mexico MX$'], ZAR:['R','18.2','South Africa R'],
    SAR:['SAR','3.75','Saudi Arabia SAR'], QAR:['QAR','3.64','Qatar QAR'], KWD:['KD','0.31','Kuwait KD'],
    MYR:['RM','4.7','Malaysia RM'], IDR:['Rp','15900','Indonesia Rp'], PHP:['₱','57','Philippines ₱'],
    THB:['฿','36','Thailand ฿'], VND:['₫','25200','Vietnam ₫'], HKD:['HK$','7.8','Hong Kong HK$'],
    PKR:['Rs','278','Pakistan Rs'], BDT:['৳','119','Bangladesh ৳'], LKR:['Rs','300','Sri Lanka Rs'],
    NPR:['Rs','134','Nepal Rs'], NGN:['₦','1500','Nigeria ₦'], KES:['KSh','130','Kenya KSh'],
    EGP:['E£','48','Egypt E£'], TRY:['₺','32','Turkey ₺'], PLN:['zł','4','Poland zł'],
    SEK:['kr','10.6','Sweden kr'], NOK:['kr','10.8','Norway kr'], DKK:['kr','6.9','Denmark kr']
  };
  window.__ENPAGE_CUR_SYM = Object.fromEntries(Object.entries(CUR).map(([k,v]) => [k, v[0]]));
  const TZ_CUR = {'Asia/Kolkata':'INR','Europe/London':'GBP','Australia/Sydney':'AUD','Australia/Melbourne':'AUD','Asia/Dubai':'AED','Asia/Singapore':'SGD','Asia/Tokyo':'JPY','America/Toronto':'CAD','America/Sao_Paulo':'BRL','Africa/Johannesburg':'ZAR','Pacific/Auckland':'NZD','Europe/Zurich':'CHF','Asia/Seoul':'KRW','America/Mexico_City':'MXN','Asia/Riyadh':'SAR','Asia/Qatar':'QAR','Asia/Kuwait':'KWD','Asia/Kuala_Lumpur':'MYR','Asia/Jakarta':'IDR','Asia/Manila':'PHP','Asia/Bangkok':'THB','Asia/Ho_Chi_Minh':'VND','Asia/Hong_Kong':'HKD','Asia/Karachi':'PKR','Asia/Dhaka':'BDT','Asia/Colombo':'LKR','Asia/Kathmandu':'NPR','Africa/Lagos':'NGN','Africa/Nairobi':'KES','Africa/Cairo':'EGP','Europe/Istanbul':'TRY','Europe/Warsaw':'PLN','Europe/Stockholm':'SEK','Europe/Oslo':'NOK','Europe/Copenhagen':'DKK'};
  let cur = String(localStorage.getItem('enpage_currency') || '').toUpperCase();
  if (!cur || !CUR[cur]) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    cur = TZ_CUR[tz] || (tz.startsWith('Europe/') ? 'EUR' : 'USD');
  }
  const fmt = (usd, code) => {
    const [sym, rate] = CUR[code] || CUR.USD;
    let v = usd * parseFloat(rate);
    v = v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v);
    const space = sym.length > 2 && !sym.endsWith('$') ? ' ' : '';
    return sym + space + v.toLocaleString('en-US');
  };
  function syncHeaderCur(code) {
    const curSel = document.querySelectorAll('.head-selects select')[1];
    if (curSel && CUR[code]) curSel.value = code;
    const curPill = document.querySelectorAll('.pill-btn')[1];
    if (curPill && CUR[code]) curPill.innerHTML = '<span>' + CUR[code][0] + ' ' + code + '</span><span class="chev">▾</span>';
    const curMenu = document.querySelectorAll('.pill-menu')[1];
    if (curMenu && curSel) {
      curMenu.querySelectorAll('.pill-item').forEach((item, idx) => {
        item.classList.toggle('sel', curSel.options[idx]?.value === code);
      });
    }
  }
  function applyCurrency(code) {
    code = String(code || '').toUpperCase();
    if (!CUR[code]) code = 'USD';
    localStorage.setItem('enpage_currency', code);
    const dial = {USD:'+1',INR:'+91',EUR:'+33',GBP:'+44',AUD:'+61',CAD:'+1',AED:'+971',SGD:'+65',JPY:'+81',BRL:'+55',ZAR:'+27',NZD:'+64',CHF:'+41',KRW:'+82',MXN:'+52',SAR:'+966',QAR:'+974',KWD:'+965',MYR:'+60',IDR:'+62',PHP:'+63',THB:'+66',VND:'+84',HKD:'+852',PKR:'+92',BDT:'+880',LKR:'+94',NPR:'+977',NGN:'+234',KES:'+254',EGP:'+20',TRY:'+90',PLN:'+48',SEK:'+46',NOK:'+47',DKK:'+45'};
    window.demoCurrency = {code, dial:dial[code] || '+1', amount(usd){
      const value = usd * Number(CUR[code][1]);
      return value>=1000 ? Math.round(value/10)*10 : Math.round(value);
    }};
    syncHeaderCur(code);
    const prevCur = window.__enpageLastCur;
    window.__enpageLastCur = code;
    if (prevCur && prevCur !== code && msgs && msgs.children.length) {
      const note = addMsg('Display currency changed to ' + code + ' (approx. rate, e.g. $1 ≈ ₹84, rounded to nearest 10). Earlier messages stay in ' + prevCur + '; ask again for updated prices.', 'bot');
      note.classList.add('ep-cur-note');
    }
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
      if (!p || skipTags.has(p.tagName) || p.closest('.ep-legal,[data-no-cur],.ep-geo-pricing,#pricingAddons,#authPlanSummary')) return NodeFilter.FILTER_REJECT;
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

  // Authoritative language state (prevents stale multi-scope googtrans cookies from locking the site in Hindi).
  const LANG_LOWER = new Map(LANGS.map(([c]) => [c.toLowerCase(), c]));
  const RTL_LANGS = new Set(['ar', 'ur', 'he', 'fa']);
  const normLang = raw => LANG_LOWER.get(String(raw || '').trim().toLowerCase()) || 'en';
  const readCookieLang = () => {
    const all = [...document.cookie.matchAll(/googtrans=(?:\/|%2[fF])[^;/]+(?:\/|%2[fF])([a-zA-Z-]+)/g)];
    return all.length ? normLang(all[all.length - 1][1]) : '';
  };
  const cookieDomains = () => {
    const out = new Set(['']);
    const host = location.hostname || '';
    if (host) {
      out.add(host);
      if (host.includes('.')) out.add('.' + host);
      if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
        const parts = host.split('.');
        for (let i = 1; i < parts.length - 1; i++) {
          const parent = parts.slice(i).join('.');
          if (parent && parent.includes('.')) {
            out.add(parent);
            out.add('.' + parent);
          }
        }
      }
    }
    return [...out];
  };
  const cookiePaths = () => {
    const out = new Set(['/']);
    const segs = (location.pathname || '/').split('/').filter(Boolean);
    let acc = '';
    for (const seg of segs) {
      acc += '/' + seg;
      out.add(acc);
      out.add(acc + '/');
    }
    return [...out];
  };
  const clearGoogTransCookies = () => {
    const exp = 'max-age=0;expires=Thu, 01 Jan 1970 00:00:00 GMT';
    const domains = cookieDomains();
    const paths = cookiePaths();
    for (const d of domains) {
      for (const p of paths) {
        document.cookie = 'googtrans=;' + exp + ';path=' + p + (d ? ';domain=' + d : '');
      }
    }
  };
  const applyLangCookie = code => {
    const target = normLang(code);
    clearGoogTransCookies();
    if (target === 'en') return;
    document.cookie = 'googtrans=/en/' + target + ';path=/;max-age=31536000;SameSite=Lax';
    if (readCookieLang() !== target && location.protocol === 'https:') {
      document.cookie = 'googtrans=/en/' + target + ';path=/;max-age=31536000;SameSite=None;Secure';
    }
  };
  const getSavedLang = () => {
    try {
      const stored = localStorage.getItem('enpage_lang');
      if (stored !== null && stored !== '') return normLang(stored);
    } catch {}
    return readCookieLang() || 'en';
  };
  const resetToEnglish = () => {
    clearGoogTransCookies();
    try { localStorage.setItem('enpage_lang', 'en'); } catch {}
    location.reload();
  };
  window.__resetToEnglish = resetToEnglish;
  const setLang = code => {
    const target = normLang(code);
    if (target === 'en') return resetToEnglish();
    try { localStorage.setItem('enpage_lang', target); } catch {}
    applyLangCookie(target);
    location.reload();
  };

  const activeLang = getSavedLang();
  window.__enpageActiveLang = activeLang;
  applyLangCookie(activeLang);
  document.documentElement.lang = activeLang;
  document.documentElement.dir = RTL_LANGS.has(activeLang) ? 'rtl' : 'ltr';

  // header selectors
  const navLinks = document.querySelector('.nav-links');
  if (navLinks) {
    const box = document.createElement('div');
    box.className = 'head-selects notranslate';
    const langSel = document.createElement('select');
    langSel.title = 'Language';
    LANGS.forEach(([c, n]) => { const o = document.createElement('option'); o.value = c; o.textContent = n; langSel.appendChild(o); });
    langSel.value = activeLang;
    langSel.onchange = () => setLang(langSel.value);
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
  // Keep currency & language synced across tabs & bfcache back/forward navigation
  window.addEventListener('enpage-set-currency', e => {
    const next = String(e.detail || '').toUpperCase();
    if (next && CUR[next]) applyCurrency(next);
  });
  window.addEventListener('storage', e => {
    if (e.key === 'enpage_currency') {
      const next = String(e.newValue || '').toUpperCase();
      if (next && CUR[next]) applyCurrency(next);
    }
    if (e.key === 'enpage_lang') {
      const next = normLang(e.newValue);
      if (next !== activeLang) {
        applyLangCookie(next);
        location.reload();
      }
    }
  });
  window.addEventListener('pageshow', () => {
    const saved = String(localStorage.getItem('enpage_currency') || '').toUpperCase();
    if (saved && CUR[saved]) applyCurrency(saved);
    const savedLang = getSavedLang();
    if (savedLang !== activeLang) {
      applyLangCookie(savedLang);
      location.reload();
    }
  });

  // Google Translate engine: load immediately only if a non-English language is active, otherwise on demand.
  const syncTranslateCombo = target => {
    if (!target || target === 'en') return;
    let tries = 0;
    const applyOnce = () => {
      const combo = document.querySelector('select.goog-te-combo');
      if (!combo || !combo.options || !combo.options.length) return false;
      const wanted = [...combo.options].some(o => o.value === target)
        ? target
        : (target === 'he' && [...combo.options].some(o => o.value === 'iw') ? 'iw' : '');
      if (!wanted) return false;
      if (combo.value !== wanted) {
        combo.value = wanted;
        combo.dispatchEvent(new Event('change'));
      }
      return true;
    };
    const timer = setInterval(() => {
      tries += 1;
      const ok = applyOnce();
      if (ok) {
        clearInterval(timer);
        setTimeout(applyOnce, 600);
      } else if (tries >= 30) {
        clearInterval(timer);
      }
    }, 200);
  };
  window.__loadEnpageTranslate = function () {
    if (window.__enpageTranslateLoaded) return;
    window.__enpageTranslateLoaded = true;
    const html = document.documentElement;
    html.classList.add('ep-translating');
    const done = () => html.classList.remove('ep-translating');
    const safety = setTimeout(done, 900);
    const mo = new MutationObserver(() => {
      if (html.classList.contains('translated-ltr') || html.classList.contains('translated-rtl')) {
        clearTimeout(safety);
        mo.disconnect();
        setTimeout(done, 80);
      }
    });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    const holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.style.display = 'none';
    document.body.appendChild(holder);
    window.googleTranslateElementInit = function () {
      new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
      syncTranslateCombo(getSavedLang());
    };
    const s = document.createElement('script');
    s.async = true;
    s.onerror = () => { clearTimeout(safety); mo.disconnect(); done(); };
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
      if (/^[A-Z]{3}$/.test(o.value) || o.value.length <= 5 && /^[a-zA-Z-]+$/.test(o.value)) {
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
  const SYM = window.__ENPAGE_CUR_SYM || {USD:'$',EUR:'€',GBP:'£',INR:'₹',AUD:'A$',CAD:'C$',AED:'د.إ',SGD:'S$',JPY:'¥',BRL:'R$',ZAR:'R',NZD:'NZ$',CHF:'CHF',KRW:'₩',MXN:'MX$'};

  function buildPills() {
    const box = document.querySelector('.head-selects');
    if (!box || box.dataset.pills) return;
    const selects = box.querySelectorAll('select');
    if (selects.length < 2) return;
    box.dataset.pills = '1';
    selects.forEach((sel, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'pill-wrap notranslate';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pill-btn';
      btn.setAttribute('aria-label', idx === 0 ? 'Choose language' : 'Choose currency');
      btn.setAttribute('aria-haspopup', 'listbox');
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

// v27 RTL/LTR direction synced from authoritative active language
(function(){
  const lang = window.__enpageActiveLang || 'en';
  document.documentElement.lang = lang;
  document.documentElement.dir = ['ar','ur','he','fa'].includes(lang) ? 'rtl' : 'ltr';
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
  const SYM = window.__ENPAGE_CUR_SYM || {USD:'$',EUR:'€',GBP:'£',INR:'₹',AUD:'A$',CAD:'C$',AED:'د.إ',SGD:'S$',JPY:'¥',BRL:'R$',ZAR:'R',NZD:'NZ$',CHF:'CHF',KRW:'₩',MXN:'MX$'};
  const GLOBE='<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg>';
  function paintPill(btn,sel,idx){
    const v=sel.value;
    btn.innerHTML=idx===0
      ? GLOBE+'<span>'+v.toUpperCase().replace('ZH-CN','中文')+'</span><span class="chev">▾</span>'
      : '<span>'+(SYM[v]||'')+' '+v+'</span><span class="chev">▾</span>';
  }
  function popupFor(sel,title,idx){
    let pop=document.querySelector('.picker-popup');
    if(!pop){pop=document.createElement('div');pop.className='picker-popup notranslate';document.body.appendChild(pop);}
    const rateNote = idx === 1 ? '<p class="picker-note">Approximate display rates (e.g. $1 ≈ ₹84, rounded to nearest 10). Checkout confirms the final INR or USD total.</p>' : '';
    const resetBar = idx === 0 ? '<div style="margin:4px 0 12px;text-align:right"><button type="button" id="resetToEnglishBtn" class="btn btn-ghost" style="font-size:12px;padding:6px 12px;border:1px solid var(--border);border-radius:6px;cursor:pointer;background:var(--card,#fff);color:var(--text,#111)">↺ Reset to English</button></div>' : '';
    pop.innerHTML='<div class="picker-card"><div class="picker-head"><h3>'+title+'</h3><button type="button" class="picker-close" aria-label="Close">×</button></div>'+resetBar+rateNote+'<div class="picker-grid">'+
      [...sel.options].map(o=>'<button type="button" data-v="'+o.value+'" class="'+(o.value===sel.value?'sel':'')+'">'+
        (o.dataset.full||o.textContent)+'</button>').join('')+'</div></div>';
    pop.classList.add('open');
    pop.querySelector('.picker-close').onclick=()=>pop.classList.remove('open');
    pop.onclick=e=>{if(e.target===pop)pop.classList.remove('open');};
    const rstBtn = pop.querySelector('#resetToEnglishBtn');
    if (rstBtn) {
      rstBtn.onclick = () => {
        pop.classList.remove('open');
        window.__resetToEnglish?.();
      };
    }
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
      if(!holder){holder=document.createElement('div');holder.className='sheet-selects notranslate';sheet.appendChild(holder);}
      pills.forEach(p=>{if(p.parentElement!==holder)holder.appendChild(p);});
    } else {
      pills.forEach(p=>{if(p.parentElement!==box)box.appendChild(p);});
    }
  }
  syncPills();
  addEventListener('resize',syncPills);
  // Skip-to-content link for keyboard navigation
  if (!document.querySelector('.skip-link')) {
    const mainTarget = document.querySelector('main') || document.querySelector('header.page-hero') || document.querySelector('section');
    if (mainTarget && !mainTarget.id) mainTarget.id = 'main';
    if (mainTarget) {
      const skip = document.createElement('a');
      skip.className = 'skip-link';
      skip.href = '#' + mainTarget.id;
      skip.textContent = 'Skip to main content';
      document.body.prepend(skip);
    }
  }
})();


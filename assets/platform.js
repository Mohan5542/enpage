// Browser drafts and server-backed publication are separate.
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
function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
const creatorUrl = (u, extra) => {
  const s = slug(u || 'your-name') || 'your-name';
  return siteUrl(`creator/${encodeURIComponent(s)}${extra ? '?' + extra : ''}`);
};
const displayUrl = u => String(u || '').replace(/^https?:\/\//i, '');
window.EnpageUrls = { siteRoot: SITE_ROOT, siteUrl, creatorUrl, displayUrl };

const EP_PLANS = ProfilePolicy.PLANS;
function epDetectDefaultCountry() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'IN';
    if (tz === 'Europe/London') return 'GB';
    if (tz === 'Asia/Dubai') return 'AE';
    if (tz.startsWith('Australia/')) return 'AU';
    if (tz === 'Asia/Singapore') return 'SG';
    if (tz === 'America/Toronto') return 'CA';
    if (tz.startsWith('America/')) return 'US';
    if (tz.startsWith('Europe/')) return 'DE';
  } catch {}
  return 'IN';
}

/* ---------- v47 shared catalogs: currencies, countries, roles, durations, spots ---------- */
const EP_CURRENCIES = {
  USD:{sym:'$',rate:1,dec:0,label:'USD ($) — US Dollar'},
  INR:{sym:'₹',rate:84,dec:0,label:'INR (₹) — Indian Rupee'},
  EUR:{sym:'€',rate:0.92,dec:0,label:'EUR (€) — Euro'},
  GBP:{sym:'£',rate:0.79,dec:0,label:'GBP (£) — British Pound'},
  AED:{sym:'د.إ',rate:3.67,dec:0,label:'AED (د.إ) — UAE Dirham'},
  AUD:{sym:'A$',rate:1.52,dec:0,label:'AUD (A$) — Australian Dollar'},
  CAD:{sym:'C$',rate:1.36,dec:0,label:'CAD (C$) — Canadian Dollar'},
  SGD:{sym:'S$',rate:1.34,dec:0,label:'SGD (S$) — Singapore Dollar'},
  NZD:{sym:'NZ$',rate:1.66,dec:0,label:'NZD (NZ$) — New Zealand Dollar'},
  CHF:{sym:'CHF ',rate:0.88,dec:0,label:'CHF — Swiss Franc'},
  JPY:{sym:'¥',rate:155,dec:0,label:'JPY (¥) — Japanese Yen'},
  KRW:{sym:'₩',rate:1360,dec:0,label:'KRW (₩) — South Korean Won'},
  BRL:{sym:'R$',rate:5.1,dec:0,label:'BRL (R$) — Brazilian Real'},
  MXN:{sym:'MX$',rate:17.1,dec:0,label:'MXN (MX$) — Mexican Peso'},
  ZAR:{sym:'R',rate:18.2,dec:0,label:'ZAR (R) — South African Rand'},
  SAR:{sym:'SAR ',rate:3.75,dec:0,label:'SAR — Saudi Riyal'},
  QAR:{sym:'QAR ',rate:3.64,dec:0,label:'QAR — Qatari Riyal'},
  KWD:{sym:'KD ',rate:0.31,dec:0,label:'KWD — Kuwaiti Dinar'},
  MYR:{sym:'RM',rate:4.7,dec:0,label:'MYR (RM) — Malaysian Ringgit'},
  IDR:{sym:'Rp',rate:15900,dec:0,label:'IDR (Rp) — Indonesian Rupiah'},
  PHP:{sym:'₱',rate:57,dec:0,label:'PHP (₱) — Philippine Peso'},
  THB:{sym:'฿',rate:36,dec:0,label:'THB (฿) — Thai Baht'},
  VND:{sym:'₫',rate:25200,dec:0,label:'VND (₫) — Vietnamese Dong'},
  HKD:{sym:'HK$',rate:7.8,dec:0,label:'HKD (HK$) — Hong Kong Dollar'},
  PKR:{sym:'Rs',rate:278,dec:0,label:'PKR (Rs) — Pakistani Rupee'},
  BDT:{sym:'৳',rate:119,dec:0,label:'BDT (৳) — Bangladeshi Taka'},
  LKR:{sym:'Rs',rate:300,dec:0,label:'LKR (Rs) — Sri Lankan Rupee'},
  NPR:{sym:'Rs',rate:134,dec:0,label:'NPR (Rs) — Nepalese Rupee'},
  NGN:{sym:'₦',rate:1500,dec:0,label:'NGN (₦) — Nigerian Naira'},
  KES:{sym:'KSh',rate:130,dec:0,label:'KES (KSh) — Kenyan Shilling'},
  EGP:{sym:'E£',rate:48,dec:0,label:'EGP (E£) — Egyptian Pound'},
  TRY:{sym:'₺',rate:32,dec:0,label:'TRY (₺) — Turkish Lira'},
  PLN:{sym:'zł',rate:4,dec:0,label:'PLN (zł) — Polish Zloty'},
  SEK:{sym:'kr ',rate:10.6,dec:0,label:'SEK — Swedish Krona'},
  NOK:{sym:'kr ',rate:10.8,dec:0,label:'NOK — Norwegian Krone'},
  DKK:{sym:'kr ',rate:6.9,dec:0,label:'DKK — Danish Krone'}
};

const EP_COUNTRIES = [
  ['IN','India','🇮🇳','+91','INR'],
  ['US','United States','🇺🇸','+1','USD'],
  ['GB','United Kingdom','🇬🇧','+44','GBP'],
  ['AE','United Arab Emirates','🇦🇪','+971','AED'],
  ['CA','Canada','🇨🇦','+1','CAD'],
  ['AU','Australia','🇦🇺','+61','AUD'],
  ['SG','Singapore','🇸🇬','+65','SGD'],
  ['DE','Germany','🇩🇪','+49','EUR'],
  ['FR','France','🇫🇷','+33','EUR'],
  ['NL','Netherlands','🇳🇱','+31','EUR'],
  ['ES','Spain','🇪🇸','+34','EUR'],
  ['IT','Italy','🇮🇹','+39','EUR'],
  ['IE','Ireland','🇮🇪','+353','EUR'],
  ['PT','Portugal','🇵🇹','+351','EUR'],
  ['BE','Belgium','🇧🇪','+32','EUR'],
  ['AT','Austria','🇦🇹','+43','EUR'],
  ['FI','Finland','🇫🇮','+358','EUR'],
  ['GR','Greece','🇬🇷','+30','EUR'],
  ['CH','Switzerland','🇨🇭','+41','CHF'],
  ['SE','Sweden','🇸🇪','+46','SEK'],
  ['NO','Norway','🇳🇴','+47','NOK'],
  ['DK','Denmark','🇩🇰','+45','DKK'],
  ['PL','Poland','🇵🇱','+48','PLN'],
  ['NZ','New Zealand','🇳🇿','+64','NZD'],
  ['SA','Saudi Arabia','🇸🇦','+966','SAR'],
  ['QA','Qatar','🇶🇦','+974','QAR'],
  ['KW','Kuwait','🇰🇼','+965','KWD'],
  ['MY','Malaysia','🇲🇾','+60','MYR'],
  ['ID','Indonesia','🇮🇩','+62','IDR'],
  ['PH','Philippines','🇵🇭','+63','PHP'],
  ['TH','Thailand','🇹🇭','+66','THB'],
  ['VN','Vietnam','🇻🇳','+84','VND'],
  ['HK','Hong Kong','🇭🇰','+852','HKD'],
  ['JP','Japan','🇯🇵','+81','JPY'],
  ['KR','South Korea','🇰🇷','+82','KRW'],
  ['PK','Pakistan','🇵🇰','+92','PKR'],
  ['BD','Bangladesh','🇧🇩','+880','BDT'],
  ['LK','Sri Lanka','🇱🇰','+94','LKR'],
  ['NP','Nepal','🇳🇵','+977','NPR'],
  ['ZA','South Africa','🇿🇦','+27','ZAR'],
  ['NG','Nigeria','🇳🇬','+234','NGN'],
  ['KE','Kenya','🇰🇪','+254','KES'],
  ['EG','Egypt','🇪🇬','+20','EGP'],
  ['TR','Turkey','🇹🇷','+90','TRY'],
  ['BR','Brazil','🇧🇷','+55','BRL'],
  ['MX','Mexico','🇲🇽','+52','MXN'],
  ['AR','Argentina','🇦🇷','+54','USD'],
  ['CO','Colombia','🇨🇴','+57','USD'],
  ['CL','Chile','🇨🇱','+56','USD'],
  ['OM','Oman','🇴🇲','+968','USD'],
  ['BH','Bahrain','🇧🇭','+973','USD'],
  ['OTHER','Other country','🌍','+1','USD']
];

const EP_ROLE_GROUPS = [
  ['Fitness & Health', [
    'Online Fitness Coach','Personal Trainer','Fat Loss & Transformation Coach',
    'Strength & Conditioning Coach','Yoga Instructor','Pilates Instructor',
    'Nutritionist / Dietitian','Health & Wellness Coach','Sports & Athletics Coach',
    'Sleep & Recovery Coach','Running / Marathon Coach','Dance & Choreography Coach'
  ]],
  ['Business, Career & Money', [
    'Business Coach','Startup Mentor','Executive & Leadership Coach','Sales Coach',
    'Marketing Coach','Social Media & Content Coach','Personal Branding Strategist',
    'Career Coach','Resume & Interview Coach','Finance & Wealth Coach',
    'Stock Market / Trading Mentor','Real Estate Coach','Freelance Consultant',
    'Agency Founder','E-commerce Mentor','Productivity Coach'
  ]],
  ['Mindset, Life & Relationships', [
    'Life Coach','Confidence & Mindset Coach','Mental Health & Mindfulness Coach',
    'Therapist / Counselor','Relationship & Dating Coach','Parenting Coach',
    'Communication & Public Speaking Coach','Habit & Accountability Coach',
    'Spiritual / Meditation Guide','Astrology / Tarot Consultant'
  ]],
  ['Education, Tech & Skills', [
    'Course Creator / Educator','Language Tutor','Academic & Exam Prep Coach',
    'Coding & Software Mentor','AI & Automation Consultant','UX / Product Design Mentor',
    'Data Science / Analytics Mentor','Music Teacher / Vocal Coach'
  ]],
  ['Creative & Lifestyle', [
    'Photography & Videography Coach','Video Editing & Content Mentor','Graphic Design Mentor',
    'Fashion & Personal Stylist','Beauty & Makeup Educator','Interior Design Consultant',
    'Travel Planning Consultant','Event & Wedding Consultant'
  ]]
];

const EP_DURATIONS = [
  'Single session (60 min)','1 week','2 weeks','3 weeks','4 weeks (1 month)',
  '6 weeks','8 weeks (2 months)','10 weeks','12 weeks (3 months)','16 weeks (4 months)',
  '6 months','12 months (1 year)','Ongoing monthly','Self-paced / Lifetime'
];

const EP_SPOTS = [
  '1 spot left','2 spots left','3 spots left','5 spots left','8 spots left',
  '10 spots left','15 spots left','20 spots left','Open enrollment','Waitlist only'
];

function epFmtMoney(amount, curCode) {
  const c = EP_CURRENCIES[curCode] || EP_CURRENCIES.USD;
  const n = Math.round(Number(amount) || 0);
  return c.sym + n.toLocaleString('en-US');
}
function epFmtUsdConverted(usd, curCode) {
  const c = EP_CURRENCIES[curCode] || EP_CURRENCIES.USD;
  const amount = usd * c.rate;
  return epFmtMoney(amount >= 1000 ? Math.round(amount / 10) * 10 : amount, curCode);
}
if (typeof window !== 'undefined') {
  window.EnpageCurrencies = EP_CURRENCIES;
  window.enpageFmtMoney = epFmtMoney;
  window.enpageFmtUsd = epFmtUsdConverted;
}
function epSafeUrl(raw, kind) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (/^(javascript|vbscript|data):/i.test(v)) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (kind === 'ig') return 'https://instagram.com/' + v.replace(/^@+/, '').replace(/^instagram\.com\//i, '');
  if (kind === 'yt') {
    if (v.startsWith('@')) return 'https://youtube.com/' + v;
    if (/^(youtube\.com|youtu\.be)\//i.test(v)) return 'https://' + v;
    return 'https://youtube.com/@' + v.replace(/^@+/, '');
  }
  if (kind === 'li') {
    if (/^linkedin\.com\//i.test(v)) return 'https://' + v;
    if (/^in\//i.test(v)) return 'https://linkedin.com/' + v;
    return 'https://linkedin.com/in/' + v.replace(/^@+/, '');
  }
  return 'https://' + v.replace(/^\/+/, '');
}
function epCountryByCode(code) {
  return EP_COUNTRIES.find(c => c[0] === code) || EP_COUNTRIES[0];
}
function epAllRoles() {
  return EP_ROLE_GROUPS.flatMap(g => g[1]);
}
function epFormatPrice(d) {
  if (!d) return '';
  if (d.priceType === 'free') return 'Free discovery call';
  if (d.priceType === 'custom') return 'Custom quote';
  const raw = String(d.priceAmount || '').trim();
  if (!raw) return d.price || '';
  const num = Number(raw.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return raw;
  const c = EP_CURRENCIES[d.currency || 'USD'] || EP_CURRENCIES.USD;
  return c.sym + num.toLocaleString('en-US', { maximumFractionDigits: num % 1 ? 2 : 0 });
}

/* ---------- sign in / create account page ---------- */
if ($('authForm')) {
  let mode = 'in';
  const urlParams = new URLSearchParams(location.search);
  let reqPlan = Object.hasOwn(EP_PLANS,urlParams.get('plan')) ? urlParams.get('plan') : 'complete';
  const detectAuthMarket = () => {
    const stored = String(localStorage.getItem('enpage_currency') || '').toUpperCase();
    if (stored === 'INR') return 'IN';
    if (stored && stored !== 'INR') return 'INTL';
    return epDetectDefaultCountry() === 'IN' ? 'IN' : 'INTL';
  };
  const renderAuthPlanSummary = () => {
    const box = $('authPlanSummary');
    if (!box) return;
    const planId = ProfilePolicy.normalizePlan(reqPlan);
    const plan = EP_PLANS[planId] || EP_PLANS.complete;
    const market = detectAuthMarket();
    const inQ = ProfilePolicy.quotePlan(planId, { market: 'IN', billingOption: 'monthly' });
    const usQ = ProfilePolicy.quotePlan(planId, { market: 'INTL', billingOption: 'monthly' });
    const activeQ = market === 'IN' ? inQ : usQ;
    const feats = ProfilePolicy.planFeatures(planId);
    const kicker = $('authPlanMarketKicker');
    if (kicker) kicker.textContent = market === 'IN' ? 'Selected plan · India pricing (INR)' : 'Selected plan · Global pricing (USD)';
    $('authPlanName').textContent = plan.name;
    $('authPlanDesc').textContent = plan.tagline || '';
    $('authPlanTotal').textContent = activeQ.dueTodayFormatted;
    $('authPlanBreakdown').textContent = `${activeQ.setupFormatted} setup + ${activeQ.monthlyFormatted}/mo · 1st year total: ${activeQ.firstYearFormatted}`;
    $('authPlanInr').textContent = `${inQ.dueTodayFormatted} · 1st year ${inQ.firstYearFormatted}`;
    $('authPlanUsd').textContent = `${usQ.dueTodayFormatted} · 1st year ${usQ.firstYearFormatted}`;
    const scopeTitle = $('authPlanScopeTitle');
    if (scopeTitle) scopeTitle.textContent = `What you unlock on ${plan.name} (${plan.editCap} edit requests/month)`;
    const featList = $('authPlanFeatures');
    if (featList) {
      featList.innerHTML = feats.included.map(item => `<li>✓ ${esc(item)}</li>`).join('');
    }
    box.querySelectorAll('[data-auth-plan]').forEach(btn => {
      const on = btn.dataset.authPlan === planId;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  };
  if ($('authPlanSummary')) {
    $('authPlanSummary').querySelectorAll('[data-auth-plan]').forEach(btn => {
      btn.onclick = () => {
        if (!Object.hasOwn(EP_PLANS, btn.dataset.authPlan)) return;
        reqPlan = btn.dataset.authPlan;
        renderAuthPlanSummary();
        try {
          const u = new URL(location.href);
          u.searchParams.set('plan', reqPlan);
          history.replaceState(null, '', u.pathname + u.search + u.hash);
        } catch {}
      };
    });
    window.addEventListener('enpage-plan-currency', renderAuthPlanSummary);
    renderAuthPlanSummary();
  }

  if(urlParams.has('expired')){
    $('localInfo').hidden=false;
    $('localInfo').textContent='Your seven-day setup period ended. The unpaid account and its local draft were removed.';
  }
  const existingEmail = session();
  const existingUser = existingEmail && users()[existingEmail];
  if (existingUser && Object.hasOwn(EP_PLANS,urlParams.get('plan'))) {
    location.replace(siteUrl('dashboard/?plan='+reqPlan+'#step5'));
  }
  if (existingUser && $('alreadySignedIn')) {
    const authBits = [
      document.querySelector('.ep-auth-tabs'),
      document.querySelector('.ep-auth-heading'),
      $('authPlanSummary'),
      document.querySelector('.ep-google-wrap'),
      $('authForm')
    ].filter(Boolean);
    const setSignedInView = active => {
      $('alreadySignedIn').hidden = !active;
      authBits.forEach(el => {
        if (el === $('authPlanSummary')) {
          el.hidden = active || mode !== 'up';
          el.style.display = (active || mode !== 'up') ? 'none' : '';
        } else {
          el.hidden = active;
          el.style.display = active ? 'none' : '';
        }
      });
    };
    setSignedInView(true);
    $('sessionName').textContent = `Signed in as ${existingUser.name || 'Creator'}`;
    $('sessionEmail').textContent = existingEmail;
    $('switchAccountBtn').onclick = async () => {
      if (session() && users()[session()]?.serverId) await epRequest('logout','POST').catch(()=>{});
      const fb = window.EnpageFirebase || (await window.EnpageStore?.getFirebase?.());
      if (fb?.available && fb.currentUser?.()) await fb.signOut();
      localStorage.removeItem('enpage_session');
      setSignedInView(false);
    };
  }

  const showErr = msg => {
    const e = $('authErr');
    e.textContent = msg;
    e.style.display = msg ? 'block' : 'none';
    if (msg) $('authOk').style.display = 'none';
  };
  const showOk = msg => {
    const ok = $('authOk');
    ok.textContent = msg;
    ok.style.display = msg ? 'block' : 'none';
    if (msg) $('authErr').style.display = 'none';
  };

  const setMode = m => {
    mode = m;
    $('tabIn').classList.toggle('on', m === 'in');
    $('tabUp').classList.toggle('on', m === 'up');
    $('tabIn').setAttribute('aria-selected', String(m === 'in'));
    $('tabUp').setAttribute('aria-selected', String(m === 'up'));
    $('nameRow').style.display = m === 'up' ? 'grid' : 'none';
    $('forgotBtn').style.display = m === 'in' ? 'inline-block' : 'none';
    $('passMeter').hidden = m !== 'up';
    if ($('passConfirmWrap')) $('passConfirmWrap').hidden = m !== 'up';
    if ($('verifyEmailNote')) $('verifyEmailNote').hidden = m !== 'up';
    if ($('usernameStatus')) $('usernameStatus').hidden = m !== 'up' || !$('usernameStatus').textContent;
    $('forgotNote').hidden = true;

    $('pass').autocomplete = m === 'up' ? 'new-password' : 'current-password';
    $('pass').placeholder = m === 'up' ? 'Create a password (8+ characters)' : 'Enter your password';
    $('authTitle').textContent = m === 'up' ? 'Create your account' : 'Welcome back';
    $('authSub').textContent = m === 'up'
      ? 'Free to draft first — pay only when you are ready to publish.'
      : 'Sign in to view and edit your profile.';
    $('authBtn').textContent = m === 'up' ? 'Create free account' : 'Sign in';
    if ($('authPlanSummary')) {
      $('authPlanSummary').hidden = m !== 'up';
      if (m === 'up') renderAuthPlanSummary();
    }
    showErr('');
    showOk('');
  };
  $('tabIn').onclick = () => setMode('in');
  $('tabUp').onclick = () => setMode('up');
  if (location.hash === '#up' || urlParams.get('plan')) setMode('up');

  // Password strength meter (Create account mode)
  $('pass').addEventListener('input', () => {
    if (mode !== 'up') return;
    const v = $('pass').value;
    let score = 0;
    if (v.length >= 8) score++;
    if (v.length >= 11) score++;
    if (/[0-9]/.test(v) && /[a-zA-Z]/.test(v)) score++;
    if (/[^a-zA-Z0-9]/.test(v) || (/[A-Z]/.test(v) && /[a-z]/.test(v))) score++;
    const bars = document.querySelector('.ep-pass-bars');
    if (bars) bars.setAttribute('data-score', String(v ? Math.max(1, score) : 0));
    const labels = ['Use 8+ characters with letters and a number','Weak — use 8+ characters with a number','Fair — try adding a capital letter or symbol','Good password','Strong password'];
    $('passMeterText').textContent = labels[v ? Math.max(1, score) : 0];
  });

  $('forgotBtn').onclick = async () => {
    const fb=await window.EnpageStore?.getFirebase?.();
    if(fb?.available){
      if(!$('email').value.trim())return showErr('Enter your email first.');
      try{await fb.resetEmail($('email').value.trim());showOk('Check your email for a password reset link.');}
      catch{showErr('Could not request a reset. Try again later.');}
      return;
    }
    $('forgotNote').hidden = !$('forgotNote').hidden;
  };

  // Local preview only. Never store new passwords in clear text.
  async function derivePassword(password, salt) {
    const bytes = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveBits']);
    const value = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: bytes.encode(salt), iterations: 600000
    }, key, 256);
    return Array.from(new Uint8Array(value)).join('.');
  }

  const newHandle = $('signupUsername');
  let handleTimer = null;
  let handleReqId = 0;
  newHandle.addEventListener('input',()=>{
    newHandle.value = newHandle.value.toLowerCase();
    const val = newHandle.value.trim();
    const st = $('usernameStatus');
    const valid = ProfilePolicy.validUsername(val);
    $('addressHint').textContent = valid
      ? displayUrl(creatorUrl(val)) : 'Use letters, numbers and single hyphens, up to 40 characters.';
    clearTimeout(handleTimer);
    if (!st) return;
    if (!val) { st.hidden = true; st.textContent = ''; st.className = 'ep-username-status'; return; }
    if (!valid) {
      st.hidden = false;
      st.className = 'ep-username-status is-err';
      st.textContent = 'Format invalid — use lowercase letters, numbers, and single hyphens.';
      return;
    }
    st.hidden = false;
    st.className = 'ep-username-status';
    st.textContent = 'Checking public address…';
    const myId = ++handleReqId;
    handleTimer = setTimeout(async () => {
      try {
        let taken = false;
        const fb = window.EnpageFirebase || (await window.EnpageStore?.getFirebase?.());
        if (fb?.available && fb.getPublicCreator) {
          const pub = await fb.getPublicCreator(val).catch(() => null);
          if (pub) taken = true;
        }
        if (!taken) {
          const localPages = pages();
          if (localPages[val]) taken = true;
        }
        if (myId !== handleReqId) return;
        st.className = 'ep-username-status ' + (taken ? 'is-err' : 'is-ok');
        st.textContent = taken
          ? 'Already taken — please choose another username.'
          : 'Looks available (final check happens when you create your account).';
      } catch {
        if (myId !== handleReqId) return;
        st.className = 'ep-username-status';
        st.textContent = 'Could not check right now — we will verify on sign-up.';
      }
    }, 350);
  });
  if(location.hash==='#up') {
    try {
      const suggestion=sessionStorage.getItem('enpage:suggested-name');
      sessionStorage.removeItem('enpage:suggested-name');
      if(suggestion){newHandle.value=suggestion; newHandle.dispatchEvent(new Event('input'));}
    } catch {}
  }
  async function accountDetails(email, user) {
    const details = user.details || {};
    const base = slug(details.username || user.name) || 'creator';
    const records = pages();
    let key = base;
    for (let n = 2; records[key] && records[key].email !== email; n++) key = base + '-' + n;
    if (!records[key]) {
      await window.EnpageStore.saveCreator(key, { name: user.name, email, username: key });
    }
    return { ...details, username: key };
  }

  const googleBtn = $('googleAuthBtn');
  if (googleBtn) {
    googleBtn.onclick = async () => {
      showErr('');
      showOk('');
      googleBtn.disabled = true;
      const lbl = googleBtn.querySelector('span');
      const prevText = lbl ? lbl.textContent : 'Continue with Google';
      if (lbl) lbl.textContent = 'Connecting to Google…';
      try {
        const fb = window.EnpageFirebase || (await window.EnpageStore?.getFirebase?.());
        if (!fb || !fb.available) {
          throw new Error('Google sign-in is currently unavailable in this browser.');
        }
        await fb.signInWithGoogle({
          selectedPlan: urlParams.has('plan')?reqPlan:undefined,
          displayName: $('cname')?.value?.trim() || '',
          preferredUsername: newHandle?.value?.trim() || '',
        });
        location.href = siteUrl('dashboard/');
      } catch (err) {
        if (err?.code === 'enpage/account-expired') {
          showErr(err.message || 'Your seven-day setup period ended. The unpaid account was removed.');
        } else if (err?.code==='auth/unauthorized-domain') {
          showErr('Google sign-in is unavailable on this domain. Sign in with email instead.');
        } else if (err && err.code === 'auth/popup-closed-by-user') {
          showErr('Google sign-in was cancelled.');
        } else if (err && err.code === 'auth/popup-blocked') {
          showErr('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
        } else {
          showErr('Unable to sign in with Google. Check your connection or sign in with email.');
        }
      } finally {
        googleBtn.disabled = false;
        if (lbl) lbl.textContent = prevText;
      }
    };
  }

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('cname').value.trim();
    const email = $('email').value.trim().toLowerCase();
    const pass = $('pass').value;
    window.enpageCheckExpiry?.();
    const all = users();
    const username = newHandle.value.trim().toLowerCase();
    showErr('');
    if(mode==='up' && !ProfilePolicy.validUsername(username)){
      newHandle.focus();
      return showErr('Choose a username using letters, numbers and single hyphens.');
    }

    if (mode === 'up' && name.length < 2) {
      $('cname').focus();
      return showErr('Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $('email').focus();
      return showErr('Please enter a valid email address.');
    }
    if (mode === 'up' && (pass.length < 8 || !/[a-zA-Z]/.test(pass) || !/[0-9]/.test(pass))) {
      $('pass').focus();
      return showErr('Password must be at least 8 characters and include both a letter and a number.');
    }
    if (mode === 'up' && $('passConfirm') && pass !== $('passConfirm').value) {
      $('passConfirm').focus();
      return showErr('Passwords do not match. Please re-enter the same password.');
    }
    if (!pass) {
      $('pass').focus();
      return showErr('Please enter your password.');
    }

    // GitHub Pages has no API. Keep local accounts separate from server identities.
    let server = true;
    try { await epRequest('status'); } catch (error) {
      if (error.status !== 404) return showErr('Account service unavailable. Please retry.');
      server = false;
    }
    if (server) {
      try {
        const account = await epRequest('account','POST',{email,password:pass,register:mode==='up',username});
        const remote = await epRequest('session');
        const user = all[email]?.serverId === account.id ? all[email] :
          {serverId:account.id,name:name || remote.profile?.name || email.split('@')[0],maxStep:1,lastStep:1,selectedPlan:reqPlan};
        const base = remote.slug || user.details?.username || slug(user.name) || 'creator';
        const records = pages();
        let key = base;
        for(let i=2; records[key] && records[key].serverId!==account.id; i++) key=base.slice(0,34)+'-'+i;
        if (records[key]?.serverId !== account.id) {
          records[key] = { ...remote.profile, name:user.name, username:key, email, serverId:account.id };
          store.set('enpage_pages',records);
        }
        user.details = {...(user.details || remote.profile),username:key};
        all[email] = user;
        store.set('enpage_users',all);
        store.set('enpage_session',email);
        location.href=siteUrl('dashboard/');
      } catch(error) {
        showErr(error.status===409?'Username or email already taken. Try another username or sign in.':error.status===401?'Check your email and password.':'Unable to sign in. Please retry.');
      }
      return;
    }
    const fb=await window.EnpageStore?.getFirebase?.();
    if(fb?.available){
      try{
        const result=await fb.emailLogin(email,pass,mode==='up'?{preferredUsername:username,displayName:name,selectedPlan:reqPlan}:null);
        if(result.verify)return showOk('Open the verification link in your email, then sign in.');
        location.href=siteUrl('dashboard/');
      } catch(err){
        const messages={'enpage/account-expired':'Your seven-day setup period ended. The unpaid account was removed.','auth/email-already-in-use':'Account already exists. Sign in or reset your password.','auth/operation-not-allowed':'Email sign-in is unavailable. Continue with Google.','permission-denied':'Firebase denied access. Verify your email or continue with Google.','auth/too-many-requests':'Too many attempts. Please try again later.'};
        showErr(messages[err.code]||(err?.message?.startsWith('Use the')?err.message:'Check your email and password, or continue with Google.'));
      }
      return;
    }
    if(location.hostname.endsWith('.github.io'))return showErr('Firebase is unavailable. Reload to retry sign-in.');
    if (!window.crypto?.subtle) return showErr('Sign in requires HTTPS or localhost.');
    if (mode === 'up') {
      if (all[email]) return showErr('An account with this email already exists. Switch to Sign in.');
      const salt = crypto.randomUUID();
      let directory;
      try { directory = await profileDirectory(); }
      catch { return showErr('Could not check published usernames. Please retry.'); }
      const digest = await derivePassword(pass,salt);
      if (directory.includes(username) || pages()[username]) {
        newHandle.focus();
        return showErr('Username already taken. Please choose another.');
      }
      const userObj = { name, salt, digest, localRegistration:Date.now(), details: {username}, paid: false, selectedPlan: reqPlan, lastStep: 1, maxStep: 1 };
      userObj.details = await accountDetails(email, userObj);
      all[email] = userObj;
      store.set('enpage_users', all);
      store.set('enpage_session', email);
      location.href = siteUrl('dashboard/');
    } else {
      const user = all[email];
      if (user?.firebaseUid || user?.serverId) return showErr('Reconnect to sign in to this account.');
      if (!user || (user.digest ? await derivePassword(pass, user.salt) !== user.digest : user.pass !== pass)) {
        return showErr('Wrong email or password. New here? Switch to Create account.');
      }
      if (!user.digest) {
        user.salt = crypto.randomUUID();
        user.digest = await derivePassword(pass, user.salt);
        delete user.pass;
      }
      all[email].details = await accountDetails(email, all[email]);

      store.set('enpage_users', all);
      store.set('enpage_session', email);
      location.href = siteUrl('dashboard/');
    }
  });
}

/* ---------- dashboard: 5-step onboarding wizard + live preview + workspace ---------- */
if ($('dashForm')) {
  const email = session();
  if (!email || !users()[email]) {
    location.href = siteUrl('signin/');
  } else {
    const paid = window.enpagePaid===true;
    const me = () => users()[email] || {};
    const saveUser = patch => {
      const all = users();
      all[email] = { ...(all[email] || {}), ...patch };
      store.set('enpage_users', all);
    };

    $('hello').textContent = 'Hello, ' + (me().name || 'Creator');
    $('signOut').onclick = async () => {
      if (session() && users()[session()]?.serverId) await epRequest('logout','POST').catch(()=>{});
      const fb = window.EnpageFirebase || (await window.EnpageStore?.getFirebase?.());
      if (fb?.available && fb.currentUser?.()) await fb.signOut();
      localStorage.removeItem('enpage_session');
      location.href = siteUrl('');
    };

    // Populate dropdown catalogs
    const roleSel = $('roleSelect');
    roleSel.innerHTML = `<option value="">Select your role...</option>` +
      EP_ROLE_GROUPS.map(([grp, list]) => `<optgroup label="${esc(grp)}">${list.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</optgroup>`).join('') +
      `<option value="__other__">Other (type your custom role)</option>`;

    const countrySel = $('country');
    countrySel.innerHTML = EP_COUNTRIES.map(([code, name, flag, dial, cur]) =>
      `<option value="${code}">${flag} ${esc(name)} (${dial} · ${cur})</option>`
    ).join('');

    const uniqueDialOpts = () => {
      const seen = new Set();
      return EP_COUNTRIES.filter(([c,,,d]) => {
        const k = c + '|' + d;
        if (seen.has(k)) return false;
        seen.add(k); return true;
      }).map(([code, name, flag, dial]) => `<option value="${dial}">${flag} ${dial} ${code === 'OTHER' ? '' : code}</option>`).join('');
    };
    const dialHtml = uniqueDialOpts();
    $('phoneCode').innerHTML = dialHtml;
    $('waCodeStep3').innerHTML = dialHtml;

    const curHtml = Object.entries(EP_CURRENCIES).map(([code, c]) => `<option value="${code}">${esc(c.label)}</option>`).join('');
    $('currency').innerHTML = curHtml;
    if ($('checkoutCurrency')) {
      $('checkoutCurrency').innerHTML = `
        <option value="IN">India · INR (₹ UPI / GST)</option>
        <option value="INTL">Global · USD ($ Card / PayPal / Bank)</option>`;
    }

    $('durationSelect').innerHTML = `<option value="">Select duration...</option>` +
      EP_DURATIONS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('') +
      `<option value="__other__">Custom / Other...</option>`;

    $('spotsSelect').innerHTML = `<option value="">Select availability...</option>` +
      EP_SPOTS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('') +
      `<option value="__other__">Custom / Other...</option>`;




    // Load saved details into state
    const mine = window.EnpageStore.normalizeCreatorRecord(pages()[me().details?.username],me().details?.username);
    const saved = {...me().details,...(mine?.email === email ? mine : {})};
    let committedUsername = slug(saved.username || me().name) || 'creator';
    const pickedPlan = new URLSearchParams(location.search).get('plan');
    let selectedPlan = Object.hasOwn(EP_PLANS,pickedPlan) ? pickedPlan : EP_PLANS[me().selectedPlan] ? me().selectedPlan : 'complete';
    let state = {
      step: Math.min(5, Math.max(1, Number(me().lastStep) || 1)),
      maxStep: Math.min(5, Math.max(1, Number(me().maxStep) || 1)),
      priceType: saved.priceType || 'fixed',
      billingOption: 'monthly',
      checkoutMarketManual: false,
      checkoutMarket: '',
      phoneManual: Boolean(saved.phoneManual),
      currencyManual: Boolean(saved.currencyManual),
      waManual: Boolean(saved.waManual),
      slugManual: Boolean(saved.username),
      resultsList: Array.isArray(saved.resultsList) && saved.resultsList.length
        ? saved.resultsList
        : (saved.results ? [{ client: 'Client result', outcome: saved.results, timeframe: '' }] : []),
      faqs: Array.isArray(saved.faqs) ? saved.faqs : []
    };

    // Hydrate fields
    const defaultCountry = saved.country || epDetectDefaultCountry();
    const initC = epCountryByCode(defaultCountry);

    $('name').value = saved.name || me().name || '';
    $('username').readOnly = Boolean(window.enpageReservedSlug || saved.username);
    $('username').value = saved.username || slug($('name').value);
    $('city').value = saved.city || '';
    countrySel.value = initC[0];

    // Hydrate role
    if (saved.role) {
      if (epAllRoles().includes(saved.role)) roleSel.value = saved.role;
      else { roleSel.value = '__other__'; $('roleCustomWrap').hidden = false; $('roleCustom').value = saved.role; }
    }

    // Hydrate currency & phone code
    $('currency').value = saved.currency || initC[4];
    $('phoneCode').value = saved.phoneCode || initC[3];
    $('phoneNumber').value = saved.phoneNumber || (saved.whatsapp ? saved.whatsapp.replace(/^\+\d+\s*/, '') : '');
    $('waCodeStep3').value = saved.waCode || $('phoneCode').value;
    $('waNumberStep3').value = saved.waManual ? saved.waNumber || '' : '';
    $('publicEmail').value=saved.publicEmail||'';
    $('publicPhone').value=saved.publicPhone||'';

    // Step 2
    $('headline').value = saved.headline || '';
    $('about').value = saved.about || '';
    $('program').value = saved.program || '';
    $('priceAmount').value = saved.priceAmount || (saved.price ? saved.price.replace(/[^0-9.]/g, '') : '');
    $('noResultsToggle').checked = Boolean(saved.noResults);
    $('resultsBuilder').style.display = $('noResultsToggle').checked ? 'none' : 'block';

    if (saved.duration) {
      if (EP_DURATIONS.includes(saved.duration)) $('durationSelect').value = saved.duration;
      else { $('durationSelect').value = '__other__'; $('durationCustomWrap').hidden = false; $('durationCustom').value = saved.duration; }
    }
    if (saved.spots) {
      if (EP_SPOTS.includes(saved.spots)) $('spotsSelect').value = saved.spots;
      else { $('spotsSelect').value = '__other__'; $('spotsCustomWrap').hidden = false; $('spotsCustom').value = saved.spots; }
    }

    // Step 3
    $('instagram').value = saved.instagram || '';
    $('youtube').value = saved.youtube || '';
    $('linkedin').value = saved.linkedin || '';
    $('website').value = saved.website || '';
    $('calendar').value = saved.calendar || '';

    // Step 4 chatbot fields
    $('botTone').value = saved.botTone || 'warm';
    $('botHours').value = saved.botHours || '';
    $('botGreeting').value = saved.botGreeting || '';
    $('botIdeal').value = saved.botIdeal || '';
    $('botIncluded').value = saved.botIncluded || '';
    $('botSchedule').value = saved.botSchedule || '';
    $('botPaymentInfo').value = saved.botPaymentInfo || '';
    $('botPrereq').value = saved.botPrereq || '';
    $('botLanguages').value = saved.botLanguages || '';
    $('extra').value = saved.extra || '';

    // Step 5 billing prefills

    // Helpers to read active values
    const getRole = () => roleSel.value === '__other__' ? $('roleCustom').value.trim() : roleSel.value;
    const getDuration = () => $('durationSelect').value === '__other__' ? $('durationCustom').value.trim() : $('durationSelect').value;
    const getSpots = () => $('spotsSelect').value === '__other__' ? $('spotsCustom').value.trim() : $('spotsSelect').value;
    const getCountryInfo = () => epCountryByCode(countrySel.value);

    const collectDetails = () => {
      const c = getCountryInfo();
      const city = $('city').value.trim();
      const locationStr = [city, c[0] === 'OTHER' ? '' : c[1]].filter(Boolean).join(', ');
      const phoneCode = $('phoneCode').value || c[3];
      const phoneNumber = $('phoneNumber').value.trim();
      const waCode = state.waManual ? ($('waCodeStep3').value || phoneCode) : phoneCode;
      const waNumber = $('waNumberStep3').value.trim();
      const cleanResults = $('noResultsToggle').checked ? [] : state.resultsList.filter(r => r && (r.outcome || '').trim());
      const resultsText = cleanResults.map(r => {
        const who = (r.client || '').trim();
        const tf = (r.timeframe || '').trim();
        return `${who ? who + ': ' : ''}${r.outcome.trim()}${tf ? ' (' + tf + ')' : ''}`;
      }).join(' · ');

      const d = {
        name: $('name').value.trim(),
        username: slug($('username').value || $('name').value),
        role: getRole(),roleSuggestion:lastSuggestion,introSuggestion:lastIntro,
        country: c[0],
        countryName: c[1],
        city,
        location: locationStr,
        currency: $('currency').value || c[4],
        phoneCode,
        phoneNumber,
        publicEmail:$('publicEmail').value.trim(),publicPhone:$('publicPhone').value.trim(),
        phoneManual: state.phoneManual,
        currencyManual: state.currencyManual,
        waCode,
        waNumber,
        waManual: state.waManual,
        whatsapp: waNumber ? `${waCode} ${waNumber}` : '',
        headline: $('headline').value.trim(),
        about: $('about').value.trim(),
        program: $('program').value.trim(),
        priceType: state.priceType,
        priceAmount: $('priceAmount').value.trim(),
        duration: getDuration(),
        spots: getSpots(),
        noResults: $('noResultsToggle').checked,
        resultsList: cleanResults,
        results: resultsText,
        instagram: epSafeUrl($('instagram').value, 'ig'),
        youtube: epSafeUrl($('youtube').value, 'yt'),
        linkedin: epSafeUrl($('linkedin').value, 'li'),
        website: epSafeUrl($('website').value),
        calendar: epSafeUrl($('calendar').value),
        botTone: $('botTone').value,
        botHours: $('botHours').value.trim(),
        botGreeting: $('botGreeting').value.trim(),
        botIdeal: $('botIdeal').value.trim(),
        botIncluded: $('botIncluded').value.trim(),
        botSchedule: $('botSchedule').value.trim(),
        botPaymentInfo: $('botPaymentInfo').value.trim(),
        botPrereq: $('botPrereq').value.trim(),
        botLanguages: $('botLanguages').value.trim(),
        faqs: state.faqs.filter(f => f && (f.q.trim() || f.a.trim())),
        extra: $('extra').value.trim(),
      };
      d.price = epFormatPrice(d);
      return d;
    };

    // Persist draft + keep live creator storefront & rich arrays synchronized
    let saveTimer;
    let writeQueue=Promise.resolve();
    const persistDraft = (immediate = false) => {
      if (paid || session()!==email) return;
      const doSave = async () => {
        if (session()!==email || !users()[email]) return;
        const d = collectDetails();
        const nextSlug = d.username || committedUsername || slug(d.name) || 'creator';
        d.username = nextSlug;
        if (pages()[nextSlug] && pages()[nextSlug].email !== email) {
          $('saveState').textContent = 'This page address is taken. Choose another.';
          return;
        }
        if (committedUsername && nextSlug && committedUsername !== nextSlug && window.EnpageStore?.migrateCreatorSlug) {
          await window.EnpageStore.migrateCreatorSlug(committedUsername, nextSlug);
          committedUsername = nextSlug;
        }
        saveUser({
          name: d.name || me().name || 'Creator',
          details: d,
          selectedPlan,
          lastStep: state.step,
          maxStep: state.maxStep
        });
        if (nextSlug) {
          const p = pages();
          const prev = p[nextSlug] || {};
          const draftExtra = window.__enpagePendingDraftExtra || {};
          const merged = { ...prev, ...d, ...draftExtra, email, leads: prev.leads || [], updatedAt: new Date().toISOString() };
          p[nextSlug] = window.EnpageStore ? window.EnpageStore.normalizeCreatorRecord(merged, nextSlug) : merged;
          store.set('enpage_pages', p);
          if(window.enpageFirebaseMode){
            writeQueue=writeQueue.catch(()=>{}).then(()=>window.EnpageFirebase.saveCreatorDraft(nextSlug,p[nextSlug]));
            try{await writeQueue;}catch{
              $('saveState').textContent='Cloud save failed. Please retry.';
              return false;
            }
          }
        }
        const st = $('saveState');
        if (st) st.textContent = 'All changes saved';
        return true;
      };
      clearTimeout(saveTimer);
      if (immediate) return doSave();
      else {
        const st = $('saveState');
        if (st) st.textContent = 'Saving...';
        saveTimer = setTimeout(doSave, 240);
      }
    };

    // Country -> auto-sync currency & dial code (unless manually overridden)
    const syncCountryHints = () => {
      const c = getCountryInfo();
      $('countryAutoHint').textContent = `Selected: ${c[2]} ${c[1]} · Default currency ${c[4]} · Code ${c[3]}`;
      $('phoneCodeHint').textContent = state.phoneManual
        ? `Using custom dial code ${$('phoneCode').value}. Tap to switch back to ${c[3]} anytime.`
        : `Auto-matched to ${c[1]} (${c[3]}). Tap the code to change separately.`;
      $('currencySyncHint').textContent = state.currencyManual
        ? `Using custom currency ${$('currency').value}. Change it anytime here.`
        : `Auto-matched to ${c[1]} (${c[4]}). Change it anytime here.`;
    };

    countrySel.addEventListener('change', () => {
      const c = getCountryInfo();
      if (!state.currencyManual) $('currency').value = c[4];
      if (!state.phoneManual) {
        $('phoneCode').value = c[3];
        if (!state.waManual) $('waCodeStep3').value = c[3];
      }
      syncCountryHints();
      updateAllUI();
      persistDraft();
    });

    $('phoneCode').addEventListener('change', () => {
      state.phoneManual = true;
      if (!state.waManual) $('waCodeStep3').value = $('phoneCode').value;
      syncCountryHints();
      updateAllUI();
      persistDraft();
    });
    $('phoneNumber').addEventListener('input', () => {

      updateAllUI();
      persistDraft();
    });
    $('waCodeStep3').addEventListener('change', () => { state.waManual = true; updateAllUI(); persistDraft(); });
    $('waNumberStep3').addEventListener('input', () => { state.waManual = true; updateAllUI(); persistDraft(); });

    $('currency').addEventListener('change', () => {
      state.currencyManual = true;
      localStorage.setItem('enpage_currency_manual', '1');
      window.dispatchEvent(new CustomEvent('enpage-set-currency', { detail: $('currency').value }));
      syncCountryHints();
      updateAllUI();
      persistDraft();
    });

    // Offer a role-specific starting point without replacing authored copy.
    let lastSuggestion=saved.roleSuggestion||'';
    let lastIntro=saved.introSuggestion||'';
    function suggestHeadline(){
      const role=getRole();
      if (!role) return;
      const copy=ProfilePolicy.roleCopy(role,$('name').value.trim()||'the creator');
      if (!$('headline').value || $('headline').value===lastSuggestion) {
        $('headline').value=lastSuggestion=copy.headline;
      }
      if (!$('about').value || $('about').value===lastIntro) {
        $('about').value=lastIntro=copy.about;
      }
    }
    $('roleCustom').addEventListener('input',suggestHeadline);
    // Role custom toggle
    roleSel.addEventListener('change', () => {
      $('roleCustomWrap').hidden = roleSel.value !== '__other__';
      if (roleSel.value === '__other__') $('roleCustom').focus();
      suggestHeadline();
      updateAllUI(); persistDraft();
    });
    $('durationSelect').addEventListener('change', () => {
      $('durationCustomWrap').hidden = $('durationSelect').value !== '__other__';
      if ($('durationSelect').value === '__other__') $('durationCustom').focus();
      updateAllUI(); persistDraft();
    });
    $('spotsSelect').addEventListener('change', () => {
      $('spotsCustomWrap').hidden = $('spotsSelect').value !== '__other__';
      if ($('spotsSelect').value === '__other__') $('spotsCustom').focus();
      updateAllUI(); persistDraft();
    });

    // Username slug auto-generation
    $('name').addEventListener('input', () => {
      suggestHeadline();
      if (!state.slugManual) $('username').value = slug($('name').value);
      updateAllUI(); persistDraft();
    });
    $('username').addEventListener('input', () => {
      state.slugManual = true;
      updateAllUI(); persistDraft();
    });

    // Pricing style segmented control
    const syncPriceType = () => {
      document.querySelectorAll('#priceTypeSeg button').forEach(b => b.classList.toggle('on', b.dataset.ptype === state.priceType));
      $('priceInputGroup').style.display = state.priceType === 'fixed' ? 'grid' : 'none';
    };
    document.querySelectorAll('#priceTypeSeg button').forEach(b => b.onclick = () => {
      state.priceType = b.dataset.ptype;
      syncPriceType(); updateAllUI(); persistDraft();
    });
    syncPriceType();

    const pending=window.enpagePendingPlan;
    if(pending) selectedPlan=pending;
    const checkoutEnabled=!!window.enpageCheckout;
    const labels={
      upi:'UPI (India · INR)',
      paypal:'PayPal (International · USD)',
      card:'Card / payment link (Global · USD)',
      bank:'Bank / Wise transfer (Global · USD)',
      hosted:'Choose on the payment page'
    };
    const manual=!!window.enpageManual;
    const methods=manual||!checkoutEnabled
      ? (window.enpageMethods?.length ? window.enpageMethods : ['upi','paypal','card','bank'])
      : (window.enpageMethods.length ? window.enpageMethods : ['hosted']);
    const getSelectedMethod=()=>$('methodOptions').querySelector(':checked')?.value || methods[0] || 'upi';
    $('methodOptions').innerHTML=methods.map((m,i)=>
      `<label><input type="radio" name="paymentMethod" value="${m}" ${!checkoutEnabled?'disabled':i===0?'checked':''}> ${labels[m]||m}${!checkoutEnabled?' · Unavailable':''}</label>`).join('');
    const methodHintText=m=>{
      if(!manual) return checkoutEnabled?'Confirm the final amount on the provider’s secure page.':'';
      if(m==='paypal') return 'Pay via PayPal in USD, then paste your PayPal transaction ID for verification.';
      if(m==='card') return 'Use the international card / online payment link in USD, then submit your reference.';
      if(m==='bank') return 'Send via bank or Wise transfer in USD, then submit your transfer reference.';
      return 'Scan the QR or open your UPI app (INR).';
    };
    $('methodHint').textContent=methodHintText(getSelectedMethod());
    $('paymentBadge').textContent=!checkoutEnabled?'Unavailable':pending?'Awaiting confirmation':'Payment';
    $('paymentNotice').textContent=manual?'Payments are verified before your dashboard unlocks.':!checkoutEnabled?'Payments are currently unavailable.':pending?
      'Checking payment status. If you have paid, wait for confirmation before trying again.':'After payment is confirmed, Portfolio & orders opens automatically.';
    $('payPublishBtn').disabled=!checkoutEnabled;
    if(window.enpageFirebaseMode && !checkoutEnabled)$('payPublishBtn').textContent='Payments unavailable';
    if(window.enpageBillingState==='rejected')$('paymentNotice').textContent='The reference could not be verified. Check your receipt or contact support before paying again.';
    if(window.enpageFirebaseMode&&!checkoutEnabled)$('paymentNotice').textContent='Payment verification is not connected yet. Please check back before paying.';
    $('methodOptions').addEventListener('change',()=>{
      clearQuote();
      const chosen = getSelectedMethod();
      if (chosen === 'upi') {
        state.checkoutMarket = 'IN';
        state.checkoutMarketManual = true;
      } else if (['paypal', 'card', 'bank'].includes(chosen)) {
        state.checkoutMarket = 'INTL';
        state.checkoutMarketManual = true;
        if (state.billingOption === 'split50') state.billingOption = 'monthly';
      }
      $('methodHint').textContent=methodHintText(chosen);
      updateAllUI();
    });
    let startingCheckout=false;
    // Client results repeater
    const renderResultsBuilder = () => {
      if (!state.resultsList.length && !$('noResultsToggle').checked) {
        state.resultsList = [{ client: '', outcome: '', timeframe: '' }];
      }
      $('resultsList').innerHTML = state.resultsList.map((r, i) => `
        <div class="wiz-repeat-item" data-ri="${i}">
          <div class="wiz-repeat-top">
            <span>Result #${i + 1}</span>
            ${state.resultsList.length > 1 ? `<button type="button" class="wiz-remove-btn" data-res-del="${i}">Remove</button>` : ''}
          </div>
          <input data-res-k="outcome" data-ri="${i}" placeholder="e.g. Lost 9 kg without giving up home food" value="${esc(r.outcome || '')}">
          <div class="wiz-repeat-grid">
            <input data-res-k="client" data-ri="${i}" placeholder="Client label or name (e.g. Working Professional)" value="${esc(r.client || '')}">
            <input data-res-k="timeframe" data-ri="${i}" placeholder="Timeframe (e.g. in 10 weeks)" value="${esc(r.timeframe || '')}">
          </div>
        </div>
      `).join('');
      $('resultsList').querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.ri);
        state.resultsList[idx][inp.dataset.resK] = inp.value;
        updateAllUI(); persistDraft();
      }));
      $('resultsList').querySelectorAll('[data-res-del]').forEach(btn => btn.onclick = () => {
        state.resultsList.splice(Number(btn.dataset.resDel), 1);
        renderResultsBuilder(); updateAllUI(); persistDraft();
      });
    };
    const RES_PRESETS = {
      fitness: { client: 'Rahul M.', outcome: 'Lost 8 kg and dropped 4 inches off waist', timeframe: 'in 10 weeks' },
      business: { client: 'Ananya K.', outcome: 'Grew monthly revenue from $3k to $11k', timeframe: 'in 90 days' },
      career: { client: 'Karthik S.', outcome: 'Landed a senior role with a 45% salary jump', timeframe: 'in 6 weeks' }
    };
    document.querySelectorAll('[data-res-preset]').forEach(btn => btn.onclick = () => {
      if (!ProfilePolicy.allows(selectedPlan, 'resultsList')) {
        window.__enpageOpenUpgradeModal?.('complete', 'Client Results & Testimonials');
        return;
      }
      $('noResultsToggle').checked = false;
      $('resultsBuilder').style.display = 'block';
      const p = RES_PRESETS[btn.dataset.resPreset];
      if (state.resultsList.length === 1 && !state.resultsList[0].outcome) state.resultsList = [{ ...p }];
      else if (state.resultsList.length < 6) state.resultsList.push({ ...p });
      renderResultsBuilder(); updateAllUI(); persistDraft();
    });
    $('addResultBtn').onclick = () => {
      if (!ProfilePolicy.allows(selectedPlan, 'resultsList')) {
        window.__enpageOpenUpgradeModal?.('complete', 'Client Results & Testimonials');
        return;
      }
      if (state.resultsList.length >= 6) return;
      state.resultsList.push({ client: '', outcome: '', timeframe: '' });
      renderResultsBuilder(); persistDraft();
    };
    $('noResultsToggle').onchange = () => {
      if (!ProfilePolicy.allows(selectedPlan, 'resultsList') && !$('noResultsToggle').checked) {
        $('noResultsToggle').checked = true;
        window.__enpageOpenUpgradeModal?.('complete', 'Client Results & Testimonials');
        return;
      }
      $('resultsBuilder').style.display = $('noResultsToggle').checked ? 'none' : 'block';
      updateAllUI(); persistDraft();
    };
    renderResultsBuilder();

    // Chatbot quick-add chips
    document.querySelectorAll('[data-inc]').forEach(btn => btn.onclick = () => {
      const val = btn.dataset.inc;
      const cur = $('botIncluded').value.trim();
      if (!cur.toLowerCase().includes(val.toLowerCase())) {
        $('botIncluded').value = cur ? cur + ', ' + val : val;
        updateAllUI(); persistDraft();
      }
    });
    document.querySelectorAll('[data-lang-add]').forEach(btn => btn.onclick = () => {
      const val = btn.dataset.langAdd;
      const cur = $('botLanguages').value.trim();
      if (!cur.toLowerCase().includes(val.toLowerCase())) {
        $('botLanguages').value = cur ? cur + ', ' + val : val;
        updateAllUI(); persistDraft();
      }
    });

    // Chatbot Q&A repeater
    const renderFaqBuilder = () => {
      if (!state.faqs.length) state.faqs = [{ q: '', a: '' }];
      $('faqList').innerHTML = state.faqs.map((f, i) => `
        <div class="wiz-repeat-item" data-fi="${i}">
          <div class="wiz-repeat-top">
            <span>Q&amp;A #${i + 1}</span>
            ${state.faqs.length > 1 ? `<button type="button" class="wiz-remove-btn" data-faq-del="${i}">Remove</button>` : ''}
          </div>
          <input data-faq-k="q" data-fi="${i}" placeholder="Visitor question (e.g. Can I pause if I travel?)" value="${esc(f.q || '')}">
          <textarea data-faq-k="a" data-fi="${i}" rows="2" placeholder="Your exact reply...">${esc(f.a || '')}</textarea>
        </div>
      `).join('');
      $('faqList').querySelectorAll('input,textarea').forEach(el => el.addEventListener('input', () => {
        state.faqs[Number(el.dataset.fi)][el.dataset.faqK] = el.value;
        updateAllUI(); persistDraft();
      }));
      $('faqList').querySelectorAll('[data-faq-del]').forEach(btn => btn.onclick = () => {
        state.faqs.splice(Number(btn.dataset.faqDel), 1);
        renderFaqBuilder(); updateAllUI(); persistDraft();
      });
    };
    const FAQ_PRESETS = {
      pause: { q: 'Can I pause my plan if I travel?', a: 'Yes, you can pause your plan for up to 2 weeks with advance notice and resume right where you left off.' },
      equipment: { q: 'Do I need gym equipment?', a: 'No — your plan can be customized for either home workouts with minimal gear or full gym access.' },
      online: { q: 'Is this online or in-person?', a: 'Everything is 100% online so you can join from anywhere, with live calls and full recordings.' }
    };
    document.querySelectorAll('[data-faq-preset]').forEach(btn => btn.onclick = () => {
      const p = FAQ_PRESETS[btn.dataset.faqPreset];
      if (state.faqs.length === 1 && !state.faqs[0].q && !state.faqs[0].a) state.faqs = [{ ...p }];
      else if (state.faqs.length < 8) state.faqs.push({ ...p });
      renderFaqBuilder(); updateAllUI(); persistDraft();
    });
    $('addFaqBtn').onclick = () => {
      if (state.faqs.length >= 8) return;
      state.faqs.push({ q: '', a: '' });
      renderFaqBuilder(); persistDraft();
    };
    renderFaqBuilder();

    // Sandbox live test chat in Step 4
    const sbMsgs = $('sandboxMsgs');
    const appendSb = (txt, who) => {
      const div = document.createElement('div');
      div.className = 'wiz-sb-msg ' + who;
      div.textContent = txt;
      sbMsgs.appendChild(div);
      sbMsgs.scrollTop = sbMsgs.scrollHeight;
    };
    const resetSandboxGreeting = () => {
      if (!sbMsgs) return;
      sbMsgs.innerHTML = '';
      const d = collectDetails();
      appendSb(CreatorTools.greeting(d),'bot');
    };
    const runSandbox = q => {
      const text = String(q || '').trim();
      if (!text) return;
      appendSb(text, 'me');
      const draft={...(mine?.email===email?mine:{}),...collectDetails(),...window.__enpagePendingDraftExtra};
      const reply=CreatorTools.assistant(draft,svc=>EnpageStore.formatServicePrice(svc));
      setTimeout(()=>appendSb(reply(text),'bot'),180);
    };
    document.querySelectorAll('[data-test-q]').forEach(b => b.onclick = () => runSandbox(b.dataset.testQ));
    $('sandboxSendBtn').onclick = () => { runSandbox($('sandboxInput').value); $('sandboxInput').value = ''; };
    $('sandboxInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); runSandbox($('sandboxInput').value); $('sandboxInput').value = ''; }
    });
    resetSandboxGreeting();

    // Live UI sync: preview card, training score, step 3 badge strip, step 5 review & checkout currency
    window.addEventListener('enpage-plan-currency',()=>updateAllUI());
    const updateAllUI = () => {
      const d = collectDetails();
      const initials = (d.name || 'Enpage').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'EC';
      const urlSlug = d.username || 'your-name';
      const fullLink = creatorUrl(window.enpageReservedSlug||urlSlug);
      const shortLink = displayUrl(fullLink);
      $('slugPreview').textContent = 'Username · '+shortLink;
      $('pvUrl').textContent = shortLink;
      $('pvAvatar').textContent = initials;
      $('pvName').textContent = d.name || 'Your Name';
      $('pvRoleLoc').textContent = [d.role || 'Your role', d.location || d.countryName].filter(Boolean).join(' · ');
      $('pvHeadline').textContent = d.headline || 'Your standout headline appears right here.';
      $('pvAbout').textContent = d.about || 'Tell visitors who you help and how your coaching gets results.';
      $('pvProgram').textContent = d.program || '—';
      $('pvPrice').textContent = d.price || '—';
      $('pvDuration').textContent = d.duration || '—';
      $('pvSpots').textContent = d.spots || '—';

      const record = pages()[urlSlug];
      const curRec = record?.email === email ? record : {};
      const mergedDraft = { ...curRec, ...d, ...(window.__enpagePendingDraftExtra || {}) };
      const planProjected = ProfilePolicy.project(mergedDraft, selectedPlan);
      const svcsCount = planProjected.services.length;
      const vidsCount = planProjected.videos.length;
      const worksCount = planProjected.portfolioItems.length;
      const rawCur = String(localStorage.getItem('enpage_currency') || d.currency || 'USD').toUpperCase();
      const checkoutMarket = state.checkoutMarketManual && (state.checkoutMarket === 'IN' || state.checkoutMarket === 'INTL')
        ? state.checkoutMarket
        : ProfilePolicy.marketForCountry(countrySel.value);
      const plan = EP_PLANS[selectedPlan] || EP_PLANS.complete;
      const activeQuote = ProfilePolicy.quotePlan(selectedPlan, {
        market: checkoutMarket,
        billingOption: state.billingOption
      });
      state.billingOption = activeQuote.billingOption;
      const feats = ProfilePolicy.planFeatures(selectedPlan);

      const planBar = $('wizPlanBar');
      if (planBar) {
        const planSummaryText = selectedPlan === 'starter'
          ? 'Includes 1 enquiry page, up to 3 program blocks, guided chat script, WhatsApp + email lead forwarding, lead sheet, booking requests & 2 edit requests/month. Full copywriting, testimonials, payment links, calendar booking & analytics unlock on Complete.'
          : selectedPlan === 'growth'
          ? 'Includes everything in Complete plus a 2nd webinar/workshop page, WhatsApp broadcast setup guidance, A/B headline test, 10 edit requests/month, monthly funnel report + 30-min call & priority same-day support.'
          : 'Includes everything in Launch plus page & chat copywriting, testimonials & case studies, lead magnet block, Razorpay/Stripe payment-link buttons, real calendar booking, 5 edit requests/month & monthly 15-min lead review.';
        planBar.innerHTML = `
          <div class="ep-plan-bar-copy">
            <b>Active plan: ${esc(plan.name)} (${esc(activeQuote.setupFormatted)} setup + ${esc(activeQuote.monthlyFormatted)}/mo · 1st year total: ${esc(activeQuote.firstYearFormatted)})</b>
            <span>${esc(planSummaryText)}</span>
          </div>
          <div class="ep-plan-bar-pills" role="group" aria-label="Switch onboarding plan">
            ${['starter', 'complete', 'growth'].map(pid => `<button type="button" data-wiz-plan="${pid}" class="${selectedPlan === pid ? 'is-on' : ''}" ${pending && pending !== pid ? 'disabled' : ''}>${esc(EP_PLANS[pid].name)}</button>`).join('')}
          </div>`;
        planBar.querySelectorAll('[data-wiz-plan]').forEach(btn => {
          btn.onclick = () => {
            if (pending) return;
            window.__enpageDashboardCtx?.setSelectedPlan?.(btn.dataset.wizPlan);
          };
        });
      }
      const dashUnlockEl = $('wizDashUnlock');
      if (dashUnlockEl) {
        dashUnlockEl.innerHTML = selectedPlan === 'starter'
          ? '<b>Included on Launch (2 edit requests/mo):</b> 1 enquiry page, up to 3 program blocks, guided chat script, WhatsApp + email leads, booking requests &amp; basic analytics. <i>Page copywriting, testimonials, calendar booking &amp; Razorpay/Stripe links require Complete.</i> Your draft stays hidden and <code>noindex</code> until approved.'
          : selectedPlan === 'growth'
          ? '<b>Included on Growth (10 edit requests/mo):</b> Everything in Complete plus 2nd webinar/workshop page, WhatsApp broadcast guidance, A/B headline test, custom domain, monthly funnel report + 30-min call &amp; priority same-day support. Draft stays hidden and <code>noindex</code> until approved.'
          : '<b>Included on Complete (5 edit requests/mo):</b> Everything in Launch plus copywriting, testimonials/results, lead magnet block, Razorpay/Stripe payment buttons, real calendar booking, monthly 15-min lead review &amp; analytics/exports. Draft stays hidden and <code>noindex</code> until approved.';
      }

      // Gate Step 2 Client results on Launch
      const resLockAllowed = ProfilePolicy.allows(selectedPlan, 'resultsList');
      const resBlock = $('resultsBuilder')?.closest('.wiz-divider-block');
      if (resBlock) {
        let lockBanner = $('wizResLockBanner');
        if (!resLockAllowed) {
          if (!lockBanner) {
            lockBanner = document.createElement('div');
            lockBanner.id = 'wizResLockBanner';
            lockBanner.className = 'ep-lock-inline';
            lockBanner.innerHTML = `
              <div>
                <strong>Testimonials &amp; client results require Complete</strong>
                <span>Launch includes up to 3 program blocks and enquiry/booking requests. Switch to Complete to showcase client results and testimonials on your page.</span>
              </div>
              <button type="button" class="btn btn-clay" id="wizUnlockResBtn">Switch to Complete →</button>`;
            resBlock.appendChild(lockBanner);
            lockBanner.querySelector('#wizUnlockResBtn').onclick = () => {
              window.__enpageOpenUpgradeModal?.('complete', 'Client Results & Testimonials');
            };
          }
          lockBanner.hidden = false;
          $('resultsBuilder').style.display = 'none';
          const togWrap = $('noResultsToggle')?.closest('.wiz-toggle');
          if (togWrap) togWrap.hidden = true;
        } else {
          if (lockBanner) lockBanner.hidden = true;
          const togWrap = $('noResultsToggle')?.closest('.wiz-toggle');
          if (togWrap) togWrap.hidden = false;
          $('resultsBuilder').style.display = $('noResultsToggle').checked ? 'none' : 'block';
        }
      }

      if ($('pvRichBadges')) {
        $('pvRichBadges').innerHTML = selectedPlan === 'starter'
          ? `<span>${svcsCount} of 3 programs</span><span>Launch plan</span>`
          : `<span>${svcsCount} program${svcsCount === 1 ? '' : 's'}</span>
             <span>${vidsCount ? vidsCount + ' videos' : 'No videos'}</span>
             <span>${worksCount} case stud${worksCount === 1 ? 'y' : 'ies'}</span>`;
      }

      if (resLockAllowed && !d.noResults && d.resultsList.length) {
        $('pvResultsBox').hidden = false;
        $('pvResultsText').textContent = d.resultsList[0].outcome + (d.resultsList[0].client ? ` — ${d.resultsList[0].client}` : '');
      } else {
        $('pvResultsBox').hidden = true;
      }

      const activeLinks = [
        d.instagram && 'Instagram',
        d.youtube && 'YouTube',
        d.linkedin && 'LinkedIn',
        d.website && 'Website',
        d.calendar && 'Calendar',
        d.whatsapp && 'WhatsApp'
      ].filter(Boolean);
      $('pvLinks').innerHTML = activeLinks.length
        ? activeLinks.map(l => `<span>✓ ${l}</span>`).join('')
        : 'Add social links in Step 3';
      $('connectedStrip').innerHTML = activeLinks.length
        ? `Connected: <b>${activeLinks.join(' · ')}</b>`
        : 'No links added yet — leave any field blank if you prefer not to show it.';

      // Chatbot training score
      const checks = [
        d.botGreeting, d.botIdeal, d.botIncluded, d.botSchedule,
        d.botPaymentInfo, d.botPrereq, d.botLanguages, d.botHours,
        d.extra, d.faqs.some(f => f.q && f.a) ? 'yes' : ''
      ];
      const filled = checks.filter(Boolean).length;
      const pct = Math.min(100, Math.round((filled / checks.length) * 100));
      $('trainScoreText').textContent = `Assistant details · ${pct}% (${filled}/${checks.length} details)`;
      $('trainScoreFill').style.width = pct + '%';
      const faqCount = d.faqs.filter(f => f.q && f.a).length;
      $('pvBotLabel').textContent = `Assistant details · ${pct}%`;
      $('pvBotMeta').textContent = faqCount ? `${faqCount} custom Q&A${faqCount > 1 ? 's' : ''} + ${filled} details loaded` : 'Add FAQs & details in Step 4';

      // Checkout totals in fixed geo pricing & selected billing option (Step 5)
      if ($('checkoutCurrency') && $('checkoutCurrency').value !== checkoutMarket) {
        $('checkoutCurrency').value = checkoutMarket;
      }
      const isIn = checkoutMarket === 'IN';
      $('paySetup').textContent = activeQuote.setupFormatted;
      $('payMonthly').textContent = activeQuote.recurringLabel;
      if ($('paySplitRow')) {
        $('paySplitRow').hidden = activeQuote.billingOption !== 'split50';
        if ($('paySplitRemaining')) $('paySplitRemaining').textContent = activeQuote.remainingFormatted ? `${activeQuote.remainingFormatted} (remaining setup + 1st mo)` : '';
      }
      if ($('payTotalLabel')) {
        $('payTotalLabel').textContent = activeQuote.billingOption === 'split50'
          ? 'Due today (50% setup deposit to start)'
          : activeQuote.billingOption === 'founding'
          ? 'Due today (Founding setup + 1st mo)'
          : 'Due today (setup + 1st month care)';
      }
      $('payTotal').textContent = activeQuote.dueTodayFormatted;
      if ($('payFirstYear')) $('payFirstYear').textContent = `${activeQuote.firstYearFormatted} (setup + 12 months care)`;
      if ($('payTaxNote')) $('payTaxNote').textContent = activeQuote.gstNote;

      // Update Billing Option pills
      if ($('checkoutBillingPills')) {
        const splitBtn = $('checkoutBillingPills').querySelector('[data-bill-opt="split50"]');
        if (splitBtn) splitBtn.hidden = !isIn;
        const foundBtn = $('checkoutBillingPills').querySelector('[data-bill-opt="founding"]');
        if (foundBtn) foundBtn.hidden = selectedPlan !== 'complete';
        $('checkoutBillingPills').querySelectorAll('[data-bill-opt]').forEach(btn => {
          const on = btn.dataset.billOpt === activeQuote.billingOption;
          btn.classList.toggle('on', on);
          btn.setAttribute('aria-pressed', String(on));
          btn.disabled = !!pending && !on;
        });
      }
      if ($('billingOptionNote')) {
        if (activeQuote.billingOption === 'split50') {
          $('billingOptionNote').textContent = `India 50%/50% split: pay ${activeQuote.dueTodayFormatted} deposit now to start building; pay remaining ${activeQuote.remainingFormatted} when ready to launch.`;
        } else if (activeQuote.billingOption === 'founding') {
          $('billingOptionNote').textContent = `Founding Coach rate locked for 12 months (${isIn ? 'first 10 India clients' : 'first 5 global clients'} in exchange for a public testimonial + result numbers · ends ${ProfilePolicy.FOUNDING_POLICY.endLabel}).`;
        } else {
          $('billingOptionNote').textContent = `Standard monthly care: ${activeQuote.setupFormatted} one-time setup + ${activeQuote.monthlyFormatted}/mo (1st year total: ${activeQuote.firstYearFormatted}).`;
        }
      }

      // Update Checkout Pre-Payment Feature Scope panel (#checkoutFeatureScope)
      if ($('checkoutFeatureScope')) {
        if ($('checkoutScopeTitle')) $('checkoutScopeTitle').textContent = `What unlocks on ${plan.name}`;
        if ($('checkoutEditCapBadge')) $('checkoutEditCapBadge').textContent = `${plan.editCap} edit requests / mo`;
        if ($('checkoutScopeIncluded')) {
          $('checkoutScopeIncluded').innerHTML = feats.included.map(txt => `<li>✓ ${esc(txt)}</li>`).join('');
        }
        const lockWrap = $('checkoutScopeLockedWrap');
        const lockUl = $('checkoutScopeLocked');
        if (lockWrap && lockUl) {
          lockWrap.hidden = !feats.locked.length;
          lockUl.innerHTML = feats.locked.map(txt => `<li>🔒 ${esc(txt)}</li>`).join('');
        }
      }

      const activeMethod=getSelectedMethod();
      const settleCurrency = (manual && activeMethod === 'upi') ? 'INR' : (manual ? 'USD' : activeQuote.currency);
      const settleQuote = ProfilePolicy.quotePlan(selectedPlan, {
        market: settleCurrency === 'INR' ? 'IN' : 'INTL',
        billingOption: activeQuote.billingOption
      });
      $('checkoutCurNote').textContent = `${plan.name} · ${isIn ? 'India pricing (INR ₹)' : 'Global pricing (USD $)'}`;
      $('payUsdRef').hidden = activeQuote.currency === settleQuote.currency;
      if (!isIn && activeMethod === 'upi') {
        $('payUsdRef').hidden = false;
        $('payUsdRef').textContent = `UPI settles in India INR: ${settleQuote.dueTodayFormatted} (${settleQuote.billingLabel} · 1st year total: ${settleQuote.firstYearFormatted}).`;
      } else if (isIn && ['paypal', 'card', 'bank'].includes(activeMethod)) {
        $('payUsdRef').hidden = false;
        $('payUsdRef').textContent = `${activeMethod==='paypal'?'PayPal':activeMethod==='card'?'Card link':'Bank / Wise'} settles in USD: ${settleQuote.dueTodayFormatted} (${settleQuote.billingLabel} · 1st year total: ${settleQuote.firstYearFormatted}).`;
      } else {
        $('payUsdRef').textContent = '';
      }
      if (checkoutEnabled || !window.enpageFirebaseMode) {
        const cta = manual
          ? (activeMethod==='paypal'?'Continue with PayPal · ':activeMethod==='card'?'Continue with Card · ':activeMethod==='bank'?'Bank / Wise details · ':'Show UPI QR · ')
          : pending ? 'Resume payment · ' : 'Pay ';
        $('payPublishBtn').textContent = cta + settleQuote.dueTodayFormatted + ' →';
      }
      document.querySelectorAll('[data-plan-pick]').forEach(btn => {
        const pid = btn.dataset.planPick;
        const pq = ProfilePolicy.quotePlan(pid, { market: checkoutMarket, billingOption: 'monthly' });
        const option = EP_PLANS[pid];
        btn.querySelector('span').textContent = `${pq.setupFormatted} setup · ${pq.monthlyFormatted}/mo · 1st yr ${pq.firstYearFormatted}`;
        btn.classList.toggle('on', option === plan);
        btn.setAttribute('aria-pressed', String(option === plan));
        btn.disabled = !!pending && option !== plan;
      });

      const starterHiddenNote = selectedPlan === 'starter' && (
        (mergedDraft.services || []).filter(s => s && !s.isSample && s.active !== false).length > 3 ||
        (mergedDraft.videos || []).some(v => v && ProfilePolicy.youtube(v.youtubeUrl)) ||
        (!d.noResults && d.resultsList.length > 0)
      ) ? ' · Launch caps at 3 programs (extra programs/videos/results excluded unless upgraded)' : '';

      // Launch summary (Step 5)
      $('launchSummary').innerHTML = [
        [1, 'Profile & contact', `${d.name || '—'} · ${d.role || 'Role missing'} · ${d.location || d.countryName}${d.whatsapp ? ' · ' + d.whatsapp : ''}`],
        [2, 'Offer & results', `${d.program || d.headline || '—'} · ${d.price || 'No price'} · ${d.duration || 'No duration'} · ${d.spots || 'No spots'}${!resLockAllowed ? ' · Testimonials & results require Complete' : (d.noResults ? ' · Results hidden' : d.resultsList.length ? ` · ${d.resultsList.length} result(s)` : '')}${starterHiddenNote}`],
        [3, 'Connected links', activeLinks.length ? activeLinks.join(', ') : 'None added (optional)'],
        [4, 'Assistant answers', `${pct}% complete · ${faqCount} custom Q&A${faqCount === 1 ? '' : 's'} · Tone: ${d.botTone === 'pro' ? 'Professional' : d.botTone === 'energetic' ? 'Energetic' : 'Warm'}`]
      ].map(([num, label, val]) => `
        <div class="wiz-sum-row">
          <div><strong>${num}. ${label}</strong><span>${esc(val)}</span></div>
          <button type="button" class="wiz-edit-btn" data-edit-step="${num}">Edit</button>
        </div>
      `).join('');
      $('launchSummary').querySelectorAll('[data-edit-step]').forEach(btn => {
        btn.onclick = () => goStep(Number(btn.dataset.editStep));
      });
    };

    // Listen to regular inputs for live preview + autosave
    ['publicPhone','publicEmail','city','headline','about','program','priceAmount','instagram','youtube','linkedin','website','calendar','roleCustom','durationCustom','spotsCustom','botTone','botHours','botGreeting','botIdeal','botIncluded','botSchedule','botPaymentInfo','botPrereq','botLanguages','extra'].forEach(id => {
      const el = $(id);
      if (el) el.addEventListener('input', () => { updateAllUI(); persistDraft(); });
      if (el && el.tagName === 'SELECT') el.addEventListener('change', () => { updateAllUI(); persistDraft(); });
    });

    // Step validation
    const showStepErr = (step, msg) => {
      const el = $('errStep' + step);
      if (!el) return;
      el.textContent = msg;
      el.style.display = msg ? 'block' : 'none';
    };
    const validateStep = s => {
      const d = collectDetails();
      showStepErr(s, '');
      if (s === 1) {
        if (!d.name) { $('name').focus(); showStepErr(1, 'Please enter your full name.'); return false; }
        if (!d.username) { $('username').focus(); showStepErr(1, 'Please choose a short link name.'); return false; }
        if (!d.role) { roleSel.value === '__other__' ? $('roleCustom').focus() : roleSel.focus(); showStepErr(1, 'Please select your role (or choose Other and type it).'); return false; }
        if (!d.country) { countrySel.focus(); showStepErr(1, 'Please select your country.'); return false; }
      }
      if (s === 2) {
        if (!d.headline) { $('headline').focus(); showStepErr(2, 'Please write a main headline for your page.'); return false; }
      }
      if(s===3 && (!$('publicEmail').checkValidity() || (d.publicPhone && !ProfilePolicy.project(d).publicPhone))) {
        showStepErr(3,'Check your public phone and email, or leave them empty.');
        return false;
      }
      return true;
    };

    // Step navigation
    const goStep = target => {
      if (paid) return;
      const s = Math.min(5, Math.max(1, target));
      state.step = s;
      if (s > state.maxStep) state.maxStep = s;
      document.querySelectorAll('.wiz-step').forEach(sec => {
        const active = Number(sec.dataset.step) === s;
        sec.hidden = !active;
        sec.classList.toggle('is-active', active);
      });
      document.querySelectorAll('.wiz-step-tab').forEach(tab => {
        const n = Number(tab.dataset.goto);
        tab.classList.toggle('is-active', n === s);
        tab.classList.toggle('is-done', n < s || (n <= state.maxStep && n !== s && n < 5 && paid));
        tab.classList.toggle('is-locked', n > state.maxStep && !paid);
      });
      $('wizBarFill').style.width = (s * 20) + '%';
      const pctEl = $('wizProgressPct');
      if (pctEl) pctEl.textContent = `Step ${s} of 5 · ${s * 20}% complete`;
      $('wizBackBtn').hidden = s === 1;
      $('saveDraftBtn').hidden = $('saveState').hidden = s === 5;
      $('wizNextBtn').hidden = s === 5;
      $('wizNextBtn').textContent = s === 4 ? 'Checkout →' : 'Continue →';
      $('checkoutBox').hidden = false;

      persistDraft(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.querySelectorAll('.wiz-step-tab').forEach(tab => {
      tab.onclick = () => {
        const target = Number(tab.dataset.goto);
        if (target > state.step) {
          if (!validateStep(state.step)) return;
          if (!paid && target > state.maxStep + 1) {
            showStepErr(state.step, 'Please finish each step in order to continue.');
            return;
          }
        }
        goStep(target);
      };
    });

    $('saveDraftBtn').onclick=async()=>{
      try {
        if(await persistDraft(true)) $('saveState').textContent=window.enpageFirebaseMode?'Saved to your account':'Draft saved on this device';
      } catch { $('saveState').textContent='Could not save. Check browser storage.'; }
    };
    $('wizBackBtn').onclick = () => goStep(state.step - 1);
    $('wizNextBtn').onclick = () => {
      if (!validateStep(state.step)) return;
      goStep(state.step + 1);
    };
    $('dashForm').addEventListener('submit', e => {
      e.preventDefault();
      if (state.step < 5 && validateStep(state.step)) goStep(state.step + 1);
    });

    const showWorkspace = () => {
      $('hello').textContent = paid ? 'Portfolio & orders' : 'Edit steps';
      $('liveWorkspace').hidden = !paid;
      $('wizardWorkspace').hidden = paid;
      $('dashKicker').textContent=paid?'Creator dashboard':'Creator onboarding';
      $('dashSub').textContent=paid?'Edit, preview and publish from your dashboard.':'Complete the required fields and choose a plan in step 5.';
      $('accessNotice').hidden=paid || !window.enpageExpires;
      if (!paid && window.enpageExpires && !window.epClockStarted) {
        window.epClockStarted=true;
        const tick=()=>{
          const left=Math.max(0,Math.ceil((window.enpageExpires-Date.now()- (window.enpageClockOffset||0))/1000));
          const part=n=>String(Math.floor(n)%60).padStart(2,'0');
          $('payClock').textContent=Math.floor(left/86400)+'d '+String(Math.floor(left/3600)%24).padStart(2,'0')+':'+part(left/60)+':'+part(left);
          if(left) setTimeout(tick,1000);
          else window.enpageCheckExpiry?.();
        };
        tick();
      }
    };

    const setSelectedPlan = (nextPlan) => {
      const normalized = ProfilePolicy.normalizePlan(nextPlan);
      if (!EP_PLANS[normalized] || pending) return false;
      selectedPlan = normalized;
      window.enpagePlan = selectedPlan;
      clearQuote();
      updateAllUI();
      persistDraft();
      window.dispatchEvent(new CustomEvent('enpage-plan-changed', { detail: selectedPlan }));
      return true;
    };

    // Plan, billing option & checkout region switchers in Step 5
    document.querySelectorAll('[data-plan-pick]').forEach(btn => {
      btn.onclick = () => {
        setSelectedPlan(btn.dataset.planPick);
      };
    });
    if ($('checkoutBillingPills')) {
      $('checkoutBillingPills').querySelectorAll('[data-bill-opt]').forEach(btn => {
        btn.onclick = () => {
          if (pending) return;
          state.billingOption = btn.dataset.billOpt;
          clearQuote();
          updateAllUI();
        };
      });
    }
    if ($('checkoutCurrency')) {
      $('checkoutCurrency').addEventListener('change', () => {
        state.checkoutMarketManual = true;
        state.checkoutMarket = $('checkoutCurrency').value === 'IN' ? 'IN' : 'INTL';
        if (state.checkoutMarket !== 'IN' && state.billingOption === 'split50') state.billingOption = 'monthly';
        clearQuote();
        updateAllUI();
      });
    }

    let quote=null;
    function clearQuote(){
      quote=null;
      $('upiBox').hidden=true;
      if($('intlPayBox')) $('intlPayBox').hidden=true;
      $('payPublishBtn').hidden=false;
      $('upiReference').value='';
      if($('intlReference')) $('intlReference').value='';
    }
    document.querySelectorAll('[data-plan-pick],[data-goto]').forEach(el=>el.addEventListener('click',clearQuote));
    $('wizBackBtn').addEventListener('click',clearQuote);
    $('launchSummary').addEventListener('click',clearQuote);
    function upiURI(q){
      return 'upi://pay?pa='+encodeURIComponent(q.vpa)+'&pn='+encodeURIComponent(q.payee)+
        '&am='+q.amount.toFixed(2)+'&cu=INR&tn='+encodeURIComponent('Enpage '+q.id.slice(0,12));
    }
    function buildPaypalUrl(paypalMe,amount){
      const clean=String(paypalMe||'').trim();
      if(!clean) return '';
      if(clean.startsWith('https://')){
        try{
          const u=new URL(clean);
          if(u.hostname.toLowerCase().includes('paypal.me')){
            const base=u.href.replace(/\/+$/,'');
            return `${base}/${amount}USD`;
          }
          return u.href;
        }catch{return '';}
      }
      if(/^[a-zA-Z0-9._-]{2,80}$/.test(clean)) return `https://www.paypal.me/${encodeURIComponent(clean)}/${amount}USD`;
      return '';
    }
    $('sendReference').onclick=async()=>{
      if(!quote || $('sendReference').disabled) return;
      const utr=$('upiReference').value.trim(),phone=$('upiPhone').value.trim(),payer=$('upiPayer').value.trim();
      const notice=$('paymentNotice');
      if(!/^\d{12}$/.test(utr)){notice.textContent='Enter the 12-digit UTR from your payment receipt.';return $('upiReference').focus();}
      if(!/^\+?[\d -]{7,24}$/.test(phone)){notice.textContent='Check your phone number.';return $('upiPhone').focus();}
      if(payer&&!/^[\w.-]+@[\w.-]+$/.test(payer)){notice.textContent='Check your UPI ID.';return $('upiPayer').focus();}
      $('sendReference').disabled=true;
      notice.textContent='Submitting…';
      try {
        const submission={id:quote.id,method:'upi',billingOption:quote.billingOption||'monthly',utr,phone,payer,name:quote.name,address:quote.address,slug:committedUsername,plan:selectedPlan};
        if(window.enpageFirebaseMode)await window.EnpageFirebase.receipt(submission);
        else await epRequest('upi/submit','POST',submission);
        location.replace(location.pathname);
      } catch(error){
        notice.textContent=error.status===409?'Reference already submitted or checkout expired. Check your account before paying again.':'Could not submit. Keep your receipt and retry without paying again.';
        $('sendReference').disabled=false;
      }
    };
    if($('sendIntlReference')){
      $('sendIntlReference').onclick=async()=>{
        if(!quote || $('sendIntlReference').disabled) return;
        const ref=$('intlReference').value.trim(),phone=$('intlPhone').value.trim(),payer=$('intlPayer').value.trim();
        const notice=$('paymentNotice');
        if(!/^[A-Za-z0-9._-]{6,64}$/.test(ref)){notice.textContent='Enter a valid transaction ID or reference (6–64 letters, numbers, dots, dashes or underscores).';return $('intlReference').focus();}
        if(!/^\+?[\d -]{7,24}$/.test(phone)){notice.textContent='Check your phone number with country code.';return $('intlPhone').focus();}
        $('sendIntlReference').disabled=true;
        notice.textContent='Submitting…';
        try{
          const submission={id:quote.id,method:quote.method,billingOption:quote.billingOption||'monthly',utr:ref,phone,payer,name:quote.name,address:quote.address,slug:committedUsername,plan:selectedPlan};
          if(window.enpageFirebaseMode) await window.EnpageFirebase.receipt(submission);
          else await epRequest('payment/submit','POST',submission);
          location.replace(location.pathname);
        }catch(error){
          notice.textContent=error.status===409?'Reference already submitted or checkout expired. Check your account before paying again.':'Could not submit. Keep your receipt and retry without paying again.';
          $('sendIntlReference').disabled=false;
        }
      };
    }
    $('payPublishBtn').onclick = async () => {
      if(paid || startingCheckout || !checkoutEnabled) return;
      for(const n of [1,2,3]) if(!validateStep(n)) return goStep(n);
      const notice=$('paymentNotice');
      const method=getSelectedMethod();
      const billingOption=state.billingOption||'monthly';
      startingCheckout=true;
      $('payPublishBtn').disabled=true;
      $('step5').inert=true;
      notice.textContent='Opening payment details…';
      try {
        if(!await persistDraft(true)) throw Error('Save failed');
        const details=await window.EnpageStore.getCreator(committedUsername);
        if(details?.email!==email) throw Error('Session mismatch');
        const checkout=window.enpageFirebaseMode
          ? await window.EnpageFirebase.quote(selectedPlan,method,billingOption)
          : await epRequest('checkout','POST',{plan:selectedPlan,billingOption,method:method==='hosted'?undefined:method,details:{...details,username:window.enpageReservedSlug||details.username}});
        if(manual && method==='upi'){
          const uri=upiURI(checkout);
          const qr=qrcode(0,'M');
          qr.addData(uri);qr.make();
          $('upiQR').innerHTML=qr.createSvgTag(5,20);
          $('upiPayee').textContent=checkout.payee;
          $('upiAmount').textContent='Pay ₹'+checkout.amount.toLocaleString('en-IN');
          $('upiLink').href=uri;
          const d=collectDetails();
          $('upiPhone').value=[d.phoneCode,d.phoneNumber].filter(Boolean).join(' ');
          quote={id:checkout.id,method:'upi',billingOption:checkout.billingOption||billingOption,name:d.name,address:d.location};
          $('upiBox').hidden=false;
          if($('intlPayBox')) $('intlPayBox').hidden=true;
          $('payPublishBtn').hidden=true;
          $('payPublishBtn').disabled=false;
          startingCheckout=false;
          $('step5').inert=false;
          notice.textContent='';
          $('upiBox').scrollIntoView({block:'start'});
          return;
        }
        if(manual && ['paypal','card','bank'].includes(method)){
          const d=collectDetails();
          const planName=(EP_PLANS[selectedPlan]||EP_PLANS.complete).name;
          const amt=Number(checkout.amount||0).toLocaleString('en-US');
          const payLinkEl=$('intlPayLink');
          const invLinkEl=$('intlInvoiceLink');
          const cardEl=$('intlDetailCard');
          const titleLabel=method==='paypal'?'PayPal':method==='card'?'Card / Payment Link':'Bank / Wise Transfer';
          $('intlAmount').textContent=`Pay $${amt} USD via ${titleLabel}`;
          $('intlPayerLabel').textContent=method==='paypal'?'Your PayPal email (optional)':'Payer email / name (optional)';
          $('intlRefLabel').textContent=method==='paypal'?'PayPal Transaction ID':'Transaction / transfer reference ID';
          const mailSubject=encodeURIComponent(`Enpage ${planName} payment (${titleLabel}) — $${amt} USD`);
          const mailBody=encodeURIComponent(`Hi Enpage team,\n\nI would like a ${titleLabel} payment link/invoice for the ${planName} plan ($${amt} USD).\n\nName: ${d.name}\nEmail: ${email}\nUsername: ${committedUsername}\n`);
          invLinkEl.href=`mailto:enpage@brandique.in?subject=${mailSubject}&body=${mailBody}`;
          let payUrl='';
          let detailLines=[];
          if(method==='paypal'){
            payUrl=buildPaypalUrl(checkout.paypalMe,checkout.amount);
            if(checkout.paypalEmail) detailLines.push(`PayPal recipient email: ${checkout.paypalEmail}`);
            if(payUrl) detailLines.push(`PayPal link: ${payUrl}`);
            if(checkout.paypalEmail||payUrl) detailLines.push(`Include note: Enpage ${committedUsername}`);
            $('intlDetails').textContent=(checkout.paypalEmail||payUrl)
              ? 'Complete your USD payment on PayPal, then paste the PayPal Transaction ID below for verification.'
              : 'PayPal details are being updated by our team. Request an instant PayPal invoice below, or choose UPI.';
          }else if(method==='card'){
            payUrl=checkout.cardLink && String(checkout.cardLink).startsWith('https://') ? checkout.cardLink : '';
            if(payUrl) detailLines.push(`Secure payment link: ${payUrl}`);
            $('intlDetails').textContent=payUrl
              ? 'Open the secure payment link to pay with card or international wallet, then paste your receipt/reference ID below.'
              : 'Our global card payment link is being updated. Request a direct invoice below, or choose UPI / PayPal.';
          }else{
            if(checkout.bankInstructions) detailLines.push(checkout.bankInstructions);
            $('intlDetails').textContent=checkout.bankInstructions
              ? 'Transfer the USD amount using the details below, then enter your transfer reference ID for verification.'
              : 'Bank / Wise transfer details are shared directly by email for security. Request details below.';
          }
          if(detailLines.length){
            cardEl.textContent=detailLines.join('\n');
            cardEl.hidden=false;
          }else{
            cardEl.textContent='';
            cardEl.hidden=true;
          }
          if(payUrl){
            payLinkEl.href=payUrl;
            payLinkEl.textContent=method==='paypal'?'Pay with PayPal ↗':'Open payment link ↗';
            payLinkEl.hidden=false;
            invLinkEl.hidden=true;
          }else{
            payLinkEl.hidden=true;
            invLinkEl.hidden=false;
          }
          $('intlPhone').value=[d.phoneCode,d.phoneNumber].filter(Boolean).join(' ');
          $('intlPayer').value=email||'';
          quote={id:checkout.id,method,billingOption:checkout.billingOption||billingOption,name:d.name,address:d.location};
          $('upiBox').hidden=true;
          $('intlPayBox').hidden=false;
          $('payPublishBtn').hidden=true;
          $('payPublishBtn').disabled=false;
          startingCheckout=false;
          $('step5').inert=false;
          notice.textContent='';
          $('intlPayBox').scrollIntoView({block:'start'});
          return;
        }
        if(new URL(checkout.url).protocol!=='https:') throw Error('Invalid checkout address');
        location.assign(checkout.url);
      } catch(error) {
        notice.textContent='Checkout could not start. Review the selected plan or sign in again.';
        startingCheckout=false;
        $('step5').inert=false;
        $('payPublishBtn').disabled=false;
      }
    };
    window.__enpageDashboardCtx = {
      getEmail: () => email,
      getUser: me,
      saveUser,
      getUsername: () => committedUsername,
      getCurrency: () => ($('currency') && $('currency').value) || (me().details && me().details.currency) || 'USD',
      getPhoneCode: () => ($('phoneCode') && $('phoneCode').value) || '+1',
      getSelectedPlan: () => selectedPlan,
      setSelectedPlan,
      showWorkspace,
      goStep,
      collectDetails,
      persistDraft,
    };

    showWorkspace();
    if (!paid) {
      syncCountryHints();
      updateAllUI();
      const ready=saved.role && saved.headline && saved.country && saved.name;
      goStep(ready ? (pending || location.hash==='#step5'?5:state.step) : saved.role && saved.name ? Math.min(state.step,2) : 1);
    } else if (['#setup','#step5'].includes(location.hash)) {
      history.replaceState(null,'',location.pathname);
    }
  }
}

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
  // currency: [symbol, approx rate per USD, label]
  const CUR = Object.fromEntries(
    Object.entries(EP_CURRENCIES).map(([code, c]) => [code, [c.sym.trim(), String(c.rate), code + ' ' + c.sym.trim()]])
  );
  const TZ_CUR = {'Asia/Kolkata':'INR','Europe/London':'GBP','Australia/Sydney':'AUD','Australia/Melbourne':'AUD','Asia/Dubai':'AED','Asia/Singapore':'SGD','Asia/Tokyo':'JPY','America/Toronto':'CAD','America/Sao_Paulo':'BRL','Africa/Johannesburg':'ZAR','Pacific/Auckland':'NZD','Europe/Zurich':'CHF','Asia/Seoul':'KRW','America/Mexico_City':'MXN','Asia/Riyadh':'SAR','Asia/Qatar':'QAR','Asia/Kuwait':'KWD','Asia/Kuala_Lumpur':'MYR','Asia/Jakarta':'IDR','Asia/Manila':'PHP','Asia/Bangkok':'THB','Asia/Ho_Chi_Minh':'VND','Asia/Hong_Kong':'HKD','Asia/Karachi':'PKR','Asia/Dhaka':'BDT','Asia/Colombo':'LKR','Asia/Kathmandu':'NPR','Africa/Lagos':'NGN','Africa/Nairobi':'KES','Africa/Cairo':'EGP','Europe/Istanbul':'TRY','Europe/Warsaw':'PLN','Europe/Stockholm':'SEK','Europe/Oslo':'NOK','Europe/Copenhagen':'DKK'};
  let cur = String(localStorage.getItem('enpage_currency') || '').toUpperCase();
  if (!cur || (!CUR[cur] && !Object.hasOwn(EP_CURRENCIES, cur))) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    cur = TZ_CUR[tz] || (tz.startsWith('Europe/') ? 'EUR' : 'USD');
  }
  const rateInfo = code => {
    if (CUR[code]) return [CUR[code][0], parseFloat(CUR[code][1])];
    if (Object.hasOwn(EP_CURRENCIES, code)) return [EP_CURRENCIES[code].sym, EP_CURRENCIES[code].rate];
    return [CUR.USD[0], 1];
  };
  const fmt = (usd, code) => {
    const [sym, rate] = rateInfo(code);
    let v = usd * rate;
    v = v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v);
    return sym + v.toLocaleString('en-US');
  };
  function syncHeaderCurUI(code) {
    const curSel = document.querySelectorAll('.head-selects select')[1];
    if (curSel && CUR[code]) curSel.value = code;
    const curPill = document.querySelectorAll('.pill-btn')[1];
    if (curPill) {
      const [sym] = rateInfo(code);
      curPill.innerHTML = '<span>' + sym.trim() + ' ' + code + '</span><span class="chev">▾</span>';
    }
    const curMenu = document.querySelectorAll('.pill-menu')[1];
    if (curMenu) {
      curMenu.querySelectorAll('.pill-item').forEach((item, idx) => {
        const opt = curSel?.options[idx];
        item.classList.toggle('sel', Boolean(opt && opt.value === code));
      });
    }
  }
  function applyCurrency(code, fromInit) {
    code = String(code || '').toUpperCase();
    if (!CUR[code] && !Object.hasOwn(EP_CURRENCIES, code)) code = 'USD';
    localStorage.setItem('enpage_currency', code);
    if (!fromInit) syncHeaderCurUI(code);
    window.dispatchEvent(new Event('enpage-plan-currency'));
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
      if (p.closest('.wiz-checkout, .wiz-pv-card, .wiz-sandbox, #creatorRoot, #payUsdRef, .wiz-summary-list, [data-no-cur], .ep-geo-pricing, #pricingAddons, #authPlanSummary')) return NodeFilter.FILTER_REJECT;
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
  const setLang = code => {
    const target = normLang(code);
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
    if (CUR[cur]) curSel.value = cur;
    curSel.onchange = () => {
      localStorage.setItem('enpage_currency_manual', '1');
      applyCurrency(curSel.value);
    };
    box.append(langSel, curSel);
    navLinks.insertBefore(box, navLinks.querySelector('.btn'));
  }
  applyCurrency(cur, true);
  window.addEventListener('enpage-set-currency', e => {
    if (e.detail) applyCurrency(e.detail);
  });
  window.addEventListener('storage', e => {
    if (e.key === 'enpage_currency' && e.newValue && (CUR[e.newValue] || Object.hasOwn(EP_CURRENCIES, e.newValue))) {
      applyCurrency(e.newValue);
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
    const saved = localStorage.getItem('enpage_currency');
    if (saved && (CUR[saved] || Object.hasOwn(EP_CURRENCIES, saved))) applyCurrency(saved);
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
      document.querySelectorAll('.nav-links a[href$="signin/"]').forEach(a => {
        const chip = document.createElement('a');
        chip.href = siteUrl('dashboard/');
        chip.className = 'account-chip notranslate';
        chip.innerHTML = '<i>' + esc(name.trim()[0].toUpperCase()) + '</i><span>' + esc(name.split(' ')[0]) + '</span>';
        a.replaceWith(chip);
      });
      document.querySelectorAll('.bottom-nav a[href$="signin/"]').forEach(a => {
        a.href = siteUrl('dashboard/');
        a.innerHTML = '<b>◉</b>Account';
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
      wrap.className = 'pill-wrap notranslate';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pill-btn';
      const menu = document.createElement('div');
      menu.className = 'pill-menu';
      const paintBtn = () => {
        const v = sel.value;
        const sym = SYM[v] || EP_CURRENCIES[v]?.sym?.trim() || '';
        btn.innerHTML = idx === 0
          ? GLOBE + '<span>' + v.toUpperCase().replace('ZH-CN','中文') + '</span><span class="chev">▾</span>'
          : '<span>' + sym + ' ' + v + '</span><span class="chev">▾</span>';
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
  buildPills();

  // bottom nav hides when footer is visible
  const nav = document.querySelector('.bottom-nav');
  const footer = document.querySelector('footer');
  if (nav && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e =>
      nav.classList.toggle('hide', e.isIntersecting)), {threshold: 0.08}).observe(footer);
  }
})();

// v25 superseded by v47 5-step onboarding wizard (toast/QR/progress built in)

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
    const sym=SYM[v]||EP_CURRENCIES[v]?.sym?.trim()||'';
    btn.innerHTML=idx===0
      ? GLOBE+'<span>'+v.toUpperCase().replace('ZH-CN','中文')+'</span><span class="chev">▾</span>'
      : '<span>'+sym+' '+v+'</span><span class="chev">▾</span>';
  }
  function popupFor(sel,title,idx){
    let pop=document.querySelector('.picker-popup');
    if(!pop){pop=document.createElement('div');pop.className='picker-popup notranslate';document.body.appendChild(pop);}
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
      if(!holder){holder=document.createElement('div');holder.className='sheet-selects notranslate';sheet.appendChild(holder);}
      pills.forEach(p=>{if(p.parentElement!==holder)holder.appendChild(p);});
    } else {
      pills.forEach(p=>{if(p.parentElement!==box)box.appendChild(p);});
    }
  }
  syncPills();
  addEventListener('resize',syncPills);
})();

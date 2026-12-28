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
function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
const creatorUrl = (u, extra) => {
  const s = slug(u || 'your-name') || 'your-name';
  return siteUrl(`creator/?u=${encodeURIComponent(s)}${extra ? '&' + extra : ''}`);
};
const displayUrl = u => String(u || '').replace(/^https?:\/\//i, '');
window.EnpageUrls = { siteRoot: SITE_ROOT, siteUrl, creatorUrl, displayUrl };

const EP_PLANS = {
  starter: { id: 'starter', name: 'Starter', setupUsd: 199, monthlyUsd: 29, desc: 'Single-offer page & lead capture' },
  complete: { id: 'complete', name: 'Complete Portfolio', setupUsd: 499, monthlyUsd: 49, desc: 'Multi-service storefront, YouTube gallery & analytics' },
  growth: { id: 'growth', name: 'Growth Care', setupUsd: 899, monthlyUsd: 99, desc: 'Done-for-you scaling, monthly refreshes & priority care' }
};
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
  return epFmtMoney(usd * c.rate, curCode);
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

/* ---------- shared chatbot reply engine (used in Step 4 sandbox & public creator page) ---------- */
function smartCreatorReply(q, p) {
  p = p || {};
  const first = (p.name || 'the coach').split(/\s+/)[0];
  const low = String(q || '').toLowerCase().trim();
  const tone = p.botTone || 'warm';
  const wrap = txt => {
    if (tone === 'energetic' && !txt.endsWith('!')) return txt + ' Let’s get you started!';
    return txt;
  };
  const ctaSuffix = p.calendar
    ? ` You can also book directly here: ${p.calendar}`
    : ` Fill the short booking form on this page and ${first} will reach out personally.`;

  // 1) Custom Q&A training pairs (highest priority — fuzzy keyword match)
  const faqs = Array.isArray(p.faqs) ? p.faqs.filter(f => f && f.q && f.a) : [];
  if (faqs.length && low.length >= 2) {
    const stop = new Set(['the','and','for','are','can','you','your','this','that','with','how','what','when','where','does','have','will','from','about','into','they','is','do','to','of','in','a','an','me','my','i','it','on','or','be']);
    const qWords = low.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w));
    let best = null, bestScore = 0;
    faqs.forEach(item => {
      const target = item.q.toLowerCase();
      if (target.includes(low) || low.includes(target)) { best = item; bestScore = 10; return; }
      const tWords = target.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w));
      const score = qWords.filter(w => tWords.some(tw => tw === w || tw.includes(w) || w.includes(tw))).length;
      if (score > bestScore) { bestScore = score; best = item; }
    });
    if (best && bestScore >= 1) return wrap(best.a.trim());
  }

  // 2) Structured intents trained from Step 1–4
  if (/^(hi|hello|hey|namaste|hii+|good\s*(morning|afternoon|evening))\b/.test(low)) {
    return p.botGreeting || `Hi! I’m ${first}’s assistant. Ask me about pricing, what’s included, schedule, results, or how to join.`;
  }
  if (/(refund|emi|installment|split|part\s*pay|money\s*back|guarantee|cancel)/.test(low)) {
    if (p.botPaymentInfo) return wrap(p.botPaymentInfo);
    return `For payment plan or refund details, leave your number in the form and ${first} will share the exact options.`;
  }
  if (/(price|cost|much|fee|charge|invest|pay\b)/.test(low)) {
    const pr = p.price || epFormatPrice(p);
    let msg = pr ? `The ${p.program || 'program'} is ${pr}.` : `Please leave your details in the form and ${first} will share pricing personally.`;
    if (p.botPaymentInfo) msg += ` ${p.botPaymentInfo}`;
    return wrap(msg + (pr ? ctaSuffix : ''));
  }
  if (/(includ|get\b|cover|feature|what.*inside|benefit|deliverable|offer)/.test(low)) {
    if (p.botIncluded) return wrap(`Here’s what’s included: ${p.botIncluded}.${p.duration ? ` Duration: ${p.duration}.` : ''}`);
    return `Leave your details and ${first} will walk you through everything included in ${p.program || 'the program'}.`;
  }
  if (/(who.*for|ideal|suit|fit\s*for|target|right\s*for\s*me)/.test(low)) {
    if (p.botIdeal) return wrap(`This is designed for: ${p.botIdeal}.`);
    if (p.botPrereq) return wrap(`Experience level: ${p.botPrereq}.`);
  }
  if (/(beginner|experience|prereq|require|equip|gym|home|level)/.test(low)) {
    if (p.botPrereq) return wrap(`${p.botPrereq}.`);
    if (p.extra) return wrap(p.extra);
  }
  if (/(schedule|time|hour|when|day|timing|commit|busy|live\s*call|record)/.test(low)) {
    const parts = [];
    if (p.botSchedule) parts.push(p.botSchedule);
    if (p.botHours) parts.push(`Support hours: ${p.botHours}`);
    if (parts.length) return wrap(parts.join(' · '));
  }
  if (/(long|duration|week|month|period|last)/.test(low)) {
    return p.duration
      ? wrap(`The program runs for ${p.duration}.${p.botSchedule ? ' ' + p.botSchedule : ''}`)
      : `Leave your details in the form and ${first} will share the full timeline.`;
  }
  if (/(language|telugu|hindi|tamil|english|spanish|speak|medium)/.test(low)) {
    if (p.botLanguages) return wrap(`Coaching is available in: ${p.botLanguages}.`);
  }
  if (/(reply|respond|available|office|support|reach|whatsapp|contact|call|book|join|start|spot|sign|enroll)/.test(low)) {
    const parts = [];
    if (p.spots) parts.push(`Current availability: ${p.spots}.`);
    if (p.botHours) parts.push(`Reply hours: ${p.botHours}.`);
    if (p.calendar) parts.push(`Schedule a call: ${p.calendar}`);
    else parts.push(`Fill the short form on this page and ${first} will message you with next steps.`);
    return wrap(parts.join(' '));
  }
  if (/(result|work|success|achiev|proof|review|testimon|transform)/.test(low)) {
    if (p.noResults) return `${first} shares verified case studies personally on the intro call.${ctaSuffix}`;
    return p.results
      ? wrap(`Client wins: ${p.results}`)
      : `${first} will happily share client results — leave your details in the form.`;
  }
  if (p.extra) return wrap(`${p.extra} — for anything specific,${ctaSuffix.toLowerCase()}`);
  return `Good question! ${first} can answer that personally.${ctaSuffix}`;
}

/* ---------- sign in / create account page ---------- */
if ($('authForm')) {
  let mode = 'in';
  const urlParams = new URLSearchParams(location.search);
  const reqPlan = EP_PLANS[urlParams.get('plan')] ? urlParams.get('plan') : 'complete';

  const existingEmail = session();
  const existingUser = existingEmail && users()[existingEmail];
  if (existingUser && $('alreadySignedIn')) {
    $('alreadySignedIn').hidden = false;
    $('sessionName').textContent = `Signed in as ${existingUser.name || 'Creator'}`;
    $('sessionEmail').textContent = existingEmail;
    $('switchAccountBtn').onclick = () => {
      localStorage.removeItem('enpage_session');
      $('alreadySignedIn').hidden = true;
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
    $('forgotNote').hidden = true;
    $('resetBox').hidden = true;
    $('pass').autocomplete = m === 'up' ? 'new-password' : 'current-password';
    $('pass').placeholder = m === 'up' ? 'Create a password (6+ characters)' : 'Enter your password';
    $('authTitle').textContent = m === 'up' ? 'Create your account' : 'Welcome back';
    $('authSub').textContent = m === 'up'
      ? 'Launch your Enpage portfolio storefront, videos, and dashboard.'
      : 'Sign in to view and edit your profile.';
    $('authBtn').textContent = m === 'up' ? 'Create account' : 'Sign in';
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
    if (v.length >= 6) score++;
    if (v.length >= 9) score++;
    if (/[0-9]/.test(v) && /[a-zA-Z]/.test(v)) score++;
    if (/[^a-zA-Z0-9]/.test(v) || (/[A-Z]/.test(v) && /[a-z]/.test(v))) score++;
    const bars = document.querySelector('.ep-pass-bars');
    if (bars) bars.setAttribute('data-score', String(v ? Math.max(1, score) : 0));
    const labels = ['Use 6+ characters with a number or symbol','Weak — add more characters','Fair — try adding a number','Good password','Strong password'];
    $('passMeterText').textContent = labels[v ? Math.max(1, score) : 0];
  });

  // Forgot / preview password reset flow
  $('forgotBtn').onclick = () => {
    $('forgotNote').hidden = !$('forgotNote').hidden;
    $('resetBox').hidden = true;
  };
  $('resetPassHintBtn').onclick = () => {
    const email = $('email').value.trim().toLowerCase();
    if (!email || !users()[email]) {
      showErr('Enter the email address for your saved preview account first.');
      $('email').focus();
      return;
    }
    showErr('');
    $('resetBox').hidden = false;
    $('newResetPass').focus();
  };
  $('applyResetBtn').onclick = () => {
    const email = $('email').value.trim().toLowerCase();
    const np = $('newResetPass').value;
    if (!email || !users()[email]) return showErr('Account not found for that email.');
    if (np.length < 6) return showErr('New password must be at least 6 characters.');
    const all = users();
    all[email].pass = np;
    store.set('enpage_users', all);
    $('pass').value = np;
    $('resetBox').hidden = true;
    $('forgotNote').hidden = true;
    showOk('Password updated. Click Sign in to continue.');
  };

  const ensureStarterForAccount = async (userEmail, userObj) => {
    const d0 = userObj && userObj.details ? userObj.details : {};
    const countryCode = d0.country || epDetectDefaultCountry();
    const cInfo = epCountryByCode(countryCode);
    const cur = d0.currency || localStorage.getItem('enpage_currency') || cInfo[4];
    const baseSlug = slug(d0.username || d0.name || userObj.name) || 'creator';
    const existingPages = pages();
    let finalSlug = baseSlug;
    if (existingPages[finalSlug] && existingPages[finalSlug].email && existingPages[finalSlug].email !== userEmail) {
      let n = 2;
      while (existingPages[`${baseSlug}-${n}`] && existingPages[`${baseSlug}-${n}`].email !== userEmail) n++;
      finalSlug = `${baseSlug}-${n}`;
    }
    const fallbackOpts = {
      name: d0.name || userObj.name || 'Creator',
      username: finalSlug,
      email: userEmail,
      role: d0.role || '',
      country: cInfo[0],
      countryName: d0.countryName || cInfo[1],
      currency: EP_CURRENCIES[cur] ? cur : cInfo[4],
      phoneCode: d0.phoneCode || cInfo[3],
      phoneNumber: d0.phoneNumber || '',
      location: d0.location || d0.countryName || cInfo[1],
    };
    if (window.EnpageStore && typeof window.EnpageStore.upgradeToLiveDemoParity === 'function') {
      if (!existingPages[finalSlug] && userObj.details && Object.keys(userObj.details).length) {
        await window.EnpageStore.saveCreator(finalSlug, Object.assign({}, userObj.details, {
          username: finalSlug,
          email: userEmail,
        }));
      }
      const upgraded = await window.EnpageStore.upgradeToLiveDemoParity(finalSlug, fallbackOpts);
      if (upgraded) return upgraded;
    }
    if (window.EnpageStore && typeof window.EnpageStore.buildStarterCreatorRecord === 'function') {
      const starter = window.EnpageStore.buildStarterCreatorRecord(fallbackOpts);
      await window.EnpageStore.saveCreator(finalSlug, starter);
      return starter;
    }
    return { name: userObj.name, username: finalSlug, currency: cur };
  };

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('cname').value.trim();
    const email = $('email').value.trim().toLowerCase();
    const pass = $('pass').value;
    const all = users();
    showErr('');

    if (mode === 'up' && name.length < 2) {
      $('cname').focus();
      return showErr('Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $('email').focus();
      return showErr('Please enter a valid email address.');
    }
    if (mode === 'up' && pass.length < 6) {
      $('pass').focus();
      return showErr('Password must be at least 6 characters long.');
    }
    if (!pass) {
      $('pass').focus();
      return showErr('Please enter your password.');
    }

    if (mode === 'up') {
      if (all[email]) return showErr('An account with this email already exists. Switch to Sign in.');
      const userObj = { name, pass, details: null, paid: false, selectedPlan: reqPlan, lastStep: 1, maxStep: 5 };
      userObj.details = await ensureStarterForAccount(email, userObj);
      all[email] = userObj;
      store.set('enpage_users', all);
      store.set('enpage_session', email);
      location.href = siteUrl('dashboard/');
    } else {
      if (!all[email] || all[email].pass !== pass) {
        return showErr('Wrong email or password. New here? Switch to Create account.');
      }
      all[email].details = await ensureStarterForAccount(email, all[email]);
      all[email].maxStep = Math.max(Number(all[email].maxStep) || 1, 5);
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
    const me = () => users()[email] || {};
    const saveUser = patch => {
      const all = users();
      all[email] = { ...(all[email] || {}), ...patch };
      store.set('enpage_users', all);
    };

    $('hello').textContent = 'Hello, ' + (me().name || 'Creator');
    $('signOut').onclick = () => { localStorage.removeItem('enpage_session'); location.href = siteUrl(''); };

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

    $('durationSelect').innerHTML = `<option value="">Select duration...</option>` +
      EP_DURATIONS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('') +
      `<option value="__other__">Custom / Other...</option>`;

    $('spotsSelect').innerHTML = `<option value="">Select availability...</option>` +
      EP_SPOTS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('') +
      `<option value="__other__">Custom / Other...</option>`;

    // Ensure starter / Live Demo parity is populated synchronously for newly signed-up or legacy accounts
    const ensureDashboardSeeded = () => {
      const u = me();
      const rawName = (u.details && u.details.name) || u.name || 'Creator';
      const defaultSlug = slug((u.details && u.details.username) || rawName) || 'creator';
      const allP = pages();
      const existingPage = allP[defaultSlug];
      if (existingPage && existingPage.samplesCleared) return;
      if (!window.EnpageStore || typeof window.EnpageStore.buildStarterCreatorRecord !== 'function') return;

      const cCode = (existingPage && existingPage.country) || (u.details && u.details.country) || epDetectDefaultCountry();
      const cInfo = epCountryByCode(cCode);
      const cur = (existingPage && existingPage.currency) || (u.details && u.details.currency) || localStorage.getItem('enpage_currency') || cInfo[4];
      const starter = window.EnpageStore.buildStarterCreatorRecord({
        name: (existingPage && existingPage.name) || rawName,
        username: defaultSlug,
        email,
        role: (existingPage && existingPage.role) || (u.details && u.details.role) || '',
        country: cInfo[0],
        countryName: (existingPage && existingPage.countryName) || cInfo[1],
        currency: EP_CURRENCIES[cur] ? cur : cInfo[4],
        phoneCode: (existingPage && existingPage.phoneCode) || (u.details && u.details.phoneCode) || cInfo[3],
        phoneNumber: (existingPage && existingPage.phoneNumber) || (u.details && u.details.phoneNumber) || '',
      });

      const base = existingPage
        ? window.EnpageStore.normalizeCreatorRecord(existingPage, defaultSlug)
        : (u.details ? window.EnpageStore.normalizeCreatorRecord(Object.assign({}, u.details, { username: defaultSlug, email }), defaultSlug) : null);

      if (!base) {
        allP[defaultSlug] = starter;
        store.set('enpage_pages', allP);
        saveUser({ details: starter, maxStep: 5 });
        return;
      }

      let changed = !existingPage;
      const curSvcs = Array.isArray(base.services) ? base.services.slice() : [];
      if (curSvcs.length < 2) {
        const curTitles = new Set(curSvcs.map(s => String(s.title || '').toLowerCase()));
        const additions = (starter.services || []).filter((s, i) => !(curSvcs.length === 1 && i === 0) && !curTitles.has(String(s.title || '').toLowerCase()));
        if (additions.length) {
          base.services = curSvcs.concat(additions).map((s, idx) => Object.assign({}, s, { sortOrder: idx }));
          base.isStarterSeed = true;
          changed = true;
        }
      }
      if (!Array.isArray(base.videos) || base.videos.length === 0) { base.videos = starter.videos; base.isStarterSeed = true; changed = true; }
      if (!Array.isArray(base.portfolioItems) || base.portfolioItems.length === 0) { base.portfolioItems = starter.portfolioItems; base.isStarterSeed = true; changed = true; }
      if (!Array.isArray(base.credentials) || base.credentials.length === 0) { base.credentials = starter.credentials; changed = true; }
      if (!base.noResults && (!Array.isArray(base.resultsList) || base.resultsList.length === 0) && !base.results) { base.resultsList = starter.resultsList; changed = true; }
      if (!Array.isArray(base.customQa) || base.customQa.length === 0) { base.customQa = starter.customQa; changed = true; }
      if (!base.headline) { base.headline = starter.headline; changed = true; }
      if (!base.about) { base.about = starter.about; changed = true; }
      if (!base.availabilityStatus) { base.availabilityStatus = starter.availabilityStatus; changed = true; }
      if (!base.responseTime) { base.responseTime = starter.responseTime; changed = true; }
      if (!base.nextOpening) { base.nextOpening = starter.nextOpening; changed = true; }

      if (changed) {
        allP[defaultSlug] = window.EnpageStore.normalizeCreatorRecord(base, defaultSlug);
        store.set('enpage_pages', allP);
        if (!u.details) saveUser({ details: allP[defaultSlug], maxStep: 5 });
      }
    };
    ensureDashboardSeeded();

    // Load saved details into state
    const saved = me().details || {};
    let committedUsername = slug(saved.username || me().name) || 'creator';
    let selectedPlan = EP_PLANS[me().selectedPlan] ? me().selectedPlan : 'complete';
    let state = {
      step: Math.min(5, Math.max(1, Number(me().lastStep) || 1)),
      maxStep: Math.min(5, Math.max(1, Number(me().maxStep) || 5)),
      priceType: saved.priceType || 'fixed',
      payMethod: saved.payMethod || 'card',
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
    $('waNumberStep3').value = saved.waNumber || $('phoneNumber').value;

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
    $('cardName').value = saved.cardName || $('name').value;
    $('bankEmail').value = saved.bankEmail || email;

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
      const waNumber = state.waManual ? $('waNumberStep3').value.trim() : phoneNumber;
      const cleanResults = $('noResultsToggle').checked ? [] : state.resultsList.filter(r => r && (r.outcome || '').trim());
      const resultsText = cleanResults.map(r => {
        const who = (r.client || '').trim();
        const tf = (r.timeframe || '').trim();
        return `${who ? who + ': ' : ''}${r.outcome.trim()}${tf ? ' (' + tf + ')' : ''}`;
      }).join(' · ');

      const d = {
        name: $('name').value.trim(),
        username: slug($('username').value || $('name').value),
        role: getRole(),
        country: c[0],
        countryName: c[1],
        city,
        location: locationStr,
        currency: $('currency').value || c[4],
        phoneCode,
        phoneNumber,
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
        payMethod: state.payMethod,
        cardName: $('cardName').value.trim(),
        bankEmail: $('bankEmail').value.trim()
      };
      d.price = epFormatPrice(d);
      return d;
    };

    // Persist draft + keep live creator storefront & rich arrays synchronized
    let saveTimer;
    const persistDraft = (immediate = false) => {
      const doSave = async () => {
        const d = collectDetails();
        const nextSlug = d.username || committedUsername || slug(d.name) || 'creator';
        d.username = nextSlug;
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
        }
        const st = $('saveState');
        if (st) st.textContent = 'All changes saved';
      };
      clearTimeout(saveTimer);
      if (immediate) doSave();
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
      if (!state.waManual) $('waNumberStep3').value = $('phoneNumber').value;
      updateAllUI();
      persistDraft();
    });
    $('waCodeStep3').addEventListener('change', () => { state.waManual = true; updateAllUI(); persistDraft(); });
    $('waNumberStep3').addEventListener('input', () => { state.waManual = true; updateAllUI(); persistDraft(); });

    $('currency').addEventListener('change', () => {
      state.currencyManual = true;
      syncCountryHints();
      updateAllUI();
      persistDraft();
    });

    // Role custom toggle
    roleSel.addEventListener('change', () => {
      $('roleCustomWrap').hidden = roleSel.value !== '__other__';
      if (roleSel.value === '__other__') $('roleCustom').focus();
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
      if (!state.slugManual) $('username').value = slug($('name').value);
      if (!$('cardName').value) $('cardName').value = $('name').value;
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

    // Payment method segmented control
    const syncPayMethod = () => {
      document.querySelectorAll('#payMethodSeg button').forEach(b => b.classList.toggle('on', b.dataset.pm === state.payMethod));
      $('pmCardFields').hidden = state.payMethod !== 'card';
      $('pmUpiFields').hidden = state.payMethod !== 'upi';
      $('pmBankFields').hidden = state.payMethod !== 'bank';
    };
    document.querySelectorAll('#payMethodSeg button').forEach(b => b.onclick = () => {
      state.payMethod = b.dataset.pm;
      syncPayMethod(); persistDraft();
    });
    syncPayMethod();

    // Card input formatting
    $('cardNum').addEventListener('input', e => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
      e.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
    });
    $('cardExp').addEventListener('input', e => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
      e.target.value = digits.length > 2 ? digits.slice(0, 2) + ' / ' + digits.slice(2) : digits;
    });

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
      $('noResultsToggle').checked = false;
      $('resultsBuilder').style.display = 'block';
      const p = RES_PRESETS[btn.dataset.resPreset];
      if (state.resultsList.length === 1 && !state.resultsList[0].outcome) state.resultsList = [{ ...p }];
      else if (state.resultsList.length < 6) state.resultsList.push({ ...p });
      renderResultsBuilder(); updateAllUI(); persistDraft();
    });
    $('addResultBtn').onclick = () => {
      if (state.resultsList.length >= 6) return;
      state.resultsList.push({ client: '', outcome: '', timeframe: '' });
      renderResultsBuilder(); persistDraft();
    };
    $('noResultsToggle').onchange = () => {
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
      const first = (d.name || 'Coach').split(/\s+/)[0];
      appendSb(d.botGreeting || `Hi! I’m ${first}’s assistant. Ask me anything about the program to test your training.`, 'bot');
    };
    const runSandbox = q => {
      const text = String(q || '').trim();
      if (!text) return;
      appendSb(text, 'me');
      setTimeout(() => appendSb(smartCreatorReply(text, collectDetails()), 'bot'), 180);
    };
    document.querySelectorAll('[data-test-q]').forEach(b => b.onclick = () => runSandbox(b.dataset.testQ));
    $('sandboxSendBtn').onclick = () => { runSandbox($('sandboxInput').value); $('sandboxInput').value = ''; };
    $('sandboxInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); runSandbox($('sandboxInput').value); $('sandboxInput').value = ''; }
    });
    resetSandboxGreeting();

    // Live UI sync: preview card, training score, step 3 badge strip, step 5 review & checkout currency
    const updateAllUI = () => {
      const d = collectDetails();
      const initials = (d.name || 'Enpage').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'EC';
      const urlSlug = d.username || 'your-name';
      const fullLink = creatorUrl(urlSlug);
      const shortLink = displayUrl(fullLink);
      $('slugPreview').innerHTML = `Your live link: <a href="${esc(fullLink)}" target="_blank" rel="noopener">${esc(shortLink)}</a>`;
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

      const curRec = pages()[urlSlug] || {};
      const svcsCount = (window.__enpagePendingDraftExtra?.services || curRec.services || []).filter(s => s && s.active !== false).length;
      const vidsCount = (window.__enpagePendingDraftExtra?.videos || curRec.videos || []).filter(v => v && v.active !== false).length;
      const worksCount = (curRec.portfolioItems || []).length;
      if ($('pvRichBadges')) {
        $('pvRichBadges').innerHTML = `
          <span>${svcsCount} service${svcsCount === 1 ? '' : 's'} · Buy Now</span>
          <span>${vidsCount} video${vidsCount === 1 ? '' : 's'}</span>
          <span>${worksCount} case stud${worksCount === 1 ? 'y' : 'ies'}</span>`;
      }

      if (!d.noResults && d.resultsList.length) {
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
      $('trainScoreText').textContent = `Assistant training: ${pct}% (${filled}/${checks.length} details)`;
      $('trainScoreFill').style.width = Math.max(10, pct) + '%';
      const faqCount = d.faqs.filter(f => f.q && f.a).length;
      $('pvBotLabel').textContent = `Assistant ${pct}% trained`;
      $('pvBotMeta').textContent = faqCount ? `${faqCount} custom Q&A${faqCount > 1 ? 's' : ''} + ${filled} details loaded` : 'Add FAQs & details in Step 4';

      // Checkout totals in selected currency & selected plan (Step 5)
      const curCode = d.currency || 'USD';
      const plan = EP_PLANS[selectedPlan] || EP_PLANS.complete;
      const setupDisp = epFmtUsdConverted(plan.setupUsd, curCode);
      const monthlyDisp = epFmtUsdConverted(plan.monthlyUsd, curCode);
      const totalDisp = epFmtUsdConverted(plan.setupUsd + plan.monthlyUsd, curCode);
      $('paySetup').textContent = setupDisp;
      $('payMonthly').textContent = monthlyDisp + ' / mo';
      $('payTotal').textContent = totalDisp;
      $('checkoutCurNote').textContent = `${plan.name} plan in ${curCode} (auto-matched from ${d.countryName || 'your country'})`;
      $('payUsdRef').hidden = curCode === 'USD';
      $('payUsdRef').textContent = `Approx. equivalent of $${plan.setupUsd} setup + $${plan.monthlyUsd}/mo ($${plan.setupUsd + plan.monthlyUsd} USD today)`;
      $('payPublishBtn').textContent = `Pay ${totalDisp} & activate care plan →`;
      document.querySelectorAll('[data-plan-pick]').forEach(btn => btn.classList.toggle('on', btn.dataset.planPick === plan.id));

      // Launch summary (Step 5)
      $('launchSummary').innerHTML = [
        [1, 'Profile & contact', `${d.name || '—'} · ${d.role || 'Role missing'} · ${d.location || d.countryName}${d.whatsapp ? ' · ' + d.whatsapp : ''}`],
        [2, 'Offer & results', `${d.program || d.headline || '—'} · ${d.price || 'No price'} · ${d.duration || 'No duration'} · ${d.spots || 'No spots'}${d.noResults ? ' · Results hidden' : d.resultsList.length ? ` · ${d.resultsList.length} result(s)` : ''}`],
        [3, 'Connected links', activeLinks.length ? activeLinks.join(', ') : 'None added (optional)'],
        [4, 'Trained chatbot', `${pct}% trained · ${faqCount} custom Q&A${faqCount === 1 ? '' : 's'} · Tone: ${d.botTone === 'pro' ? 'Professional' : d.botTone === 'energetic' ? 'Energetic' : 'Warm'}`]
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
    ['city','headline','about','program','priceAmount','instagram','youtube','linkedin','website','calendar','roleCustom','durationCustom','spotsCustom','botTone','botHours','botGreeting','botIdeal','botIncluded','botSchedule','botPaymentInfo','botPrereq','botLanguages','extra'].forEach(id => {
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
      return true;
    };

    // Step navigation
    const goStep = target => {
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
        tab.classList.toggle('is-done', n < s || (n <= state.maxStep && n !== s && n < 5 && me().paid));
        tab.classList.toggle('is-locked', n > state.maxStep && !me().paid);
      });
      $('wizBarFill').style.width = (s * 20) + '%';
      $('wizBackBtn').hidden = s === 1;
      $('wizNextBtn').hidden = s === 5;
      $('wizNextBtn').textContent = s === 4 ? 'Continue to payment →' : 'Save & continue →';
      $('checkoutBox').hidden = Boolean(me().paid);
      $('alreadyPaidBox').hidden = !me().paid;
      if (me().paid) {
        $('step5Title').textContent = 'Review & update your live page';
        $('step5Sub').textContent = 'Your page is already published. Save any changes below to refresh it instantly.';
      }
      if (s === 4) resetSandboxGreeting();
      updateAllUI();
      persistDraft(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    document.querySelectorAll('.wiz-step-tab').forEach(tab => {
      tab.onclick = () => {
        const target = Number(tab.dataset.goto);
        if (target > state.step) {
          if (!validateStep(state.step)) return;
          if (!me().paid && target > state.maxStep + 1) {
            showStepErr(state.step, 'Please finish each step in order to continue.');
            return;
          }
        }
        goStep(target);
      };
    });

    $('wizBackBtn').onclick = () => goStep(state.step - 1);
    $('wizNextBtn').onclick = () => {
      if (!validateStep(state.step)) return;
      goStep(state.step + 1);
    };
    $('dashForm').addEventListener('submit', e => {
      e.preventDefault();
      if (state.step < 5 && validateStep(state.step)) goStep(state.step + 1);
    });

    // Share link, QR code, and Leads Workspace
    const shareUrl = () => creatorUrl($('username').value || (me().details && me().details.username) || 'creator');
    const renderLeads = () => {
      const u = (me().details && me().details.username) || slug($('username').value);
      const leads = (u && pages()[u] && pages()[u].leads) || [];
      $('leadCount').textContent = `${leads.length} lead${leads.length === 1 ? '' : 's'}`;
      $('leadsList').innerHTML = leads.length
        ? leads.slice().reverse().map(l => `
          <div class="lead-row">
            <div><b>${esc(l.name)}</b> <span>· ${esc(l.phone)}</span></div>
            <span>${esc(l.email)}${l.at ? ' · ' + esc(l.at) : ''}</span>
            <span class="tag">New</span>
          </div>`).join('')
        : '<p style="color:var(--muted);margin:10px 0 0">No leads yet. Share your live link — enquiries from your page will appear here.</p>';
    };

    const showWorkspace = mode => {
      const isLive = mode === 'live';
      $('liveWorkspace').hidden = !isLive;
      $('wizardWorkspace').hidden = isLive;
      $('modeLiveBtn').classList.toggle('on', isLive);
      $('modeSetupBtn').classList.toggle('on', !isLive);
      $('dashKicker').textContent = isLive ? 'Creator workspace' : 'Creator onboarding';
      $('dashSub').textContent = isLive
        ? 'Manage your live portfolio storefront, YouTube videos, services, buyer orders, and analytics.'
        : 'Customize your details step by step — your portfolio workspace stays live whenever you switch back.';
      if (isLive) {
        if (typeof window.__enpageRenderLiveWorkspace === 'function') {
          window.__enpageRenderLiveWorkspace();
        } else {
          const url = shareUrl();
          if ($('shareLink')) $('shareLink').value = url;
          if ($('viewMine')) $('viewMine').href = url;
          renderLeads();
          if ($('qrBox')) $('qrBox').innerHTML = `<img alt="QR code for your Enpage link" width="144" height="144" style="border-radius:16px;border:1px solid #E7DED2" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(url)}"><p style="color:var(--muted);font-size:13px;margin:8px 0 0">Scan to open your page — print it, share in stories, or send on WhatsApp.</p>`;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const publishNow = async () => {
      const d = collectDetails();
      const nextSlug = d.username || committedUsername || slug(d.name) || 'creator';
      d.username = nextSlug;
      if (committedUsername && nextSlug && committedUsername !== nextSlug && window.EnpageStore?.migrateCreatorSlug) {
        await window.EnpageStore.migrateCreatorSlug(committedUsername, nextSlug);
        committedUsername = nextSlug;
      }
      const p = pages();
      const prev = p[nextSlug] || {};
      const draftExtra = window.__enpagePendingDraftExtra || {};
      const merged = Object.assign({}, prev, d, draftExtra, {
        email,
        leads: prev.leads || [],
        updatedAt: new Date().toISOString(),
      });
      if (window.EnpageStore) {
        p[nextSlug] = window.EnpageStore.normalizeCreatorRecord(merged, nextSlug);
      } else {
        p[nextSlug] = merged;
      }
      store.set('enpage_pages', p);
      saveUser({ name: d.name, details: d, selectedPlan, paid: true, maxStep: 5, lastStep: 5 });
      $('workspaceSwitch').hidden = false;
      showWorkspace('live');
    };

    // Plan switcher in Step 5
    document.querySelectorAll('[data-plan-pick]').forEach(btn => {
      btn.onclick = () => {
        if (!EP_PLANS[btn.dataset.planPick]) return;
        selectedPlan = btn.dataset.planPick;
        updateAllUI();
        persistDraft();
      };
    });

    $('payPublishBtn').onclick = () => {
      showStepErr(5, '');
      if (!validateStep(1)) return goStep(1);
      if (!validateStep(2)) return goStep(2);
      if (state.payMethod === 'card') {
        const num = $('cardNum').value.replace(/\s/g, '');
        if (!$('cardName').value.trim()) { $('cardName').focus(); return showStepErr(5, 'Enter the name on your card.'); }
        if (num.length < 12) { $('cardNum').focus(); return showStepErr(5, 'Enter a valid card number (preview: e.g. 4242 4242 4242 4242).'); }
        if ($('cardExp').value.replace(/\D/g, '').length < 4) { $('cardExp').focus(); return showStepErr(5, 'Enter card expiry as MM / YY.'); }
        if ($('cardCvc').value.replace(/\D/g, '').length < 3) { $('cardCvc').focus(); return showStepErr(5, 'Enter the 3 or 4 digit CVC.'); }
      } else if (state.payMethod === 'upi') {
        if (!$('upiId').value.includes('@')) { $('upiId').focus(); return showStepErr(5, 'Enter a valid UPI ID (e.g. yourname@okhdfcbank).'); }
      } else if (state.payMethod === 'bank') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('bankEmail').value.trim())) { $('bankEmail').focus(); return showStepErr(5, 'Enter a valid billing email for your invoice.'); }
      }
      publishNow();
    };
    $('republishBtn').onclick = () => {
      if (!validateStep(1)) return goStep(1);
      if (!validateStep(2)) return goStep(2);
      publishNow();
    };

    $('modeSetupBtn').onclick = () => showWorkspace('setup');
    $('modeLiveBtn').onclick = () => showWorkspace('live');
    $('editFromLiveBtn').onclick = () => { showWorkspace('setup'); goStep(1); };

    $('copyBtn').onclick = async () => {
      const link = $('shareLink').value;
      try { await navigator.clipboard.writeText(link); }
      catch { $('shareLink').select(); document.execCommand('copy'); }
      $('copyBtn').textContent = 'Copied ✓';
      const t = document.createElement('div'); t.className = 'toast'; t.textContent = 'Link copied ✓';
      document.body.appendChild(t); setTimeout(() => t.classList.add('show'), 20);
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 350); }, 2000);
      setTimeout(() => $('copyBtn').textContent = 'Copy link', 1800);
    };

    window.__enpageDashboardCtx = {
      getEmail: () => email,
      getUser: me,
      saveUser,
      getUsername: () => slug($('username').value || (me().details && me().details.username) || committedUsername || ''),
      getCurrency: () => ($('currency') && $('currency').value) || (me().details && me().details.currency) || 'USD',
      getPhoneCode: () => ($('phoneCode') && $('phoneCode').value) || '+1',
      getSelectedPlan: () => selectedPlan,
      shareUrl,
      showWorkspace,
      goStep,
      collectDetails,
    };

    // Initial render: unlock Portfolio & Orders immediately for every signed-in account
    syncCountryHints();
    updateAllUI();
    $('workspaceSwitch').hidden = false;
    if (location.hash === '#setup' || location.hash === '#step5') {
      showWorkspace('setup');
      goStep(location.hash === '#step5' ? 5 : state.step);
    } else {
      showWorkspace('live');
    }
  }
}

/* ---------- public creator page ---------- */
if ($('creatorRoot') && !window.__ENPAGE_PORTFOLIO_READY) {
  const u = slug(new URLSearchParams(location.search).get('u') || '');
  const page = pages()[u];
  if (!page) {
    document.querySelector('footer')?.remove();
    setInterval(() => document.querySelector('.bottom-nav')?.remove(), 300);
    $('creatorRoot').innerHTML = `<section><div class="wrap" style="text-align:center;padding:40px 0">
      <div class="logo" style="font-size:30px;margin-bottom:14px">En<span style="color:#C2410C">page</span></div>
      <h1 style="font-size:30px">This page is coming soon.</h1>
      <p class="lead" style="margin:14px auto 26px;font-size:16px">Please check the link, or message the coach for their latest page.</p>
      </div></section>`;
    $('chatBtn').style.display = 'none';
  } else {
    document.title = page.name + ' — ' + (page.program || 'Enpage');
    const initials = page.name.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const loc = page.location || page.city || page.countryName || '';
    const links = [
      page.instagram && `<a href="${esc(page.instagram)}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>`,
      page.youtube && `<a href="${esc(page.youtube)}" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg></a>`,
      page.linkedin && `<a href="${esc(page.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5m0 2c0-1.5 4-2 4 1v2"/></svg></a>`,
      page.website && `<a href="${esc(page.website)}" target="_blank" rel="noopener" aria-label="Website"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></a>`,
      page.whatsapp && `<a href="https://wa.me/${esc(page.whatsapp.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-16.6 4.2L3 21l4.9-1.3A9 9 0 0 1 21 12z"/></svg></a>`
    ].filter(Boolean).join('');

    const hasDetails = page.botIdeal || page.botIncluded || page.botSchedule || page.botPaymentInfo;
    const resList = !page.noResults && Array.isArray(page.resultsList) ? page.resultsList.filter(r => r && r.outcome) : [];

    $('creatorRoot').innerHTML = `
    <header class="coach-hero"><div class="wrap coach-grid">
      <div>
        <div class="eyebrow">${esc(page.role || 'Coach')}${loc ? ' · ' + esc(loc) : ''}</div>
        <h1>${esc(page.headline || page.name)}</h1>
        <p class="lead">${esc(page.about || '')}</p>
        <div class="hero-cta">
          <a class="btn btn-clay" href="#book">Book my spot</a>
          ${page.calendar ? `<a class="btn btn-ghost" href="${esc(page.calendar)}" target="_blank" rel="noopener">Schedule a call</a>` : `<a class="btn btn-ghost" href="#" onclick="toggleChat();return false;">Ask a question</a>`}
        </div>
        ${links ? `<div class="creator-links">${links}</div>` : ''}
      </div>
      <div class="coach-card">
        <div class="avatar">${esc(initials)}</div>
        <h2 style="font-size:30px;margin-bottom:4px">${esc(page.name)}</h2>
        <p style="color:var(--muted);margin-bottom:16px">${esc(page.role || '')}${loc ? ' · ' + esc(loc) : ''}</p>
        ${page.program ? `<div class="mrow"><span>Program</span><b>${esc(page.program)}</b></div>` : ''}
        ${page.price ? `<div class="mrow"><span>Price</span><b>${esc(page.price)}</b></div>` : ''}
        ${page.duration ? `<div class="mrow"><span>Duration</span><b>${esc(page.duration)}</b></div>` : ''}
        ${page.spots ? `<div class="mrow"><span>Spots</span><b>${esc(page.spots)}</b></div>` : ''}
        ${page.botLanguages ? `<div class="mrow"><span>Languages</span><b>${esc(page.botLanguages)}</b></div>` : ''}
      </div>
    </div></header>
    ${hasDetails ? `<section><div class="wrap">
      <div class="kicker">Program details</div>
      <h2>Everything you <em>need to know.</em></h2>
      <div class="cr-details-grid">
        ${page.botIncluded ? `<div class="cr-detail-box"><h3>What’s included</h3><p>${esc(page.botIncluded)}</p></div>` : ''}
        ${page.botIdeal ? `<div class="cr-detail-box"><h3>Who it’s for</h3><p>${esc(page.botIdeal)}</p></div>` : ''}
        ${page.botSchedule ? `<div class="cr-detail-box"><h3>Schedule</h3><p>${esc(page.botSchedule)}</p></div>` : ''}
        ${page.botPaymentInfo ? `<div class="cr-detail-box"><h3>Payment &amp; policy</h3><p>${esc(page.botPaymentInfo)}</p></div>` : ''}
      </div>
    </div></section>` : ''}
    ${(!page.noResults && (resList.length || page.results)) ? `<section class="dark"><div class="wrap">
      <div class="kicker">Results</div>
      <h2>What clients <em>achieve.</em></h2>
      ${resList.length
        ? `<div class="cr-results-grid">${resList.map(r => `<div class="cr-res-card"><p>“${esc(r.outcome)}”</p><span>${esc([r.client, r.timeframe].filter(Boolean).join(' · ') || 'Verified client')}</span></div>`).join('')}</div>`
        : `<p class="big-quote" style="text-align:left;margin:0">${esc(page.results)}</p>`}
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

    window.__creator = page;
    $('chatHeadName').textContent = page.name.split(' ')[0] + "'s assistant";

    $('leadForm').addEventListener('submit', e => {
      e.preventDefault();
      const lead = {
        name: $('lname').value.trim(),
        phone: $('lphone').value.trim(),
        email: $('lemail').value.trim(),
        at: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      };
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
    addMsg(p.botGreeting || `Hi! I'm ${(p.name || 'the coach').split(' ')[0]}'s assistant. Ask me about the price, what's included, schedule, or how to join.`, 'bot');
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
  if (typeof window.__enpagePortfolioReply === 'function') {
    return window.__enpagePortfolioReply(q, window.__creator || {});
  }
  return smartCreatorReply(q, window.__creator || {});
}
function ask(q) {
  addMsg(q, 'me');
  const t = addMsg('...', 'bot'); t.classList.add('typing');
  setTimeout(() => { t.classList.remove('typing'); t.textContent = creatorReply(q); }, 420);
}
function sendMsg() {
  const inp = $('cin');
  const v = inp && inp.value.trim();
  if (!v) return;
  inp.value = '';
  ask(v);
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
      if (p.closest('.wiz-checkout, .wiz-pv-card, .wiz-sandbox, #creatorRoot, #payUsdRef, .wiz-summary-list')) return NodeFilter.FILTER_REJECT;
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
  syncPills();
  addEventListener('resize',syncPills);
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

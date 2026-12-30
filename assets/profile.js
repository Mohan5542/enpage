globalThis.ProfilePolicy = (function profilePolicy(){
  const clean = value => typeof value === 'string' ? value.trim() : '';
  function youtube(url){
    try {
      const u = new URL(url);
      if (!['http:','https:'].includes(u.protocol)) return '';
      const host = u.hostname.replace(/^www\./,'');
      const id = host === 'youtu.be' ? u.pathname.slice(1)
        : ['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)
          ? u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1]
          : '';
      return /^[\w-]{11}$/.test(id || '') && !/^(starter_|blueprint_)/.test(id) ? id : '';
    } catch { return ''; }
  }
  function select(record, fields){
    const out = {};
    for (const field of fields.split(' ')){
      const value = clean(record[field]);
      if (!value || /^(Verified Specialist|Verified client)$/i.test(value)) continue;
      if (['avatarUrl','imageUrl'].includes(field) && !/^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(value)) continue;
      out[field] = value;
    }
    return out;
  }

  const GEO_PRICING = {
    IN: {
      currency: 'INR',
      symbol: '₹',
      label: 'India (INR ₹)',
      gstNote: 'Prices exclude 18% GST unless itemized on your GST invoice. UPI + GST invoice available.',
      plans: {
        starter: {
          setup: 14999,
          monthly: 1499,
          firstMonthDue: 16498,
          firstYearTotal: 32987,
          split50Now: 7500,
          split50Launch: 7499
        },
        complete: {
          setup: 29999,
          monthly: 2499,
          firstMonthDue: 32498,
          firstYearTotal: 59987,
          split50Now: 15000,
          split50Launch: 14999,
          foundingSetup: 19999,
          foundingMonthly: 1999,
          foundingDue: 21998,
          foundingFirstYearTotal: 43987,
          foundingSpots: 10
        },
        growth: {
          setup: 59999,
          monthly: 4999,
          firstMonthDue: 64998,
          firstYearTotal: 119987,
          split50Now: 30000,
          split50Launch: 29999
        }
      }
    },
    INTL: {
      currency: 'USD',
      symbol: '$',
      label: 'US, UK, EU, Canada, Australia, Gulf, Singapore & Global (USD $)',
      gstNote: 'Card (Stripe/PayPal checkout link) or Wire/Wise supported. No hidden Enpage commission.',
      plans: {
        starter: {
          setup: 299,
          monthly: 29,
          firstMonthDue: 328,
          firstYearTotal: 647
        },
        complete: {
          setup: 599,
          monthly: 49,
          firstMonthDue: 648,
          firstYearTotal: 1187,
          foundingSetup: 399,
          foundingMonthly: 39,
          foundingDue: 438,
          foundingFirstYearTotal: 867,
          foundingSpots: 5
        },
        growth: {
          setup: 1199,
          monthly: 99,
          firstMonthDue: 1298,
          firstYearTotal: 2387
        }
      }
    }
  };

  const FOUNDING_POLICY = {
    endDate: '2027-01-31',
    endLabel: 'Jan 31, 2027',
    lockMonths: 12,
    indiaSpots: 10,
    intlSpots: 5,
    condition: 'Available only for our first 10 India coaches and first 5 global coaches in exchange for a public testimonial and verified client result numbers.'
  };

  const ADDONS = [
    { id: 'extra_page', name: 'Extra page (workshop / cohort / lead page)', inr: 7999, usd: 249, note: 'One-time' },
    { id: 'copy_rewrite', name: 'Full page copywriting rewrite', inr: 9999, usd: 299, note: 'One-time' },
    { id: 'chat_rewrite', name: 'Guided chat script rewrite', inr: 3999, usd: 129, note: 'One-time' },
    { id: 'gateway_setup', name: 'Payment gateway setup in your account', inr: 4999, usd: 149, note: 'Razorpay / Stripe' },
    { id: 'calendar_sync', name: 'Calendar booking integration', inr: 2999, usd: 99, note: 'Calendly / Google Calendar' },
    { id: 'wa_api', name: 'WhatsApp Business API setup guidance', inr: 7999, usd: 249, note: 'Provider fees separate' },
    { id: 'domain_email', name: 'Custom domain + business email setup', inr: 1999, usd: 79, note: 'Domain cost separate' },
    { id: 'rush_72h', name: 'Rush delivery (72 hours)', inrLabel: '+50% of setup', usdLabel: '+50% of setup', percentSetup: 50, note: 'Priority sprint' },
    { id: 'extra_edit', name: 'Extra edit request beyond monthly cap', inr: 999, usd: 39, note: 'Per edit' }
  ];

  const PLANS = {
    starter: {
      id: 'starter',
      name: 'Launch',
      tagline: '1 enquiry page, up to 3 programs & lead sheet',
      setupUsd: 299,
      monthlyUsd: 29,
      setupInr: 14999,
      monthlyInr: 1499,
      editCap: 2,
      maxServices: 3,
      bookingMode: 'requests',
      pageCopywriting: false,
      leadMagnet: false,
      paymentLinks: false,
      calendarBooking: false,
      videos: false,
      portfolioItems: false,
      credentials: false,
      processSteps: false,
      guarantees: false,
      resultsList: false,
      guides: false,
      analyticsFull: false,
      exportData: false,
      leadReviewCall: false,
      customDomain: false,
      growthConcierge: false,
      secondPage: false,
      waBroadcast: false,
      abTest: false,
      features: [
        '1 custom enquiry page with hosting & SSL',
        'Up to 3 program / service blocks',
        'Guided chat script (FAQ assistant)',
        'Enquiry form forwarding leads to WhatsApp + email',
        'Private lead sheet / dashboard + Orders',
        'Booking requests collected directly from visitors',
        '2 edit requests / month included',
        'Basic live view analytics & Share / QR code'
      ],
      lockedSummary: [
        'Page & chat copywriting (Complete+)',
        'Testimonials, results & case studies (Complete+)',
        'Razorpay/Stripe buttons & calendar sync (Complete+)',
        'Second page, A/B headline test & WhatsApp broadcast guidance (Growth)'
      ]
    },
    complete: {
      id: 'complete',
      name: 'Complete',
      tagline: 'Done-for-you copy, calendar booking, proof & payment links',
      setupUsd: 599,
      monthlyUsd: 49,
      setupInr: 29999,
      monthlyInr: 2499,
      editCap: 5,
      maxServices: Infinity,
      bookingMode: 'calendar',
      pageCopywriting: true,
      leadMagnet: true,
      paymentLinks: true,
      calendarBooking: true,
      videos: true,
      portfolioItems: true,
      credentials: true,
      processSteps: true,
      guarantees: true,
      resultsList: true,
      guides: true,
      analyticsFull: true,
      exportData: true,
      leadReviewCall: true,
      customDomain: false,
      growthConcierge: false,
      secondPage: false,
      waBroadcast: false,
      abTest: false,
      features: [
        'Everything in Launch included',
        'Unlimited program / service blocks',
        'Full page copywriting + custom chat script copy',
        'Testimonial, client results & case study sections',
        'Lead magnet / downloadable resource block + guides',
        'Payment-link buttons (Razorpay / Stripe)',
        'Real calendar booking (Calendly / Google Calendar)',
        'YouTube hero video & Watch & Learn gallery',
        '5 edit requests / month included',
        'Monthly 15-minute lead review call',
        'Full 14-day analytics, CSV exports & JSON backup'
      ],
      lockedSummary: [
        'Second webinar / workshop page (Growth)',
        'WhatsApp broadcast setup guidance & A/B headline test (Growth)',
        '10 edits/mo, monthly funnel report + 30-min call & custom domain (Growth)'
      ]
    },
    growth: {
      id: 'growth',
      name: 'Growth',
      tagline: 'Two pages, A/B testing, funnel calls & same-day support',
      setupUsd: 1199,
      monthlyUsd: 99,
      setupInr: 59999,
      monthlyInr: 4999,
      editCap: 10,
      maxServices: Infinity,
      bookingMode: 'calendar',
      pageCopywriting: true,
      leadMagnet: true,
      paymentLinks: true,
      calendarBooking: true,
      videos: true,
      portfolioItems: true,
      credentials: true,
      processSteps: true,
      guarantees: true,
      resultsList: true,
      guides: true,
      analyticsFull: true,
      exportData: true,
      leadReviewCall: true,
      customDomain: true,
      growthConcierge: true,
      secondPage: true,
      waBroadcast: true,
      abTest: true,
      features: [
        'Everything in Complete included',
        'Second page (dedicated webinar or workshop page)',
        'WhatsApp broadcast setup guidance',
        'A/B headline testing for higher conversion',
        'Custom domain DNS & SSL setup',
        '10 edit requests / month included',
        'Monthly funnel report + 30-minute strategy call',
        'Priority same-day support desk'
      ],
      lockedSummary: []
    }
  };

  const FEATURE_REQUIRED_PLAN = {
    multiService: 'complete',
    pageCopywriting: 'complete',
    leadMagnet: 'complete',
    paymentLinks: 'complete',
    calendarBooking: 'complete',
    videos: 'complete',
    portfolioItems: 'complete',
    credentials: 'complete',
    processSteps: 'complete',
    guarantees: 'complete',
    resultsList: 'complete',
    guides: 'complete',
    analyticsFull: 'complete',
    exportData: 'complete',
    leadReviewCall: 'complete',
    customDomain: 'growth',
    growthConcierge: 'growth',
    secondPage: 'growth',
    waBroadcast: 'growth',
    abTest: 'growth'
  };

  function normalizePlan(plan){
    const k = String(plan || '').trim().toLowerCase();
    return Object.hasOwn(PLANS, k) ? k : 'complete';
  }
  function marketForCountry(code){
    return String(code || '').trim().toUpperCase() === 'IN' ? 'IN' : 'INTL';
  }
  function normalizeBillingOption(opt, market, planId){
    const cleanOpt = String(opt || 'monthly').trim().toLowerCase();
    if (cleanOpt === 'founding' && planId === 'complete') return 'founding';
    if (cleanOpt === 'split50' && market === 'IN') return 'split50';
    return 'monthly';
  }
  function quotePlan(plan, opts = {}){
    const planId = normalizePlan(plan);
    const market = opts.market === 'IN' || opts.market === 'INTL'
      ? opts.market
      : marketForCountry(opts.country);
    const table = GEO_PRICING[market].plans[planId];
    const meta = PLANS[planId];
    const billingOption = normalizeBillingOption(opts.billingOption, market, planId);
    const isIn = market === 'IN';
    const currency = isIn ? 'INR' : 'USD';
    const symbol = isIn ? '₹' : '$';
    const loc = isIn ? 'en-IN' : 'en-US';
    const fmt = v => symbol + Number(v || 0).toLocaleString(loc);

    let setup = table.setup;
    let recurring = table.monthly;
    let dueToday = table.firstMonthDue;
    let firstYearTotal = table.firstYearTotal;
    let remainingAtLaunch = 0;
    let recurringLabel = fmt(recurring) + '/mo care';
    let billingLabel = 'Monthly care';

    if (billingOption === 'split50' && isIn) {
      dueToday = table.split50Now;
      remainingAtLaunch = table.split50Launch + table.monthly;
      billingLabel = '50% setup now / remaining + 1st mo at launch';
    } else if (billingOption === 'founding' && planId === 'complete') {
      setup = table.foundingSetup;
      recurring = table.foundingMonthly;
      dueToday = table.foundingDue;
      firstYearTotal = table.foundingFirstYearTotal;
      recurringLabel = fmt(table.foundingMonthly) + '/mo (locked 12 mos)';
      billingLabel = 'Founding Coach Offer';
    }

    return {
      plan: planId,
      name: meta.name,
      market,
      currency,
      symbol,
      billingOption,
      billingLabel,
      setup,
      setupFormatted: fmt(setup),
      recurring,
      recurringLabel,
      monthly: billingOption === 'founding' && planId === 'complete' ? table.foundingMonthly : table.monthly,
      monthlyFormatted: fmt(billingOption === 'founding' && planId === 'complete' ? table.foundingMonthly : table.monthly),
      dueToday,
      dueTodayFormatted: fmt(dueToday),
      remainingAtLaunch,
      remainingFormatted: remainingAtLaunch ? fmt(remainingAtLaunch) : '',
      firstYearTotal,
      firstYearFormatted: fmt(firstYearTotal),
      editCap: meta.editCap,
      maxServices: meta.maxServices,
      gstNote: GEO_PRICING[market].gstNote
    };
  }
  function planLimits(plan){
    return { ...PLANS[normalizePlan(plan)] };
  }
  function planFeatures(plan){
    const meta = PLANS[normalizePlan(plan)];
    return {
      included: [...meta.features],
      locked: [...meta.lockedSummary],
      editCap: meta.editCap,
      maxServices: meta.maxServices,
      bookingMode: meta.bookingMode
    };
  }
  function allows(plan, feature){
    const limits = planLimits(plan);
    if (feature === 'multiService') return limits.maxServices > 1;
    if (Object.hasOwn(limits, feature)) return Boolean(limits[feature]);
    return true;
  }
  function requiredPlanFor(feature){
    return FEATURE_REQUIRED_PLAN[feature] || 'complete';
  }
  function upgradeDiff(fromPlan, toPlan){
    const fromId = normalizePlan(fromPlan);
    const toId = normalizePlan(toPlan);
    const inFrom = GEO_PRICING.IN.plans[fromId];
    const inTo = GEO_PRICING.IN.plans[toId];
    const usFrom = GEO_PRICING.INTL.plans[fromId];
    const usTo = GEO_PRICING.INTL.plans[toId];
    return {
      from: fromId,
      to: toId,
      setupUsd: Math.max(0, usTo.setup - usFrom.setup),
      monthlyUsd: usTo.monthly,
      firstYearUsd: usTo.firstYearTotal,
      inrSetup: Math.max(0, inTo.setup - inFrom.setup),
      inrMonthly: inTo.monthly,
      inrFirstYear: inTo.firstYearTotal
    };
  }
  function project(p, plan){
    const enforced = typeof plan === 'string' && plan.trim() ? planLimits(plan) : null;
    const allowCalendar = !enforced || enforced.calendarBooking;
    const publicFields = (!enforced || enforced.resultsList)
      ? 'name role city location botHours botTone avatarUrl headline about instagram website linkedin youtube' + (allowCalendar ? ' calendar' : '') + ' whatsapp availabilityStatus nextOpening responseTime clientsHelped yearsExp botLanguages botPaymentInfo botSchedule botPrereq botGreeting botIncluded botIdeal'
      : 'name role city location botHours botTone avatarUrl headline about instagram website linkedin youtube' + (allowCalendar ? ' calendar' : '') + ' whatsapp availabilityStatus nextOpening responseTime botLanguages botPaymentInfo botSchedule botPrereq botGreeting botIncluded botIdeal';
    const out = select(p, publicFields);
    if (/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(clean(p.publicEmail))) out.publicEmail=clean(p.publicEmail);
    if (/^\+?[0-9 ()-]{5,30}$/.test(clean(p.publicPhone)) && clean(p.publicPhone).replace(/\D/g,'').length>=5) out.publicPhone=clean(p.publicPhone);
    function rows(key,fields,required){
      return (Array.isArray(p[key]) ? p[key] : []).filter(x=>x && !x.isSample && x.active!==false)
        .map(x=>select(x,fields)).filter(x=>x[required]);
    }
    const services = Array.isArray(p.services) ? [...p.services] : [];
    if (clean(p.program) && !p.primaryRemoved && !p.isStarterSeed &&
        !/^Signature (?:1:1 )?Program$/.test(p.program) &&
        !services.some(s=>s?.id==='svc_primary' || s?.title===p.program)) {
      services.unshift({id:'svc_primary',title:p.program,priceType:p.priceType || 'fixed',
        priceAmount:Number(String(p.priceAmount || '').replaceAll(',','')),currency:p.currency,
        duration:p.duration,spotsLabel:p.spots});
    }
    out.services = services.filter(s=>s && s.active!==false && !s.isSample && clean(s.title) && !/^(Signature Program|Service \d+)$/.test(s.title))
      .map(s=>({
        ...select(s,'id title imageUrl idealFor shortDesc priceType currency duration timeline spotsLabel note category'),
        priceAmount:Number(s.priceAmount)||0, featured:!!s.featured,
        priceType:s.priceType==='fixed' && !Number(s.priceAmount) ? 'unlisted' : clean(s.priceType),
        deliverables:Array.isArray(s.deliverables)?s.deliverables.map(clean).filter(Boolean):[]
      })).filter(s=>['free','custom','unlisted'].includes(s.priceType) || (s.priceType==='fixed' && s.priceAmount>0 && /^[A-Z]{3}$/.test(s.currency)));
    if (enforced && Number.isFinite(enforced.maxServices)) {
      out.services = out.services.slice(0, enforced.maxServices);
    }
    out.videos = (!enforced || enforced.videos)
      ? rows('videos','id title youtubeUrl description category duration linkedServiceId','youtubeUrl')
          .map(v=>({...v,videoId:youtube(v.youtubeUrl),featured:p.videos.some(x=>x?.id===v.id&&x.featured)})).filter(v=>v.videoId)
      : [];
    out.guides = (!enforced || enforced.guides) ? rows('guides','title summary steps tip','title').filter(g=>g.summary && g.steps) : [];
    out.portfolioItems = (!enforced || enforced.portfolioItems) ? rows('portfolioItems','id title category imageUrl client year summary challenge outcome metrics externalUrl','title') : [];
    out.credentials = (!enforced || enforced.credentials) ? rows('credentials','label detail','label') : [];
    out.processSteps = (!enforced || enforced.processSteps) ? rows('processSteps','step title detail','title') : [];
    out.guarantees = (!enforced || enforced.guarantees) ? rows('guarantees','title detail','title') : [];
    out.resultsList = (!enforced || enforced.resultsList) && !p.noResults ? rows('resultsList','client timeframe outcome','outcome') : [];
    out.customQa = [...rows('faqs','q a','q'),...rows('customQa','q a','q')]
      .filter((f,i,list)=>f.a && list.findIndex(x=>x.q===f.q)===i && (out.videos.length || !/video|walkthrough|youtube/i.test(f.q+' '+f.a)));
    if (enforced) out.plan = enforced.id;
    return out;
  }
  function roleCopy(role,name) {
    const specialities=[
      [/make[ -]?up|beauty/i,'Makeup techniques','a look you want to practise, your routine and the products you use'],
      [/yoga|pilates|fitness|coach.*loss|fat loss|sports|athlet|personal train|running|strength|dance/i,'Training and movement','your goals, current routine and available equipment'],
      [/nutrition|wellness|sleep|diet/i,'Everyday wellness','your routine, preferences and goals'],
      [/career|resume|interview/i,'Career development','your target role, experience and next career step'],
      [/business|startup|sales|marketing|brand|social media|freelance|agency|commerce|leadership|productivity/i,'Business and strategy','your audience, current challenges and business goals'],
      [/finance|wealth|stock|real estate|trading/i,'Financial education','the topics you want to understand and your learning goals'],
      [/language|educat|exam|teacher|tutor|coding|software|automation|data science/i,'Learning and skills','your current level, target skills and preferred learning pace'],
      [/life|mind|parent|relationship|therap|confidence|habit|spiritual|communication|astrology/i,'Personal development','what you want to change and the support you are looking for'],
      [/design|photo|video|fashion|stylist|wedding|event|travel/i,'Creative projects','your ideas, visual references and timeline']
    ];
    const match=specialities.find(([pattern])=>pattern.test(role));
    return {headline:match ? match[1]+' with '+name : role+' · '+name,
      about:'Interested in working with '+name+'? Start by outlining '+(match?.[2]||'your goals, preferences and timeline')+'.'};
  }
  function validUsername(value) {
    return typeof value==='string' && value.length<=40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
      && !(value in Object.prototype) && !['index','assets','directory','api','admin','dashboard','signin'].includes(value);
  }
  return {
    PLANS,GEO_PRICING,FOUNDING_POLICY,ADDONS,
    normalizePlan,marketForCountry,normalizeBillingOption,quotePlan,
    planLimits,planFeatures,allows,requiredPlanFor,upgradeDiff,
    project,youtube,validUsername,roleCopy
  };
})();

if(typeof window!=='undefined'){
  const root = new URL('../api/',document.currentScript.src);
  window.profileDirectory = async () => {
    const response = await fetch(new URL('../creator/directory.json',root),{cache:'no-store'});
    if (!response.ok) throw Error('Directory unavailable');
    return response.json();
  };
  window.epRequest = async function(path, method='GET', data={}) {
    const response = await fetch(new URL(path,root), {
      method, cache:'no-store',
      headers:{'Content-Type':'application/json','X-Enpage':'1'},
      body:method==='GET'?undefined:JSON.stringify(data)
    });
    if(!response.ok) throw Object.assign(new Error('Request failed'),{status:response.status});
    const contentType = String(response.headers.get('content-type') || '').toLowerCase();
    const raw = await response.text();
    const trimmed = raw.trim();
    if(!trimmed) throw Object.assign(new Error('API returned an empty response'),{status:404,nonJson:true});
    if(trimmed.startsWith('<')) throw Object.assign(new Error('API returned HTML instead of JSON'),{status:404,nonJson:true});
    if(contentType && !contentType.includes('json')){
      try{ return JSON.parse(trimmed); }
      catch{ throw Object.assign(new Error('API returned non-JSON content'),{status:404,nonJson:true}); }
    }
    try{ return JSON.parse(trimmed); }
    catch{ throw Object.assign(new Error('API returned invalid JSON'),{status:404,nonJson:true}); }
  };
}

/* ==========================================================================
   EnpageStore — Pluggable Database-Ready Repository Layer (v50)
   Runs seamlessly on browser storage today (static / GitHub Pages safe).
   To connect Firebase Firestore, Supabase, or a custom REST API later,
   call EnpageStore.useDriver(myAsyncDriver) implementing the same methods.
   ========================================================================== */
(function (global) {
  'use strict';

  const SCHEMA_VERSION = 2;
  const KEYS = {
    pages: 'enpage_pages',
    orders: 'enpage_orders_v2',
    analytics: 'enpage_analytics_v2',
    meta: 'enpage_schema_meta',
  };

  const uid = (prefix) =>
    `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const todayKey = (dateObj) => {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const safeParse = (raw, fallback) => {
    try {
      const parsed = JSON.parse(raw || 'null');
      return parsed == null ? fallback : parsed;
    } catch {
      return fallback;
    }
  };

  const readLS = (key, fallback) => {
    try {
      return safeParse(localStorage.getItem(key), fallback);
    } catch {
      return fallback;
    }
  };

  const writeLS = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };

  const slugify = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);

  const parseNumericAmount = (val) => {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    const cleaned = String(val || '').replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const detectCurrencyCode = (page) => {
    if (page && page.currency && /^[A-Z]{3}$/.test(String(page.currency))) return page.currency;
    const p = String((page && page.price) || '');
    if (p.includes('₹')) return 'INR';
    if (p.includes('€')) return 'EUR';
    if (p.includes('£')) return 'GBP';
    if (p.includes('A$')) return 'AUD';
    if (p.includes('C$')) return 'CAD';
    if (p.includes('S$')) return 'SGD';
    if (p.includes('¥')) return 'JPY';
    return 'USD';
  };

  const detectSource = () => {
    try {
      const params = new URLSearchParams(location.search);
      const srcParam = (params.get('src') || params.get('utm_source') || '').toLowerCase();
      if (srcParam) {
        if (/^(ig|insta|instagram)$/.test(srcParam)) return 'instagram';
        if (/^(wa|whatsapp)$/.test(srcParam)) return 'whatsapp';
        if (/^(yt|youtube)$/.test(srcParam)) return 'youtube';
        if (/^(li|linkedin)$/.test(srcParam)) return 'linkedin';
        if (/^(google|bing|search|seo)$/.test(srcParam)) return 'search';
        if (/^(x|twitter|fb|facebook|email|newsletter)$/.test(srcParam)) return 'social';
        return srcParam.slice(0, 20);
      }
      const ref = (document.referrer || '').toLowerCase();
      if (!ref) return 'direct';
      if (ref.includes(location.hostname)) return 'direct';
      if (ref.includes('instagram.com') || ref.includes('l.instagram.com')) return 'instagram';
      if (ref.includes('whatsapp.com') || ref.includes('wa.me')) return 'whatsapp';
      if (ref.includes('youtube.com') || ref.includes('youtu.be')) return 'youtube';
      if (ref.includes('linkedin.com')) return 'linkedin';
      if (ref.includes('google.') || ref.includes('bing.com') || ref.includes('duckduckgo.')) return 'search';
      return 'other';
    } catch {
      return 'direct';
    }
  };

  const detectDevice = () => {
    try {
      return window.innerWidth <= 860 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '')
        ? 'mobile'
        : 'desktop';
    } catch {
      return 'desktop';
    }
  };

  const ensureDeliverables = (raw) => {
    if (Array.isArray(raw)) {
      return raw.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 10);
    }
    return String(raw || '')
      .split(/\n|,|;/)
      .map((x) => x.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 10);
  };

  const parseYouTubeId = (rawUrl) => {
    const raw = String(rawUrl || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
      const u = new URL(normalized);
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = u.pathname.replace(/^\/+/, '').split('/')[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        const v = u.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
      }
    } catch {}
    const fallback = raw.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([a-zA-Z0-9_-]{11})/);
    return fallback ? fallback[1] : '';
  };

  const youTubeThumb = (videoId) =>
    videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';

  const youTubeWatchUrl = (videoId) =>
    videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';

  const youTubeEmbedUrl = (videoId) =>
    videoId ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0` : '';

  const normalizeService = (s, idx, fallbackCurrency) => {
    const pType = ['fixed', 'free', 'custom'].includes(s && s.priceType)
      ? s.priceType
      : 'fixed';
    const rawAmount = s && s.priceAmount != null ? s.priceAmount : s && s.price;
    return {
      id: (s && s.id) || uid('svc'),
      title: String((s && s.title) || '').trim() || `Service ${idx + 1}`,
      category: String((s && s.category) || 'Core').trim() || 'Core',
      imageUrl: String((s && s.imageUrl) || '').trim(),
      idealFor: String((s && s.idealFor) || '').trim(),
      shortDesc: String((s && s.shortDesc) || '').trim(),
      deliverables: ensureDeliverables(s && s.deliverables),
      priceType: pType,
      priceAmount: pType === 'fixed' ? parseNumericAmount(rawAmount) : 0,
      currency: String((s && s.currency) || fallbackCurrency || 'USD').toUpperCase(),
      duration: String((s && s.duration) || '').trim(),
      timeline: String((s && s.timeline) || '').trim(),
      spotsLabel: String((s && s.spotsLabel) || '').trim(),
      note: String((s && s.note) || '').trim(),
      buyLabel: String((s && s.buyLabel) || '').trim() || (pType === 'free' ? 'Book free call' : pType === 'custom' ? 'Request quote' : 'Buy now'),
      featured: Boolean(s && s.featured),
      active: s && typeof s.active === 'boolean' ? s.active : true,
      sortOrder: typeof (s && s.sortOrder) === 'number' ? s.sortOrder : idx,
      isSample: Boolean(s && s.isSample),
      createdAt: (s && s.createdAt) || new Date().toISOString(),
    };
  };

  const normalizePortfolioItem = (item, idx) => ({
    id: (item && item.id) || uid('work'),
    title: String((item && item.title) || '').trim() || `Project ${idx + 1}`,
    category: String((item && item.category) || 'Case study').trim() || 'Case study',
    imageUrl: String((item && item.imageUrl) || '').trim(),
    client: String((item && item.client) || '').trim(),
    year: String((item && item.year) || new Date().getFullYear()).trim(),
    summary: String((item && item.summary) || '').trim(),
    challenge: String((item && item.challenge) || '').trim(),
    outcome: String((item && item.outcome) || '').trim(),
    metrics: String((item && item.metrics) || '').trim(),
    coverTone: ['sand', 'clay', 'ink', 'sage', 'amber'].includes(item && item.coverTone)
      ? item.coverTone
      : ['sand', 'clay', 'ink', 'sage', 'amber'][idx % 5],
    externalUrl: String((item && item.externalUrl) || '').trim(),
    featured: Boolean(item && item.featured),
    isSample: Boolean(item && item.isSample),
    createdAt: (item && item.createdAt) || new Date().toISOString(),
  });

  const normalizeVideo = (v, idx) => {
    const url = String((v && (v.youtubeUrl || v.url)) || '').trim();
    const vid = parseYouTubeId((v && v.videoId) || url);
    const thumbUrl = String((v && v.thumbUrl) || '').trim();
    return {
      id: (v && v.id) || uid('vid'),
      youtubeUrl: url || (vid && !String(vid).startsWith('blueprint_') && !String(vid).startsWith('starter_') ? youTubeWatchUrl(vid) : ''),
      videoId: vid || (v && v.videoId ? String(v.videoId).trim() : ''),
      thumbUrl,
      title: String((v && v.title) || '').trim() || `Featured Video ${idx + 1}`,
      description: String((v && v.description) || '').trim(),
      category: String((v && v.category) || 'Walkthrough').trim() || 'Walkthrough',
      duration: String((v && v.duration) || '').trim(),
      linkedServiceId: String((v && v.linkedServiceId) || '').trim(),
      featured: Boolean(v && v.featured),
      active: v && typeof v.active === 'boolean' ? v.active : true,
      sortOrder: typeof (v && v.sortOrder) === 'number' ? v.sortOrder : idx,
      isSample: Boolean(v && v.isSample),
      createdAt: (v && v.createdAt) || new Date().toISOString(),
    };
  };

  const normalizeProcessStep = (st, idx) => ({
    id: (st && st.id) || uid('proc'),
    step: String((st && st.step) || String(idx + 1).padStart(2, '0')).trim(),
    title: String((st && st.title) || '').trim(),
    detail: String((st && st.detail) || '').trim(),
  });

  const defaultProcessSteps = () => [
    {
      id: 'proc_1',
      step: '01',
      title: 'Pick a service or discovery call',
      detail: 'Compare transparent packages above and choose direct Buy Now checkout or book an intro chat.',
    },
    {
      id: 'proc_2',
      step: '02',
      title: 'Share your brief in 60 seconds',
      detail: 'Add your preferred kickoff date and goals inside the order form so onboarding starts prepared.',
    },
    {
      id: 'proc_3',
      step: '03',
      title: 'Focused execution & check-ins',
      detail: 'Work together through structured milestones, direct messaging, and clear progress updates.',
    },
    {
      id: 'proc_4',
      step: '04',
      title: 'Measure outcomes & next steps',
      detail: 'Review final deliverables cleanly with ongoing guidance whenever you need a follow-up.',
    },
  ];

  const normalizeCredential = (c) => {
    if (typeof c === 'string') {
      return { id: uid('cred'), label: c.trim(), detail: '' };
    }
    return {
      id: (c && c.id) || uid('cred'),
      label: String((c && c.label) || '').trim(),
      detail: String((c && c.detail) || '').trim(),
      isSample: Boolean(c && c.isSample),
    };
  };

  const normalizeGuarantee = (g) => ({
    id: (g && g.id) || uid('gua'),
    title: String((g && g.title) || '').trim(),
    detail: String((g && g.detail) || '').trim(),
  });

  const defaultGuarantees = () => [
    {
      id: 'gua_scope',
      title: 'Clear deliverables',
      detail: 'Every package lists what is included, timeline, and expectations upfront before you pay.',
    },
    {
      id: 'gua_reply',
      title: 'Fast direct response',
      detail: 'Every booking or purchase receives a direct follow-up with onboarding steps and schedule.',
    },
    {
      id: 'gua_flex',
      title: 'Transparent scheduling',
      detail: 'Need to shift a start date? Reschedule before kickoff with clear, written policy terms.',
    },
  ];

  // Upgrade existing v1 single-program creator pages into v2 multi-service portfolio records seamlessly.
  function normalizeCreatorRecord(rawPage, slugKey) {
    if (!rawPage) return null;
    const p = Object.assign({}, rawPage);
    p.username = slugKey || slugify(p.username || p.name);
    p.currency = detectCurrencyCode(p);

    if (!Array.isArray(p.services) || (p.services.length === 0 && (!p.schemaVersion || p.schemaVersion < 2))) {
      if (p.program || p.price || p.priceAmount) {
        const legacyType = ['fixed', 'free', 'custom'].includes(p.priceType)
          ? p.priceType
          : /free/i.test(String(p.price || ''))
            ? 'free'
            : /custom|quote/i.test(String(p.price || ''))
              ? 'custom'
              : 'fixed';
        p.services = [
          normalizeService(
            {
              id: 'svc_primary',
              title: p.program || 'Signature Program',
              category: p.role || 'Coaching',
              shortDesc: p.about || p.headline || '',
              deliverables: ensureDeliverables(p.botIncluded),
              priceType: legacyType,
              priceAmount: p.priceAmount || parseNumericAmount(p.price),
              currency: p.currency,
              duration: p.duration || '',
              spotsLabel: p.spots || '',
              featured: true,
              active: true,
              sortOrder: 0,
            },
            0,
            p.currency
          ),
        ];
      } else {
        p.services = [];
      }
    } else {
      p.services = p.services.map((s, i) => normalizeService(s, i, p.currency));
    }

    p.avatarUrl = String(p.avatarUrl || '').trim();

    p.portfolioItems = Array.isArray(p.portfolioItems)
      ? p.portfolioItems.map((it, i) => normalizePortfolioItem(it, i))
      : [];

    p.videos = Array.isArray(p.videos)
      ? p.videos.map((v, i) => normalizeVideo(v, i)).filter((v) => v.videoId || v.youtubeUrl || v.thumbUrl)
      : [];

    p.processSteps =
      Array.isArray(p.processSteps) && p.processSteps.length
        ? p.processSteps.map((st, i) => normalizeProcessStep(st, i)).filter((st) => st.title)
        : defaultProcessSteps();

    p.credentials = Array.isArray(p.credentials)
      ? p.credentials.map(normalizeCredential).filter((c) => c.label)
      : [];

    p.guarantees =
      Array.isArray(p.guarantees) && p.guarantees.length
        ? p.guarantees.map(normalizeGuarantee).filter((g) => g.title)
        : defaultGuarantees();

    p.availabilityStatus = String(p.availabilityStatus || 'Open for new clients').trim();
    p.responseTime = String(p.responseTime || 'Replies within 2 hours').trim();
    p.nextOpening = String(p.nextOpening || 'This week').trim();
    p.clientsHelped = String(p.clientsHelped || '').trim();
    p.yearsExp = String(p.yearsExp || '').trim();
    p.samplesCleared = Boolean(p.samplesCleared);
    p.isStarterSeed = Boolean(p.isStarterSeed);

    // Normalize legacy leads with stable IDs and statuses.
    p.leads = Array.isArray(p.leads)
      ? p.leads.map((l) => ({
          id: l.id || uid('lead'),
          name: String(l.name || '').trim(),
          email: String(l.email || '').trim(),
          phone: String(l.phone || '').trim(),
          serviceInterest: String(l.serviceInterest || l.goal || '').trim(),
          message: String(l.message || '').trim(),
          status: ['new', 'contacted', 'converted', 'archived'].includes(l.status) ? l.status : 'new',
          source: String(l.source || 'direct'),
          at: l.at || '',
          createdAt: l.createdAt || new Date().toISOString(),
        }))
      : [];

    p.schemaVersion = SCHEMA_VERSION;
    return p;
  }

  function createEmptyAnalytics() {
    return {
      totalViews: 0,
      uniqueSessionViews: 0,
      dailyViews: {},
      sources: {},
      devices: { mobile: 0, desktop: 0 },
      serviceViews: {},
      recentEvents: [],
      updatedAt: new Date().toISOString(),
    };
  }

  function generateOrderRef() {
    const yr = new Date().getFullYear();
    const num = Math.floor(1000 + Math.random() * 9000);
    const tail = Date.now().toString(36).slice(-3).toUpperCase();
    return `ENP-${yr}-${num}${tail}`;
  }

  /* ---------------- Default Browser Storage Driver ---------------- */
  const BrowserStorageDriver = {
    name: 'browser_local_storage',

    async getAllCreators() {
      const raw = readLS(KEYS.pages, {});
      const out = {};
      Object.keys(raw).forEach((k) => {
        out[k] = normalizeCreatorRecord(raw[k], k);
      });
      return out;
    },

    async getCreator(username) {
      const key = slugify(username);
      if (!key) return null;
      const raw = readLS(KEYS.pages, {});
      if (!raw[key]) return null;
      return normalizeCreatorRecord(raw[key], key);
    },

    async saveCreator(username, record) {
      const key = slugify(username || (record && record.username));
      if (!key) throw new Error('Valid username is required');
      const all = readLS(KEYS.pages, {});
      const normalized = normalizeCreatorRecord(
        Object.assign({}, all[key] || {}, record, { username: key, updatedAt: new Date().toISOString() }),
        key
      );
      all[key] = normalized;
      writeLS(KEYS.pages, all);
      writeLS(KEYS.meta, { schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString() });
      return normalized;
    },

    async migrateCreatorSlug(oldUsername, newUsername) {
      const oldKey = slugify(oldUsername);
      const newKey = slugify(newUsername);
      if (!oldKey || !newKey || oldKey === newKey) return false;
      const pagesMap = readLS(KEYS.pages, {});
      if (pagesMap[oldKey]) {
        const moved = Object.assign({}, pagesMap[oldKey], { username: newKey, updatedAt: new Date().toISOString() });
        pagesMap[newKey] = normalizeCreatorRecord(Object.assign({}, pagesMap[newKey] || {}, moved), newKey);
        delete pagesMap[oldKey];
        writeLS(KEYS.pages, pagesMap);
      }
      const orderMap = readLS(KEYS.orders, {});
      if (Array.isArray(orderMap[oldKey]) && orderMap[oldKey].length) {
        const existing = Array.isArray(orderMap[newKey]) ? orderMap[newKey] : [];
        orderMap[newKey] = orderMap[oldKey].map((o) => Object.assign({}, o, { creatorSlug: newKey })).concat(existing);
        delete orderMap[oldKey];
        writeLS(KEYS.orders, orderMap);
      }
      const aMap = readLS(KEYS.analytics, {});
      if (aMap[oldKey]) {
        aMap[newKey] = aMap[newKey] || aMap[oldKey];
        delete aMap[oldKey];
        writeLS(KEYS.analytics, aMap);
      }
      return true;
    },

    async listOrders(username) {
      const key = slugify(username);
      const map = readLS(KEYS.orders, {});
      const list = Array.isArray(map[key]) ? map[key] : [];
      return list.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    },

    async createOrder(username, orderInput) {
      const key = slugify(username);
      const map = readLS(KEYS.orders, {});
      const list = Array.isArray(map[key]) ? map[key] : [];
      const now = new Date().toISOString();
      const order = {
        id: uid('ord'),
        orderRef: generateOrderRef(),
        creatorSlug: key,
        serviceId: String(orderInput.serviceId || ''),
        serviceTitle: String(orderInput.serviceTitle || 'Service').trim(),
        buyerName: String(orderInput.buyerName || '').trim(),
        buyerEmail: String(orderInput.buyerEmail || '').trim(),
        buyerPhone: String(orderInput.buyerPhone || '').trim(),
        goalNote: String(orderInput.goalNote || '').trim(),
        preferredStart: String(orderInput.preferredStart || '').trim(),
        amount: parseNumericAmount(orderInput.amount),
        currency: String(orderInput.currency || 'USD').toUpperCase(),
        priceType: String(orderInput.priceType || 'fixed'),
        paymentMethod: ['card', 'upi', 'bank', 'free', 'quote'].includes(orderInput.paymentMethod)
          ? orderInput.paymentMethod
          : 'card',
        paymentState: orderInput.priceType === 'free'
          ? 'free_booking'
          : orderInput.priceType === 'custom'
            ? 'quote_requested'
            : 'preview_paid',
        fulfillmentStatus: 'new',
        source: orderInput.source || detectSource(),
        createdAt: now,
        updatedAt: now,
      };
      list.unshift(order);
      map[key] = list;
      writeLS(KEYS.orders, map);

      // Keep analytics revenue/conversion synced via storage event naturally.
      return order;
    },

    async updateOrderStatus(username, orderId, status) {
      const allowed = ['new', 'in_progress', 'completed', 'refunded'];
      if (!allowed.includes(status)) return null;
      const key = slugify(username);
      const map = readLS(KEYS.orders, {});
      const list = Array.isArray(map[key]) ? map[key] : [];
      const idx = list.findIndex((o) => o.id === orderId);
      if (idx === -1) return null;
      list[idx] = Object.assign({}, list[idx], {
        fulfillmentStatus: status,
        paymentState: status === 'refunded' ? 'refunded' : list[idx].paymentState,
        updatedAt: new Date().toISOString(),
      });
      map[key] = list;
      writeLS(KEYS.orders, map);
      return list[idx];
    },

    async deleteOrder(username, orderId) {
      const key = slugify(username);
      const map = readLS(KEYS.orders, {});
      const list = Array.isArray(map[key]) ? map[key] : [];
      map[key] = list.filter((o) => o.id !== orderId);
      writeLS(KEYS.orders, map);
      return true;
    },

    async listLeads(username) {
      const creator = await this.getCreator(username);
      if (!creator) return [];
      return creator.leads
        .slice()
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    },

    async createLead(username, leadInput) {
      const key = slugify(username);
      const all = readLS(KEYS.pages, {});
      if (!all[key]) throw new Error('Creator not found');
      const lead = {
        id: uid('lead'),
        name: String(leadInput.name || '').trim(),
        email: String(leadInput.email || '').trim(),
        phone: String(leadInput.phone || '').trim(),
        serviceInterest: String(leadInput.serviceInterest || '').trim(),
        message: String(leadInput.message || '').trim(),
        status: 'new',
        source: leadInput.source || detectSource(),
        at: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        createdAt: new Date().toISOString(),
      };
      all[key].leads = Array.isArray(all[key].leads) ? all[key].leads : [];
      all[key].leads.unshift(lead);
      writeLS(KEYS.pages, all);
      return lead;
    },

    async updateLeadStatus(username, leadId, status) {
      const allowed = ['new', 'contacted', 'converted', 'archived'];
      if (!allowed.includes(status)) return null;
      const key = slugify(username);
      const all = readLS(KEYS.pages, {});
      if (!all[key] || !Array.isArray(all[key].leads)) return null;
      const idx = all[key].leads.findIndex((l) => l.id === leadId);
      if (idx === -1) return null;
      all[key].leads[idx] = Object.assign({}, all[key].leads[idx], { status });
      writeLS(KEYS.pages, all);
      return all[key].leads[idx];
    },

    async getAnalytics(username) {
      const key = slugify(username);
      const map = readLS(KEYS.analytics, {});
      return Object.assign(createEmptyAnalytics(), map[key] || {});
    },

    async recordPageView(username, meta) {
      const key = slugify(username);
      if (!key) return null;
      const opts = meta || {};
      const cooldownMs = 30 * 60 * 1000; // 30-min session dedupe
      const sessionKey = `enpage_viewed_${key}`;
      let isUnique = true;
      try {
        const last = Number(sessionStorage.getItem(sessionKey) || 0);
        if (last && Date.now() - last < cooldownMs) {
          isUnique = false;
        } else {
          sessionStorage.setItem(sessionKey, String(Date.now()));
        }
      } catch {
        isUnique = true;
      }

      // Always record a lightweight view if not skipped by forceUnique, deduping quick reloads (15s).
      const reloadKey = `enpage_last_hit_${key}`;
      try {
        const lastHit = Number(sessionStorage.getItem(reloadKey) || 0);
        if (lastHit && Date.now() - lastHit < 15000 && !opts.force) {
          return this.getAnalytics(key);
        }
        sessionStorage.setItem(reloadKey, String(Date.now()));
      } catch {}

      const map = readLS(KEYS.analytics, {});
      const data = Object.assign(createEmptyAnalytics(), map[key] || {});
      const day = todayKey();
      const src = opts.source || detectSource();
      const dev = opts.device || detectDevice();

      data.totalViews = (data.totalViews || 0) + 1;
      if (isUnique) data.uniqueSessionViews = (data.uniqueSessionViews || 0) + 1;
      data.dailyViews = data.dailyViews || {};
      data.dailyViews[day] = (data.dailyViews[day] || 0) + 1;
      data.sources = data.sources || {};
      data.sources[src] = (data.sources[src] || 0) + 1;
      data.devices = data.devices || { mobile: 0, desktop: 0 };
      data.devices[dev] = (data.devices[dev] || 0) + 1;

      if (opts.serviceId) {
        data.serviceViews = data.serviceViews || {};
        data.serviceViews[opts.serviceId] = (data.serviceViews[opts.serviceId] || 0) + 1;
      }

      data.recentEvents = Array.isArray(data.recentEvents) ? data.recentEvents : [];
      data.recentEvents.unshift({
        id: uid('vw'),
        at: new Date().toISOString(),
        source: src,
        device: dev,
        serviceId: opts.serviceId || '',
        unique: isUnique,
      });
      if (data.recentEvents.length > 60) data.recentEvents.length = 60;
      data.updatedAt = new Date().toISOString();

      map[key] = data;
      writeLS(KEYS.analytics, map);
      return data;
    },

    async recordServiceInterest(username, serviceId) {
      const key = slugify(username);
      if (!key || !serviceId) return null;
      const map = readLS(KEYS.analytics, {});
      const data = Object.assign(createEmptyAnalytics(), map[key] || {});
      data.serviceViews = data.serviceViews || {};
      data.serviceViews[serviceId] = (data.serviceViews[serviceId] || 0) + 1;
      data.updatedAt = new Date().toISOString();
      map[key] = data;
      writeLS(KEYS.analytics, map);
      return data;
    },

    async exportCreatorBundle(username) {
      const key = slugify(username);
      const creator = await this.getCreator(key);
      const orders = await this.listOrders(key);
      const analytics = await this.getAnalytics(key);
      return {
        exportedAt: new Date().toISOString(),
        schemaVersion: SCHEMA_VERSION,
        driver: this.name,
        creator,
        orders,
        analytics,
      };
    },

    async importCreatorBundle(bundle) {
      if (!bundle || typeof bundle !== 'object' || !bundle.creator) {
        throw new Error('Invalid backup JSON file');
      }
      const key = slugify(bundle.creator.username || bundle.creator.name);
      if (!key) throw new Error('Backup is missing a creator username');
      await this.saveCreator(key, bundle.creator);
      if (Array.isArray(bundle.orders)) {
        const orderMap = readLS(KEYS.orders, {});
        orderMap[key] = bundle.orders;
        writeLS(KEYS.orders, orderMap);
      }
      if (bundle.analytics && typeof bundle.analytics === 'object') {
        const aMap = readLS(KEYS.analytics, {});
        aMap[key] = Object.assign(createEmptyAnalytics(), bundle.analytics);
        writeLS(KEYS.analytics, aMap);
      }
      return key;
    },
  };

  /* ---------------- Active Driver Wrapper ---------------- */
  let activeDriver = BrowserStorageDriver;

  const EnpageStore = {
    SCHEMA_VERSION: 3,
    KEYS,
    uid,
    todayKey,
    slugify,
    detectSource,
    detectDevice,
    parseNumericAmount,
    detectCurrencyCode,
    ensureDeliverables,
    parseYouTubeId,
    youTubeThumb,
    youTubeWatchUrl,
    youTubeEmbedUrl,
    normalizeService,
    normalizePortfolioItem,
    normalizeVideo,
    normalizeProcessStep,
    normalizeCredential,
    normalizeGuarantee,
    normalizeCreatorRecord,
    defaultGuarantees,
    defaultProcessSteps,

    buildStarterCreatorRecord(opts) {
      const o = opts || {};
      const name = String(o.name || 'Your Studio').trim() || 'Your Studio';
      const username = slugify(o.username || name) || 'creator';
      const cur = String(o.currency || 'USD').toUpperCase();
      const scaleMap = {
        USD: 1, EUR: 0.92, GBP: 0.79, INR: 50, AED: 3.67, AUD: 1.5, CAD: 1.35, SGD: 1.35,
      };
      const mult = scaleMap[cur] || 1;
      const roundPrice = (usd) => {
        const val = usd * mult;
        if (val >= 5000) return Math.round(val / 500) * 500 - 1;
        if (val >= 500) return Math.round(val / 50) * 50;
        return Math.round(val);
      };
      const makeSvg = (bg1, bg2, fg, acc, title, sub) => {
        const t = String(title || '').replace(/[<>&"]/g, '').slice(0, 30);
        const s = String(sub || '').replace(/[<>&"]/g, '').slice(0, 40);
        return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="640" cy="110" r="170" fill="${acc}" fill-opacity="0.14"/><rect x="48" y="48" width="704" height="404" rx="22" fill="none" stroke="${fg}" stroke-opacity="0.14" stroke-width="1.5"/><circle cx="96" cy="76" r="9" fill="${acc}"/><text x="84" y="136" font-family="Georgia,serif" font-size="38" font-weight="600" fill="${fg}">${t}</text><text x="84" y="178" font-family="sans-serif" font-size="18" font-weight="600" fill="${fg}" fill-opacity="0.68">${s}</text></svg>`
        );
      };
      const svc1Amt = roundPrice(499);
      const svc2Amt = roundPrice(149);
      const svc3Amt = roundPrice(79);

      return normalizeCreatorRecord({
        username,
        email: String(o.email || '').trim(),
        name,
        role: o.role || 'Online Coach & Specialist',
        country: o.country || 'IN',
        countryName: o.countryName || 'India',
        city: o.city || '',
        location: o.location || o.countryName || 'India',
        currency: cur,
        phoneCode: o.phoneCode || '+91',
        phoneNumber: o.phoneNumber || '',
        waCode: o.phoneCode || '+91',
        waNumber: o.phoneNumber || '',
        whatsapp: o.phoneNumber ? `${o.phoneCode || '+91'} ${o.phoneNumber}` : '',
        headline: 'Helping clients get measurable results with a clear, structured process.',
        about: 'Explore my core service packages, watch quick walkthroughs, review real outcomes, and book directly on this page in under 60 seconds.',
        program: 'Signature 1:1 Program',
        priceType: 'fixed',
        priceAmount: String(svc1Amt),
        price: this.formatMoney(svc1Amt, cur),
        duration: '8 weeks',
        spots: '5 spots left',
        availabilityStatus: 'Open for 5 new clients',
        nextOpening: 'This week',
        responseTime: 'Replies within 2 hours',
        clientsHelped: '50+ clients',
        yearsExp: '5+ yrs',
        isStarterSeed: true,
        samplesCleared: false,
        botTone: 'warm',
        botHours: 'Mon-Sat, 9 AM - 7 PM',
        botGreeting: `Hi! I'm ${name.split(/\s+/)[0]}'s assistant. Ask me about packages, timelines, YouTube videos, or how to book.`,
        botIdeal: 'Clients ready for structured 1:1 support, practical templates, and consistent progress.',
        botIncluded: 'Weekly 1:1 strategy calls, custom roadmap, direct messaging support, progress templates',
        botSchedule: 'Flexible weekly calls with full notes and action items.',
        botPaymentInfo: 'Direct online checkout with instant confirmation and flexible start dates.',
        botPrereq: 'No prior experience required — tailored to your starting point.',
        botLanguages: 'English',
        extra: 'Click Buy now on any service or book a free discovery call below.',
        resultsList: [
          { outcome: 'Clear structure from week one — achieved target goals twice as fast without guesswork.', client: 'Coaching Client · Program 01', timeframe: '8 weeks' },
          { outcome: 'Step-by-step check-ins and honest feedback kept execution consistent every single week.', client: 'Advisory Client · Sprint', timeframe: '6 weeks' },
          { outcome: 'Fast, straightforward onboarding and clear deliverables made every milestone easy to hit.', client: 'Strategy Audit Client', timeframe: '30 days' },
        ],
        faqs: [
          { q: 'How does booking work?', a: 'Pick any service card and click Buy now, or request a free discovery call to clarify fit first.' },
          { q: 'Can I reschedule after booking?', a: 'Yes, start dates and call times can be adjusted with advance notice before kickoff.' },
        ],
        customQa: [
          { q: 'How do I buy a service or book a session?', a: 'Click Buy now on any service card to enter your details, goal note, and preferred start date right on this page.' },
          { q: 'What happens after checkout?', a: `${name.split(/\s+/)[0]} receives your order and contact info right away inside their dashboard and reaches out with onboarding steps.` },
          { q: 'Can I watch video walkthroughs before choosing?', a: 'Yes — watch the featured video above or open any video in Watch & learn to preview how we work together.' },
          { q: 'What if I am unsure which package fits best?', a: 'Choose the Free Discovery Call package or send an enquiry note at the bottom of the page.' },
        ],
        credentials: [
          { id: 'st_cred_1', label: 'Verified Specialist', detail: '1:1 Client Programs', isSample: true },
          { id: 'st_cred_2', label: 'Fast Response', detail: 'Replies under 2 hrs', isSample: true },
          { id: 'st_cred_3', label: 'Direct Checkout', detail: 'Instant booking & receipt', isSample: true },
          { id: 'st_cred_4', label: 'Structured Delivery', detail: '4-Step Clear Roadmap', isSample: true },
        ],
        processSteps: defaultProcessSteps(),
        guarantees: defaultGuarantees(),
        services: [
          {
            id: 'svc_primary',
            title: 'Signature 1:1 Program',
            category: 'Core Offer',
            imageUrl: makeSvg('#F5EAD8', '#E5D2B5', '#1C1917', '#C2410C', 'Signature 1:1 Program', 'Flagship package · Edit photo & price'),
            idealFor: 'Clients who want guided weekly support and a tailored roadmap',
            shortDesc: 'End-to-end 1:1 coaching with weekly strategy calls, custom milestones, and direct chat access.',
            deliverables: ['Weekly 1:1 strategy calls', 'Custom action roadmap', 'Direct WhatsApp/chat support', 'Progress templates'],
            priceType: 'fixed',
            priceAmount: svc1Amt,
            currency: cur,
            duration: '8 weeks',
            timeline: 'Starts within 48 hours',
            spotsLabel: '5 spots left',
            note: 'Reschedule before kickoff at no extra cost.',
            buyLabel: 'Buy now',
            featured: true,
            active: true,
            sortOrder: 0,
            isSample: true,
          },
          {
            id: 'svc_audit',
            title: 'Strategy Audit & Action Plan',
            category: 'Consulting',
            imageUrl: makeSvg('#231D18', '#15110E', '#FAF6EF', '#F59E0B', 'Strategy Audit', 'Focused 90-min deep-dive session'),
            idealFor: 'Visitors who want fast clarity and an actionable 30-day checklist',
            shortDesc: 'A focused 90-minute deep-dive reviewing your current setup with concrete next steps.',
            deliverables: ['90-min live review call', 'Recorded session video', 'Written 30-day checklist'],
            priceType: 'fixed',
            priceAmount: svc2Amt,
            currency: cur,
            duration: '90 min session',
            timeline: 'This week · Recording included',
            spotsLabel: 'Open this week',
            note: 'Includes 7-day follow-up Q&A after the call.',
            buyLabel: 'Buy now',
            featured: false,
            active: true,
            sortOrder: 1,
            isSample: true,
          },
          {
            id: 'svc_sprint',
            title: 'Focused Group Workshop',
            category: 'Workshop',
            imageUrl: makeSvg('#EFE4D2', '#DFCEB4', '#1C1917', '#B45309', 'Live Workshop', 'Interactive session + templates'),
            idealFor: 'Learners and teams wanting live training, templates, and replay access',
            shortDesc: 'Hands-on implementation workshop with worksheets and instant digital access.',
            deliverables: ['2-hour live workshop', 'Full session replay', 'Downloadable templates'],
            priceType: 'fixed',
            priceAmount: svc3Amt,
            currency: cur,
            duration: '2 hours live',
            timeline: 'Next session this weekend',
            spotsLabel: '10 seats left',
            note: 'Replay and worksheets unlocked immediately after checkout.',
            buyLabel: 'Grab a seat',
            featured: false,
            active: true,
            sortOrder: 2,
            isSample: true,
          },
          {
            id: 'svc_discovery',
            title: 'Free Discovery Call',
            category: 'Intro call',
            imageUrl: makeSvg('#E2E9E0', '#C7D5C4', '#1C241B', '#3F6212', 'Discovery Call', '20-min clarity conversation'),
            idealFor: 'Anyone exploring the right package before placing an order',
            shortDesc: 'A quick 20-minute intro call to discuss your goals and recommend the best fit.',
            deliverables: ['20-min video call', 'Goal alignment check', 'Clear next steps'],
            priceType: 'free',
            priceAmount: 0,
            currency: cur,
            duration: '20 min call',
            timeline: 'Same-week scheduling',
            spotsLabel: 'Open',
            note: 'No obligation — come with your top questions.',
            buyLabel: 'Book free call',
            featured: false,
            active: true,
            sortOrder: 3,
            isSample: true,
          },
        ],
        videos: [
          {
            id: 'vid_hero_intro',
            videoId: 'starter_v1',
            thumbUrl: makeSvg('#231D18', '#15110E', '#FAF6EF', '#F59E0B', 'Featured Video 01', 'Click Edit to paste your YouTube link'),
            title: 'How We Work Together (Intro Walkthrough)',
            description: 'Click Edit to paste your YouTube watch, Shorts, or share link and pin it right inside your hero.',
            category: 'Introduction',
            duration: '3:20',
            linkedServiceId: 'svc_primary',
            featured: true,
            active: true,
            sortOrder: 0,
            isSample: true,
          },
          {
            id: 'vid_gallery_2',
            videoId: 'starter_v2',
            thumbUrl: makeSvg('#F5EAD8', '#E5D2B5', '#1C1917', '#C2410C', 'Video Showcase 02', 'Case Walkthrough & Deliverables'),
            title: 'What Happens Inside Your First 30 Days',
            description: 'Replace this starter slot with your own YouTube case study, client FAQ, or studio walkthrough.',
            category: 'Walkthrough',
            duration: '4:45',
            linkedServiceId: 'svc_audit',
            featured: false,
            active: true,
            sortOrder: 1,
            isSample: true,
          },
          {
            id: 'vid_gallery_3',
            videoId: 'starter_v3',
            thumbUrl: makeSvg('#E2E9E0', '#C7D5C4', '#1C241B', '#3F6212', 'Video Showcase 03', 'Client Questions & Next Steps'),
            title: 'Inside Our Onboarding & Weekly Support',
            description: 'Show visitors your communication style, templates, and what happens right after booking.',
            category: 'Overview',
            duration: '3:50',
            linkedServiceId: 'svc_discovery',
            featured: false,
            active: true,
            sortOrder: 2,
            isSample: true,
          },
        ],
        portfolioItems: [
          {
            id: 'work_sample_1',
            title: 'Client Case Study 01 · Measurable Growth',
            category: 'Transformation',
            client: 'Featured Client',
            year: String(new Date().getFullYear()),
            imageUrl: makeSvg('#231D18', '#15110E', '#FAF6EF', '#F59E0B', 'Case Study 01', 'Upload project cover or edit details'),
            metrics: '+180% Outcome Metric',
            coverTone: 'ink',
            summary: 'Replace this sample project with your own client story, transformation photo, or project deliverable.',
            challenge: 'Unclear roadmap and inconsistent weekly execution holding back steady progress.',
            outcome: 'Built a focused system with weekly milestones and achieved measurable results in 8 weeks.',
            isSample: true,
          },
          {
            id: 'work_sample_2',
            title: 'Client Case Study 02 · End-to-End Sprint',
            category: 'Consulting',
            client: 'Growth Team',
            year: String(new Date().getFullYear()),
            imageUrl: makeSvg('#F8E3C6', '#ECC490', '#2A1C07', '#9A3412', 'Case Study 02', 'Click Edit to customize project'),
            metrics: '6 Weeks · Completed',
            coverTone: 'sand',
            summary: 'Every project card opens a structured breakdown modal where visitors can book a similar service.',
            challenge: 'Tight timeline needing structured prioritization and direct 1:1 execution.',
            outcome: 'Delivered complete scope on schedule with lasting workflow improvements.',
            isSample: true,
          },
          {
            id: 'work_sample_3',
            title: 'Client Case Study 03 · Portfolio Showcase',
            category: 'Execution',
            client: 'Independent Brand',
            year: String(new Date().getFullYear()),
            imageUrl: makeSvg('#E2E9E0', '#C7D5C4', '#1C241B', '#3F6212', 'Case Study 03', 'Filterable by category'),
            metrics: '4.2× Client ROI',
            coverTone: 'amber',
            summary: 'Highlight high-impact outcomes, upload photography, or link external project demos cleanly.',
            challenge: 'Fragmented customer journey losing interested visitors before checkout.',
            outcome: 'Unified services, proof, and direct booking into a single high-converting page.',
            isSample: true,
          },
        ],
      }, username);
    },

    // Non-destructively upgrade any existing or legacy account to full Live Demo parity while keeping user edits.
    async upgradeToLiveDemoParity(username, fallbackOpts) {
      const key = slugify(username);
      if (!key) return null;
      const existing = await this.getCreator(key);
      if (existing && existing.samplesCleared) return existing;

      const opts = Object.assign({}, fallbackOpts || {}, {
        username: key,
        name: (existing && existing.name) || (fallbackOpts && fallbackOpts.name) || 'Your Studio',
        email: (existing && existing.email) || (fallbackOpts && fallbackOpts.email) || '',
        currency: (existing && existing.currency) || (fallbackOpts && fallbackOpts.currency) || 'USD',
        country: (existing && existing.country) || (fallbackOpts && fallbackOpts.country) || '',
        countryName: (existing && existing.countryName) || (fallbackOpts && fallbackOpts.countryName) || '',
        phoneCode: (existing && existing.phoneCode) || (fallbackOpts && fallbackOpts.phoneCode) || '',
        phoneNumber: (existing && existing.phoneNumber) || (fallbackOpts && fallbackOpts.phoneNumber) || '',
        role: (existing && existing.role) || (fallbackOpts && fallbackOpts.role) || '',
      });
      const starter = this.buildStarterCreatorRecord(opts);
      if (!existing) {
        await this.saveCreator(key, starter);
        return starter;
      }

      let changed = false;
      const patch = {};

      // Merge services if fewer than 2 services exist (preserve user's custom offer first)
      const curSvcs = Array.isArray(existing.services) ? existing.services.slice() : [];
      if (curSvcs.length < 2) {
        const curTitles = new Set(curSvcs.map((s) => String(s.title || '').toLowerCase()));
        const additions = (starter.services || []).filter(
          (s, i) => !(curSvcs.length === 1 && i === 0) && !curTitles.has(String(s.title || '').toLowerCase())
        );
        if (additions.length) {
          patch.services = curSvcs
            .concat(additions)
            .map((s, idx) => Object.assign({}, s, { sortOrder: idx }));
          patch.isStarterSeed = true;
          changed = true;
        }
      }

      if (!Array.isArray(existing.videos) || existing.videos.length === 0) {
        patch.videos = starter.videos;
        patch.isStarterSeed = true;
        changed = true;
      }
      if (!Array.isArray(existing.portfolioItems) || existing.portfolioItems.length === 0) {
        patch.portfolioItems = starter.portfolioItems;
        patch.isStarterSeed = true;
        changed = true;
      }
      if (!Array.isArray(existing.credentials) || existing.credentials.length === 0) {
        patch.credentials = starter.credentials;
        changed = true;
      }
      if (!existing.noResults && (!Array.isArray(existing.resultsList) || existing.resultsList.length === 0) && !existing.results) {
        patch.resultsList = starter.resultsList;
        changed = true;
      }
      if (!Array.isArray(existing.customQa) || existing.customQa.length === 0) {
        patch.customQa = starter.customQa;
        changed = true;
      }
      if (!existing.headline) { patch.headline = starter.headline; changed = true; }
      if (!existing.about) { patch.about = starter.about; changed = true; }
      if (!existing.availabilityStatus) { patch.availabilityStatus = starter.availabilityStatus; changed = true; }
      if (!existing.responseTime) { patch.responseTime = starter.responseTime; changed = true; }
      if (!existing.nextOpening) { patch.nextOpening = starter.nextOpening; changed = true; }

      if (!changed) return existing;
      return await this.saveCreator(key, patch);
    },

    // Swap in Firebase / Supabase / REST driver later with zero UI changes.
    useDriver(customDriver) {
      if (!customDriver || typeof customDriver.getCreator !== 'function') {
        throw new Error('Custom driver must implement EnpageStore repository methods.');
      }
      activeDriver = customDriver;
      return activeDriver;
    },
    getDriverName() {
      return activeDriver.name || 'custom_driver';
    },

    getAllCreators: () => activeDriver.getAllCreators(),
    getCreator: (u) => activeDriver.getCreator(u),
    saveCreator: (u, r) => activeDriver.saveCreator(u, r),
    migrateCreatorSlug: (o, n) => activeDriver.migrateCreatorSlug ? activeDriver.migrateCreatorSlug(o, n) : Promise.resolve(false),
    listOrders: (u) => activeDriver.listOrders(u),
    createOrder: (u, o) => activeDriver.createOrder(u, o),
    updateOrderStatus: (u, id, st) => activeDriver.updateOrderStatus(u, id, st),
    deleteOrder: (u, id) => activeDriver.deleteOrder(u, id),
    listLeads: (u) => activeDriver.listLeads(u),
    createLead: (u, l) => activeDriver.createLead(u, l),
    updateLeadStatus: (u, id, st) => activeDriver.updateLeadStatus(u, id, st),
    getAnalytics: (u) => activeDriver.getAnalytics(u),
    recordPageView: (u, meta) => activeDriver.recordPageView(u, meta),
    recordServiceInterest: (u, sid) => activeDriver.recordServiceInterest(u, sid),
    exportCreatorBundle: (u) => activeDriver.exportCreatorBundle(u),
    importCreatorBundle: (b) => activeDriver.importCreatorBundle(b),

    // Shared formatting helpers
    formatMoney(amount, currencyCode) {
      const code = String(currencyCode || 'USD').toUpperCase();
      const num = parseNumericAmount(amount);
      const SYM = {
        USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$',
        AED: 'د.إ ', SGD: 'S$', JPY: '¥', BRL: 'R$', ZAR: 'R ', NZD: 'NZ$',
        CHF: 'CHF ', KRW: '₩', MXN: 'MX$', PHP: '₱', MYR: 'RM ', IDR: 'Rp ',
        THB: '฿', SAR: 'SAR ', QAR: 'QAR ', NGN: '₦', KES: 'KSh ', PKR: 'Rs ',
        BDT: '৳', LKR: 'Rs ', NPR: 'Rs ', TRY: '₺', SEK: 'kr ', NOK: 'kr ',
        DKK: 'kr ', PLN: 'zł ', CZK: 'Kč ', HUF: 'Ft ', ILS: '₪', EGP: 'E£',
        VND: '₫', HKD: 'HK$', TWD: 'NT$', CLP: 'CL$', COP: 'CO$', ARS: 'AR$',
      };
      const sym = SYM[code] || `${code} `;
      const decimals = ['JPY', 'KRW', 'VND', 'IDR'].includes(code) ? 0 : (num % 1 === 0 ? 0 : 2);
      return sym + num.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    },

    formatServicePrice(svc) {
      if (!svc) return '';
      if (svc.priceType === 'free') return 'Free';
      if (svc.priceType === 'custom') return 'Custom quote';
      return this.formatMoney(svc.priceAmount, svc.currency);
    },

    exportCsv(filename, headers, rows) {
      const csvEsc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      const lines = [headers.map(csvEsc).join(',')].concat(
        rows.map((r) => r.map(csvEsc).join(','))
      );
      const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  };

  global.EnpageStore = EnpageStore;
})(window);

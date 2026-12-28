/* ==========================================================================
   Enpage Portfolio, Multi-Service Storefront, Checkout & Live Dashboard (v50)
   Depends on: assets/store.js (EnpageStore) & assets/platform.js
   ========================================================================== */
(function () {
  'use strict';

  const S = window.EnpageStore;
  if (!S) return;

  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  const SITE_ROOT = (() => {
    const cs = document.currentScript && document.currentScript.src;
    if (cs) return cs.replace(/assets\/portfolio\.js.*$/i, '');
    const css = document.querySelector('link[href*="assets/styles.css"]');
    if (css && css.href) return css.href.replace(/assets\/styles\.css.*$/i, '');
    const m = location.pathname.match(/^\/enpage(\/|$)/);
    return location.origin + (m ? '/enpage/' : '/');
  })();
  const siteUrl = (p) => SITE_ROOT + String(p || '').replace(/^\/+/, '');

  const DIAL_OPTIONS = [
    '+91', '+1', '+44', '+971', '+61', '+65', '+49', '+33', '+31', '+34',
    '+39', '+81', '+82', '+55', '+27', '+64', '+41', '+52', '+63', '+60',
    '+62', '+66', '+966', '+974', '+234', '+254', '+92', '+880', '+94', '+977',
  ];

  const SERVICE_PRESETS = {
    coaching: {
      title: '1:1 Coaching Program',
      category: 'Coaching',
      duration: '12 weeks',
      priceType: 'fixed',
      priceAmount: 499,
      spotsLabel: '5 spots left',
      shortDesc: 'Personalized weekly coaching, clear action plan, and direct chat support tailored to your goals.',
      deliverables: ['Weekly 1:1 strategy calls', 'Custom roadmap & check-ins', 'Direct WhatsApp/chat support', 'Progress tracking templates'],
      buyLabel: 'Buy now',
    },
    audit: {
      title: 'Strategy Audit & Roadmap',
      category: 'Consulting',
      duration: '90 min session',
      priceType: 'fixed',
      priceAmount: 149,
      spotsLabel: 'Open this week',
      shortDesc: 'A focused deep-dive review with actionable fixes you can execute immediately.',
      deliverables: ['90-minute live review call', 'Recorded session summary', 'Written 30-day action plan', '7-day follow-up Q&A'],
      buyLabel: 'Book & pay',
    },
    retainer: {
      title: 'Monthly Growth Retainer',
      category: 'Done-for-you',
      duration: 'Monthly',
      priceType: 'fixed',
      priceAmount: 1200,
      spotsLabel: '2 client slots left',
      shortDesc: 'Ongoing hands-on execution, weekly reporting, and priority turnaround every month.',
      deliverables: ['Dedicated weekly sprints', 'Async Slack/WhatsApp access', 'Monthly performance report', 'Flexible renewal'],
      buyLabel: 'Reserve slot',
    },
    workshop: {
      title: 'Live Group Workshop',
      category: 'Workshop',
      duration: '1-day live',
      priceType: 'fixed',
      priceAmount: 49,
      spotsLabel: '12 seats left',
      shortDesc: 'Interactive live training with templates, real examples, and live Q&A.',
      deliverables: ['Live 2-hour session', 'Full replay access', 'Downloadable workbook', 'Live Q&A segment'],
      buyLabel: 'Grab a seat',
    },
    discovery: {
      title: 'Free Discovery Call',
      category: 'Intro call',
      duration: '20 min call',
      priceType: 'free',
      priceAmount: 0,
      spotsLabel: 'Limited weekly slots',
      shortDesc: 'Quick clarity call to discuss your goals and match you to the right service.',
      deliverables: ['20-minute intro video call', 'Honest recommendation', 'No pressure next steps'],
      buyLabel: 'Book free call',
    },
  };

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 300);
    }, 2300);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(label || 'Copied');
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTimeShort(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function waUrl(phone, text) {
    const clean = String(phone || '').replace(/[^0-9]/g, '');
    if (!clean) return '';
    return `https://wa.me/${clean}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  }

  function safeHttpUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return 'https://' + s;
  }

  /* ---------------- Reusable Accessible Modal ---------------- */
  let activeModalClose = null;
  function openModal({ title, kicker, bodyHtml, size, onMount }) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'pf-modal-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', title || 'Dialog');
    wrap.innerHTML = `
      <div class="pf-modal ${size === 'lg' ? 'pf-modal-lg' : size === 'sm' ? 'pf-modal-sm' : ''}">
        <div class="pf-modal-head">
          <div>
            ${kicker ? `<div class="pf-modal-kicker">${esc(kicker)}</div>` : ''}
            <h3 class="serif">${esc(title || '')}</h3>
          </div>
          <button type="button" class="pf-modal-close" aria-label="Close">×</button>
        </div>
        <div class="pf-modal-body">${bodyHtml}</div>
      </div>`;
    document.body.appendChild(wrap);
    document.body.classList.add('pf-no-scroll');
    requestAnimationFrame(() => wrap.classList.add('is-open'));

    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) closeModal();
    });
    wrap.querySelector('.pf-modal-close').onclick = closeModal;

    activeModalClose = () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('pf-no-scroll');
      wrap.classList.remove('is-open');
      setTimeout(() => wrap.remove(), 180);
      activeModalClose = null;
    };

    if (typeof onMount === 'function') onMount(wrap, closeModal);
    return wrap;
  }

  function closeModal() {
    if (typeof activeModalClose === 'function') activeModalClose();
  }

  /* ---------------- Inline SVG Bar Chart ---------------- */
  function buildDailyChartSVG(dailyViews, numDays) {
    const days = [];
    const now = new Date();
    let maxVal = 1;
    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = S.todayKey(d);
      const count = Number((dailyViews && dailyViews[key]) || 0);
      if (count > maxVal) maxVal = count;
      days.push({
        key,
        count,
        label: numDays <= 7
          ? d.toLocaleDateString('en-US', { weekday: 'short' })
          : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      });
    }
    const W = 560;
    const H = 160;
    const padX = 16;
    const padTop = 18;
    const padBot = 28;
    const innerW = W - padX * 2;
    const innerH = H - padTop - padBot;
    const slotW = innerW / days.length;
    const barW = Math.max(8, Math.min(34, slotW * 0.56));
    const total = days.reduce((s, d) => s + d.count, 0);

    const bars = days
      .map((d, idx) => {
        const barH = d.count > 0 ? Math.max(8, (d.count / maxVal) * innerH) : 4;
        const x = padX + idx * slotW + (slotW - barW) / 2;
        const y = padTop + innerH - barH;
        const fill = d.count > 0 ? (idx === days.length - 1 ? '#C2410C' : '#1C1917') : '#E7DED2';
        const showLbl = numDays <= 7 || idx % 2 === 0 || idx === days.length - 1;
        return `
          <g>
            <title>${esc(d.label)}: ${d.count} view${d.count === 1 ? '' : 's'}</title>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" fill="${fill}" opacity="${d.count > 0 ? '0.92' : '0.7'}"/>
            ${d.count > 0 && numDays <= 7 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#554C43">${d.count}</text>` : ''}
            ${showLbl ? `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#78716C">${esc(d.label)}</text>` : ''}
          </g>`;
      })
      .join('');

    return `
      <div class="db-chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" class="db-chart-svg" role="img" aria-label="Page views over last ${numDays} days">
          <line x1="${padX}" y1="${padTop + innerH}" x2="${W - padX}" y2="${padTop + innerH}" stroke="#E7DED2" stroke-width="1"/>
          ${bars}
        </svg>
        <div class="db-chart-foot">
          <span>${numDays}-day total: <b class="tabular">${total}</b> view${total === 1 ? '' : 's'}</span>
          <span>Today: <b class="tabular">${days[days.length - 1].count}</b></span>
        </div>
      </div>`;
  }

  /* ---------------- Service-Aware Chatbot ---------------- */
  window.__enpagePortfolioReply = function (question, creator) {
    const q = String(question || '').toLowerCase();
    const p = creator || {};
    const services = Array.isArray(p.services) ? p.services.filter((s) => s.active !== false) : [];
    const first = String(p.name || 'the creator').split(' ')[0];

    // 1. Custom creator QA always wins first.
    if (Array.isArray(p.customQa)) {
      for (const item of p.customQa) {
        if (!item || !item.q || !item.a) continue;
        const words = item.q.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 3);
        const hits = words.filter((w) => q.includes(w)).length;
        if (words.length && hits >= Math.min(2, words.length)) return item.a;
      }
    }

    // 2. Match a specific service by title/category words.
    for (const s of services) {
      const titleLow = s.title.toLowerCase();
      const tokens = titleLow.split(/\s+/).filter((w) => w.length > 3);
      if (q.includes(titleLow) || (tokens.length && tokens.filter((t) => q.includes(t)).length >= Math.min(2, tokens.length))) {
        const price = S.formatServicePrice(s);
        const del = s.deliverables && s.deliverables.length ? ` Includes: ${s.deliverables.slice(0, 3).join(', ')}.` : '';
        const dur = s.duration ? ` Duration: ${s.duration}.` : '';
        return `${s.title} is ${price}.${dur}${del} Click "${s.buyLabel || 'Buy now'}" on the card to reserve it directly.`;
      }
    }

    // 3. List all services & prices.
    if (/service|offer|package|catalog|list|what do you do|sell|price|cost|rate|fee|how much/.test(q)) {
      if (services.length) {
        const summary = services
          .slice(0, 5)
          .map((s) => `${s.title} (${S.formatServicePrice(s)}${s.duration ? ', ' + s.duration : ''})`)
          .join(' · ');
        return `Here are ${first}'s current offers: ${summary}. Click "Buy now" on any service card to check out on this page, or ask me about a specific one!`;
      }
    }

    // 4. Recommend the right service.
    if (/recommend|best|which|fit|right for me|start|choose|compare/.test(q)) {
      if (services.length >= 2) {
        const intro = services.find((s) => s.priceType === 'free') || services.slice().sort((a, b) => a.priceAmount - b.priceAmount)[0];
        const flag = services.find((s) => s.featured) || services[0];
        if (intro && flag && intro.id !== flag.id) {
          return `If you're just getting started, begin with "${intro.title}" (${S.formatServicePrice(intro)}). If you want the full transformation, "${flag.title}" (${S.formatServicePrice(flag)}) is the most popular choice.`;
        }
      }
      if (services.length === 1) {
        return `"${services[0].title}" (${S.formatServicePrice(services[0])}) is the best place to start. You can reserve it right from the Services section.`;
      }
    }

    // 5. Credentials / experience / portfolio.
    if (/credential|award|experience|certif|work|sample|portfolio|case stud/.test(q)) {
      const parts = [];
      if (p.yearsExp) parts.push(`${p.yearsExp} of experience`);
      if (Array.isArray(p.credentials) && p.credentials.length) {
        parts.push(`Credentials: ${p.credentials.slice(0, 3).map((c) => c.label).join(', ')}`);
      }
      if (Array.isArray(p.portfolioItems) && p.portfolioItems.length) {
        parts.push(`${p.portfolioItems.length} featured case stud${p.portfolioItems.length === 1 ? 'y' : 'ies'} listed above`);
      }
      if (parts.length) return parts.join('. ') + '. Click any project card to read the full case study.';
    }

    // 6. Availability / response time / booking.
    if (/avail|open|slot|spot|book|buy|join|when|reply|response/.test(q)) {
      return `${p.availabilityStatus || 'Currently accepting new clients'} (next opening: ${p.nextOpening || 'soon'}). ${p.responseTime || 'Replies quickly'}. Click "Buy now" on any service or use the discovery call form at the bottom.`;
    }

    // 7. Fall back to existing platform reply logic if present.
    if (typeof window.smartCreatorReply === 'function') {
      return window.smartCreatorReply(question, p);
    }
    return `Great question — ${first} can help you personally. Scroll down to book a quick discovery call or click "Buy now" on any service.`;
  };

  /* ==========================================================================
     PART 1: PUBLIC CREATOR PORTFOLIO PAGE (creator.html / creator/index.html)
     ========================================================================== */
  async function initCreatorPortfolio() {
    const root = $('creatorRoot');
    if (!root) return;

    const params = new URLSearchParams(location.search);
    const u = S.slugify(params.get('u') || '');
    const deepServiceId = params.get('service') || '';
    const page = await S.getCreator(u);

    if (!page) {
      document.querySelector('footer')?.remove();
      const btn = $('chatBtn');
      if (btn) btn.style.display = 'none';
      root.innerHTML = `
        <section class="pf-empty-wrap">
          <div class="wrap">
            <div class="logo" style="font-size:30px;margin-bottom:14px">En<span style="color:#C2410C">page</span></div>
            <h1 class="serif">This portfolio isn’t live yet.</h1>
            <p class="lead" style="margin:14px auto 26px">Check the link you received, or head back to Enpage to create your own portfolio page.</p>
            <a class="btn btn-clay" href="${esc(siteUrl('signin/'))}">Create your Enpage</a>
          </div>
        </section>`;
      return;
    }

    // Record real live page view (session deduped, source & device tagged).
    await S.recordPageView(page.username, { serviceId: deepServiceId });

    window.__creator = page;
    document.title = `${page.name} — ${page.role || 'Portfolio'}`;
    if ($('chatHeadName')) {
      $('chatHeadName').textContent = `${page.name.split(' ')[0]}'s assistant`;
    }

    const activeServices = (page.services || [])
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const portfolioItems = Array.isArray(page.portfolioItems) ? page.portfolioItems : [];
    const credentials = Array.isArray(page.credentials) ? page.credentials : [];
    const guarantees = Array.isArray(page.guarantees) ? page.guarantees : S.defaultGuarantees();
    const resList = !page.noResults && Array.isArray(page.resultsList) ? page.resultsList.filter((r) => r && r.outcome) : [];
    const initials = page.name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'E';
    const loc = page.location || page.city || page.countryName || '';

    const socialLinks = [
      page.instagram && `<a href="${esc(safeHttpUrl(page.instagram))}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>`,
      page.youtube && `<a href="${esc(safeHttpUrl(page.youtube))}" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg></a>`,
      page.linkedin && `<a href="${esc(safeHttpUrl(page.linkedin))}" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5m0 2c0-1.5 4-2 4 1v2"/></svg></a>`,
      page.website && `<a href="${esc(safeHttpUrl(page.website))}" target="_blank" rel="noopener" aria-label="Website"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></a>`,
      page.whatsapp && `<a href="${esc(waUrl(page.whatsapp, `Hi ${page.name.split(' ')[0]}, I saw your portfolio on Enpage and would love to connect.`))}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z"/><path d="M9.5 9.2c.2-.5.6-.6 1-.3l.8.8c.2.2.2.6 0 .8l-.5.5c.6 1 1.4 1.8 2.4 2.4l.5-.5c.2-.2.6-.2.8 0l.8.8c.3.3.2.8-.2 1-.6.4-1.5.5-2.4.1-1.6-.7-3.4-2.5-4.1-4.1-.4-.9-.3-1.8.1-2.4z"/></svg></a>`,
    ].filter(Boolean).join('');

    // Build FAQ items from creator customQa + helpful core items
    const faqs = [];
    if (Array.isArray(page.customQa)) {
      page.customQa.forEach((item) => {
        if (item && item.q && item.a) faqs.push({ q: item.q, a: item.a });
      });
    }
    if (page.botPaymentInfo) faqs.push({ q: 'How do payments, installments, or refunds work?', a: page.botPaymentInfo });
    if (page.botSchedule) faqs.push({ q: 'What does the schedule and communication look like?', a: page.botSchedule });
    if (page.botPrereq) faqs.push({ q: 'Who is this best suited for and what do I need to start?', a: page.botPrereq });
    if (faqs.length === 0) {
      faqs.push(
        { q: 'How do I book or buy a service?', a: 'Select any service above and click Buy now to enter your details and confirm your spot. You will receive an order reference right away.' },
        { q: 'What happens after I place an order?', a: `${page.name.split(' ')[0]} receives your order details immediately and follows up (${page.responseTime || 'promptly'}) with kickoff steps and schedule.` },
        { q: 'Not sure which option is right for me?', a: 'Send a quick note using the discovery call form below or ask the assistant in the bottom corner.' }
      );
    }

    const svcCategories = ['All', ...new Set(activeServices.map((s) => s.category || 'Core'))];
    const workCategories = ['All', ...new Set(portfolioItems.map((it) => it.category || 'Case study'))];

    const ordersCount = (await S.listOrders(page.username)).length;
    const statsItems = [
      { value: String(activeServices.length || 0), label: 'Active services' },
      { value: String(portfolioItems.length || resList.length || 0), label: portfolioItems.length ? 'Case studies' : 'Client wins' },
      { value: page.clientsHelped || (ordersCount > 0 ? String(ordersCount) : page.yearsExp || '1:1'), label: page.clientsHelped ? 'Clients served' : ordersCount > 0 ? 'Orders completed' : page.yearsExp ? 'Experience' : 'Personal attention' },
      { value: page.nextOpening || 'This week', label: 'Next availability' },
    ];

    root.innerHTML = `
      <!-- 1. Editorial Hero Split -->
      <header class="pf-hero">
        <div class="wrap">
          <div class="pf-hero-grid">
            <div class="pf-hero-copy">
              <div class="pf-meta-line">
                <span>${esc(page.role || 'Creator')}</span>
                ${loc ? `<span aria-hidden="true">·</span><span>${esc(loc)}</span>` : ''}
                ${page.availabilityStatus ? `<span class="pf-meta-sep-avail" aria-hidden="true">·</span><span class="pf-avail-text">${esc(page.availabilityStatus)}</span>` : ''}
              </div>
              <h1>${esc(page.headline || page.name)}</h1>
              <p class="pf-lead">${esc(page.about || `Explore services, past work, and book directly with ${page.name}.`)}</p>
              <div class="pf-hero-actions">
                <a class="btn btn-clay" href="#services">Explore services</a>
                <a class="btn btn-ghost" href="${page.calendar ? esc(safeHttpUrl(page.calendar)) : '#book'}" ${page.calendar ? 'target="_blank" rel="noopener"' : ''}>Book a discovery call</a>
              </div>
              ${socialLinks ? `<div class="creator-links pf-socials">${socialLinks}</div>` : ''}
            </div>

            <aside class="pf-identity-card">
              <div class="pf-id-top">
                <div class="pf-avatar">${esc(initials)}</div>
                <div>
                  <h2 class="serif">${esc(page.name)}</h2>
                  <p>${esc(page.role || 'Independent specialist')}${loc ? ' · ' + esc(loc) : ''}</p>
                </div>
              </div>
              <dl class="pf-id-facts">
                <div><dt>Availability</dt><dd>${esc(page.availabilityStatus || 'Open for clients')}</dd></div>
                <div><dt>Next opening</dt><dd>${esc(page.nextOpening || 'This week')}</dd></div>
                <div><dt>Response time</dt><dd>${esc(page.responseTime || 'Within 2 hours')}</dd></div>
                ${page.botLanguages ? `<div><dt>Languages</dt><dd>${esc(page.botLanguages)}</dd></div>` : ''}
              </dl>
              <div class="pf-id-cta">
                ${page.whatsapp
                  ? `<a class="pf-text-link" href="${esc(waUrl(page.whatsapp, `Hi ${page.name.split(' ')[0]}, I'd like to enquire about working together.`))}" target="_blank" rel="noopener">Message on WhatsApp →</a>`
                  : `<a class="pf-text-link" href="#book">Start a conversation →</a>`}
              </div>
            </aside>
          </div>

          <!-- Full-width 4-metric proof strip -->
          <div class="pf-stats-strip">
            ${statsItems.map((st) => `
              <div class="pf-stat-cell">
                <b class="serif tabular">${esc(st.value)}</b>
                <span>${esc(st.label)}</span>
              </div>`).join('')}
          </div>
        </div>
      </header>

      <!-- 2. Credentials, Awards & Featured-In Strip -->
      ${credentials.length ? `
      <section class="pf-cred-band" aria-label="Credentials and recognition">
        <div class="wrap">
          <div class="pf-cred-row">
            <span class="pf-cred-title">Credentials &amp; recognition</span>
            <div class="pf-cred-list">
              ${credentials.map((c) => `
                <div class="pf-cred-item">
                  <b>${esc(c.label)}</b>
                  ${c.detail ? `<span>${esc(c.detail)}</span>` : ''}
                </div>`).join('')}
            </div>
          </div>
        </div>
      </section>` : ''}

      <!-- 3. Multi-Service Storefront -->
      <section id="services" class="pf-section">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Services</div>
              <h2>Ways we can <em>work together.</em></h2>
              <p class="pf-sec-sub">Pick the package that fits your goal. Transparent pricing, clear deliverables, and instant checkout right on this page.</p>
            </div>
            ${svcCategories.length > 2 ? `
              <div class="pf-filter-bar" id="svcFilterBar" role="tablist" aria-label="Filter services">
                ${svcCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-svc-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
              </div>` : ''}
          </div>

          <div class="pf-services-grid" id="pfServicesGrid"></div>
        </div>
      </section>

      <!-- 4. Portfolio Work Samples & Case Studies Bento Grid -->
      ${portfolioItems.length ? `
      <section id="work" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Selected work</div>
              <h2>Portfolio &amp; <em>case studies.</em></h2>
              <p class="pf-sec-sub">Click any project to inspect the brief, approach, and measurable outcome.</p>
            </div>
            ${workCategories.length > 2 ? `
              <div class="pf-filter-bar" id="workFilterBar" role="tablist" aria-label="Filter work">
                ${workCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-work-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
              </div>` : ''}
          </div>
          <div class="pf-work-grid" id="pfWorkGrid"></div>
        </div>
      </section>` : ''}

      <!-- 5. Dark Editorial Client Results & Testimonials -->
      ${(resList.length || page.results) ? `
      <section id="results" class="pf-section dark">
        <div class="wrap">
          <div class="kicker">Client results</div>
          <h2>Outcomes that <em>speak clearly.</em></h2>
          ${resList.length
            ? `<div class="pf-testimonials-grid">
                ${resList.map((r) => `
                  <figure class="pf-quote-card">
                    <blockquote>“${esc(r.outcome)}”</blockquote>
                    <figcaption>${esc([r.client || 'Verified client', r.timeframe].filter(Boolean).join(' · '))}</figcaption>
                  </figure>`).join('')}
              </div>`
            : `<p class="big-quote" style="text-align:left;margin:18px 0 0">${esc(page.results)}</p>`}
        </div>
      </section>` : ''}

      <!-- 6. FAQs & Trust Guarantees -->
      <section id="faq" class="pf-section">
        <div class="wrap">
          <div class="pf-faq-layout">
            <div>
              <div class="kicker">Questions &amp; clarity</div>
              <h2>Before you <em>get started.</em></h2>
              <div class="pf-faq-list">
                ${faqs.map((f, i) => `
                  <details class="pf-faq-item" ${i === 0 ? 'open' : ''}>
                    <summary>${esc(f.q)}</summary>
                    <p>${esc(f.a)}</p>
                  </details>`).join('')}
              </div>
            </div>
            <aside class="pf-guarantees">
              <div class="kicker">Our commitment</div>
              <h3 class="serif">Transparent from day one.</h3>
              <div class="pf-guarantee-list">
                ${guarantees.map((g, i) => `
                  <div class="pf-guarantee-item">
                    <span class="pf-g-num tabular">0${i + 1}</span>
                    <div>
                      <b>${esc(g.title)}</b>
                      <p>${esc(g.detail)}</p>
                    </div>
                  </div>`).join('')}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <!-- 7. Quick Discovery Call & Enquiry -->
      <section id="book" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-book-grid">
            <div>
              <div class="kicker">Discovery call</div>
              <h2>Prefer to talk <em>first?</em></h2>
              <p class="pf-sec-sub">Share a quick note about your goals and ${esc(page.name.split(' ')[0])} will reach out with the best fit and available times.</p>
              <div class="pf-book-facts">
                <div><b>Response:</b> ${esc(page.responseTime || 'Within 2 hours')}</div>
                <div><b>Next opening:</b> ${esc(page.nextOpening || 'This week')}</div>
                ${page.calendar ? `<div><a class="pf-text-link" href="${esc(safeHttpUrl(page.calendar))}" target="_blank" rel="noopener">Open external booking calendar →</a></div>` : ''}
              </div>
            </div>
            <form id="pfLeadForm" class="pf-lead-form">
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="pfLname">Full name</label>
                  <input id="pfLname" required placeholder="Your name">
                </div>
                <div class="pf-field">
                  <label for="pfLphone">Phone / WhatsApp</label>
                  <input id="pfLphone" required placeholder="${esc((page.phoneCode || '+1') + ' 98765 43210')}">
                </div>
              </div>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="pfLemail">Email address</label>
                  <input id="pfLemail" type="email" required placeholder="you@email.com">
                </div>
                <div class="pf-field">
                  <label for="pfLservice">Service of interest</label>
                  <select id="pfLservice">
                    <option value="">General enquiry</option>
                    ${activeServices.map((s) => `<option value="${esc(s.title)}">${esc(s.title)} — ${esc(S.formatServicePrice(s))}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="pf-field">
                <label for="pfLmsg">Tell me about your goal</label>
                <textarea id="pfLmsg" rows="3" placeholder="What outcome are you aiming for and when would you like to start?"></textarea>
              </div>
              <button type="submit" class="btn btn-clay pf-submit-btn">Send enquiry</button>
              <div id="pfLeadStatus" class="pf-form-status" role="status"></div>
            </form>
          </div>
        </div>
      </section>
    `;

    // Render services grid with category filtering
    const renderServices = (filterCat) => {
      const grid = $('pfServicesGrid');
      if (!grid) return;
      const list = filterCat && filterCat !== 'All'
        ? activeServices.filter((s) => (s.category || 'Core') === filterCat)
        : activeServices;

      if (!list.length) {
        grid.innerHTML = `<div class="pf-empty-card"><p>No services published yet. Check back soon or send an enquiry below.</p></div>`;
        return;
      }
      grid.classList.toggle('is-two-col', list.length === 2 || list.length === 4);

      grid.innerHTML = list.map((s, idx) => {
        const price = S.formatServicePrice(s);
        const num = String(idx + 1).padStart(2, '0');
        const metaParts = [s.category, s.duration, s.spotsLabel].filter(Boolean);
        return `
          <article class="pf-svc-card ${s.featured ? 'is-featured' : ''}">
            <div class="pf-svc-top">
              <span class="pf-svc-index tabular">${num}.</span>
              <div class="pf-svc-meta">${metaParts.map(esc).join(' · ')}</div>
            </div>
            <h3>${esc(s.title)}</h3>
            ${s.shortDesc ? `<p class="pf-svc-desc">${esc(s.shortDesc)}</p>` : ''}
            ${s.deliverables && s.deliverables.length ? `
              <ul class="pf-svc-list">
                ${s.deliverables.slice(0, 5).map((d) => `<li>${esc(d)}</li>`).join('')}
              </ul>` : ''}
            <div class="pf-svc-foot">
              <div class="pf-svc-price">
                <b class="serif tabular">${esc(price)}</b>
                ${s.priceType === 'fixed' && s.duration ? `<span>/ ${esc(s.duration)}</span>` : ''}
              </div>
              <div class="pf-svc-btns">
                <button type="button" class="btn btn-clay pf-buy-btn" data-buy-id="${esc(s.id)}">${esc(s.buyLabel || (s.priceType === 'free' ? 'Book free call' : s.priceType === 'custom' ? 'Request quote' : 'Buy now'))}</button>
                <button type="button" class="pf-ask-btn" data-ask-title="${esc(s.title)}">Ask about this</button>
              </div>
            </div>
          </article>`;
      }).join('');

      grid.querySelectorAll('[data-buy-id]').forEach((btn) => {
        btn.onclick = () => {
          const svc = activeServices.find((x) => x.id === btn.dataset.buyId);
          if (svc) {
            S.recordServiceInterest(page.username, svc.id);
            openCheckoutModal(svc);
          }
        };
      });
      grid.querySelectorAll('[data-ask-title]').forEach((btn) => {
        btn.onclick = () => {
          const chat = $('chat');
          if (chat && !chat.classList.contains('open') && typeof window.toggleChat === 'function') {
            window.toggleChat();
          }
          if (typeof window.ask === 'function') {
            window.ask(`Tell me about ${btn.dataset.askTitle} and what is included.`);
          }
        };
      });
    };

    // Render case studies bento grid
    const renderWork = (filterCat) => {
      const grid = $('pfWorkGrid');
      if (!grid) return;
      const list = filterCat && filterCat !== 'All'
        ? portfolioItems.filter((it) => (it.category || 'Case study') === filterCat)
        : portfolioItems;
      grid.innerHTML = list.map((it, idx) => `
        <article class="pf-work-card pf-tone-${esc(it.coverTone || 'sand')} ${idx === 0 && list.length >= 4 ? 'is-wide' : ''}" data-work-id="${esc(it.id)}" tabindex="0" role="button" aria-label="View case study: ${esc(it.title)}">
          <div class="pf-work-cover">
            <div class="pf-work-cover-meta">${esc([it.category, it.year].filter(Boolean).join(' · '))}</div>
            ${it.metrics ? `<div class="pf-work-metric serif tabular">${esc(it.metrics)}</div>` : `<div class="pf-work-monogram serif">${esc((it.title || 'W').slice(0, 1))}</div>`}
          </div>
          <div class="pf-work-body">
            <h3>${esc(it.title)}</h3>
            <p>${esc(it.summary || it.outcome || '')}</p>
            <div class="pf-work-foot">
              <span>${esc(it.client || 'Selected project')}</span>
              <span class="pf-work-arrow">View details →</span>
            </div>
          </div>
        </article>`).join('');

      grid.querySelectorAll('[data-work-id]').forEach((card) => {
        const openIt = () => {
          const item = portfolioItems.find((x) => x.id === card.dataset.workId);
          if (item) openCaseStudyModal(item);
        };
        card.onclick = openIt;
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openIt();
          }
        };
      });
    };

    const openCaseStudyModal = (item) => {
      openModal({
        kicker: [item.category, item.client, item.year].filter(Boolean).join(' · '),
        title: item.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-cs-banner pf-tone-${esc(item.coverTone || 'sand')}">
            ${item.metrics ? `<div class="pf-cs-metric serif tabular">${esc(item.metrics)}</div>` : ''}
            <p>${esc(item.summary || '')}</p>
          </div>
          <div class="pf-cs-grid">
            ${item.challenge ? `<div><h4>The challenge</h4><p>${esc(item.challenge)}</p></div>` : ''}
            ${item.outcome ? `<div><h4>The outcome</h4><p>${esc(item.outcome)}</p></div>` : ''}
          </div>
          <div class="pf-cs-actions">
            ${activeServices[0] ? `<button type="button" class="btn btn-clay" id="csBookBtn">Book a similar project</button>` : `<a class="btn btn-clay" href="#book" id="csJumpBook">Discuss a similar project</a>`}
            ${item.externalUrl ? `<a class="btn btn-ghost" href="${esc(safeHttpUrl(item.externalUrl))}" target="_blank" rel="noopener">View live project →</a>` : ''}
          </div>`,
        onMount(wrap, close) {
          const b = wrap.querySelector('#csBookBtn');
          if (b && activeServices[0]) {
            b.onclick = () => {
              close();
              openCheckoutModal(activeServices[0], `Interested in a project similar to: ${item.title}`);
            };
          }
          const j = wrap.querySelector('#csJumpBook');
          if (j) j.onclick = close;
        },
      });
    };

    // On-Page Buy Now Checkout Modal
    const openCheckoutModal = (svc, presetNote) => {
      const priceLabel = S.formatServicePrice(svc);
      const isFixed = svc.priceType === 'fixed';
      const defaultDial = page.phoneCode || '+91';
      const dialList = [...new Set([defaultDial, ...DIAL_OPTIONS])];

      openModal({
        kicker: isFixed ? 'Secure order summary' : svc.priceType === 'free' ? 'Free booking' : 'Custom quote request',
        title: svc.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-co-layout">
            <form id="pfCheckoutForm" class="pf-co-form" novalidate>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="coName">Full name *</label>
                  <input id="coName" required placeholder="Your full name" autocomplete="name">
                </div>
                <div class="pf-field">
                  <label for="coEmail">Email address *</label>
                  <input id="coEmail" type="email" required placeholder="you@email.com" autocomplete="email">
                </div>
              </div>
              <div class="pf-field">
                <label for="coPhone">Mobile / WhatsApp *</label>
                <div class="pf-phone-row">
                  <select id="coDial" aria-label="Country code">
                    ${dialList.map((d) => `<option value="${esc(d)}" ${d === defaultDial ? 'selected' : ''}>${esc(d)}</option>`).join('')}
                  </select>
                  <input id="coPhone" type="tel" required placeholder="98765 43210" autocomplete="tel-national">
                </div>
              </div>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="coStart">Preferred start date</label>
                  <input id="coStart" type="date">
                </div>
                <div class="pf-field">
                  <label for="coGoal">Your goal / brief</label>
                  <input id="coGoal" placeholder="Your main goal..." value="${esc(presetNote || '')}">
                </div>
              </div>

              ${isFixed ? `
                <div class="pf-co-pay-block">
                  <label class="pf-pay-label">Payment method</label>
                  <div class="pf-pay-tabs" id="coPayTabs">
                    <button type="button" data-pm="card" class="on">Card</button>
                    <button type="button" data-pm="upi">UPI</button>
                    <button type="button" data-pm="bank">Bank transfer</button>
                  </div>
                  <div id="coPayFields" class="pf-pay-fields">
                    <div data-pm-panel="card">
                      <input id="coCardName" placeholder="Name on card" value="">
                      <div class="pf-form-grid2" style="margin-top:8px">
                        <input id="coCardNum" inputmode="numeric" placeholder="4242 4242 4242 4242" maxlength="19">
                        <div class="pf-form-grid2" style="gap:8px">
                          <input id="coCardExp" placeholder="MM / YY" maxlength="7">
                          <input id="coCardCvc" placeholder="CVC" maxlength="4">
                        </div>
                      </div>
                    </div>
                    <div data-pm-panel="upi" hidden>
                      <input id="coUpiId" placeholder="yourname@okhdfcbank">
                    </div>
                    <div data-pm-panel="bank" hidden>
                      <p class="pf-muted-sm">Bank transfer instructions and invoice will be sent directly to your email after confirmation.</p>
                    </div>
                  </div>
                  <p class="pf-co-notice">Preview checkout — card numbers are never stored. Your order details are recorded immediately in ${esc(page.name.split(' ')[0])}’s dashboard ready for live payment integration.</p>
                </div>` : ''}

              <div id="coErr" class="pf-co-err" role="alert"></div>
              <button type="submit" class="btn btn-clay pf-submit-btn" id="coSubmitBtn">
                ${isFixed ? `Confirm & pay ${esc(priceLabel)}` : svc.priceType === 'free' ? 'Confirm free booking' : 'Send quote request'}
              </button>
            </form>

            <aside class="pf-co-summary">
              <div class="pf-co-sum-kicker">Order summary</div>
              <h4 class="serif">${esc(svc.title)}</h4>
              ${svc.category || svc.duration ? `<p class="pf-co-sum-meta">${esc([svc.category, svc.duration].filter(Boolean).join(' · '))}</p>` : ''}
              ${svc.deliverables && svc.deliverables.length ? `<ul class="pf-svc-list pf-co-list">${svc.deliverables.slice(0, 5).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
              <div class="pf-co-total">
                <span>Total due</span>
                <b class="serif tabular">${esc(priceLabel)}</b>
              </div>
              <p class="pf-co-seller">Sold directly by <b>${esc(page.name)}</b></p>
            </aside>
          </div>`,
        onMount(wrap, close) {
          let pm = isFixed ? 'card' : (svc.priceType === 'free' ? 'free' : 'quote');
          const tabs = wrap.querySelectorAll('#coPayTabs button');
          const panels = wrap.querySelectorAll('[data-pm-panel]');
          tabs.forEach((btn) => {
            btn.onclick = () => {
              pm = btn.dataset.pm;
              tabs.forEach((b) => b.classList.toggle('on', b === btn));
              panels.forEach((pn) => { pn.hidden = pn.dataset.pmPanel !== pm; });
            };
          });

          const form = wrap.querySelector('#pfCheckoutForm');
          const errEl = wrap.querySelector('#coErr');
          form.onsubmit = async (e) => {
            e.preventDefault();
            errEl.textContent = '';
            const buyerName = wrap.querySelector('#coName').value.trim();
            const buyerEmail = wrap.querySelector('#coEmail').value.trim();
            const rawPhone = wrap.querySelector('#coPhone').value.trim();
            const dial = wrap.querySelector('#coDial').value;
            const buyerPhone = rawPhone.startsWith('+') ? rawPhone : `${dial} ${rawPhone}`;
            const goalNote = wrap.querySelector('#coGoal').value.trim();
            const preferredStart = wrap.querySelector('#coStart').value;

            if (!buyerName) return (errEl.textContent = 'Please enter your full name.');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) return (errEl.textContent = 'Please enter a valid email address.');
            if (rawPhone.replace(/\D/g, '').length < 6) return (errEl.textContent = 'Please enter a valid mobile or WhatsApp number.');

            if (isFixed && pm === 'card') {
              const num = (wrap.querySelector('#coCardNum')?.value || '').replace(/\s/g, '');
              if (num.length > 0 && num.length < 12) return (errEl.textContent = 'Enter a valid card number (e.g. 4242 4242 4242 4242).');
            }
            if (isFixed && pm === 'upi') {
              const upi = (wrap.querySelector('#coUpiId')?.value || '').trim();
              if (!upi.includes('@')) return (errEl.textContent = 'Please enter a valid UPI ID (e.g. name@okhdfcbank).');
            }

            const btn = wrap.querySelector('#coSubmitBtn');
            btn.disabled = true;
            btn.textContent = 'Confirming order...';

            const order = await S.createOrder(page.username, {
              serviceId: svc.id,
              serviceTitle: svc.title,
              buyerName,
              buyerEmail,
              buyerPhone,
              goalNote,
              preferredStart,
              amount: svc.priceType === 'fixed' ? svc.priceAmount : 0,
              currency: svc.currency || page.currency || 'USD',
              priceType: svc.priceType,
              paymentMethod: pm,
            });

            const waConfirm = page.whatsapp
              ? waUrl(page.whatsapp, `Hi ${page.name.split(' ')[0]}, I just placed order ${order.orderRef} for "${svc.title}" (${priceLabel}). Name: ${buyerName}, Email: ${buyerEmail}.`)
              : '';

            const body = wrap.querySelector('.pf-modal-body');
            wrap.querySelector('.pf-modal-kicker').textContent = 'Order confirmed';
            wrap.querySelector('.pf-modal-head h3').textContent = 'You’re all set!';
            body.innerHTML = `
              <div class="pf-receipt">
                <div class="pf-receipt-mark" aria-hidden="true">✓</div>
                <p class="pf-receipt-lead">Thank you, <b>${esc(buyerName)}</b>. Your order has been sent to <b>${esc(page.name)}</b> and is now visible in their dashboard.</p>
                <dl class="pf-receipt-grid">
                  <div><dt>Order reference</dt><dd class="tabular">${esc(order.orderRef)}</dd></div>
                  <div><dt>Service</dt><dd>${esc(order.serviceTitle)}</dd></div>
                  <div><dt>Amount</dt><dd class="tabular">${esc(isFixed ? S.formatMoney(order.amount, order.currency) : priceLabel)}</dd></div>
                  <div><dt>Payment method</dt><dd>${esc(order.paymentMethod.toUpperCase())}</dd></div>
                  <div><dt>Buyer email</dt><dd>${esc(order.buyerEmail)}</dd></div>
                  <div><dt>Date</dt><dd>${esc(formatDateTime(order.createdAt))}</dd></div>
                </dl>
                <div class="pf-receipt-actions">
                  ${waConfirm ? `<a class="btn btn-clay" href="${esc(waConfirm)}" target="_blank" rel="noopener">Confirm on WhatsApp →</a>` : ''}
                  <button type="button" class="btn btn-ghost" id="rcPrintBtn">Print receipt</button>
                  <button type="button" class="btn btn-ghost" id="rcDoneBtn">Done</button>
                </div>
              </div>`;
            body.querySelector('#rcPrintBtn').onclick = () => window.print();
            body.querySelector('#rcDoneBtn').onclick = close;
          };
        },
      });
    };

    // Bind filter tabs
    $('svcFilterBar')?.querySelectorAll('[data-svc-cat]').forEach((btn) => {
      btn.onclick = () => {
        $('svcFilterBar').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
        renderServices(btn.dataset.svcCat);
      };
    });
    $('workFilterBar')?.querySelectorAll('[data-work-cat]').forEach((btn) => {
      btn.onclick = () => {
        $('workFilterBar').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
        renderWork(btn.dataset.workCat);
      };
    });

    // Discovery call lead form
    $('pfLeadForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lead = await S.createLead(page.username, {
        name: $('pfLname').value.trim(),
        phone: $('pfLphone').value.trim(),
        email: $('pfLemail').value.trim(),
        serviceInterest: $('pfLservice').value,
        message: $('pfLmsg').value.trim(),
      });
      $('pfLeadStatus').innerHTML = `<b style="color:var(--clay)">Received, ${esc(lead.name)}.</b> ${esc(page.name.split(' ')[0])} will reach out shortly with next steps.`;
      e.target.reset();
      showToast('Enquiry sent');
    });

    renderServices('All');
    renderWork('All');

    // Deep link to a specific service checkout modal (?service=<id>)
    if (deepServiceId) {
      const targetSvc = activeServices.find((s) => s.id === deepServiceId);
      if (targetSvc) {
        setTimeout(() => openCheckoutModal(targetSvc), 240);
      }
    }
  }

  /* ==========================================================================
     PART 2: STEP 2 MULTI-SERVICE BUILDER (Dashboard Onboarding Wizard)
     ========================================================================== */
  function mountWizardMultiServiceHelper() {
    const step2 = $('step2');
    if (!step2 || $('wizMultiSvcBlock')) return;
    const errEl = $('errStep2');
    const block = document.createElement('div');
    block.id = 'wizMultiSvcBlock';
    block.className = 'wiz-divider-block';
    block.innerHTML = `
      <div class="wiz-block-head">
        <div>
          <label class="wiz-block-title">Additional services &amp; packages (optional)</label>
          <span class="wiz-hint">Your main program above becomes Service #1. Add extra packages, audits, calls, or workshops — you can always edit them later in your dashboard.</span>
        </div>
      </div>
      <div class="wiz-chip-row">
        <button type="button" class="wiz-chip" data-wsvc-preset="audit">+ Strategy audit</button>
        <button type="button" class="wiz-chip" data-wsvc-preset="discovery">+ Free discovery call</button>
        <button type="button" class="wiz-chip" data-wsvc-preset="workshop">+ Group workshop</button>
        <button type="button" class="wiz-chip" data-wsvc-preset="retainer">+ Monthly retainer</button>
      </div>
      <div id="wizExtraSvcList" class="wiz-repeat-list"></div>
      <button type="button" class="wiz-add-btn" id="wizAddSvcBtn">+ Add another service</button>`;
    if (errEl) step2.insertBefore(block, errEl);
    else step2.appendChild(block);

    const ctx = window.__enpageDashboardCtx;
    const getCur = () => (ctx ? ctx.getCurrency() : 'USD');
    let extraServices = [];

    // Load previously saved extra services if editing an existing creator.
    const uSlug = ctx ? ctx.getUsername() : '';
    if (uSlug) {
      S.getCreator(uSlug).then((rec) => {
        if (rec && Array.isArray(rec.services) && rec.services.length > 1) {
          extraServices = rec.services.slice(1);
          syncDraft();
          renderExtraList();
        }
      });
    }

    const syncDraft = () => {
      window.__enpagePendingDraftExtra = window.__enpagePendingDraftExtra || {};
      const primary = {
        id: 'svc_primary',
        title: ($('program')?.value || '').trim() || 'Signature Program',
        category: 'Main offer',
        shortDesc: ($('about')?.value || '').trim() || ($('headline')?.value || '').trim(),
        deliverables: S.ensureDeliverables($('botIncluded')?.value || ''),
        priceType: document.querySelector('#priceTypeSeg .on')?.dataset.ptype || 'fixed',
        priceAmount: S.parseNumericAmount($('priceAmount')?.value || 0),
        currency: getCur(),
        duration: ($('durationCustom')?.value || $('durationSelect')?.value || '').trim(),
        spotsLabel: ($('spotsCustom')?.value || $('spotsSelect')?.value || '').trim(),
        featured: true,
        active: true,
        sortOrder: 0,
      };
      const cleanExtras = extraServices.map((s, idx) =>
        S.normalizeService(Object.assign({}, s, { currency: s.currency || getCur(), sortOrder: idx + 1 }), idx + 1, getCur())
      );
      window.__enpagePendingDraftExtra.services = [primary, ...cleanExtras];
    };

    const renderExtraList = () => {
      const box = $('wizExtraSvcList');
      if (!box) return;
      box.innerHTML = extraServices.map((s, i) => `
        <div class="wiz-repeat-item">
          <div class="wiz-repeat-grid">
            <input type="text" data-xs-k="title" data-xs-i="${i}" placeholder="Service name (e.g. 1:1 Strategy Audit)" value="${esc(s.title)}">
            <input type="text" data-xs-k="priceAmount" data-xs-i="${i}" inputmode="decimal" placeholder="Price (${esc(getCur())}, 0 = free)" value="${esc(s.priceType === 'free' ? '0' : s.priceAmount || '')}">
          </div>
          <div class="wiz-repeat-grid" style="margin-top:8px">
            <input type="text" data-xs-k="duration" data-xs-i="${i}" placeholder="Duration (e.g. 60 min, 4 weeks)" value="${esc(s.duration || '')}">
            <input type="text" data-xs-k="shortDesc" data-xs-i="${i}" placeholder="Short 1-line summary" value="${esc(s.shortDesc || '')}">
          </div>
          <button type="button" class="wiz-remove-btn" data-xs-rm="${i}" aria-label="Remove service">Remove</button>
        </div>`).join('');

      box.querySelectorAll('[data-xs-k]').forEach((inp) => {
        inp.oninput = () => {
          const idx = Number(inp.dataset.xsI);
          const k = inp.dataset.xsK;
          extraServices[idx][k] = k === 'priceAmount' ? S.parseNumericAmount(inp.value) : inp.value;
          if (k === 'priceAmount') extraServices[idx].priceType = Number(extraServices[idx].priceAmount) === 0 ? 'free' : 'fixed';
          syncDraft();
        };
      });
      box.querySelectorAll('[data-xs-rm]').forEach((rm) => {
        rm.onclick = () => {
          extraServices.splice(Number(rm.dataset.xsRm), 1);
          syncDraft();
          renderExtraList();
        };
      });
    };

    $('wizAddSvcBtn').onclick = () => {
      extraServices.push(S.normalizeService({ title: '', priceAmount: 0, priceType: 'fixed', currency: getCur() }, extraServices.length + 1, getCur()));
      syncDraft();
      renderExtraList();
    };
    block.querySelectorAll('[data-wsvc-preset]').forEach((chip) => {
      chip.onclick = () => {
        const pr = SERVICE_PRESETS[chip.dataset.wsvcPreset];
        if (!pr) return;
        extraServices.push(S.normalizeService(Object.assign({}, pr, { id: S.uid('svc'), currency: getCur() }), extraServices.length + 1, getCur()));
        syncDraft();
        renderExtraList();
      };
    });

    // Keep primary service synced when wizard inputs change
    ['program', 'about', 'headline', 'priceAmount', 'durationSelect', 'durationCustom', 'spotsSelect', 'spotsCustom', 'botIncluded'].forEach((id) => {
      $(id)?.addEventListener('input', syncDraft);
      $(id)?.addEventListener('change', syncDraft);
    });
    document.querySelectorAll('#priceTypeSeg button').forEach((b) => b.addEventListener('click', () => setTimeout(syncDraft, 20)));
  }

  /* ==========================================================================
     PART 3: UPGRADED CREATOR DASHBOARD LIVE WORKSPACE
     ========================================================================== */
  let dashState = {
    tab: 'overview',
    orderSearch: '',
    orderFilter: 'all',
    leadSearch: '',
    leadFilter: 'all',
  };

  const hashTab = String(location.hash || '').replace(/^#/, '');
  if (['overview', 'orders', 'leads', 'services', 'analytics'].includes(hashTab)) {
    dashState.tab = hashTab;
  }

  async function renderLiveWorkspace() {
    const ws = $('liveWorkspace');
    if (!ws) return;
    const ctx = window.__enpageDashboardCtx;
    const username = ctx ? ctx.getUsername() : '';
    if (!username) return;

    const creator = await S.getCreator(username);
    if (!creator) return;
    const orders = await S.listOrders(username);
    const leads = await S.listLeads(username);
    const analytics = await S.getAnalytics(username);

    const shareUrl = ctx ? ctx.shareUrl() : siteUrl(`creator/?u=${creator.username}`);
    const todayStr = S.todayKey();
    const viewsTotal = analytics.totalViews || 0;
    const viewsToday = Number((analytics.dailyViews && analytics.dailyViews[todayStr]) || 0);
    const uniqueViews = analytics.uniqueSessionViews || 0;
    const validOrders = orders.filter((o) => o.fulfillmentStatus !== 'refunded');
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const convRate = viewsTotal > 0 ? ((validOrders.length / viewsTotal) * 100).toFixed(1) : '0.0';
    const curCode = creator.currency || 'USD';

    const statusLabels = {
      new: 'New order',
      in_progress: 'In progress',
      completed: 'Completed',
      refunded: 'Refunded',
    };
    const leadStatusLabels = {
      new: 'New',
      contacted: 'Contacted',
      converted: 'Converted',
      archived: 'Archived',
    };

    const filteredOrders = orders.filter((o) => {
      if (dashState.orderFilter !== 'all' && o.fulfillmentStatus !== dashState.orderFilter) return false;
      const q = dashState.orderSearch.trim().toLowerCase();
      if (!q) return true;
      return [o.buyerName, o.buyerEmail, o.buyerPhone, o.serviceTitle, o.orderRef].some((v) =>
        String(v || '').toLowerCase().includes(q)
      );
    });

    const filteredLeads = leads.filter((l) => {
      if (dashState.leadFilter !== 'all' && l.status !== dashState.leadFilter) return false;
      const q = dashState.leadSearch.trim().toLowerCase();
      if (!q) return true;
      return [l.name, l.email, l.phone, l.serviceInterest, l.message].some((v) =>
        String(v || '').toLowerCase().includes(q)
      );
    });

    // Traffic sources helper
    const srcEntries = Object.entries(analytics.sources || {}).sort((a, b) => b[1] - a[1]);
    const srcTotal = srcEntries.reduce((s, e) => s + e[1], 0) || 1;
    const srcLabel = (k) => ({
      direct: 'Direct link',
      instagram: 'Instagram',
      whatsapp: 'WhatsApp',
      youtube: 'YouTube',
      linkedin: 'LinkedIn',
      search: 'Search / Google',
      social: 'Social',
      other: 'Other',
    }[k] || k);

    // Top services performance
    const svcStats = (creator.services || []).map((svc) => {
      const svcOrders = orders.filter((o) => o.serviceId === svc.id && o.fulfillmentStatus !== 'refunded');
      const rev = svcOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
      const views = Number((analytics.serviceViews && analytics.serviceViews[svc.id]) || 0);
      return { svc, orders: svcOrders.length, revenue: rev, views };
    });

    ws.innerHTML = `
      <!-- Workspace Top Banner -->
      <div class="db-hero">
        <div class="db-hero-copy">
          <div class="db-live-meta">
            <span>Live portfolio</span>
            <span aria-hidden="true">·</span>
            <span>${esc(creator.name)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc((creator.services || []).filter((s) => s.active !== false).length)} active service${(creator.services || []).filter((s) => s.active !== false).length === 1 ? '' : 's'}</span>
          </div>
          <h2 class="serif">${esc(creator.headline || creator.name)}</h2>
          <p>Share your portfolio link, manage every service, view live page traffic, and track every buyer order in one place.</p>
        </div>
        <div class="db-hero-actions">
          <a class="btn btn-clay" href="${esc(shareUrl)}" target="_blank" rel="noopener">View live portfolio →</a>
          <button type="button" class="btn btn-ghost" id="dbQuickAddSvc">+ Add service</button>
          <button type="button" class="btn btn-ghost" id="dbEditStepsBtn">Edit setup steps</button>
        </div>
      </div>

      <!-- Persistent 5-Metric KPI Strip -->
      <div class="db-kpi-row">
        <div class="db-kpi">
          <span>Live page views</span>
          <b class="serif tabular">${viewsTotal.toLocaleString('en-US')}</b>
          <small>${viewsToday} today · ${uniqueViews} unique</small>
        </div>
        <div class="db-kpi">
          <span>Total orders</span>
          <b class="serif tabular">${validOrders.length}</b>
          <small>${orders.filter((o) => o.fulfillmentStatus === 'new').length} new awaiting reply</small>
        </div>
        <div class="db-kpi">
          <span>Total revenue</span>
          <b class="serif tabular">${esc(S.formatMoney(totalRevenue, curCode))}</b>
          <small>${esc(curCode)} · excludes refunds</small>
        </div>
        <div class="db-kpi">
          <span>Enquiries / leads</span>
          <b class="serif tabular">${leads.length}</b>
          <small>${leads.filter((l) => l.status === 'new').length} unread enquiries</small>
        </div>
        <div class="db-kpi">
          <span>Conversion rate</span>
          <b class="serif tabular">${convRate}%</b>
          <small>Orders ÷ live views</small>
        </div>
      </div>

      <!-- Segmented Workspace Tabs -->
      <nav class="db-tabs" role="tablist" aria-label="Workspace views">
        <button type="button" role="tab" data-db-tab="overview" class="${dashState.tab === 'overview' ? 'on' : ''}">Overview</button>
        <button type="button" role="tab" data-db-tab="orders" class="${dashState.tab === 'orders' ? 'on' : ''}">Orders &amp; buyers <span class="tabular">${orders.length}</span></button>
        <button type="button" role="tab" data-db-tab="leads" class="${dashState.tab === 'leads' ? 'on' : ''}">Leads <span class="tabular">${leads.length}</span></button>
        <button type="button" role="tab" data-db-tab="services" class="${dashState.tab === 'services' ? 'on' : ''}">Services &amp; portfolio</button>
        <button type="button" role="tab" data-db-tab="analytics" class="${dashState.tab === 'analytics' ? 'on' : ''}">Analytics &amp; data</button>
      </nav>

      <!-- TAB 1: OVERVIEW -->
      <div class="db-panel-view" ${dashState.tab !== 'overview' ? 'hidden' : ''}>
        <div class="db-ov-grid">
          <div class="panel db-card">
            <h3>Your portfolio link</h3>
            <p class="db-muted">Share everywhere or use tracked links to see which channel brings buyers.</p>
            <div class="share-box">
              <input id="dbShareInput" readonly value="${esc(shareUrl)}" aria-label="Portfolio share link">
              <button type="button" id="dbCopyShareBtn">Copy</button>
            </div>
            <div class="db-tracked-row">
              <button type="button" class="db-mini-btn" data-copy-src="ig">Copy Instagram link</button>
              <button type="button" class="db-mini-btn" data-copy-src="wa">Copy WhatsApp link</button>
              <button type="button" class="db-mini-btn" data-copy-src="yt">Copy YouTube link</button>
            </div>
            <div class="db-qr-wrap">
              <img alt="QR code for portfolio link" width="128" height="128" src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&data=${encodeURIComponent(shareUrl)}">
              <div>
                <b>Scan to open your portfolio</b>
                <p class="db-muted">Use on flyers, reels, business cards, or client presentations.</p>
              </div>
            </div>
          </div>

          <div class="panel db-card">
            <div class="db-card-head">
              <div>
                <h3>Live page views (last 7 days)</h3>
                <p class="db-muted">Deduped automatically so refreshes don’t inflate counts.</p>
              </div>
              <button type="button" class="db-link-act" data-jump-tab="analytics">Full analytics →</button>
            </div>
            ${buildDailyChartSVG(analytics.dailyViews, 7)}
          </div>
        </div>

        <div class="db-ov-grid" style="margin-top:18px">
          <div class="panel db-card">
            <div class="db-card-head">
              <h3>Recent buyer orders</h3>
              <button type="button" class="db-link-act" data-jump-tab="orders">View all (${orders.length}) →</button>
            </div>
            ${orders.length ? `
              <div class="db-mini-list">
                ${orders.slice(0, 5).map((o) => `
                  <button type="button" class="db-mini-item" data-open-order="${esc(o.id)}">
                    <div>
                      <b>${esc(o.buyerName)}</b>
                      <span>${esc(o.serviceTitle)} · ${esc(o.buyerEmail)}</span>
                    </div>
                    <div class="db-mini-right">
                      <b class="tabular">${esc(o.priceType === 'fixed' ? S.formatMoney(o.amount, o.currency) : (o.priceType === 'free' ? 'Free' : 'Quote'))}</b>
                      <span>${esc(statusLabels[o.fulfillmentStatus] || 'New')}</span>
                    </div>
                  </button>`).join('')}
              </div>` : `<div class="db-empty"><p>No orders yet. Share your link — every Buy Now purchase appears here with buyer name, email, phone, service, and amount paid.</p><a class="btn btn-ghost" href="${esc(shareUrl)}" target="_blank" rel="noopener">Preview your portfolio</a></div>`}
          </div>

          <div class="panel db-card">
            <div class="db-card-head">
              <h3>Recent enquiries &amp; leads</h3>
              <button type="button" class="db-link-act" data-jump-tab="leads">View all (${leads.length}) →</button>
            </div>
            ${leads.length ? `
              <div class="db-mini-list">
                ${leads.slice(0, 5).map((l) => `
                  <div class="db-mini-item db-mini-static">
                    <div>
                      <b>${esc(l.name)}</b>
                      <span>${esc(l.serviceInterest || 'General enquiry')} · ${esc(l.email)}</span>
                    </div>
                    <div class="db-mini-right">
                      <span>${esc(leadStatusLabels[l.status] || 'New')}</span>
                      <small>${esc(l.at || formatDateTime(l.createdAt))}</small>
                    </div>
                  </div>`).join('')}
              </div>` : `<div class="db-empty"><p>No discovery call requests yet. Visitors who submit the form at the bottom of your portfolio appear here.</p></div>`}
          </div>
        </div>
      </div>

      <!-- TAB 2: ORDERS & BUYERS -->
      <div class="db-panel-view" ${dashState.tab !== 'orders' ? 'hidden' : ''}>
        <div class="panel db-card">
          <div class="db-toolbar">
            <div>
              <h3>Orders &amp; buyers</h3>
              <p class="db-muted">Every service purchase with buyer contact details, service name, payment method, and status.</p>
            </div>
            <div class="db-toolbar-actions">
              <input id="dbOrderSearch" class="db-search" placeholder="Search buyer, email, service, ref..." value="${esc(dashState.orderSearch)}">
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportOrdersCsv">Export CSV</button>
            </div>
          </div>
          <div class="db-filter-pills">
            ${[['all', 'All'], ['new', 'New'], ['in_progress', 'In progress'], ['completed', 'Completed'], ['refunded', 'Refunded']].map(([v, lbl]) => `
              <button type="button" data-of="${v}" class="${dashState.orderFilter === v ? 'on' : ''}">${lbl}</button>`).join('')}
          </div>

          ${filteredOrders.length ? `
            <div class="db-table-wrap">
              <table class="db-table">
                <thead>
                  <tr>
                    <th>Order Ref</th>
                    <th>Buyer</th>
                    <th>Contact</th>
                    <th>Service bought</th>
                    <th class="num">Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredOrders.map((o) => `
                    <tr>
                      <td class="tabular db-muted-cell">${esc(o.orderRef)}</td>
                      <td><b>${esc(o.buyerName)}</b></td>
                      <td class="db-contact-cell">
                        <span>${esc(o.buyerEmail)}</span>
                        <small>${esc(o.buyerPhone)}</small>
                      </td>
                      <td>${esc(o.serviceTitle)}</td>
                      <td class="num tabular"><b>${esc(o.priceType === 'fixed' ? S.formatMoney(o.amount, o.currency) : (o.priceType === 'free' ? 'Free' : 'Quote'))}</b></td>
                      <td class="db-muted-cell">${esc(String(o.paymentMethod || '').toUpperCase())}</td>
                      <td>
                        <select class="db-status-sel" data-order-st="${esc(o.id)}" aria-label="Order status">
                          ${Object.entries(statusLabels).map(([k, l]) => `<option value="${k}" ${o.fulfillmentStatus === k ? 'selected' : ''}>${l}</option>`).join('')}
                        </select>
                      </td>
                      <td class="tabular db-muted-cell">${esc(formatDateTime(o.createdAt))}</td>
                      <td><button type="button" class="db-row-act" data-open-order="${esc(o.id)}">Details</button></td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>` : `
            <div class="db-empty">
              <p>${orders.length ? 'No orders match your current search or filter.' : 'No orders yet. Once a visitor buys a service on your portfolio, their name, email, phone, service bought, and amount paid will appear here.'}</p>
            </div>`}
        </div>
      </div>

      <!-- TAB 3: LEADS -->
      <div class="db-panel-view" ${dashState.tab !== 'leads' ? 'hidden' : ''}>
        <div class="panel db-card">
          <div class="db-toolbar">
            <div>
              <h3>Leads &amp; discovery call enquiries</h3>
              <p class="db-muted">People who requested a call or asked a question from your booking form.</p>
            </div>
            <div class="db-toolbar-actions">
              <input id="dbLeadSearch" class="db-search" placeholder="Search name, email, phone..." value="${esc(dashState.leadSearch)}">
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportLeadsCsv">Export CSV</button>
            </div>
          </div>
          <div class="db-filter-pills">
            ${[['all', 'All'], ['new', 'New'], ['contacted', 'Contacted'], ['converted', 'Converted'], ['archived', 'Archived']].map(([v, lbl]) => `
              <button type="button" data-lf="${v}" class="${dashState.leadFilter === v ? 'on' : ''}">${lbl}</button>`).join('')}
          </div>

          ${filteredLeads.length ? `
            <div class="db-table-wrap">
              <table class="db-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Service interest</th>
                    <th>Note</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredLeads.map((l) => `
                    <tr>
                      <td><b>${esc(l.name)}</b></td>
                      <td class="db-contact-cell"><span>${esc(l.email)}</span><small>${esc(l.phone)}</small></td>
                      <td>${esc(l.serviceInterest || 'General')}</td>
                      <td class="db-note-cell">${esc(l.message || '—')}</td>
                      <td class="db-muted-cell">${esc(srcLabel(l.source))}</td>
                      <td>
                        <select class="db-status-sel" data-lead-st="${esc(l.id)}" aria-label="Lead status">
                          ${Object.entries(leadStatusLabels).map(([k, lbl]) => `<option value="${k}" ${l.status === k ? 'selected' : ''}>${lbl}</option>`).join('')}
                        </select>
                      </td>
                      <td class="db-act-cell">
                        ${l.phone ? `<a class="db-row-act" href="${esc(waUrl(l.phone, `Hi ${l.name}, thanks for reaching out via my portfolio!`))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
                        <button type="button" class="db-row-act" data-copy-txt="${esc(l.email)}">Copy email</button>
                      </td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>` : `
            <div class="db-empty">
              <p>${leads.length ? 'No leads match your filter.' : 'No enquiries yet. Share your link to start collecting discovery call requests.'}</p>
            </div>`}
        </div>
      </div>

      <!-- TAB 4: SERVICES & PORTFOLIO MANAGER -->
      <div class="db-panel-view" ${dashState.tab !== 'services' ? 'hidden' : ''}>
        <!-- Services Manager -->
        <div class="panel db-card">
          <div class="db-toolbar">
            <div>
              <h3>Services (${(creator.services || []).length})</h3>
              <p class="db-muted">Add as many services or packages as you offer. Changes appear on your live portfolio immediately.</p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="btn btn-clay db-btn-sm" id="dbAddServiceBtn">+ Add service</button>
            </div>
          </div>

          <div class="db-preset-bar">
            <span>Quick add:</span>
            <button type="button" class="db-mini-btn" data-add-preset="coaching">Coaching</button>
            <button type="button" class="db-mini-btn" data-add-preset="audit">Audit</button>
            <button type="button" class="db-mini-btn" data-add-preset="retainer">Retainer</button>
            <button type="button" class="db-mini-btn" data-add-preset="workshop">Workshop</button>
            <button type="button" class="db-mini-btn" data-add-preset="discovery">Free call</button>
          </div>

          <div class="db-mgr-list">
            ${(creator.services || []).length ? creator.services.map((s, idx) => `
              <div class="db-mgr-row ${s.active === false ? 'is-hidden' : ''}">
                <div class="db-mgr-main">
                  <div class="db-mgr-title">
                    <span class="tabular db-muted-cell">${String(idx + 1).padStart(2, '0')}.</span>
                    <b>${esc(s.title)}</b>
                    <span class="db-mgr-meta">${esc(s.category || 'Core')} · ${esc(S.formatServicePrice(s))}${s.duration ? ' · ' + esc(s.duration) : ''}${s.active === false ? ' · Hidden' : ''}</span>
                  </div>
                  ${s.shortDesc ? `<p>${esc(s.shortDesc)}</p>` : ''}
                </div>
                <div class="db-mgr-actions">
                  <button type="button" class="db-row-act" data-svc-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
                  <button type="button" class="db-row-act" data-svc-dn="${idx}" ${idx === creator.services.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
                  <button type="button" class="db-row-act" data-svc-link="${esc(s.id)}">Share link</button>
                  <button type="button" class="db-row-act" data-svc-toggle="${esc(s.id)}">${s.active === false ? 'Show' : 'Hide'}</button>
                  <button type="button" class="db-row-act" data-svc-dup="${esc(s.id)}">Duplicate</button>
                  <button type="button" class="db-row-act" data-svc-edit="${esc(s.id)}">Edit</button>
                  <button type="button" class="db-row-act is-danger" data-svc-del="${esc(s.id)}">Delete</button>
                </div>
              </div>`).join('') : `<div class="db-empty"><p>No services yet. Click <b>+ Add service</b> above to create your first offer.</p></div>`}
          </div>
        </div>

        <!-- Portfolio Case Studies Manager -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Portfolio &amp; case studies (${(creator.portfolioItems || []).length})</h3>
              <p class="db-muted">Showcase past projects, client transformations, and measurable outcomes in your portfolio bento grid.</p>
            </div>
            <button type="button" class="btn btn-clay db-btn-sm" id="dbAddWorkBtn">+ Add case study</button>
          </div>
          <div class="db-mgr-list">
            ${(creator.portfolioItems || []).length ? creator.portfolioItems.map((it) => `
              <div class="db-mgr-row">
                <div class="db-mgr-main">
                  <div class="db-mgr-title">
                    <b>${esc(it.title)}</b>
                    <span class="db-mgr-meta">${esc([it.category, it.client, it.year, it.metrics].filter(Boolean).join(' · '))}</span>
                  </div>
                  ${it.summary ? `<p>${esc(it.summary)}</p>` : ''}
                </div>
                <div class="db-mgr-actions">
                  <button type="button" class="db-row-act" data-work-edit="${esc(it.id)}">Edit</button>
                  <button type="button" class="db-row-act is-danger" data-work-del="${esc(it.id)}">Delete</button>
                </div>
              </div>`).join('') : `<div class="db-empty"><p>Add case studies to turn your portfolio into a complete showcase of your work.</p></div>`}
          </div>
        </div>

        <!-- Credentials, Availability & Guarantees -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Availability, credentials &amp; guarantees</h3>
              <p class="db-muted">Displayed in your portfolio hero, credentials bar, and FAQ commitment column.</p>
            </div>
          </div>
          <form id="dbProfileMetaForm" class="db-meta-form">
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="dmAvail">Availability status</label>
                <input id="dmAvail" value="${esc(creator.availabilityStatus || '')}" placeholder="e.g. Open for 3 new clients">
              </div>
              <div class="pf-field">
                <label for="dmNext">Next opening</label>
                <input id="dmNext" value="${esc(creator.nextOpening || '')}" placeholder="e.g. Next Monday / This week">
              </div>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="dmResp">Response time</label>
                <input id="dmResp" value="${esc(creator.responseTime || '')}" placeholder="e.g. Replies within 2 hours">
              </div>
              <div class="pf-field">
                <label for="dmClients">Clients helped / proof number</label>
                <input id="dmClients" value="${esc(creator.clientsHelped || '')}" placeholder="e.g. 120+ clients">
              </div>
            </div>
            <div class="pf-field">
              <label for="dmCreds">Credentials, awards &amp; featured-in (one per line: Label | Optional detail)</label>
              <textarea id="dmCreds" rows="3" placeholder="Certified Coach | ICF Accredited&#10;Featured in YourStory | 2025&#10;5+ Years Experience | 140+ projects">${esc((creator.credentials || []).map((c) => (c.detail ? `${c.label} | ${c.detail}` : c.label)).join('\n'))}</textarea>
            </div>
            <button type="submit" class="btn btn-clay db-btn-sm">Save portfolio details</button>
          </form>
        </div>
      </div>

      <!-- TAB 5: ANALYTICS & DATABASE-READY DATA -->
      <div class="db-panel-view" ${dashState.tab !== 'analytics' ? 'hidden' : ''}>
        <div class="db-ov-grid">
          <div class="panel db-card">
            <h3>14-day live page views</h3>
            <p class="db-muted">Every visit from your public portfolio link, aggregated daily.</p>
            ${buildDailyChartSVG(analytics.dailyViews, 14)}
          </div>
          <div class="panel db-card">
            <h3>Traffic sources &amp; devices</h3>
            <p class="db-muted">Where visitors arrive from and what device they use.</p>
            ${srcEntries.length ? `
              <div class="db-bars-list">
                ${srcEntries.map(([src, cnt]) => {
                  const pct = Math.round((cnt / srcTotal) * 100);
                  return `<div class="db-bar-item"><div><span>${esc(srcLabel(src))}</span><b class="tabular">${cnt} (${pct}%)</b></div><i><em style="width:${pct}%"></em></i></div>`;
                }).join('')}
              </div>` : `<p class="db-muted">No traffic data recorded yet. Open your portfolio link to test live view tracking.</p>`}
            <div class="db-device-row">
              <div><span>Mobile</span><b class="tabular">${analytics.devices?.mobile || 0}</b></div>
              <div><span>Desktop</span><b class="tabular">${analytics.devices?.desktop || 0}</b></div>
            </div>
          </div>
        </div>

        <div class="panel db-card" style="margin-top:18px">
          <h3>Service performance</h3>
          <p class="db-muted">Clicks/interest, orders placed, and revenue per offer.</p>
          <div class="db-table-wrap">
            <table class="db-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Price</th>
                  <th class="num">Interest clicks</th>
                  <th class="num">Orders</th>
                  <th class="num">Revenue</th>
                </tr>
              </thead>
              <tbody>
                ${svcStats.length ? svcStats.map((st) => `
                  <tr>
                    <td><b>${esc(st.svc.title)}</b></td>
                    <td>${esc(S.formatServicePrice(st.svc))}</td>
                    <td class="num tabular">${st.views}</td>
                    <td class="num tabular">${st.orders}</td>
                    <td class="num tabular"><b>${esc(S.formatMoney(st.revenue, curCode))}</b></td>
                  </tr>`).join('') : `<tr><td colspan="5" class="db-muted-cell">No services yet.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Recent live view activity</h3>
              <p class="db-muted">Latest recorded visits on your portfolio page.</p>
            </div>
          </div>
          ${(analytics.recentEvents || []).length ? `
            <div class="db-mini-list">
              ${analytics.recentEvents.slice(0, 12).map((ev) => `
                <div class="db-mini-item db-mini-static">
                  <div>
                    <b>${esc(srcLabel(ev.source))} visit</b>
                    <span>${esc(ev.device === 'mobile' ? 'Mobile' : 'Desktop')}${ev.serviceId ? ' · opened service link' : ''} · ${ev.unique ? 'Unique session' : 'Repeat view'}</span>
                  </div>
                  <div class="db-mini-right"><small class="tabular">${esc(formatTimeShort(ev.at))}</small></div>
                </div>`).join('')}
            </div>` : `<div class="db-empty"><p>No visits recorded yet.</p></div>`}
        </div>

        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Database &amp; backup</h3>
              <p class="db-muted">Active adapter: <b>${esc(S.getDriverName() === 'browser_local_storage' ? 'Browser local storage (ready for database swap)' : S.getDriverName())}</b></p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportJsonBtn">Export JSON backup</button>
              <label class="btn btn-ghost db-btn-sm db-file-btn">Import JSON<input type="file" id="dbImportJsonInput" accept="application/json" hidden></label>
            </div>
          </div>
          <details class="db-dev-details">
            <summary>How to connect Firebase, Supabase, or your own backend later</summary>
            <p>All portfolio pages, multi-services, orders, leads, and live page views already flow through <code>window.EnpageStore</code>. When you pick a database later, pass a custom async driver object into <code>EnpageStore.useDriver(driver)</code> implementing <code>getCreator</code>, <code>saveCreator</code>, <code>listOrders</code>, <code>createOrder</code>, <code>updateOrderStatus</code>, <code>listLeads</code>, <code>createLead</code>, <code>getAnalytics</code>, and <code>recordPageView</code> — zero UI code needs to change.</p>
          </details>
        </div>
      </div>
    `;

    // Bind Header & Tabs
    $('dbEditStepsBtn').onclick = () => {
      if (ctx) {
        ctx.showWorkspace('setup');
        ctx.goStep(1);
      }
    };
    $('dbQuickAddSvc').onclick = () => openServiceEditorModal(null);

    const setTab = (t) => {
      dashState.tab = t;
      try { history.replaceState(null, '', '#' + t); } catch {}
      renderLiveWorkspace();
    };
    ws.querySelectorAll('[data-db-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.dbTab)));
    ws.querySelectorAll('[data-jump-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.jumpTab)));

    // Overview share buttons
    $('dbCopyShareBtn')?.addEventListener('click', () => copyText(shareUrl, 'Portfolio link copied'));
    ws.querySelectorAll('[data-copy-src]').forEach((b) => {
      b.onclick = () => {
        const sep = shareUrl.includes('?') ? '&' : '?';
        copyText(`${shareUrl}${sep}src=${b.dataset.copySrc}`, `Tracked ${b.dataset.copySrc.toUpperCase()} link copied`);
      };
    });

    // Orders search, filter, status, details, CSV
    $('dbOrderSearch')?.addEventListener('input', (e) => {
      dashState.orderSearch = e.target.value;
      const caret = e.target.selectionStart;
      renderLiveWorkspace().then(() => {
        const el = $('dbOrderSearch');
        if (el) { el.focus(); el.setSelectionRange(caret, caret); }
      });
    });
    ws.querySelectorAll('[data-of]').forEach((b) => {
      b.onclick = () => { dashState.orderFilter = b.dataset.of; renderLiveWorkspace(); };
    });
    ws.querySelectorAll('[data-order-st]').forEach((sel) => {
      sel.onchange = async () => {
        await S.updateOrderStatus(username, sel.dataset.orderSt, sel.value);
        showToast('Order status updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-open-order]').forEach((btn) => {
      btn.onclick = () => {
        const order = orders.find((o) => o.id === btn.dataset.openOrder);
        if (order) openOrderDetailModal(order, creator);
      };
    });
    $('dbExportOrdersCsv')?.addEventListener('click', () => {
      S.exportCsv(
        `enpage-orders-${username}.csv`,
        ['Order Ref', 'Buyer Name', 'Email', 'Phone', 'Service', 'Amount', 'Currency', 'Method', 'Status', 'Goal Note', 'Preferred Start', 'Source', 'Date'],
        filteredOrders.map((o) => [
          o.orderRef, o.buyerName, o.buyerEmail, o.buyerPhone, o.serviceTitle,
          o.amount, o.currency, o.paymentMethod, o.fulfillmentStatus, o.goalNote,
          o.preferredStart, o.source, formatDateTime(o.createdAt),
        ])
      );
      showToast('Orders CSV exported');
    });

    // Leads search, filter, status, CSV
    $('dbLeadSearch')?.addEventListener('input', (e) => {
      dashState.leadSearch = e.target.value;
      const caret = e.target.selectionStart;
      renderLiveWorkspace().then(() => {
        const el = $('dbLeadSearch');
        if (el) { el.focus(); el.setSelectionRange(caret, caret); }
      });
    });
    ws.querySelectorAll('[data-lf]').forEach((b) => {
      b.onclick = () => { dashState.leadFilter = b.dataset.lf; renderLiveWorkspace(); };
    });
    ws.querySelectorAll('[data-lead-st]').forEach((sel) => {
      sel.onchange = async () => {
        await S.updateLeadStatus(username, sel.dataset.leadSt, sel.value);
        showToast('Lead status updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-copy-txt]').forEach((b) => {
      b.onclick = () => copyText(b.dataset.copyTxt, 'Email copied');
    });
    $('dbExportLeadsCsv')?.addEventListener('click', () => {
      S.exportCsv(
        `enpage-leads-${username}.csv`,
        ['Name', 'Email', 'Phone', 'Service Interest', 'Message', 'Source', 'Status', 'Date'],
        filteredLeads.map((l) => [l.name, l.email, l.phone, l.serviceInterest, l.message, l.source, l.status, l.at || formatDateTime(l.createdAt)])
      );
      showToast('Leads CSV exported');
    });

    // Services Manager actions
    $('dbAddServiceBtn')?.addEventListener('click', () => openServiceEditorModal(null));
    ws.querySelectorAll('[data-add-preset]').forEach((b) => {
      b.onclick = async () => {
        const pr = SERVICE_PRESETS[b.dataset.addPreset];
        if (!pr) return;
        const fresh = await S.getCreator(username);
        const list = (fresh.services || []).slice();
        list.push(S.normalizeService(Object.assign({}, pr, { id: S.uid('svc'), currency: curCode, sortOrder: list.length }), list.length, curCode));
        await S.saveCreator(username, { services: list });
        showToast(`Added "${pr.title}"`);
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-svc-edit]').forEach((b) => {
      b.onclick = () => {
        const svc = (creator.services || []).find((x) => x.id === b.dataset.svcEdit);
        if (svc) openServiceEditorModal(svc);
      };
    });
    ws.querySelectorAll('[data-svc-link]').forEach((b) => {
      b.onclick = () => {
        const sep = shareUrl.includes('?') ? '&' : '?';
        copyText(`${shareUrl}${sep}service=${encodeURIComponent(b.dataset.svcLink)}`, 'Direct service checkout link copied');
      };
    });
    ws.querySelectorAll('[data-svc-toggle]').forEach((b) => {
      b.onclick = async () => {
        const list = (creator.services || []).map((s) =>
          s.id === b.dataset.svcToggle ? Object.assign({}, s, { active: s.active === false }) : s
        );
        await S.saveCreator(username, { services: list });
        showToast('Service visibility updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-svc-dup]').forEach((b) => {
      b.onclick = async () => {
        const orig = (creator.services || []).find((s) => s.id === b.dataset.svcDup);
        if (!orig) return;
        const list = (creator.services || []).slice();
        list.push(Object.assign({}, orig, { id: S.uid('svc'), title: orig.title + ' (Copy)', sortOrder: list.length, featured: false }));
        await S.saveCreator(username, { services: list });
        showToast('Service duplicated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-svc-del]').forEach((b) => {
      b.onclick = async () => {
        const list = (creator.services || []).filter((s) => s.id !== b.dataset.svcDel).map((s, i) => Object.assign({}, s, { sortOrder: i }));
        await S.saveCreator(username, { services: list });
        showToast('Service deleted');
        renderLiveWorkspace();
      };
    });
    const reorderSvc = async (idx, dir) => {
      const list = (creator.services || []).slice();
      const target = idx + dir;
      if (target < 0 || target >= list.length) return;
      [list[idx], list[target]] = [list[target], list[idx]];
      list.forEach((s, i) => { s.sortOrder = i; });
      await S.saveCreator(username, { services: list });
      renderLiveWorkspace();
    };
    ws.querySelectorAll('[data-svc-up]').forEach((b) => (b.onclick = () => reorderSvc(Number(b.dataset.svcUp), -1)));
    ws.querySelectorAll('[data-svc-dn]').forEach((b) => (b.onclick = () => reorderSvc(Number(b.dataset.svcDn), 1)));

    // Portfolio Case Studies Manager
    $('dbAddWorkBtn')?.addEventListener('click', () => openWorkEditorModal(null));
    ws.querySelectorAll('[data-work-edit]').forEach((b) => {
      b.onclick = () => {
        const item = (creator.portfolioItems || []).find((x) => x.id === b.dataset.workEdit);
        if (item) openWorkEditorModal(item);
      };
    });
    ws.querySelectorAll('[data-work-del]').forEach((b) => {
      b.onclick = async () => {
        const list = (creator.portfolioItems || []).filter((x) => x.id !== b.dataset.workDel);
        await S.saveCreator(username, { portfolioItems: list });
        showToast('Case study removed');
        renderLiveWorkspace();
      };
    });

    // Profile Meta / Credentials form
    $('dbProfileMetaForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const creds = ($('dmCreds').value || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label, detail] = line.split('|').map((s) => s.trim());
          return { id: S.uid('cred'), label, detail: detail || '' };
        });
      await S.saveCreator(username, {
        availabilityStatus: $('dmAvail').value.trim(),
        nextOpening: $('dmNext').value.trim(),
        responseTime: $('dmResp').value.trim(),
        clientsHelped: $('dmClients').value.trim(),
        credentials: creds,
      });
      showToast('Portfolio details saved');
      renderLiveWorkspace();
    });

    // JSON Backup Export & Import
    $('dbExportJsonBtn')?.addEventListener('click', async () => {
      const bundle = await S.exportCreatorBundle(username);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `enpage-backup-${username}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('JSON backup downloaded');
    });
    $('dbImportJsonInput')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        await S.importCreatorBundle(JSON.parse(text));
        showToast('Backup restored');
        renderLiveWorkspace();
      } catch (err) {
        showToast('Could not import JSON file');
      }
    });

    /* ---------- Dashboard Modals ---------- */
    function openOrderDetailModal(order, creatorRec) {
      const wa = order.buyerPhone
        ? waUrl(order.buyerPhone, `Hi ${order.buyerName}, thank you for purchasing "${order.serviceTitle}" (Ref: ${order.orderRef}). Here are your next steps:`)
        : '';
      openModal({
        kicker: `Order ${order.orderRef}`,
        title: order.serviceTitle,
        size: 'sm',
        bodyHtml: `
          <dl class="pf-receipt-grid" style="margin-top:0">
            <div><dt>Buyer name</dt><dd>${esc(order.buyerName)}</dd></div>
            <div><dt>Amount</dt><dd class="tabular">${esc(order.priceType === 'fixed' ? S.formatMoney(order.amount, order.currency) : (order.priceType === 'free' ? 'Free' : 'Quote'))}</dd></div>
            <div><dt>Email</dt><dd>${esc(order.buyerEmail)}</dd></div>
            <div><dt>Phone / WhatsApp</dt><dd>${esc(order.buyerPhone)}</dd></div>
            <div><dt>Payment method</dt><dd>${esc(String(order.paymentMethod || '').toUpperCase())}</dd></div>
            <div><dt>Traffic source</dt><dd>${esc(srcLabel(order.source))}</dd></div>
            <div><dt>Preferred start</dt><dd>${esc(order.preferredStart || 'Flexible')}</dd></div>
            <div><dt>Order date</dt><dd>${esc(formatTimeShort(order.createdAt))}</dd></div>
          </dl>
          ${order.goalNote ? `<div class="db-od-note"><b>Buyer note / brief</b><p>${esc(order.goalNote)}</p></div>` : ''}
          <div class="pf-field" style="margin-top:14px">
            <label for="odStatusSel">Fulfillment status</label>
            <select id="odStatusSel">
              ${Object.entries(statusLabels).map(([k, l]) => `<option value="${k}" ${order.fulfillmentStatus === k ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="pf-receipt-actions" style="margin-top:16px">
            ${wa ? `<a class="btn btn-clay" href="${esc(wa)}" target="_blank" rel="noopener">Message on WhatsApp</a>` : ''}
            <button type="button" class="btn btn-ghost" id="odCopyEmail">Copy email</button>
            <button type="button" class="btn btn-ghost" id="odDelete" style="color:#B91C1C;border-color:#FECACA">Delete</button>
          </div>`,
        onMount(wrap, close) {
          wrap.querySelector('#odStatusSel').onchange = async (e) => {
            await S.updateOrderStatus(creatorRec.username, order.id, e.target.value);
            showToast('Status updated');
            renderLiveWorkspace();
          };
          wrap.querySelector('#odCopyEmail').onclick = () => copyText(order.buyerEmail, 'Buyer email copied');
          wrap.querySelector('#odDelete').onclick = async () => {
            await S.deleteOrder(creatorRec.username, order.id);
            close();
            showToast('Order removed');
            renderLiveWorkspace();
          };
        },
      });
    }

    function openServiceEditorModal(existing) {
      const s = existing || {
        title: '',
        category: 'Core',
        shortDesc: '',
        deliverables: [],
        priceType: 'fixed',
        priceAmount: '',
        currency: curCode,
        duration: '',
        spotsLabel: '',
        buyLabel: 'Buy now',
        featured: false,
        active: true,
      };
      openModal({
        kicker: existing ? 'Edit service' : 'New service',
        title: existing ? s.title : 'Add a service or package',
        bodyHtml: `
          <form id="svcEditForm" class="pf-co-form">
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="seTitle">Service title *</label>
                <input id="seTitle" required value="${esc(s.title)}" placeholder="e.g. Brand Strategy Sprint">
              </div>
              <div class="pf-field">
                <label for="seCat">Category</label>
                <input id="seCat" value="${esc(s.category || 'Core')}" placeholder="e.g. Coaching, Design, Audit">
              </div>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="seType">Pricing style</label>
                <select id="seType">
                  <option value="fixed" ${s.priceType === 'fixed' ? 'selected' : ''}>Fixed price</option>
                  <option value="free" ${s.priceType === 'free' ? 'selected' : ''}>Free call / session</option>
                  <option value="custom" ${s.priceType === 'custom' ? 'selected' : ''}>Custom quote</option>
                </select>
              </div>
              <div class="pf-field">
                <label for="sePrice">Price (${esc(s.currency || curCode)})</label>
                <input id="sePrice" inputmode="decimal" value="${esc(s.priceType === 'fixed' ? s.priceAmount : '')}" placeholder="e.g. 499">
              </div>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="seDur">Duration / delivery</label>
                <input id="seDur" value="${esc(s.duration || '')}" placeholder="e.g. 4 weeks, 90 min, 7 days">
              </div>
              <div class="pf-field">
                <label for="seSpots">Availability note</label>
                <input id="seSpots" value="${esc(s.spotsLabel || '')}" placeholder="e.g. 3 spots left">
              </div>
            </div>
            <div class="pf-field">
              <label for="seDesc">Short description</label>
              <textarea id="seDesc" rows="2" placeholder="What outcome does this service deliver?">${esc(s.shortDesc || '')}</textarea>
            </div>
            <div class="pf-field">
              <label for="seDel">What’s included (one deliverable per line)</label>
              <textarea id="seDel" rows="3" placeholder="Weekly strategy call&#10;Custom plan&#10;Direct support">${esc((s.deliverables || []).join('\n'))}</textarea>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="seBtn">Button label</label>
                <input id="seBtn" value="${esc(s.buyLabel || 'Buy now')}" placeholder="Buy now">
              </div>
              <div class="pf-field" style="align-content:end">
                <label class="wiz-toggle" style="padding:10px 0">
                  <input type="checkbox" id="seFeat" ${s.featured ? 'checked' : ''}>
                  <span>Highlight as featured offer</span>
                </label>
              </div>
            </div>
            <button type="submit" class="btn btn-clay pf-submit-btn">${existing ? 'Save service changes' : 'Add service to portfolio'}</button>
          </form>`,
        onMount(wrap, close) {
          wrap.querySelector('#svcEditForm').onsubmit = async (e) => {
            e.preventDefault();
            const title = wrap.querySelector('#seTitle').value.trim();
            if (!title) return;
            const priceType = wrap.querySelector('#seType').value;
            const item = S.normalizeService(
              {
                id: existing ? existing.id : S.uid('svc'),
                title,
                category: wrap.querySelector('#seCat').value.trim() || 'Core',
                priceType,
                priceAmount: priceType === 'fixed' ? S.parseNumericAmount(wrap.querySelector('#sePrice').value) : 0,
                currency: s.currency || curCode,
                duration: wrap.querySelector('#seDur').value.trim(),
                spotsLabel: wrap.querySelector('#seSpots').value.trim(),
                shortDesc: wrap.querySelector('#seDesc').value.trim(),
                deliverables: S.ensureDeliverables(wrap.querySelector('#seDel').value),
                buyLabel: wrap.querySelector('#seBtn').value.trim() || 'Buy now',
                featured: wrap.querySelector('#seFeat').checked,
                active: existing ? existing.active !== false : true,
                sortOrder: existing ? existing.sortOrder : (creator.services || []).length,
              },
              0,
              curCode
            );
            const list = (creator.services || []).slice();
            if (existing) {
              const i = list.findIndex((x) => x.id === existing.id);
              if (i >= 0) list[i] = item;
            } else {
              list.push(item);
            }
            await S.saveCreator(username, { services: list });
            close();
            showToast(existing ? 'Service updated' : 'Service added');
            renderLiveWorkspace();
          };
        },
      });
    }

    function openWorkEditorModal(existing) {
      const it = existing || {
        title: '', category: 'Case study', client: '', year: String(new Date().getFullYear()),
        summary: '', challenge: '', outcome: '', metrics: '', coverTone: 'sand', externalUrl: '',
      };
      openModal({
        kicker: existing ? 'Edit case study' : 'New case study',
        title: existing ? it.title : 'Add portfolio project',
        bodyHtml: `
          <form id="wkEditForm" class="pf-co-form">
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="wkTitle">Project title *</label>
                <input id="wkTitle" required value="${esc(it.title)}" placeholder="e.g. Executive Fitness Reset">
              </div>
              <div class="pf-field">
                <label for="wkCat">Category</label>
                <input id="wkCat" value="${esc(it.category)}" placeholder="e.g. Transformation, Design, Growth">
              </div>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="wkClient">Client / brand</label>
                <input id="wkClient" value="${esc(it.client)}" placeholder="e.g. Emily R., Acme Studio">
              </div>
              <div class="pf-field">
                <label for="wkYear">Year</label>
                <input id="wkYear" value="${esc(it.year)}" placeholder="2026">
              </div>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="wkMetric">Headline metric</label>
                <input id="wkMetric" value="${esc(it.metrics)}" placeholder="e.g. -9 kg in 10 weeks, +3.2× ROAS">
              </div>
              <div class="pf-field">
                <label for="wkTone">Card tone</label>
                <select id="wkTone">
                  ${[['sand', 'Warm sand'], ['clay', 'Terracotta'], ['ink', 'Espresso dark'], ['sage', 'Muted sage'], ['amber', 'Warm amber']].map(([v, l]) => `<option value="${v}" ${it.coverTone === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="pf-field">
              <label for="wkSum">Short summary</label>
              <textarea id="wkSum" rows="2" placeholder="One-sentence overview shown on the grid card.">${esc(it.summary)}</textarea>
            </div>
            <div class="pf-form-grid2">
              <div class="pf-field">
                <label for="wkChal">The challenge</label>
                <textarea id="wkChal" rows="2" placeholder="Where the client started...">${esc(it.challenge)}</textarea>
              </div>
              <div class="pf-field">
                <label for="wkOut">The outcome</label>
                <textarea id="wkOut" rows="2" placeholder="Concrete results achieved...">${esc(it.outcome)}</textarea>
              </div>
            </div>
            <div class="pf-field">
              <label for="wkUrl">External link (optional)</label>
              <input id="wkUrl" value="${esc(it.externalUrl)}" placeholder="https://...">
            </div>
            <button type="submit" class="btn btn-clay pf-submit-btn">${existing ? 'Save case study' : 'Publish case study'}</button>
          </form>`,
        onMount(wrap, close) {
          wrap.querySelector('#wkEditForm').onsubmit = async (e) => {
            e.preventDefault();
            const title = wrap.querySelector('#wkTitle').value.trim();
            if (!title) return;
            const entry = S.normalizePortfolioItem({
              id: existing ? existing.id : S.uid('work'),
              title,
              category: wrap.querySelector('#wkCat').value.trim() || 'Case study',
              client: wrap.querySelector('#wkClient').value.trim(),
              year: wrap.querySelector('#wkYear').value.trim(),
              metrics: wrap.querySelector('#wkMetric').value.trim(),
              coverTone: wrap.querySelector('#wkTone').value,
              summary: wrap.querySelector('#wkSum').value.trim(),
              challenge: wrap.querySelector('#wkChal').value.trim(),
              outcome: wrap.querySelector('#wkOut').value.trim(),
              externalUrl: wrap.querySelector('#wkUrl').value.trim(),
            }, 0);
            const list = (creator.portfolioItems || []).slice();
            if (existing) {
              const i = list.findIndex((x) => x.id === existing.id);
              if (i >= 0) list[i] = entry;
            } else {
              list.unshift(entry);
            }
            await S.saveCreator(username, { portfolioItems: list });
            close();
            showToast(existing ? 'Case study updated' : 'Case study added');
            renderLiveWorkspace();
          };
        },
      });
    }
  }

  /* ---------------- Wire Everything Up ---------------- */
  window.__enpageRenderLiveWorkspace = renderLiveWorkspace;

  if ($('creatorRoot')) {
    initCreatorPortfolio();
  }

  if ($('liveWorkspace')) {
    mountWizardMultiServiceHelper();
    if (!$('liveWorkspace').hidden) {
      renderLiveWorkspace();
    }
    // Live cross-tab updates when a visitor views the portfolio or buys a service!
    window.addEventListener('storage', (e) => {
      if (
        (e.key === S.KEYS.orders || e.key === S.KEYS.analytics || e.key === S.KEYS.pages) &&
        !$('liveWorkspace').hidden
      ) {
        renderLiveWorkspace();
      }
    });
  }
})();

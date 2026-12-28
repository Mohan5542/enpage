/* ==========================================================================
   Enpage Portfolio, YouTube Showcase, Service Storefront, Checkout,
   Blueprint Live Demo & Creator Dashboard Managers (v51)
   Depends on: assets/store.js (EnpageStore)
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
      timeline: 'Starts within 5 days · Weekly calls',
      idealFor: 'Clients ready for structured 1:1 guidance and steady accountability',
      priceType: 'fixed',
      priceAmount: 499,
      spotsLabel: '5 spots left',
      shortDesc: 'Personalized weekly coaching, clear action plan, and direct chat support tailored to your goals.',
      deliverables: ['Weekly 1:1 strategy calls', 'Custom roadmap & check-ins', 'Direct WhatsApp/chat support', 'Progress tracking templates'],
      note: 'Reschedule before kickoff at no extra cost.',
      buyLabel: 'Buy now',
    },
    audit: {
      title: 'Strategy Audit & Roadmap',
      category: 'Consulting',
      duration: '90 min session',
      timeline: '48-hour prep + live walkthrough',
      idealFor: 'People who want fast, honest clarity before committing long-term',
      priceType: 'fixed',
      priceAmount: 149,
      spotsLabel: 'Open this week',
      shortDesc: 'A focused deep-dive review with actionable fixes you can execute immediately.',
      deliverables: ['90-minute live review call', 'Recorded session summary', 'Written 30-day action plan', '7-day follow-up Q&A'],
      note: 'Recording and action checklist delivered right after our call.',
      buyLabel: 'Book & pay',
    },
    retainer: {
      title: 'Monthly Growth Retainer',
      category: 'Done-for-you',
      duration: 'Monthly',
      timeline: 'Ongoing weekly execution',
      idealFor: 'Teams or founders who want hands-on execution without hiring full-time',
      priceType: 'fixed',
      priceAmount: 1200,
      spotsLabel: '2 client slots left',
      shortDesc: 'Ongoing hands-on execution, weekly reporting, and priority turnaround every month.',
      deliverables: ['Dedicated weekly sprints', 'Async Slack/WhatsApp access', 'Monthly performance report', 'Flexible renewal'],
      note: 'No multi-month lock-in — renew monthly.',
      buyLabel: 'Reserve slot',
    },
    workshop: {
      title: 'Live Group Workshop',
      category: 'Workshop',
      duration: '1-day live',
      timeline: 'Instant replay + templates included',
      idealFor: 'Learners who enjoy practical walkthroughs, templates, and live Q&A',
      priceType: 'fixed',
      priceAmount: 49,
      spotsLabel: '12 seats left',
      shortDesc: 'Interactive live training with templates, real examples, and live Q&A.',
      deliverables: ['Live 2-hour session', 'Full replay access', 'Downloadable workbook', 'Live Q&A segment'],
      note: 'Lifetime access to the session recording and workbook.',
      buyLabel: 'Grab a seat',
    },
    discovery: {
      title: 'Free Discovery Call',
      category: 'Intro call',
      duration: '20 min call',
      timeline: 'Same-week scheduling',
      idealFor: 'Anyone exploring the right package before placing an order',
      priceType: 'free',
      priceAmount: 0,
      spotsLabel: 'Limited weekly slots',
      shortDesc: 'Quick clarity call to discuss your goals and match you to the right service.',
      deliverables: ['20-minute intro video call', 'Honest recommendation', 'No pressure next steps'],
      note: 'No obligation — come with 1 or 2 questions.',
      buyLabel: 'Book free call',
    },
  };

  /* ---------------- Editorial SVG Artwork Generator (No External Broken URLs) ---------------- */
  function makeArtDataUri(paletteIdx, label, subtitle) {
    const palettes = [
      { bg1: '#F5EAD8', bg2: '#E5D2B5', fg: '#1C1917', acc: '#C2410C', soft: 'rgba(194,65,12,0.14)' },
      { bg1: '#231D18', bg2: '#15110E', fg: '#FAF6EF', acc: '#F59E0B', soft: 'rgba(245,158,11,0.18)' },
      { bg1: '#E2E9E0', bg2: '#C7D5C4', fg: '#1C241B', acc: '#3F6212', soft: 'rgba(63,98,18,0.14)' },
      { bg1: '#F8E3C6', bg2: '#ECC490', fg: '#2A1C07', acc: '#9A3412', soft: 'rgba(154,52,18,0.16)' },
      { bg1: '#EFE6DC', bg2: '#DFCEBC', fg: '#1C1917', acc: '#B45309', soft: 'rgba(180,83,9,0.15)' },
    ];
    const p = palettes[Math.abs(Number(paletteIdx) || 0) % palettes.length];
    const cleanLbl = String(label || '').replace(/[<>&"]/g, '').slice(0, 34);
    const cleanSub = String(subtitle || '').replace(/[<>&"]/g, '').slice(0, 42);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs>
      <rect width="800" height="500" fill="url(#g)"/>
      <circle cx="640" cy="110" r="170" fill="${p.soft}"/>
      <rect x="48" y="48" width="704" height="404" rx="22" fill="none" stroke="${p.fg}" stroke-opacity="0.14" stroke-width="1.5"/>
      <path d="M520 390 C560 270 670 230 740 280" fill="none" stroke="${p.acc}" stroke-width="3" stroke-opacity="0.48"/>
      <path d="M470 415 C540 315 650 285 745 340" fill="none" stroke="${p.fg}" stroke-width="1.5" stroke-opacity="0.22"/>
      <circle cx="96" cy="76" r="9" fill="${p.acc}"/>
      <text x="84" y="136" font-family="Georgia,serif" font-size="38" font-weight="600" fill="${p.fg}">${cleanLbl}</text>
      <text x="84" y="178" font-family="sans-serif" font-size="18" font-weight="600" fill="${p.fg}" fill-opacity="0.68">${cleanSub}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  /* ---------------- Utilities ---------------- */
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
    if (/^(javascript|vbscript|data:text\/html):/i.test(s)) return '';
    if (/^(https?:\/\/|data:image\/)/i.test(s)) return s;
    return 'https://' + s;
  }

  function safeSocialUrl(url, kind) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^(javascript|vbscript|data:):/i.test(s)) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith('@') || (!s.includes('.') && !s.includes('/'))) {
      const h = s.replace(/^@/, '');
      if (kind === 'ig') return `https://instagram.com/${h}`;
      if (kind === 'yt') return `https://youtube.com/@${h}`;
      if (kind === 'li') return `https://linkedin.com/in/${h}`;
    }
    return 'https://' + s;
  }

  function videoThumbSrc(v) {
    if (v && v.thumbUrl) return safeHttpUrl(v.thumbUrl);
    const vid = v && v.videoId ? String(v.videoId) : '';
    if (vid && !vid.startsWith('blueprint_') && !vid.startsWith('starter_')) {
      return S.youTubeThumb(vid);
    }
    return makeArtDataUri(1, (v && v.title) || 'YouTube Video', (v && v.category) || 'Video Showcase');
  }

  /* ---------------- Browser Image Compression & Unified Image Picker ---------------- */
  function compressImageFile(file, maxDim) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        return reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the selected image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Image format could not be processed.'));
        img.onload = () => {
          const cap = maxDim || 1080;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) return reject(new Error('Invalid image dimensions.'));
          if (w > cap || h > cap) {
            if (w >= h) {
              h = Math.round((h * cap) / w);
              w = cap;
            } else {
              w = Math.round((w * cap) / h);
              h = cap;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          let quality = 0.82;
          let out = canvas.toDataURL('image/jpeg', quality);
          // Keep output compact so localStorage stays responsive
          while (out.length > 260000 && quality > 0.45) {
            quality -= 0.12;
            out = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderImagePickerMarkup(opts) {
    const id = opts.id;
    const val = opts.value || '';
    const isAvatar = Boolean(opts.avatar);
    return `
      <div class="pf-img-picker ${isAvatar ? 'is-avatar' : ''}" data-img-picker="${esc(id)}">
        <div class="pf-img-preview ${val ? 'has-img' : ''}" data-ip-prev>
          ${val ? `<img src="${esc(safeHttpUrl(val))}" alt="Preview" referrerpolicy="no-referrer">` : `<span>${isAvatar ? 'Photo' : 'No cover image'}</span>`}
        </div>
        <div class="pf-img-controls">
          <div class="pf-img-btns">
            <label class="btn btn-ghost db-btn-sm db-file-btn">
              Upload image
              <input type="file" accept="image/*" hidden data-ip-file>
            </label>
            <button type="button" class="db-row-act is-danger" data-ip-clear ${val ? '' : 'hidden'}>Remove</button>
          </div>
          <input type="url" data-ip-url placeholder="Or paste image URL (https://...)" value="${esc(val.startsWith('data:') ? '' : val)}">
          <small class="db-muted" data-ip-status>${val.startsWith('data:') ? 'Uploaded from device (compressed cleanly).' : 'Upload from device or paste any web image URL.'}</small>
        </div>
        <input type="hidden" id="${esc(id)}" value="${esc(val)}">
      </div>`;
  }

  function bindImagePicker(scopeEl, id, maxDim, onChange) {
    const root = (scopeEl || document).querySelector(`[data-img-picker="${id}"]`);
    if (!root) return;
    const hidden = root.querySelector(`#${id}`);
    const urlInp = root.querySelector('[data-ip-url]');
    const fileInp = root.querySelector('[data-ip-file]');
    const prev = root.querySelector('[data-ip-prev]');
    const clearBtn = root.querySelector('[data-ip-clear]');
    const status = root.querySelector('[data-ip-status]');
    const isAvatar = root.classList.contains('is-avatar');

    const updatePreview = (nextVal, msg) => {
      hidden.value = nextVal || '';
      clearBtn.hidden = !nextVal;
      prev.classList.toggle('has-img', Boolean(nextVal));
      if (nextVal) {
        prev.innerHTML = `<img src="${esc(safeHttpUrl(nextVal))}" alt="Preview" referrerpolicy="no-referrer">`;
        const img = prev.querySelector('img');
        if (img) {
          img.onerror = () => {
            prev.innerHTML = '<span>Image URL failed to load</span>';
          };
        }
      } else {
        prev.innerHTML = `<span>${isAvatar ? 'Photo' : 'No cover image'}</span>`;
      }
      if (msg && status) status.textContent = msg;
      if (typeof onChange === 'function') onChange(hidden.value);
    };

    urlInp.addEventListener('input', () => {
      const v = urlInp.value.trim();
      updatePreview(v, v ? 'Using pasted image URL.' : 'Upload from device or paste any web image URL.');
    });

    fileInp.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (status) status.textContent = 'Optimizing image...';
      try {
        const dataUri = await compressImageFile(f, maxDim || 1080);
        urlInp.value = '';
        const kb = Math.round((dataUri.length * 3) / 4 / 1024);
        updatePreview(dataUri, `Uploaded from device (${kb} KB).`);
        showToast('Image ready');
      } catch (err) {
        if (status) status.textContent = err.message || 'Could not process image.';
        showToast(err.message || 'Image error');
      }
      fileInp.value = '';
    });

    clearBtn.onclick = () => {
      urlInp.value = '';
      updatePreview('', 'Image removed.');
    };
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

  function openConfirmModal({ title, message, confirmLabel, onConfirm }) {
    openModal({
      kicker: 'Confirm action',
      title: title || 'Are you sure?',
      size: 'sm',
      bodyHtml: `
        <p style="font-size:14.5px;color:var(--muted);line-height:1.6;margin:0 0 22px">${esc(message || '')}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost db-btn-sm" id="cfCancel">Cancel</button>
          <button type="button" class="btn btn-clay db-btn-sm" id="cfYes" style="background:#B91C1C;border-color:#B91C1C">${esc(confirmLabel || 'Delete')}</button>
        </div>`,
      onMount(wrap, close) {
        wrap.querySelector('#cfCancel').onclick = close;
        wrap.querySelector('#cfYes').onclick = async () => {
          close();
          if (typeof onConfirm === 'function') await onConfirm();
        };
      },
    });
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

  /* ---------------- Service & Video Aware Chatbot ---------------- */
  window.__enpagePortfolioReply = function (question, creator) {
    const q = String(question || '').toLowerCase();
    const p = creator || {};
    const services = Array.isArray(p.services) ? p.services.filter((s) => s.active !== false) : [];
    const videos = Array.isArray(p.videos) ? p.videos.filter((v) => v.active !== false) : [];
    const isBp = Boolean(p.isBlueprint);
    const first = isBp ? 'the creator' : String(p.name || 'the creator').split(' ')[0];

    if (isBp && /blueprint|demo|how this works|template|structure/.test(q)) {
      return 'This Live Demo shows the exact portfolio structure every creator gets: featured YouTube hero video, image-backed services with detail modals, instant Buy Now checkout, video gallery, case studies, process roadmap, and a live order dashboard — with zero hardcoded personal names.';
    }

    // 1. Custom creator QA
    if (Array.isArray(p.customQa)) {
      for (const item of p.customQa) {
        if (!item || !item.q || !item.a) continue;
        const words = item.q.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 3);
        const hits = words.filter((w) => q.includes(w)).length;
        if (words.length && hits >= Math.min(2, words.length)) return item.a;
      }
    }

    // 2. Video questions
    if (/video|youtube|watch|walkthrough|channel|tour/.test(q)) {
      if (videos.length) {
        const featured = videos.find((v) => v.featured) || videos[0];
        return `${videos.length} YouTube walkthrough${videos.length === 1 ? '' : 's'} are available on this page, starting with "${featured.title}" in the hero showcase. Scroll to Watch & Learn or click Play directly to watch on-page.`;
      }
    }

    // 3. Match a specific service by title
    for (const s of services) {
      const titleLow = s.title.toLowerCase();
      const tokens = titleLow.split(/\s+/).filter((w) => w.length > 3);
      if (q.includes(titleLow) || (tokens.length && tokens.filter((t) => q.includes(t)).length >= Math.min(2, tokens.length))) {
        const price = S.formatServicePrice(s);
        const del = s.deliverables && s.deliverables.length ? ` Includes: ${s.deliverables.slice(0, 3).join(', ')}.` : '';
        const dur = s.duration ? ` Duration: ${s.duration}.` : '';
        return `${s.title} is ${price}.${dur}${del} Click "View details" for full deliverables or "${s.buyLabel || 'Buy now'}" to reserve it right away.`;
      }
    }

    // 4. List all services & prices
    if (/service|offer|package|catalog|list|what do you do|sell|price|cost|rate|fee|how much/.test(q)) {
      if (services.length) {
        const summary = services
          .slice(0, 5)
          .map((s) => `${s.title} (${S.formatServicePrice(s)}${s.duration ? ', ' + s.duration : ''})`)
          .join(' · ');
        return `Current offers: ${summary}. Tap "View details" on any service card to inspect everything included, or "Buy now" for instant checkout.`;
      }
    }

    // 5. Recommend the right service
    if (/recommend|best|which|fit|right for me|start|choose|compare/.test(q)) {
      if (services.length >= 2) {
        const intro = services.find((s) => s.priceType === 'free') || services.slice().sort((a, b) => a.priceAmount - b.priceAmount)[0];
        const flag = services.find((s) => s.featured) || services[0];
        if (intro && flag && intro.id !== flag.id) {
          return `New visitors typically start with "${intro.title}" (${S.formatServicePrice(intro)}), while clients ready for complete implementation pick "${flag.title}" (${S.formatServicePrice(flag)}).`;
        }
      }
      if (services.length === 1) {
        return `"${services[0].title}" (${S.formatServicePrice(services[0])}) is the best place to start right from the Services section.`;
      }
    }

    // 6. Credentials / process / work
    if (/credential|award|experience|certif|work|sample|portfolio|case stud|process|step/.test(q)) {
      const parts = [];
      if (p.yearsExp) parts.push(`${p.yearsExp} experience`);
      if (Array.isArray(p.portfolioItems) && p.portfolioItems.length) {
        parts.push(`${p.portfolioItems.length} featured case stud${p.portfolioItems.length === 1 ? 'y' : 'ies'}`);
      }
      if (Array.isArray(p.processSteps) && p.processSteps.length) {
        parts.push(`a ${p.processSteps.length}-step collaboration roadmap below`);
      }
      if (parts.length) return `This page highlights ${parts.join(', ')}. Click any case study card to inspect the full brief and measurable outcome.`;
    }

    // 7. Availability / booking
    if (/avail|open|slot|spot|book|buy|join|when|reply|response/.test(q)) {
      return `${p.availabilityStatus || 'Accepting new projects'} (next opening: ${p.nextOpening || 'this week'}). ${p.responseTime || 'Fast direct response'}. Click "Buy now" on any service or use the discovery call form below.`;
    }

    if (typeof window.smartCreatorReply === 'function' && !isBp) {
      return window.smartCreatorReply(question, p);
    }
    return `You can inspect any service via "View details", watch any YouTube walkthrough on-page, or message ${first} using the booking form at the bottom.`;
  };

  /* ---------------- Blueprint Live Demo Builder (Zero Personal Names) ---------------- */
  function buildBlueprintDemoCreator() {
    const processSteps = S.defaultProcessSteps();
    const svc1Img = makeArtDataUri(0, 'Service Package 01', 'Flagship 1:1 Program · Hero Cover');
    const svc2Img = makeArtDataUri(1, 'Service Package 02', 'Focused Audit & Strategy Roadmap');
    const svc3Img = makeArtDataUri(2, 'Service Package 03', 'Live Cohort & Practical Toolkit');
    const svc4Img = makeArtDataUri(3, 'Service Package 04', 'Free Discovery Call Slot');

    return {
      isBlueprint: true,
      username: 'live-demo-blueprint',
      name: '[Your Name / Studio]',
      role: '[Your Role / Specialty]',
      location: '[City, Country]',
      currency: 'USD',
      phoneCode: '+1',
      availabilityStatus: 'Availability Badge · e.g. Open for 3 clients',
      nextOpening: 'Next Opening Slot',
      responseTime: 'Reply Speed (e.g. Under 2 hrs)',
      botLanguages: '[Your Spoken Languages]',
      clientsHelped: '120+',
      yearsExp: '6+ yrs',
      headline: 'Your clear value headline goes here, explaining the outcome you deliver.',
      about: 'This interactive layout shows how your creator storefront looks to every visitor: intro video in the hero, image-backed services, case studies, clear workflow, client outcomes, and direct checkout.',
      whatsapp: '',
      instagram: 'https://instagram.com',
      youtube: 'https://youtube.com',
      linkedin: 'https://linkedin.com',
      website: 'https://example.com',
      calendar: '',
      avatarUrl: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="av" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EA580C"/><stop offset="1" stop-color="#B45309"/></linearGradient></defs><rect width="120" height="120" fill="url(#av)"/><circle cx="60" cy="44" r="19" fill="#FAF6EF" fill-opacity="0.92"/><path d="M24 108 C28 79 44 70 60 70 C76 70 92 79 96 108 Z" fill="#FAF6EF" fill-opacity="0.92"/></svg>`),
      services: [
        {
          id: 'bp_svc_1',
          title: 'Service Package 01 · Flagship Program',
          category: 'Core Offer',
          imageUrl: svc1Img,
          idealFor: 'Clients looking for complete, end-to-end execution and ongoing weekly support.',
          shortDesc: 'Primary signature package card showcasing cover photography, clear deliverables, and instant checkout.',
          deliverables: [
            'Weekly 1:1 strategy & review sessions',
            'Custom action roadmap tailored to your goals',
            'Direct messaging support between calls',
            'Shared progress tracker & templates',
          ],
          priceType: 'fixed',
          priceAmount: 499,
          currency: 'USD',
          duration: '8 weeks',
          timeline: 'Onboarding within 48 hours of checkout',
          spotsLabel: '3 slots open',
          note: 'Reschedule before kickoff at no extra cost. Full scope reviewed together on Day 1.',
          buyLabel: 'Buy now',
          featured: true,
          active: true,
          sortOrder: 0,
        },
        {
          id: 'bp_svc_2',
          title: 'Service Package 02 · Focused Audit',
          category: 'Advisory',
          imageUrl: svc2Img,
          idealFor: 'Visitors who want a quick, high-impact diagnostic before a larger engagement.',
          shortDesc: 'Entry paid offer with clear scope, fixed turnaround time, and instant booking.',
          deliverables: [
            '90-minute live teardown & audit call',
            'Recorded walkthrough video for your team',
            'Prioritized 30-day action checklist',
          ],
          priceType: 'fixed',
          priceAmount: 149,
          currency: 'USD',
          duration: '90 min',
          timeline: '48h prep + recorded debrief',
          spotsLabel: 'This week',
          note: 'Includes 7-day async follow-up Q&A after the session.',
          buyLabel: 'Buy now',
          featured: false,
          active: true,
          sortOrder: 1,
        },
        {
          id: 'bp_svc_3',
          title: 'Service Package 03 · Group Sprint',
          category: 'Workshop',
          imageUrl: svc3Img,
          idealFor: 'Learners and teams wanting live training, templates, and guided implementation.',
          shortDesc: 'Scalable workshop or cohort offer with seat availability and instant digital delivery.',
          deliverables: [
            'Live interactive implementation session',
            'Lifetime access to video replay',
            'Downloadable templates & worksheets',
          ],
          priceType: 'fixed',
          priceAmount: 79,
          currency: 'USD',
          duration: '2 hours live',
          timeline: 'Next cohort starting soon',
          spotsLabel: '10 seats left',
          note: 'Replay and templates unlocked immediately after confirmation.',
          buyLabel: 'Grab a seat',
          featured: false,
          active: true,
          sortOrder: 2,
        },
        {
          id: 'bp_svc_4',
          title: 'Service Package 04 · Intro Discovery Call',
          category: 'Intro call',
          imageUrl: svc4Img,
          idealFor: 'Prospective clients who want to clarify fit before choosing a paid service.',
          shortDesc: 'Zero-friction free call option captured directly into your dashboard Leads & Orders list.',
          deliverables: [
            '20-minute 1:1 clarity call',
            'Honest recommendation on best-fit package',
            'Clear next steps with zero obligation',
          ],
          priceType: 'free',
          priceAmount: 0,
          currency: 'USD',
          duration: '20 min',
          timeline: 'Instant slot confirmation',
          spotsLabel: 'Open',
          note: 'Booked leads appear immediately inside your Creator Workspace.',
          buyLabel: 'Book free call',
          featured: false,
          active: true,
          sortOrder: 3,
        },
      ],
      videos: [
        {
          id: 'bp_vid_1',
          videoId: 'blueprint_v1',
          youtubeUrl: '',
          thumbUrl: makeArtDataUri(1, 'Featured Video 01', 'Paste Any YouTube URL in Dashboard'),
          title: 'Featured Intro Video · How This Methodology Works',
          description: 'Paste any YouTube watch, Shorts, or share link in your dashboard to pin your intro video directly inside the hero.',
          category: 'Introduction',
          duration: '3:20',
          linkedServiceId: 'bp_svc_1',
          featured: true,
          active: true,
          sortOrder: 0,
        },
        {
          id: 'bp_vid_2',
          videoId: 'blueprint_v2',
          thumbUrl: makeArtDataUri(0, 'Video Gallery Slot 02', 'Case Walkthrough & Visual Proof'),
          title: 'Video 02 · Inside a Real Project Deliverable',
          description: 'Link any gallery video straight to its matching service so viewers can move from watching to buying in one tap.',
          category: 'Walkthrough',
          duration: '5:45',
          linkedServiceId: 'bp_svc_2',
          featured: false,
          active: true,
          sortOrder: 1,
        },
        {
          id: 'bp_vid_3',
          videoId: 'blueprint_v3',
          thumbUrl: makeArtDataUri(2, 'Video Gallery Slot 03', 'Client Answers & Onboarding Preview'),
          title: 'Video 03 · What Happens After You Book',
          description: 'Build immediate trust by showing new visitors your process, communication style, and studio setup on video.',
          category: 'Overview',
          duration: '4:10',
          linkedServiceId: 'bp_svc_4',
          featured: false,
          active: true,
          sortOrder: 2,
        },
      ],
      portfolioItems: [
        {
          id: 'bp_work_1',
          title: 'Case Study Slot 01 · Measurable Client Transformation',
          category: 'Transformation',
          client: 'Client Industry Sector',
          year: '2026',
          imageUrl: makeArtDataUri(1, 'Case Study 01', 'Upload Cover Photo or Use Metric Card'),
          metrics: '+180% Outcome Metric',
          coverTone: 'ink',
          summary: 'Showcase project covers, before-and-after metrics, and a clickable modal with challenge & outcome details.',
          challenge: 'Explain the client bottleneck before starting — unclear positioning, inconsistent workflow, or stalled growth.',
          outcome: 'Detail concrete deliverables shipped and the measurable result achieved within the agreed timeline.',
          externalUrl: '',
        },
        {
          id: 'bp_work_2',
          title: 'Case Study Slot 02 · Strategy & Delivery System',
          category: 'Consulting',
          client: 'Growth Team Sector',
          year: '2026',
          imageUrl: makeArtDataUri(0, 'Case Study 02', 'Click to Open Full Case Modal'),
          metrics: '10 Weeks · Live Launch',
          coverTone: 'sand',
          summary: 'Every portfolio item opens in a structured lightbox with a direct button to book a similar engagement.',
          challenge: 'Summarize constraints, timeline targets, and what needed restructuring first.',
          outcome: 'Highlight lasting improvements the client continues to benefit from after handoff.',
          externalUrl: '',
        },
        {
          id: 'bp_work_3',
          title: 'Case Study Slot 03 · Creative Portfolio Showcase',
          category: 'Execution',
          client: 'Independent Brand',
          year: '2026',
          imageUrl: makeArtDataUri(3, 'Case Study 03', 'Filterable by Project Category'),
          metrics: '4.8x ROI Achieved',
          coverTone: 'amber',
          summary: 'Filterable work categories keep multi-disciplinary portfolios organized without visual clutter.',
          challenge: 'Describe the initial baseline and key technical or creative hurdles.',
          outcome: 'Present verified metrics and tangible business impact clearly.',
          externalUrl: '',
        },
      ],
      credentials: [
        { id: 'c1', label: 'Credential Slot 01', detail: 'Certification or Accreditation' },
        { id: 'c2', label: 'Track Record 02', detail: 'Years of Practice & Clients Served' },
        { id: 'c3', label: 'Featured In 03', detail: 'Publication, Podcast, or Award' },
        { id: 'c4', label: 'Specialty Focus 04', detail: 'Core Method or Niche Expertise' },
      ],
      processSteps,
      resultsList: [
        { outcome: 'Testimonial Quote 01 — Replace with a verified client review describing their before state, your process, and the outcome achieved.', client: 'Client Role · Industry Sector', timeframe: '8 weeks' },
        { outcome: 'Testimonial Quote 02 — Visitors see social proof immediately after reviewing your services, videos, and step-by-step workflow.', client: 'Founder Role · Advisory Client', timeframe: '90-day sprint' },
        { outcome: 'Testimonial Quote 03 — Concise outcome-driven quotes build confidence right before visitors reach the FAQ and booking section.', client: 'Client Category · Program 01', timeframe: '6 weeks' },
      ],
      guarantees: S.defaultGuarantees(),
      customQa: [
        { q: 'How does a visitor buy a service on this page?', a: 'Clicking Buy Now on any service opens the on-page checkout modal. Orders record buyer contact details, service purchased, amount, and payment method straight into your dashboard.' },
        { q: 'Can a creator add, edit, or delete services and images anytime?', a: 'Yes — inside your dashboard Services & portfolio tab, you can upload device photos or paste URLs, add unlimited services, reorder, hide, edit, or safely delete any offer.' },
        { q: 'How do YouTube videos get added to the portfolio?', a: 'Paste any YouTube watch, Shorts, or share link inside the YouTube Videos manager. Enpage extracts the thumbnail automatically, plays the video cleanly in a lightbox, and can pin one featured video in the hero.' },
        { q: 'Does this blueprint contain real personal names?', a: 'No — the Live Demo uses clean structural labels only so you can inspect the exact layout, hierarchy, and interactive flows clearly.' },
      ],
    };
  }

  /* ==========================================================================
     PART 0.5: REUSABLE CREATOR EDITOR MODALS (Profile, Services, Videos, Work, Process, Results)
     ========================================================================== */
  function syncUserRecordFromCreator(username, saved) {
    try {
      const sessRaw = JSON.parse(localStorage.getItem('enpage_session') || 'null');
      const sessEmail = typeof sessRaw === 'string' ? sessRaw : (sessRaw && sessRaw.email) || '';
      const usersMap = JSON.parse(localStorage.getItem('enpage_users') || '{}');
      const targetEmail = (saved && saved.email) || sessEmail;
      if (targetEmail && usersMap[targetEmail]) {
        usersMap[targetEmail].name = saved.name || usersMap[targetEmail].name;
        usersMap[targetEmail].details = Object.assign({}, usersMap[targetEmail].details || {}, saved, { username });
        localStorage.setItem('enpage_users', JSON.stringify(usersMap));
      }
      const helloEl = $('hello');
      if (helloEl && saved && saved.name) {
        helloEl.textContent = 'Hello, ' + saved.name;
      }
    } catch {}
  }

  function openProfileEditorModal(username, creator, onSaved) {
    const c = creator || {};
    openModal({
      kicker: 'Creator profile & hero',
      title: 'Edit profile, photo & links',
      size: 'lg',
      bodyHtml: `
        <form id="pfProfEditForm" class="pf-co-form">
          <div class="pf-field">
            <label>Profile photo / brand avatar</label>
            ${renderImagePickerMarkup({ id: 'peAvatar', value: c.avatarUrl || '', avatar: true })}
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peName">Full name / studio *</label>
              <input id="peName" required value="${esc(c.name || '')}" placeholder="Your name or studio">
            </div>
            <div class="pf-field">
              <label for="peRole">Role / specialty *</label>
              <input id="peRole" required value="${esc(c.role || '')}" placeholder="e.g. Online Fitness Coach">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peLoc">City / location</label>
              <input id="peLoc" value="${esc(c.location || c.city || c.countryName || '')}" placeholder="e.g. Bengaluru, India">
            </div>
            <div class="pf-field">
              <label for="peLang">Spoken languages</label>
              <input id="peLang" value="${esc(c.botLanguages || '')}" placeholder="e.g. English, Hindi">
            </div>
          </div>
          <div class="pf-field">
            <label for="peHead">Hero headline *</label>
            <input id="peHead" required value="${esc(c.headline || '')}" placeholder="Clear promise explaining who you help and the result you deliver">
          </div>
          <div class="pf-field">
            <label for="peAbout">Bio / intro paragraph</label>
            <textarea id="peAbout" rows="3" placeholder="Briefly describe how you work with clients...">${esc(c.about || '')}</textarea>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peAvail">Availability badge</label>
              <input id="peAvail" value="${esc(c.availabilityStatus || '')}" placeholder="e.g. Open for 5 new clients">
            </div>
            <div class="pf-field">
              <label for="peNext">Next opening</label>
              <input id="peNext" value="${esc(c.nextOpening || '')}" placeholder="e.g. This week">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peResp">Response time</label>
              <input id="peResp" value="${esc(c.responseTime || '')}" placeholder="e.g. Replies within 2 hours">
            </div>
            <div class="pf-field">
              <label for="peClients">Clients helped / proof stat</label>
              <input id="peClients" value="${esc(c.clientsHelped || '')}" placeholder="e.g. 50+ clients">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peWa">WhatsApp number (with country code)</label>
              <input id="peWa" value="${esc(c.whatsapp || '')}" placeholder="e.g. +91 98765 43210">
            </div>
            <div class="pf-field">
              <label for="peCal">Booking calendar link (optional)</label>
              <input id="peCal" value="${esc(c.calendar || '')}" placeholder="https://cal.com/your-name">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peIg">Instagram handle or URL</label>
              <input id="peIg" value="${esc(c.instagram || '')}" placeholder="https://instagram.com/...">
            </div>
            <div class="pf-field">
              <label for="peYt">YouTube channel URL</label>
              <input id="peYt" value="${esc(c.youtube || '')}" placeholder="https://youtube.com/@...">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peLi">LinkedIn URL</label>
              <input id="peLi" value="${esc(c.linkedin || '')}" placeholder="https://linkedin.com/in/...">
            </div>
            <div class="pf-field">
              <label for="peWeb">Website URL</label>
              <input id="peWeb" value="${esc(c.website || '')}" placeholder="https://...">
            </div>
          </div>
          <button type="submit" class="btn btn-clay pf-submit-btn">Save profile changes</button>
        </form>`,
      onMount(wrap, close) {
        bindImagePicker(wrap, 'peAvatar', 512);
        wrap.querySelector('#pfProfEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const name = wrap.querySelector('#peName').value.trim();
          const headline = wrap.querySelector('#peHead').value.trim();
          if (!name || !headline) return;
          const locVal = wrap.querySelector('#peLoc').value.trim();
          const waVal = wrap.querySelector('#peWa').value.trim();
          const saved = await S.saveCreator(username, {
            avatarUrl: wrap.querySelector('#peAvatar').value.trim(),
            name,
            role: wrap.querySelector('#peRole').value.trim() || 'Online Coach & Specialist',
            location: locVal,
            city: locVal,
            botLanguages: wrap.querySelector('#peLang').value.trim(),
            headline,
            about: wrap.querySelector('#peAbout').value.trim(),
            availabilityStatus: wrap.querySelector('#peAvail').value.trim(),
            nextOpening: wrap.querySelector('#peNext').value.trim(),
            responseTime: wrap.querySelector('#peResp').value.trim(),
            clientsHelped: wrap.querySelector('#peClients').value.trim(),
            whatsapp: waVal,
            calendar: safeHttpUrl(wrap.querySelector('#peCal').value),
            instagram: safeSocialUrl(wrap.querySelector('#peIg').value, 'ig'),
            youtube: safeSocialUrl(wrap.querySelector('#peYt').value, 'yt'),
            linkedin: safeSocialUrl(wrap.querySelector('#peLi').value, 'li'),
            website: safeHttpUrl(wrap.querySelector('#peWeb').value),
          });
          syncUserRecordFromCreator(username, saved);
          close();
          showToast('Profile updated');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openServiceEditorModal(username, creator, existing, onSaved) {
    const curCode = (creator && creator.currency) || 'USD';
    const s = existing || {
      title: '',
      category: 'Core',
      imageUrl: '',
      idealFor: '',
      shortDesc: '',
      deliverables: [],
      priceType: 'fixed',
      priceAmount: '',
      currency: curCode,
      duration: '',
      timeline: '',
      spotsLabel: '',
      note: '',
      buyLabel: 'Buy now',
      featured: false,
      active: true,
    };
    openModal({
      kicker: existing ? 'Edit service' : 'New service',
      title: existing ? s.title : 'Add a service or package',
      size: 'lg',
      bodyHtml: `
        <form id="svcEditForm" class="pf-co-form">
          <div class="pf-field">
            <label>Service cover image (optional)</label>
            ${renderImagePickerMarkup({ id: 'seImg', value: s.imageUrl || '' })}
          </div>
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
              <label for="seDur">Duration / format</label>
              <input id="seDur" value="${esc(s.duration || '')}" placeholder="e.g. 4 weeks, 90 min, 7 days">
            </div>
            <div class="pf-field">
              <label for="seSpots">Availability note</label>
              <input id="seSpots" value="${esc(s.spotsLabel || '')}" placeholder="e.g. 3 spots left">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="seIdeal">Who this is best for</label>
              <input id="seIdeal" value="${esc(s.idealFor || '')}" placeholder="e.g. Founders launching a new offer">
            </div>
            <div class="pf-field">
              <label for="seTime">Delivery timeline</label>
              <input id="seTime" value="${esc(s.timeline || '')}" placeholder="e.g. Onboarding within 48h">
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
          <div class="pf-field">
            <label for="seNote">Pre-checkout guarantee / FAQ note (optional)</label>
            <input id="seNote" value="${esc(s.note || '')}" placeholder="e.g. Reschedule before kickoff at no extra cost">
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
        bindImagePicker(wrap, 'seImg', 1080);
        wrap.querySelector('#svcEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const title = wrap.querySelector('#seTitle').value.trim();
          if (!title) return;
          const fresh = (await S.getCreator(username)) || creator;
          const priceType = wrap.querySelector('#seType').value;
          const item = S.normalizeService(
            {
              id: existing ? existing.id : S.uid('svc'),
              title,
              category: wrap.querySelector('#seCat').value.trim() || 'Core',
              imageUrl: wrap.querySelector('#seImg').value.trim(),
              idealFor: wrap.querySelector('#seIdeal').value.trim(),
              timeline: wrap.querySelector('#seTime').value.trim(),
              note: wrap.querySelector('#seNote').value.trim(),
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
              sortOrder: existing ? existing.sortOrder : (fresh.services || []).length,
              isSample: false,
            },
            0,
            curCode
          );
          const list = (fresh.services || []).slice();
          if (existing) {
            const i = list.findIndex((x) => x.id === existing.id);
            if (i >= 0) list[i] = item;
          } else {
            list.push(item);
          }
          const saved = await S.saveCreator(username, { services: list });
          close();
          showToast(existing ? 'Service updated' : 'Service added');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openVideoEditorModal(username, creator, existing, onSaved) {
    const v = existing || {
      youtubeUrl: '',
      videoId: '',
      title: '',
      description: '',
      category: 'Walkthrough',
      duration: '',
      linkedServiceId: '',
      featured: (creator.videos || []).length === 0,
      active: true,
    };
    const isStarter = v.videoId && (String(v.videoId).startsWith('starter_') || String(v.videoId).startsWith('blueprint_'));
    const urlVal = isStarter ? '' : (v.youtubeUrl || S.youTubeWatchUrl(v.videoId));
    openModal({
      kicker: existing ? 'Edit YouTube video' : 'Add YouTube video',
      title: existing ? v.title : 'Showcase a YouTube video',
      bodyHtml: `
        <form id="vidEditForm" class="pf-co-form">
          <div class="pf-field">
            <label for="veUrl">YouTube link * (watch, youtu.be, Shorts, or embed URL)</label>
            <input id="veUrl" type="url" required value="${esc(urlVal)}" placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/...">
          </div>
          <div id="vePrev" class="wiz-vid-prev" ${!isStarter && v.videoId ? '' : 'hidden'}>
            ${!isStarter && v.videoId ? `<img src="${esc(S.youTubeThumb(v.videoId))}" alt="Thumbnail" referrerpolicy="no-referrer"><span>YouTube ID: <b>${esc(v.videoId)}</b></span>` : ''}
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="veTitle">Video title *</label>
              <input id="veTitle" required value="${esc(v.title)}" placeholder="e.g. How Our 8-Week Process Works">
            </div>
            <div class="pf-field">
              <label for="veCat">Category</label>
              <input id="veCat" value="${esc(v.category || 'Walkthrough')}" placeholder="e.g. Intro, Case Study, FAQ">
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="veDur">Video length</label>
              <input id="veDur" value="${esc(v.duration || '')}" placeholder="e.g. 4:15">
            </div>
            <div class="pf-field">
              <label for="veLinkSvc">Related service CTA (optional)</label>
              <select id="veLinkSvc">
                <option value="">None</option>
                ${(creator.services || []).map((svc) => `<option value="${esc(svc.id)}" ${v.linkedServiceId === svc.id ? 'selected' : ''}>${esc(svc.title)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="pf-field">
            <label for="veDesc">Short takeaway / summary</label>
            <textarea id="veDesc" rows="2" placeholder="What will visitors learn from watching this video?">${esc(v.description || '')}</textarea>
          </div>
          <label class="wiz-toggle" style="padding:4px 0">
            <input type="checkbox" id="veFeat" ${v.featured ? 'checked' : ''}>
            <span>Pin as Featured Video in the Hero section</span>
          </label>
          <div id="veErr" class="pf-co-err" role="alert"></div>
          <button type="submit" class="btn btn-clay pf-submit-btn">${existing ? 'Save video changes' : 'Add video to portfolio'}</button>
        </form>`,
      onMount(wrap, close) {
        const urlInp = wrap.querySelector('#veUrl');
        const prev = wrap.querySelector('#vePrev');
        const err = wrap.querySelector('#veErr');
        urlInp.addEventListener('input', () => {
          err.textContent = '';
          const id = S.parseYouTubeId(urlInp.value);
          if (id) {
            prev.hidden = false;
            prev.innerHTML = `<img src="${esc(S.youTubeThumb(id))}" alt="Thumbnail" referrerpolicy="no-referrer"><span>YouTube ID parsed: <b>${esc(id)}</b></span>`;
          } else {
            prev.hidden = true;
            prev.innerHTML = '';
          }
        });
        wrap.querySelector('#vidEditForm').onsubmit = async (e) => {
          e.preventDefault();
          err.textContent = '';
          const youtubeUrl = urlInp.value.trim();
          const vidId = S.parseYouTubeId(youtubeUrl);
          if (!vidId) {
            err.textContent = 'Please paste a valid YouTube link (watch?v=..., youtu.be/..., or /shorts/...).';
            urlInp.focus();
            return;
          }
          const title = wrap.querySelector('#veTitle').value.trim();
          if (!title) return;
          const fresh = (await S.getCreator(username)) || creator;
          const feat = wrap.querySelector('#veFeat').checked;
          const entry = S.normalizeVideo({
            id: existing ? existing.id : S.uid('vid'),
            youtubeUrl,
            videoId: vidId,
            title,
            category: wrap.querySelector('#veCat').value.trim() || 'Walkthrough',
            duration: wrap.querySelector('#veDur').value.trim(),
            linkedServiceId: wrap.querySelector('#veLinkSvc').value,
            description: wrap.querySelector('#veDesc').value.trim(),
            featured: feat,
            active: existing ? existing.active !== false : true,
            sortOrder: existing ? existing.sortOrder : (fresh.videos || []).length,
            isSample: false,
          }, 0);
          let list = (fresh.videos || []).slice();
          if (feat) list = list.map((x) => Object.assign({}, x, { featured: false }));
          if (existing) {
            const i = list.findIndex((x) => x.id === existing.id);
            if (i >= 0) list[i] = entry;
          } else {
            list.push(entry);
          }
          const saved = await S.saveCreator(username, { videos: list });
          close();
          showToast(existing ? 'Video updated' : 'YouTube video added');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openWorkEditorModal(username, creator, existing, onSaved) {
    const it = existing || {
      title: '', category: 'Case study', client: '', year: String(new Date().getFullYear()),
      imageUrl: '', summary: '', challenge: '', outcome: '', metrics: '', coverTone: 'sand', externalUrl: '',
    };
    openModal({
      kicker: existing ? 'Edit case study' : 'New case study',
      title: existing ? it.title : 'Add portfolio project',
      size: 'lg',
      bodyHtml: `
        <form id="wkEditForm" class="pf-co-form">
          <div class="pf-field">
            <label>Project cover image (optional)</label>
            ${renderImagePickerMarkup({ id: 'wkImg', value: it.imageUrl || '' })}
          </div>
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
              <input id="wkClient" value="${esc(it.client)}" placeholder="e.g. D2C Skincare Brand">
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
              <label for="wkTone">Fallback tone (when no image)</label>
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
        bindImagePicker(wrap, 'wkImg', 1080);
        wrap.querySelector('#wkEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const title = wrap.querySelector('#wkTitle').value.trim();
          if (!title) return;
          const fresh = (await S.getCreator(username)) || creator;
          const entry = S.normalizePortfolioItem({
            id: existing ? existing.id : S.uid('work'),
            title,
            category: wrap.querySelector('#wkCat').value.trim() || 'Case study',
            imageUrl: wrap.querySelector('#wkImg').value.trim(),
            client: wrap.querySelector('#wkClient').value.trim(),
            year: wrap.querySelector('#wkYear').value.trim(),
            metrics: wrap.querySelector('#wkMetric').value.trim(),
            coverTone: wrap.querySelector('#wkTone').value,
            summary: wrap.querySelector('#wkSum').value.trim(),
            challenge: wrap.querySelector('#wkChal').value.trim(),
            outcome: wrap.querySelector('#wkOut').value.trim(),
            externalUrl: wrap.querySelector('#wkUrl').value.trim(),
            isSample: false,
          }, 0);
          const list = (fresh.portfolioItems || []).slice();
          if (existing) {
            const i = list.findIndex((x) => x.id === existing.id);
            if (i >= 0) list[i] = entry;
          } else {
            list.unshift(entry);
          }
          const saved = await S.saveCreator(username, { portfolioItems: list });
          close();
          showToast(existing ? 'Case study updated' : 'Case study added');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openProcessCredsModal(username, creator, focusSection, onSaved) {
    const credsTxt = (creator.credentials || []).map((c) => (c.detail ? `${c.label} | ${c.detail}` : c.label)).join('\n');
    const procTxt = (creator.processSteps || S.defaultProcessSteps()).map((st) => `${st.title} | ${st.detail}`).join('\n');
    const guarTxt = (creator.guarantees || S.defaultGuarantees()).map((g) => `${g.title} | ${g.detail}`).join('\n');
    openModal({
      kicker: focusSection === 'creds' ? 'Credentials & recognition' : 'Workflow & commitments',
      title: focusSection === 'creds' ? 'Edit credentials strip' : 'Edit process roadmap & commitments',
      size: 'lg',
      bodyHtml: `
        <form id="pcEditForm" class="pf-co-form">
          <div class="pf-field">
            <label for="pcCreds">Credentials &amp; recognition (one per line: Label | Optional detail)</label>
            <textarea id="pcCreds" rows="3" placeholder="Certified Coach | Accredited&#10;Featured in Press | 2026">${esc(credsTxt)}</textarea>
          </div>
          <div class="pf-field">
            <label for="pcProc">Process roadmap steps (one step per line: Title | Short explanation)</label>
            <textarea id="pcProc" rows="4">${esc(procTxt)}</textarea>
          </div>
          <div class="pf-field">
            <label for="pcGuar">Our commitment / guarantees (one per line: Title | Detail)</label>
            <textarea id="pcGuar" rows="3">${esc(guarTxt)}</textarea>
          </div>
          <button type="submit" class="btn btn-clay pf-submit-btn">Save updates</button>
        </form>`,
      onMount(wrap, close) {
        setTimeout(() => {
          if (focusSection === 'creds') wrap.querySelector('#pcCreds')?.focus();
          else wrap.querySelector('#pcProc')?.focus();
        }, 60);
        wrap.querySelector('#pcEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const parsePairs = (raw, prefix) =>
            String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
              const [a, b] = l.split('|').map((x) => x.trim());
              return { id: S.uid(prefix), step: String(i + 1).padStart(2, '0'), title: a, label: a, detail: b || '' };
            });
          const creds = parsePairs(wrap.querySelector('#pcCreds').value, 'cred').map((x) => ({ id: x.id, label: x.label, detail: x.detail }));
          const procs = parsePairs(wrap.querySelector('#pcProc').value, 'proc').map((x) => ({ id: x.id, step: x.step, title: x.title, detail: x.detail }));
          const guars = parsePairs(wrap.querySelector('#pcGuar').value, 'guar').map((x) => ({ id: x.id, title: x.title, detail: x.detail }));
          const saved = await S.saveCreator(username, {
            credentials: creds,
            processSteps: procs.length ? procs : S.defaultProcessSteps(),
            guarantees: guars.length ? guars : S.defaultGuarantees(),
          });
          close();
          showToast('Saved changes');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openResultsEditorModal(username, creator, onSaved) {
    let list = Array.isArray(creator.resultsList) && creator.resultsList.length
      ? creator.resultsList.map((r) => Object.assign({}, r))
      : [{ client: '', outcome: '', timeframe: '' }];
    let hideResults = Boolean(creator.noResults);
    openModal({
      kicker: 'Social proof',
      title: 'Edit client results & testimonials',
      size: 'lg',
      bodyHtml: `
        <form id="resEditForm" class="pf-co-form">
          <label class="wiz-toggle">
            <input type="checkbox" id="reHide" ${hideResults ? 'checked' : ''}>
            <span>Hide client results section on public page</span>
          </label>
          <div id="reRows" class="wiz-repeat-list"></div>
          <button type="button" class="wiz-add-btn" id="reAddRow">+ Add testimonial / result</button>
          <button type="submit" class="btn btn-clay pf-submit-btn">Save results</button>
        </form>`,
      onMount(wrap, close) {
        const rowsEl = wrap.querySelector('#reRows');
        const paint = () => {
          rowsEl.innerHTML = list.map((r, i) => `
            <div class="wiz-repeat-item">
              <div class="wiz-repeat-top">
                <span>Result #${i + 1}</span>
                ${list.length > 1 ? `<button type="button" class="wiz-remove-btn" data-re-del="${i}">Remove</button>` : ''}
              </div>
              <textarea data-re-k="outcome" data-re-i="${i}" rows="2" placeholder="Client outcome or quote...">${esc(r.outcome || '')}</textarea>
              <div class="wiz-repeat-grid">
                <input data-re-k="client" data-re-i="${i}" placeholder="Client role or name" value="${esc(r.client || '')}">
                <input data-re-k="timeframe" data-re-i="${i}" placeholder="Timeframe (e.g. 8 weeks)" value="${esc(r.timeframe || '')}">
              </div>
            </div>`).join('');
          rowsEl.querySelectorAll('input,textarea').forEach((inp) => {
            inp.oninput = () => { list[Number(inp.dataset.reI)][inp.dataset.reK] = inp.value; };
          });
          rowsEl.querySelectorAll('[data-re-del]').forEach((b) => {
            b.onclick = () => { list.splice(Number(b.dataset.reDel), 1); paint(); };
          });
        };
        paint();
        wrap.querySelector('#reAddRow').onclick = () => {
          list.push({ client: '', outcome: '', timeframe: '' });
          paint();
        };
        wrap.querySelector('#resEditForm').onsubmit = async (e) => {
          e.preventDefault();
          const clean = list.filter((r) => r && (r.outcome || '').trim());
          const noResults = wrap.querySelector('#reHide').checked;
          const saved = await S.saveCreator(username, { resultsList: clean, noResults });
          syncUserRecordFromCreator(username, saved);
          close();
          showToast('Client results saved');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  /* ==========================================================================
     PART 1: SHARED PORTFOLIO RENDERER (Public Creator Page & Blueprint Live Demo)
     ========================================================================== */
  async function renderPortfolioInto(root, rawPage, options) {
    if (!root || !rawPage) return;
    const opts = options || {};
    const isBp = Boolean(opts.isBlueprint);
    const isEmbedded = Boolean(opts.embeddedPreview);
    const canEdit = Boolean(opts.ownerControls && !isBp);
    const refreshOwnerView = async () => {
      if (typeof opts.onRefresh === 'function') await opts.onRefresh();
    };
    const deepServiceId = opts.deepServiceId || '';
    const page = rawPage;
    const r$ = (sel) => root.querySelector(sel);

    const activeServices = (page.services || [])
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const activeVideos = (page.videos || [])
      .filter((v) => v.active !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const featuredVideo = activeVideos.find((v) => v.featured) || activeVideos[0] || null;
    const portfolioItems = Array.isArray(page.portfolioItems) ? page.portfolioItems : [];
    const credentials = Array.isArray(page.credentials) ? page.credentials : [];
    const guarantees = Array.isArray(page.guarantees) ? page.guarantees : S.defaultGuarantees();
    const processSteps = Array.isArray(page.processSteps) && page.processSteps.length ? page.processSteps : S.defaultProcessSteps();
    const resList = !page.noResults && Array.isArray(page.resultsList) ? page.resultsList.filter((r) => r && r.outcome) : [];
    const firstName = isBp ? 'the creator' : (page.name.split(/\s+/)[0] || 'Creator');
    const initials = isBp ? 'EP' : (page.name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'E');
    const loc = page.location || page.city || page.countryName || '';

    const socialLinks = [
      page.instagram && `<a href="${esc(safeSocialUrl(page.instagram, 'ig'))}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>`,
      page.youtube && `<a href="${esc(safeSocialUrl(page.youtube, 'yt'))}" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg></a>`,
      page.linkedin && `<a href="${esc(safeSocialUrl(page.linkedin, 'li'))}" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5m0 2c0-1.5 4-2 4 1v2"/></svg></a>`,
      page.website && `<a href="${esc(safeSocialUrl(page.website, 'web'))}" target="_blank" rel="noopener" aria-label="Website"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></a>`,
      page.whatsapp && `<a href="${esc(waUrl(page.whatsapp, `Hi ${firstName}, I saw your portfolio on Enpage and would love to connect.`))}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z"/><path d="M9.5 9.2c.2-.5.6-.6 1-.3l.8.8c.2.2.2.6 0 .8l-.5.5c.6 1 1.4 1.8 2.4 2.4l.5-.5c.2-.2.6-.2.8 0l.8.8c.3.3.2.8-.2 1-.6.4-1.5.5-2.4.1-1.6-.7-3.4-2.5-4.1-4.1-.4-.9-.3-1.8.1-2.4z"/></svg></a>`,
    ].filter(Boolean).join('');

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
        { q: 'What happens after I place an order?', a: `${firstName} receives your order details immediately and follows up (${page.responseTime || 'promptly'}) with kickoff steps and schedule.` },
        { q: 'Not sure which option is right for me?', a: 'Click View details on any service card, or send a quick note using the discovery call form below.' }
      );
    }

    const svcCategories = ['All', ...new Set(activeServices.map((s) => s.category || 'Core'))];
    const vidCategories = ['All', ...new Set(activeVideos.map((v) => v.category || 'Walkthrough'))];
    const workCategories = ['All', ...new Set(portfolioItems.map((it) => it.category || 'Case study'))];

    const ordersCount = isBp ? 0 : (await S.listOrders(page.username)).length;
    const statsItems = [
      { value: String(activeServices.length || 0), label: isBp ? 'Service packages' : 'Active services' },
      { value: String(activeVideos.length || portfolioItems.length || 0), label: activeVideos.length ? 'Video walkthroughs' : portfolioItems.length ? 'Case studies' : 'Featured offers' },
      { value: page.clientsHelped || (ordersCount > 0 ? String(ordersCount) : page.yearsExp || '1:1'), label: page.clientsHelped ? 'Clients served' : ordersCount > 0 ? 'Orders completed' : page.yearsExp ? 'Experience' : 'Personal attention' },
      { value: page.nextOpening || 'This week', label: 'Next availability' },
    ];

    const jumpLinks = [
      ['#services', 'Services'],
      activeVideos.length && ['#videos', 'Videos'],
      portfolioItems.length && ['#work', 'Selected work'],
      ['#process', 'Process'],
      (resList.length || page.results) && ['#results', 'Results'],
      ['#faq', 'FAQ'],
      ['#book', 'Book call'],
    ].filter(Boolean);

    const avatarHtml = page.avatarUrl
      ? `<div class="pf-avatar pf-avatar-img"><img src="${esc(safeHttpUrl(page.avatarUrl))}" alt="${esc(page.name)}" referrerpolicy="no-referrer"></div>`
      : `<div class="pf-avatar">${esc(initials)}</div>`;

    root.innerHTML = `
      ${isBp ? `
      <div class="pf-bp-banner">
        <div class="wrap pf-bp-banner-in">
          <div>
            <b>Interactive Portfolio Blueprint</b>
            <span>Full creator page structure with nameless labels — explore video playback, service details, and Buy Now checkout.</span>
          </div>
          <a class="btn btn-clay pf-bp-cta" href="${esc(siteUrl('signin/#up'))}">Create yours →</a>
        </div>
      </div>` : ''}

      <!-- 1. Editorial Hero Split + Featured Intro Video -->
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
              <p class="pf-lead">${esc(page.about || `Explore services, videos, past work, and book directly with ${page.name}.`)}</p>
              <div class="pf-hero-actions">
                <a class="btn btn-clay" href="#services">Explore services</a>
                <a class="btn btn-ghost" href="${page.calendar ? esc(safeHttpUrl(page.calendar)) : '#book'}" ${page.calendar ? 'target="_blank" rel="noopener"' : ''}>Book a discovery call</a>
              </div>
              ${socialLinks ? `<div class="creator-links pf-socials">${socialLinks}</div>` : ''}
            </div>

            <div class="pf-hero-media-col">
              <aside class="pf-identity-card">
                <div class="pf-id-top">
                  ${avatarHtml}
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
                <div class="pf-id-cta pf-id-cta-row">
                  ${page.whatsapp
                    ? `<a class="pf-text-link" href="${esc(waUrl(page.whatsapp, `Hi ${firstName}, I'd like to enquire about working together.`))}" target="_blank" rel="noopener">Message on WhatsApp →</a>`
                    : `<a class="pf-text-link" href="#book">Start a conversation →</a>`}
                  ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-edit-profile>Edit profile &amp; photo</button>` : ''}
                </div>
              </aside>

              ${featuredVideo ? `
              <div class="pf-hero-video-wrap">
                <button type="button" class="pf-hero-video" data-play-vid="${esc(featuredVideo.id)}" aria-label="Watch featured video: ${esc(featuredVideo.title)}">
                  <img src="${esc(videoThumbSrc(featuredVideo))}" alt="${esc(featuredVideo.title)}" referrerpolicy="no-referrer">
                  <span class="pf-hero-video-scrim" aria-hidden="true"></span>
                  <span class="pf-hero-video-ui">
                    <span class="pf-play-circle" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10-6.5z"/></svg>
                    </span>
                    <span class="pf-hv-text">
                      <small>Featured video${featuredVideo.duration ? ' · ' + esc(featuredVideo.duration) : ''}</small>
                      <b>${esc(featuredVideo.title)}</b>
                    </span>
                  </span>
                </button>
                ${canEdit ? `<button type="button" class="pf-hero-vid-edit" data-owner-edit-hero-vid>Change hero video</button>` : ''}
              </div>` : (canEdit ? `
              <div class="pf-hero-vid-empty">
                <div>
                  <b>Add a featured YouTube video</b>
                  <span>Show visitors a quick intro right inside your hero section.</span>
                </div>
                <button type="button" class="pf-owner-sec-btn" data-owner-add-vid>+ Add YouTube video</button>
              </div>` : '')}
            </div>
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

      <!-- 2. Quick Section Jump Bar -->
      <nav class="pf-jump-bar" aria-label="Portfolio sections">
        <div class="wrap pf-jump-in">
          ${jumpLinks.map(([href, label], idx) => `<a href="${href}" class="${idx === 0 ? 'on' : ''}">${esc(label)}</a>`).join('')}
        </div>
      </nav>

      <!-- 3. Credentials, Awards & Featured-In Strip -->
      ${(credentials.length || canEdit) ? `
      <section class="pf-cred-band" aria-label="Credentials and recognition">
        <div class="wrap">
          <div class="pf-cred-row">
            <span class="pf-cred-title">Credentials &amp; recognition</span>
            <div class="pf-cred-list">
              ${credentials.length ? credentials.map((c) => `
                <div class="pf-cred-item">
                  <b>${esc(c.label)}</b>
                  ${c.detail ? `<span>${esc(c.detail)}</span>` : ''}
                </div>`).join('') : `<span class="pf-muted-sm">No credentials listed yet.</span>`}
            </div>
            ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-edit-creds>Edit credentials</button>` : ''}
          </div>
        </div>
      </section>` : ''}

      <!-- 4. Image-Backed Multi-Service Storefront -->
      <section id="services" class="pf-section">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Services &amp; packages</div>
              <h2>Ways we can <em>work together.</em></h2>
              <p class="pf-sec-sub">Inspect what’s included in each offer, compare timelines, and check out directly on this page.</p>
            </div>
            <div class="pf-sec-head-tools">
              ${svcCategories.length > 2 ? `
                <div class="pf-filter-bar" id="svcFilterBar" role="tablist" aria-label="Filter services">
                  ${svcCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-svc-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
                </div>` : ''}
              ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-add-svc>+ Add service</button>` : ''}
            </div>
          </div>
          <div class="pf-services-grid" id="pfServicesGrid"></div>
        </div>
      </section>

      <!-- 5. Watch & Learn — YouTube Video Gallery -->
      ${(activeVideos.length || canEdit) ? `
      <section id="videos" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Watch &amp; learn</div>
              <h2>Videos &amp; <em>walkthroughs.</em></h2>
              <p class="pf-sec-sub">${isBp ? 'Paste any YouTube link in your dashboard — thumbnails extract automatically and play smoothly inside an on-page player.' : 'Watch short walkthroughs and insights right on this page before you book.'}</p>
            </div>
            <div class="pf-sec-head-tools">
              ${vidCategories.length > 2 ? `
                <div class="pf-filter-bar" id="vidFilterBar" role="tablist" aria-label="Filter videos">
                  ${vidCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-vid-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
                </div>` : ''}
              ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-add-vid>+ Add YouTube video</button>` : ''}
            </div>
          </div>
          <div class="pf-video-grid" id="pfVideoGrid"></div>
        </div>
      </section>` : ''}

      <!-- 6. Portfolio Work Samples & Case Studies Bento Grid -->
      ${(portfolioItems.length || canEdit) ? `
      <section id="work" class="pf-section ${activeVideos.length || canEdit ? '' : 'pf-section-alt'}">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Selected work</div>
              <h2>Portfolio &amp; <em>case studies.</em></h2>
              <p class="pf-sec-sub">Click any project to inspect the brief, visual showcase, approach, and measurable outcome.</p>
            </div>
            <div class="pf-sec-head-tools">
              ${workCategories.length > 2 ? `
                <div class="pf-filter-bar" id="workFilterBar" role="tablist" aria-label="Filter work">
                  ${workCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-work-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
                </div>` : ''}
              ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-add-work>+ Add case study</button>` : ''}
            </div>
          </div>
          <div class="pf-work-grid" id="pfWorkGrid"></div>
        </div>
      </section>` : ''}

      <!-- 7. Process Roadmap ("How we work together") -->
      <section id="process" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">How it works</div>
              <h2>Simple process. <em>Clear timeline.</em></h2>
              <p class="pf-sec-sub">What happens from the moment you select a service or discovery call through final results.</p>
            </div>
            ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-edit-proc>Edit process steps</button>` : ''}
          </div>
          <div class="pf-process-grid">
            ${processSteps.map((st, idx) => `
              <div class="pf-proc-card">
                <div class="pf-proc-num serif tabular">${esc(st.step || String(idx + 1).padStart(2, '0'))}</div>
                <h3>${esc(st.title)}</h3>
                <p>${esc(st.detail)}</p>
              </div>`).join('')}
          </div>
        </div>
      </section>

      <!-- 8. Dark Editorial Client Results & Testimonials -->
      ${(resList.length || page.results || canEdit) ? `
      <section id="results" class="pf-section dark">
        <div class="wrap">
          <div class="pf-sec-head" style="margin-bottom:24px">
            <div>
              <div class="kicker">Client results</div>
              <h2>Outcomes that <em>speak clearly.</em></h2>
            </div>
            ${canEdit ? `<button type="button" class="pf-owner-sec-btn pf-owner-dark-btn" data-owner-edit-results>Edit results</button>` : ''}
          </div>
          ${resList.length
            ? `<div class="pf-testimonials-grid">
                ${resList.map((r) => `
                  <figure class="pf-quote-card">
                    <blockquote>“${esc(r.outcome)}”</blockquote>
                    <figcaption>${esc([r.client || 'Verified client', r.timeframe].filter(Boolean).join(' · '))}</figcaption>
                  </figure>`).join('')}
              </div>`
            : (page.results ? `<p class="big-quote" style="text-align:left;margin:18px 0 0">${esc(page.results)}</p>` : `<p style="color:#C8BFB3;margin:8px 0 0">Client testimonials are hidden or empty. Click "Edit results" to manage them.</p>`)}
        </div>
      </section>` : ''}

      <!-- 9. FAQs & Trust Guarantees -->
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

      <!-- 10. Quick Discovery Call & Enquiry -->
      <section id="book" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-book-grid">
            <div>
              <div class="kicker">Discovery call</div>
              <h2>Prefer to talk <em>first?</em></h2>
              <p class="pf-sec-sub">${isBp ? 'Visitors who prefer a quick conversation before paying can pick a service interest and send their enquiry directly to your Leads list.' : `Share a quick note about your goals and ${esc(firstName)} will reach out with the best fit and available times.`}</p>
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
              <button type="submit" class="btn btn-clay pf-submit-btn">${isBp ? 'Preview enquiry submission' : 'Send enquiry'}</button>
              <div id="pfLeadStatus" class="pf-form-status" role="status"></div>
            </form>
          </div>
        </div>
      </section>

      <!-- 11. Sticky Mobile Action Bar (Single sleek bar <= 56px) -->
      ${!isEmbedded ? `
      <div class="pf-mob-cta-bar" id="pfMobBar" aria-label="Quick actions">
        <a href="#services" class="btn btn-clay pf-mob-btn-main">Explore services</a>
        <a href="#book" class="btn btn-ghost pf-mob-btn-sec">Book call</a>
        <button type="button" class="pf-mob-chat-btn" id="pfMobChatBtn" aria-label="Open assistant chat">Chat</button>
      </div>` : ''}
    `;

    // Wire Sticky Mobile Chat button & hide near booking/footer
    const mobChatBtn = r$('#pfMobChatBtn');
    if (mobChatBtn) {
      mobChatBtn.onclick = () => {
        if (typeof window.toggleChat === 'function') window.toggleChat();
      };
    }
    const mobBar = r$('#pfMobBar');
    const bookEl = r$('#book');
    if (!isEmbedded && mobBar && bookEl && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const hide = entries.some((e) => e.isIntersecting);
        mobBar.classList.toggle('is-hidden', hide);
      }, { threshold: 0.15 }).observe(bookEl);
    }

    // Quick Section Jump Bar active highlight via IntersectionObserver
    const jumpAnchors = [...root.querySelectorAll('.pf-jump-bar a')];
    if (!isEmbedded && jumpAnchors.length && 'IntersectionObserver' in window) {
      const secIds = jumpAnchors.map((a) => a.getAttribute('href').slice(1));
      const secObserver = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            jumpAnchors.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
          }
        });
      }, { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 });
      secIds.forEach((id) => {
        const el = r$('#' + id);
        if (el) secObserver.observe(el);
      });
    }

    // Service Card Cover Helper
    const serviceCoverHtml = (s, idx) => {
      const src = s.imageUrl ? safeHttpUrl(s.imageUrl) : makeArtDataUri(idx, s.category || 'Service', s.title);
      return `
        <button type="button" class="pf-svc-media" data-detail-id="${esc(s.id)}" aria-label="View details for ${esc(s.title)}">
          <img src="${esc(src)}" alt="${esc(s.title)}" loading="lazy" referrerpolicy="no-referrer">
        </button>`;
    };

    // Open Service Detail Modal before Checkout
    const openServiceDetailModal = (svc) => {
      const price = S.formatServicePrice(svc);
      const coverSrc = svc.imageUrl ? safeHttpUrl(svc.imageUrl) : makeArtDataUri(svc.sortOrder || 0, svc.category || 'Service', svc.title);
      const metaParts = [svc.category, svc.duration, svc.spotsLabel].filter(Boolean);
      const shareHref = isBp ? siteUrl('demo/') : siteUrl(`creator/?u=${page.username}&service=${encodeURIComponent(svc.id)}`);

      openModal({
        kicker: metaParts.join(' · ') || 'Service details',
        title: svc.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-sd-hero">
            <img src="${esc(coverSrc)}" alt="${esc(svc.title)}" referrerpolicy="no-referrer">
          </div>
          <div class="pf-sd-grid">
            <div class="pf-sd-main">
              ${svc.shortDesc ? `<p class="pf-sd-desc">${esc(svc.shortDesc)}</p>` : ''}
              ${svc.idealFor ? `
                <div class="pf-sd-box">
                  <b>Who this is best for</b>
                  <p>${esc(svc.idealFor)}</p>
                </div>` : ''}
              ${svc.deliverables && svc.deliverables.length ? `
                <div class="pf-sd-deliv">
                  <h4>Everything included</h4>
                  <ul class="pf-svc-list">
                    ${svc.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}
                  </ul>
                </div>` : ''}
              ${svc.note ? `<p class="pf-sd-note">${esc(svc.note)}</p>` : ''}
            </div>
            <aside class="pf-co-summary">
              <div class="pf-co-sum-kicker">Package summary</div>
              <div class="pf-co-total" style="border-top:0;padding-top:0;margin-bottom:12px">
                <span>Price</span>
                <b class="serif tabular">${esc(price)}</b>
              </div>
              ${svc.duration ? `<div class="pf-sd-kv"><span>Duration</span><b>${esc(svc.duration)}</b></div>` : ''}
              ${svc.timeline ? `<div class="pf-sd-kv"><span>Timeline</span><b>${esc(svc.timeline)}</b></div>` : ''}
              ${svc.spotsLabel ? `<div class="pf-sd-kv"><span>Availability</span><b>${esc(svc.spotsLabel)}</b></div>` : ''}
              <div style="display:grid;gap:8px;margin-top:16px">
                <button type="button" class="btn btn-clay pf-submit-btn" id="sdBuyBtn">${esc(svc.buyLabel || (svc.priceType === 'free' ? 'Book free call' : svc.priceType === 'custom' ? 'Request quote' : 'Buy now'))}</button>
                <button type="button" class="btn btn-ghost" id="sdAskBtn">Ask assistant</button>
                ${!isBp ? `<button type="button" class="pf-text-link" id="sdCopyLink" style="background:none;border:0;padding:6px 0;justify-content:center;cursor:pointer">Copy direct checkout link</button>` : ''}
              </div>
            </aside>
          </div>`,
        onMount(wrap, close) {
          wrap.querySelector('#sdBuyBtn').onclick = () => {
            close();
            if (!isBp) S.recordServiceInterest(page.username, svc.id);
            openCheckoutModal(svc);
          };
          wrap.querySelector('#sdAskBtn').onclick = () => {
            close();
            const chat = $('chat');
            if (chat && !chat.classList.contains('open') && typeof window.toggleChat === 'function') {
              window.toggleChat();
            }
            if (typeof window.ask === 'function') {
              window.ask(`Tell me about ${svc.title} and how we get started.`);
            }
          };
          wrap.querySelector('#sdCopyLink')?.addEventListener('click', () => {
            copyText(shareHref, 'Direct service link copied');
          });
        },
      });
    };

    // Open YouTube Video Lightbox Modal
    const openVideoLightboxModal = (vid) => {
      const vidStr = vid.videoId ? String(vid.videoId) : '';
      const isStarterSlot = vidStr.startsWith('starter_');
      const isBlueprintSlot = vidStr.startsWith('blueprint_');
      const isRealYt = vidStr && !isStarterSlot && !isBlueprintSlot;
      const linkedSvc = vid.linkedServiceId ? activeServices.find((s) => s.id === vid.linkedServiceId) : null;

      openModal({
        kicker: [vid.category || 'Video', vid.duration].filter(Boolean).join(' · '),
        title: vid.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-vid-player">
            ${isRealYt
              ? `<iframe src="${esc(S.youTubeEmbedUrl(vid.videoId))}" title="${esc(vid.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`
              : `<div class="pf-vid-bp-stage">
                  <img src="${esc(videoThumbSrc(vid))}" alt="${esc(vid.title)}">
                  <div class="pf-vid-bp-overlay">
                    <span class="pf-vid-bp-tag">${isStarterSlot ? 'Starter Video Slot' : 'YouTube Player Slot'}</span>
                    <h4>${esc(vid.title)}</h4>
                    <p>${isStarterSlot
                      ? 'Open "Services, videos & portfolio" in your dashboard and paste your real YouTube watch, Shorts, or share link to replace this starter video slot.'
                      : 'When a creator pastes any YouTube watch, Shorts, or share link in their dashboard, the live YouTube video plays right inside this 16:9 lightbox.'}</p>
                  </div>
                </div>`}
          </div>
          ${vid.description ? `<p class="pf-vid-modal-desc">${esc(vid.description)}</p>` : ''}
          <div class="pf-cs-actions" style="margin-top:16px">
            ${linkedSvc ? `<button type="button" class="btn btn-clay" id="vidLinkedSvcBtn">View related offer: ${esc(linkedSvc.title)} →</button>` : ''}
            ${isRealYt ? `<a class="btn btn-ghost" href="${esc(S.youTubeWatchUrl(vid.videoId))}" target="_blank" rel="noopener">Open on YouTube ↗</a>` : ''}
          </div>`,
        onMount(wrap, close) {
          wrap.querySelector('#vidLinkedSvcBtn')?.addEventListener('click', () => {
            close();
            if (linkedSvc) openServiceDetailModal(linkedSvc);
          });
        },
      });
    };

    // Render Services Grid
    const renderServices = (filterCat) => {
      const grid = r$('#pfServicesGrid');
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
        const extraDeliv = Math.max(0, (s.deliverables || []).length - 4);
        return `
          <article class="pf-svc-card has-media ${s.featured ? 'is-featured' : ''}">
            ${serviceCoverHtml(s, idx)}
            <div class="pf-svc-inner">
              <div class="pf-svc-top">
                <span class="pf-svc-index tabular">${num}.</span>
                <div class="pf-svc-meta">${metaParts.map(esc).join(' · ')}</div>
              </div>
              <h3><button type="button" class="pf-svc-title-btn" data-detail-id="${esc(s.id)}">${esc(s.title)}</button></h3>
              ${s.shortDesc ? `<p class="pf-svc-desc">${esc(s.shortDesc)}</p>` : ''}
              ${s.idealFor ? `<p class="pf-svc-fit"><b>Best for:</b> ${esc(s.idealFor)}</p>` : ''}
              ${s.deliverables && s.deliverables.length ? `
                <ul class="pf-svc-list">
                  ${s.deliverables.slice(0, 4).map((d) => `<li>${esc(d)}</li>`).join('')}
                  ${extraDeliv ? `<li class="pf-svc-more"><button type="button" data-detail-id="${esc(s.id)}">+${extraDeliv} more included →</button></li>` : ''}
                </ul>` : ''}
              <div class="pf-svc-foot">
                <div class="pf-svc-price">
                  <b class="serif tabular">${esc(price)}</b>
                  ${s.priceType === 'fixed' && s.duration ? `<span>/ ${esc(s.duration)}</span>` : ''}
                </div>
                <div class="pf-svc-btns">
                  <button type="button" class="btn btn-clay pf-buy-btn" data-buy-id="${esc(s.id)}">${esc(s.buyLabel || (s.priceType === 'free' ? 'Book free call' : s.priceType === 'custom' ? 'Request quote' : 'Buy now'))}</button>
                  <button type="button" class="pf-ask-btn" data-detail-id="${esc(s.id)}">View details</button>
                </div>
                ${canEdit ? `
                <div class="pf-owner-card-actions">
                  <button type="button" class="db-row-act" data-owner-svc-edit="${esc(s.id)}">Edit</button>
                  <button type="button" class="db-row-act" data-owner-svc-feat="${esc(s.id)}">${s.featured ? 'Featured ✓' : 'Feature'}</button>
                  <button type="button" class="db-row-act is-danger" data-owner-svc-del="${esc(s.id)}">Delete</button>
                </div>` : ''}
              </div>
            </div>
          </article>`;
      }).join('');

      grid.querySelectorAll('.pf-svc-media img').forEach((img, i) => {
        img.onerror = () => { img.src = makeArtDataUri(i, 'Service', 'Enpage Portfolio'); };
      });
      grid.querySelectorAll('[data-buy-id]').forEach((btn) => {
        btn.onclick = () => {
          const svc = activeServices.find((x) => x.id === btn.dataset.buyId);
          if (svc) {
            if (!isBp) S.recordServiceInterest(page.username, svc.id);
            openCheckoutModal(svc);
          }
        };
      });
      grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
        btn.onclick = () => {
          const svc = activeServices.find((x) => x.id === btn.dataset.detailId);
          if (svc) {
            if (!isBp) S.recordServiceInterest(page.username, svc.id);
            openServiceDetailModal(svc);
          }
        };
      });
      if (canEdit) {
        grid.querySelectorAll('[data-owner-svc-edit]').forEach((btn) => {
          btn.onclick = () => {
            const svc = (page.services || []).find((x) => x.id === btn.dataset.ownerSvcEdit);
            if (svc) openServiceEditorModal(page.username, page, svc, refreshOwnerView);
          };
        });
        grid.querySelectorAll('[data-owner-svc-feat]').forEach((btn) => {
          btn.onclick = async () => {
            const fresh = (await S.getCreator(page.username)) || page;
            const list = (fresh.services || []).map((x) => Object.assign({}, x, { featured: x.id === btn.dataset.ownerSvcFeat ? !x.featured : x.featured }));
            await S.saveCreator(page.username, { services: list });
            showToast('Service highlight updated');
            await refreshOwnerView();
          };
        });
        grid.querySelectorAll('[data-owner-svc-del]').forEach((btn) => {
          btn.onclick = () => {
            const svc = (page.services || []).find((x) => x.id === btn.dataset.ownerSvcDel);
            openConfirmModal({
              title: `Delete "${svc ? svc.title : 'service'}"?`,
              message: 'Removes this service from your live profile immediately. Existing orders stay safe in Orders & buyers.',
              confirmLabel: 'Delete service',
              async onConfirm() {
                const fresh = (await S.getCreator(page.username)) || page;
                const list = (fresh.services || []).filter((x) => x.id !== btn.dataset.ownerSvcDel).map((x, i) => Object.assign({}, x, { sortOrder: i }));
                await S.saveCreator(page.username, { services: list });
                showToast('Service deleted');
                await refreshOwnerView();
              },
            });
          };
        });
      }
    };

    // Render YouTube Video Gallery
    const renderVideos = (filterCat) => {
      const grid = r$('#pfVideoGrid');
      if (!grid) return;
      const list = filterCat && filterCat !== 'All'
        ? activeVideos.filter((v) => (v.category || 'Walkthrough') === filterCat)
        : activeVideos;
      if (!list.length) {
        grid.innerHTML = `<div class="pf-empty-card"><p>No videos added yet. Click <b>+ Add YouTube video</b> above to paste a YouTube link.</p></div>`;
        return;
      }
      grid.classList.toggle('is-two-col', list.length === 2 || list.length === 4);

      grid.innerHTML = list.map((v) => {
        const linked = v.linkedServiceId ? activeServices.find((s) => s.id === v.linkedServiceId) : null;
        const meta = [v.featured ? 'Featured in hero' : '', v.category, v.duration].filter(Boolean);
        return `
          <article class="pf-video-card">
            <button type="button" class="pf-video-thumb" data-play-vid="${esc(v.id)}" aria-label="Play video: ${esc(v.title)}">
              <img src="${esc(videoThumbSrc(v))}" alt="${esc(v.title)}" loading="lazy" referrerpolicy="no-referrer">
              <span class="pf-video-scrim" aria-hidden="true"></span>
              <span class="pf-play-circle" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10-6.5z"/></svg>
              </span>
              ${v.duration ? `<span class="pf-video-dur tabular">${esc(v.duration)}</span>` : ''}
            </button>
            <div class="pf-video-body">
              <div class="pf-video-meta">${meta.map(esc).join(' · ')}</div>
              <h3>${esc(v.title)}</h3>
              ${v.description ? `<p>${esc(v.description)}</p>` : ''}
              <div class="pf-video-foot">
                <button type="button" class="pf-text-link pf-vid-watch-btn" data-play-vid="${esc(v.id)}">Watch video →</button>
                ${linked ? `<button type="button" class="pf-vid-svc-btn" data-detail-id="${esc(linked.id)}">${esc(linked.title)}</button>` : ''}
              </div>
              ${canEdit ? `
              <div class="pf-owner-card-actions">
                <button type="button" class="db-row-act" data-owner-vid-feat="${esc(v.id)}">${v.featured ? 'Hero video ✓' : 'Feature in hero'}</button>
                <button type="button" class="db-row-act" data-owner-vid-edit="${esc(v.id)}">Edit</button>
                <button type="button" class="db-row-act is-danger" data-owner-vid-del="${esc(v.id)}">Delete</button>
              </div>` : ''}
            </div>
          </article>`;
      }).join('');

      grid.querySelectorAll('.pf-video-thumb img').forEach((img, i) => {
        img.onerror = () => { img.src = makeArtDataUri(i + 1, 'YouTube Video', 'Click to preview'); };
      });
      grid.querySelectorAll('[data-play-vid]').forEach((btn) => {
        btn.onclick = () => {
          const vid = activeVideos.find((x) => x.id === btn.dataset.playVid);
          if (vid) openVideoLightboxModal(vid);
        };
      });
      grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
        btn.onclick = () => {
          const svc = activeServices.find((x) => x.id === btn.dataset.detailId);
          if (svc) openServiceDetailModal(svc);
        };
      });
      if (canEdit) {
        grid.querySelectorAll('[data-owner-vid-feat]').forEach((btn) => {
          btn.onclick = async () => {
            const fresh = (await S.getCreator(page.username)) || page;
            const list = (fresh.videos || []).map((x) => Object.assign({}, x, { featured: x.id === btn.dataset.ownerVidFeat }));
            await S.saveCreator(page.username, { videos: list });
            showToast('Featured hero video updated');
            await refreshOwnerView();
          };
        });
        grid.querySelectorAll('[data-owner-vid-edit]').forEach((btn) => {
          btn.onclick = () => {
            const v = (page.videos || []).find((x) => x.id === btn.dataset.ownerVidEdit);
            if (v) openVideoEditorModal(page.username, page, v, refreshOwnerView);
          };
        });
        grid.querySelectorAll('[data-owner-vid-del]').forEach((btn) => {
          btn.onclick = () => {
            const v = (page.videos || []).find((x) => x.id === btn.dataset.ownerVidDel);
            openConfirmModal({
              title: `Remove "${v ? v.title : 'video'}"?`,
              message: 'Removes this video from your hero and Watch & Learn gallery.',
              confirmLabel: 'Remove video',
              async onConfirm() {
                const fresh = (await S.getCreator(page.username)) || page;
                const list = (fresh.videos || []).filter((x) => x.id !== btn.dataset.ownerVidDel).map((x, i) => Object.assign({}, x, { sortOrder: i }));
                await S.saveCreator(page.username, { videos: list });
                showToast('Video removed');
                await refreshOwnerView();
              },
            });
          };
        });
      }
    };

    // Bind Hero Featured Video trigger
    root.querySelectorAll('.pf-hero-video[data-play-vid]').forEach((btn) => {
      btn.onclick = () => {
        const vid = activeVideos.find((x) => x.id === btn.dataset.playVid);
        if (vid) openVideoLightboxModal(vid);
      };
    });

    // Bind inline section-level Owner Controls
    if (canEdit) {
      r$('[data-owner-edit-profile]')?.addEventListener('click', () => openProfileEditorModal(page.username, page, refreshOwnerView));
      r$('[data-owner-edit-hero-vid]')?.addEventListener('click', () => {
        if (featuredVideo) openVideoEditorModal(page.username, page, featuredVideo, refreshOwnerView);
        else openVideoEditorModal(page.username, page, null, refreshOwnerView);
      });
      r$('[data-owner-add-svc]')?.addEventListener('click', () => openServiceEditorModal(page.username, page, null, refreshOwnerView));
      r$('[data-owner-add-vid]')?.addEventListener('click', () => openVideoEditorModal(page.username, page, null, refreshOwnerView));
      r$('[data-owner-add-work]')?.addEventListener('click', () => openWorkEditorModal(page.username, page, null, refreshOwnerView));
      r$('[data-owner-edit-creds]')?.addEventListener('click', () => openProcessCredsModal(page.username, page, 'creds', refreshOwnerView));
      r$('[data-owner-edit-proc]')?.addEventListener('click', () => openProcessCredsModal(page.username, page, 'proc', refreshOwnerView));
      r$('[data-owner-edit-results]')?.addEventListener('click', () => openResultsEditorModal(page.username, page, refreshOwnerView));
    }

    // Render Case Studies Grid (Image + Tone Fallback)
    const renderWork = (filterCat) => {
      const grid = r$('#pfWorkGrid');
      if (!grid) return;
      const list = filterCat && filterCat !== 'All'
        ? portfolioItems.filter((it) => (it.category || 'Case study') === filterCat)
        : portfolioItems;
      if (!list.length) {
        grid.innerHTML = `<div class="pf-empty-card"><p>No case studies added yet. Click <b>+ Add case study</b> above to add your work.</p></div>`;
        return;
      }
      grid.innerHTML = list.map((it, idx) => `
        <article class="pf-work-card pf-tone-${esc(it.coverTone || 'sand')} ${idx === 0 && list.length >= 4 ? 'is-wide' : ''}" data-work-id="${esc(it.id)}" tabindex="0" role="button" aria-label="View case study: ${esc(it.title)}">
          ${it.imageUrl ? `
            <div class="pf-work-photo">
              <img src="${esc(safeHttpUrl(it.imageUrl))}" alt="${esc(it.title)}" loading="lazy" referrerpolicy="no-referrer">
              ${it.metrics ? `<span class="pf-work-photo-metric tabular">${esc(it.metrics)}</span>` : ''}
            </div>` : `
            <div class="pf-work-cover">
              <div class="pf-work-cover-meta">${esc([it.category, it.year].filter(Boolean).join(' · '))}</div>
              ${it.metrics ? `<div class="pf-work-metric serif tabular">${esc(it.metrics)}</div>` : `<div class="pf-work-monogram serif">${esc((it.title || 'W').slice(0, 1))}</div>`}
            </div>`}
          <div class="pf-work-body">
            ${it.imageUrl ? `<div class="pf-video-meta" style="margin-bottom:6px">${esc([it.category, it.year].filter(Boolean).join(' · '))}</div>` : ''}
            <h3>${esc(it.title)}</h3>
            <p>${esc(it.summary || it.outcome || '')}</p>
            <div class="pf-work-foot">
              <span>${esc(it.client || 'Selected project')}</span>
              <span class="pf-work-arrow">View details →</span>
            </div>
            ${canEdit ? `
            <div class="pf-owner-card-actions">
              <button type="button" class="db-row-act" data-owner-work-edit="${esc(it.id)}">Edit</button>
              <button type="button" class="db-row-act is-danger" data-owner-work-del="${esc(it.id)}">Delete</button>
            </div>` : ''}
          </div>
        </article>`).join('');

      grid.querySelectorAll('.pf-work-photo img').forEach((img, i) => {
        img.onerror = () => { img.src = makeArtDataUri(i, 'Case study', 'Portfolio'); };
      });
      grid.querySelectorAll('[data-work-id]').forEach((card) => {
        const openIt = (e) => {
          if (e && e.target && e.target.closest('.pf-owner-card-actions')) return;
          const item = portfolioItems.find((x) => x.id === card.dataset.workId);
          if (item) openCaseStudyModal(item);
        };
        card.onclick = openIt;
        card.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            if (e.target && e.target.closest('.pf-owner-card-actions')) return;
            e.preventDefault();
            openIt(e);
          }
        };
      });
      if (canEdit) {
        grid.querySelectorAll('[data-owner-work-edit]').forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const item = (page.portfolioItems || []).find((x) => x.id === btn.dataset.ownerWorkEdit);
            if (item) openWorkEditorModal(page.username, page, item, refreshOwnerView);
          };
        });
        grid.querySelectorAll('[data-owner-work-del]').forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const item = (page.portfolioItems || []).find((x) => x.id === btn.dataset.ownerWorkDel);
            openConfirmModal({
              title: `Remove "${item ? item.title : 'case study'}"?`,
              message: 'Removes this project from your Selected Work portfolio grid.',
              confirmLabel: 'Remove case study',
              async onConfirm() {
                const fresh = (await S.getCreator(page.username)) || page;
                const list = (fresh.portfolioItems || []).filter((x) => x.id !== btn.dataset.ownerWorkDel);
                await S.saveCreator(page.username, { portfolioItems: list });
                showToast('Case study removed');
                await refreshOwnerView();
              },
            });
          };
        });
      }
    };

    const openCaseStudyModal = (item) => {
      openModal({
        kicker: [item.category, item.client, item.year].filter(Boolean).join(' · '),
        title: item.title,
        size: 'lg',
        bodyHtml: `
          ${item.imageUrl ? `<div class="pf-sd-hero"><img src="${esc(safeHttpUrl(item.imageUrl))}" alt="${esc(item.title)}" referrerpolicy="no-referrer"></div>` : ''}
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

    // On-Page Buy Now Checkout Modal (Live Order Capture OR Interactive Blueprint Preview)
    const openCheckoutModal = (svc, presetNote) => {
      const priceLabel = S.formatServicePrice(svc);
      const isFixed = svc.priceType === 'fixed';
      const defaultDial = page.phoneCode || '+91';
      const dialList = [...new Set([defaultDial, ...DIAL_OPTIONS])];

      openModal({
        kicker: isBp
          ? (isFixed ? 'Interactive preview checkout' : 'Preview booking flow')
          : (isFixed ? 'Secure order summary' : svc.priceType === 'free' ? 'Free booking' : 'Custom quote request'),
        title: svc.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-co-layout">
            <form id="pfCheckoutForm" class="pf-co-form" novalidate>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="coName">Full name *</label>
                  <input id="coName" required placeholder="Buyer full name" autocomplete="name">
                </div>
                <div class="pf-field">
                  <label for="coEmail">Email address *</label>
                  <input id="coEmail" type="email" required placeholder="buyer@example.com" autocomplete="email">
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
                  <p class="pf-co-notice">${isBp ? 'Blueprint checkout preview — card numbers are never stored and no fake demo orders pollute real dashboards.' : `Preview checkout — card numbers are never stored. Your order details are recorded immediately in ${esc(firstName)}’s dashboard.`}</p>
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

            if (!buyerName) return (errEl.textContent = 'Please enter a full name.');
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

            const order = isBp
              ? {
                  orderRef: `ENP-PREVIEW-${Math.floor(1000 + Math.random() * 9000)}`,
                  serviceTitle: svc.title,
                  buyerName,
                  buyerEmail,
                  buyerPhone,
                  amount: svc.priceType === 'fixed' ? svc.priceAmount : 0,
                  currency: svc.currency || 'USD',
                  paymentMethod: pm,
                  createdAt: new Date().toISOString(),
                }
              : await S.createOrder(page.username, {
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

            const waConfirm = !isBp && page.whatsapp
              ? waUrl(page.whatsapp, `Hi ${firstName}, I just placed order ${order.orderRef} for "${svc.title}" (${priceLabel}). Name: ${buyerName}, Email: ${buyerEmail}.`)
              : '';

            const body = wrap.querySelector('.pf-modal-body');
            wrap.querySelector('.pf-modal-kicker').textContent = isBp ? 'Preview receipt' : 'Order confirmed';
            wrap.querySelector('.pf-modal-head h3').textContent = isBp ? 'Sample buyer receipt' : 'You’re all set!';
            body.innerHTML = `
              <div class="pf-receipt">
                <div class="pf-receipt-mark" aria-hidden="true">✓</div>
                <p class="pf-receipt-lead">${isBp
                  ? `In a live creator page, <b>${esc(buyerName)}</b>’s order appears immediately inside the Creator Workspace Orders table.`
                  : `Thank you, <b>${esc(buyerName)}</b>. Your order has been sent to <b>${esc(page.name)}</b> and is now visible in their dashboard.`}</p>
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
                  ${isBp ? `<a class="btn btn-clay" href="${esc(siteUrl('signin/#up'))}">Build your page like this →</a>` : ''}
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
    r$('#svcFilterBar')?.querySelectorAll('[data-svc-cat]').forEach((btn) => {
      btn.onclick = () => {
        r$('#svcFilterBar').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
        renderServices(btn.dataset.svcCat);
      };
    });
    r$('#vidFilterBar')?.querySelectorAll('[data-vid-cat]').forEach((btn) => {
      btn.onclick = () => {
        r$('#vidFilterBar').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
        renderVideos(btn.dataset.vidCat);
      };
    });
    r$('#workFilterBar')?.querySelectorAll('[data-work-cat]').forEach((btn) => {
      btn.onclick = () => {
        r$('#workFilterBar').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
        renderWork(btn.dataset.workCat);
      };
    });

    // Discovery call lead form
    r$('#pfLeadForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const lname = r$('#pfLname').value.trim();
      const lphone = r$('#pfLphone').value.trim();
      const lemail = r$('#pfLemail').value.trim();
      const lsvc = r$('#pfLservice').value;
      const lmsg = r$('#pfLmsg').value.trim();

      if (isBp) {
        r$('#pfLeadStatus').innerHTML = `<b style="color:var(--clay)">Preview captured for ${esc(lname)}.</b> On a live creator page, this enquiry goes straight into the Dashboard Leads tab.`;
        e.target.reset();
        showToast('Preview enquiry shown');
        return;
      }

      const lead = await S.createLead(page.username, {
        name: lname,
        phone: lphone,
        email: lemail,
        serviceInterest: lsvc,
        message: lmsg,
      });
      r$('#pfLeadStatus').innerHTML = `<b style="color:var(--clay)">Received, ${esc(lead.name)}.</b> ${esc(firstName)} will reach out shortly with next steps.`;
      e.target.reset();
      showToast('Enquiry sent');
    });

    renderServices('All');
    renderVideos('All');
    renderWork('All');

    if (deepServiceId) {
      const targetSvc = activeServices.find((s) => s.id === deepServiceId);
      if (targetSvc) {
        setTimeout(() => openServiceDetailModal(targetSvc), 240);
      }
    }
  }

  async function initCreatorPortfolio() {
    const root = $('creatorRoot');
    if (!root) return;

    const params = new URLSearchParams(location.search);
    let u = S.slugify(params.get('u') || '');
    if (!u && location.hash && location.hash.length > 1) {
      u = S.slugify(location.hash.replace(/^#/, ''));
    }
    let sessEmail = '';
    let sessUser = null;
    try {
      const sess = JSON.parse(localStorage.getItem('enpage_session') || 'null');
      sessEmail = typeof sess === 'string' ? sess : (sess && sess.email) || '';
      if (sessEmail) {
        const usersMap = JSON.parse(localStorage.getItem('enpage_users') || '{}');
        sessUser = usersMap[sessEmail] || null;
        if (!u) {
          const rawSlug = sessUser?.details?.username || sessUser?.username || '';
          if (rawSlug) u = S.slugify(rawSlug);
          if (!u) {
            const pgMap = JSON.parse(localStorage.getItem('enpage_pages') || '{}');
            const hit = Object.keys(pgMap).find((k) => (pgMap[k]?.email || '').toLowerCase() === sessEmail.toLowerCase());
            if (hit) u = S.slugify(hit);
          }
        }
      }
    } catch {}

    const deepServiceId = params.get('service') || '';
    let page = u ? await S.getCreator(u) : null;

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

    const isOwner = Boolean(
      sessEmail && (
        (page.email && page.email.toLowerCase() === sessEmail.toLowerCase()) ||
        (sessUser?.details?.username && S.slugify(sessUser.details.username) === page.username)
      )
    );
    if (isOwner && !page.samplesCleared && typeof S.upgradeToLiveDemoParity === 'function') {
      page = (await S.upgradeToLiveDemoParity(page.username, { email: sessEmail, name: page.name })) || page;
    }

    await S.recordPageView(page.username, { serviceId: deepServiceId });

    let visitorView = false;
    const renderView = async (useDeepSvc) => {
      const fresh = (await S.getCreator(page.username)) || page;
      window.__creator = fresh;
      document.title = `${fresh.name} — ${fresh.role || 'Portfolio'}`;
      if ($('chatHeadName')) {
        $('chatHeadName').textContent = `${fresh.name.split(' ')[0]}'s assistant`;
      }

      if (!isOwner) {
        await renderPortfolioInto(root, fresh, { isBlueprint: false, deepServiceId: useDeepSvc ? deepServiceId : '' });
        return;
      }

      root.innerHTML = `<div id="pfOwnerBarMount"></div><div id="pfOwnerPortfolioMount"></div>`;
      const barMount = root.querySelector('#pfOwnerBarMount');
      const portMount = root.querySelector('#pfOwnerPortfolioMount');
      barMount.innerHTML = `
        <div class="pf-owner-bar">
          <div class="wrap pf-owner-bar-in">
            <div class="pf-owner-bar-meta">
              <b>${visitorView ? 'Visitor preview mode' : 'Your live profile'}</b>
              <span>${visitorView ? 'Edit buttons hidden to match what visitors see.' : 'Edit any profile photo, service, YouTube video, or case study right here.'}</span>
            </div>
            <div class="pf-owner-bar-actions">
              ${!visitorView ? `<button type="button" class="db-row-act" id="pfTopEditProf">Edit profile</button>` : ''}
              ${!visitorView ? `<button type="button" class="db-row-act" id="pfTopAddSvc">+ Add service</button>` : ''}
              <button type="button" class="db-row-act" id="pfTopToggleVisitor">${visitorView ? 'Back to edit mode' : 'Visitor view'}</button>
              <a class="btn btn-clay db-btn-sm" href="${esc(siteUrl('dashboard/#orders'))}">Dashboard &amp; orders →</a>
            </div>
          </div>
        </div>`;

      barMount.querySelector('#pfTopEditProf')?.addEventListener('click', () => openProfileEditorModal(fresh.username, fresh, () => renderView(false)));
      barMount.querySelector('#pfTopAddSvc')?.addEventListener('click', () => openServiceEditorModal(fresh.username, fresh, null, () => renderView(false)));
      barMount.querySelector('#pfTopToggleVisitor')?.addEventListener('click', () => {
        visitorView = !visitorView;
        renderView(false);
      });

      await renderPortfolioInto(portMount, fresh, {
        isBlueprint: false,
        deepServiceId: useDeepSvc ? deepServiceId : '',
        ownerControls: !visitorView,
        onRefresh: () => renderView(false),
      });
    };

    await renderView(true);
  }

  async function initBlueprintDemo() {
    const root = $('demoPortfolioRoot');
    if (!root) return;

    const bp = buildBlueprintDemoCreator();
    window.__creator = bp;
    window.__enpageChatGreeting = () =>
      'Hi! Welcome to the interactive Live Portfolio Blueprint. Ask about any service slot, YouTube video showcase, or how checkout & buyer orders work.';
    window.__enpageChatReply = (q) => window.__enpagePortfolioReply(q, bp);

    await renderPortfolioInto(root, bp, { isBlueprint: true });
  }

  /* ==========================================================================
     PART 2: WIZARD HELPERS (Step 1 Profile Photo + Step 2 Multi-Service + Step 3 Video)
     ========================================================================== */
  function mountWizardHelpers() {
    const ctx = window.__enpageDashboardCtx;
    const getCur = () => (ctx ? ctx.getCurrency() : 'USD');
    const uSlug = ctx ? ctx.getUsername() : '';

    // Ensure draft extra object preserves videos / avatarUrl / services when republishing steps
    window.__enpagePendingDraftExtra = window.__enpagePendingDraftExtra || {};

    // 2A. Step 1: Profile photo upload / URL picker
    const step1 = $('step1');
    if (step1 && !$('wizAvatarBlock')) {
      const errStep1 = $('errStep1');
      const avBlock = document.createElement('div');
      avBlock.id = 'wizAvatarBlock';
      avBlock.className = 'wiz-divider-block';
      avBlock.innerHTML = `
        <div class="wiz-block-head" style="margin-bottom:10px">
          <div>
            <label class="wiz-block-title">Profile photo / logo (optional)</label>
            <span class="wiz-hint">Displayed in your hero identity card. Upload from your device or paste an image link.</span>
          </div>
        </div>
        ${renderImagePickerMarkup({ id: 'wizAvatarInput', value: '', avatar: true })}`;
      if (errStep1) step1.insertBefore(avBlock, errStep1);
      else step1.appendChild(avBlock);

      bindImagePicker(avBlock, 'wizAvatarInput', 512, (val) => {
        window.__enpagePendingDraftExtra.avatarUrl = val;
      });
    }

    // 2B. Step 2: Multi-Service builder
    const step2 = $('step2');
    let extraServices = [];
    if (step2 && !$('wizMultiSvcBlock')) {
      const errEl = $('errStep2');
      const block = document.createElement('div');
      block.id = 'wizMultiSvcBlock';
      block.className = 'wiz-divider-block';
      block.innerHTML = `
        <div class="wiz-block-head">
          <div>
            <label class="wiz-block-title">Additional services &amp; packages (optional)</label>
            <span class="wiz-hint">Your main program above becomes Service #1. Add extra packages, audits, calls, or workshops — and add images to any service later in your dashboard.</span>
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

      const syncDraft = () => {
        window.__enpagePendingDraftExtra = window.__enpagePendingDraftExtra || {};
        const prevPrimary = window.__enpagePrimarySvcCarry || {};
        const primary = Object.assign({}, prevPrimary, {
          id: prevPrimary.id || 'svc_primary',
          title: ($('program')?.value || '').trim() || 'Signature Program',
          category: prevPrimary.category || 'Main offer',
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
        });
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

      ['program', 'about', 'headline', 'priceAmount', 'durationSelect', 'durationCustom', 'spotsSelect', 'spotsCustom', 'botIncluded'].forEach((id) => {
        $(id)?.addEventListener('input', syncDraft);
        $(id)?.addEventListener('change', syncDraft);
      });
      document.querySelectorAll('#priceTypeSeg button').forEach((b) => b.addEventListener('click', () => setTimeout(syncDraft, 20)));

      if (uSlug) {
        S.getCreator(uSlug).then((rec) => {
          if (!rec) return;
          if (rec.avatarUrl && $('wizAvatarInput')) {
            const pick = document.querySelector('[data-img-picker="wizAvatarInput"]');
            if (pick) {
              $('wizAvatarInput').value = rec.avatarUrl;
              const prev = pick.querySelector('[data-ip-prev]');
              const clr = pick.querySelector('[data-ip-clear]');
              if (prev) {
                prev.classList.add('has-img');
                prev.innerHTML = `<img src="${esc(safeHttpUrl(rec.avatarUrl))}" alt="Preview" referrerpolicy="no-referrer">`;
              }
              if (clr) clr.hidden = false;
              window.__enpagePendingDraftExtra.avatarUrl = rec.avatarUrl;
            }
          }
          if (Array.isArray(rec.services) && rec.services.length) {
            window.__enpagePrimarySvcCarry = rec.services[0];
            if (rec.services.length > 1) {
              extraServices = rec.services.slice(1);
              renderExtraList();
            }
            syncDraft();
          }
          if (Array.isArray(rec.videos)) {
            window.__enpagePendingDraftExtra.videos = rec.videos;
          }
        });
      }
    }

    // 2C. Step 3: Featured YouTube video URL quick field
    const step3 = $('step3');
    if (step3 && !$('wizFeaturedVidBlock')) {
      const err3 = $('errStep3');
      const vBlock = document.createElement('div');
      vBlock.id = 'wizFeaturedVidBlock';
      vBlock.className = 'wiz-divider-block';
      vBlock.innerHTML = `
        <div class="wiz-block-head" style="margin-bottom:10px">
          <div>
            <label class="wiz-block-title">Featured YouTube intro video (optional)</label>
            <span class="wiz-hint">Paste any YouTube watch, Shorts, or share link — we'll pull the thumbnail automatically and showcase it right in your hero. Add more videos later in your dashboard.</span>
          </div>
        </div>
        <div class="wiz-grid2">
          <div class="wiz-field">
            <label for="wizFeatVidUrl">YouTube video link</label>
            <input id="wizFeatVidUrl" type="url" placeholder="https://www.youtube.com/watch?v=... or youtu.be/...">
          </div>
          <div class="wiz-field">
            <label for="wizFeatVidTitle">Video title</label>
            <input id="wizFeatVidTitle" placeholder="e.g. How My Coaching Works (2 min)">
          </div>
        </div>
        <div id="wizFeatVidPrev" class="wiz-vid-prev" hidden></div>`;
      if (err3) step3.insertBefore(vBlock, err3);
      else step3.appendChild(vBlock);

      const syncFeatVid = () => {
        const url = $('wizFeatVidUrl').value.trim();
        const vidId = S.parseYouTubeId(url);
        const prev = $('wizFeatVidPrev');
        if (vidId) {
          prev.hidden = false;
          prev.innerHTML = `<img src="${esc(S.youTubeThumb(vidId))}" alt="YouTube thumbnail" referrerpolicy="no-referrer"><span>YouTube ID parsed: <b>${esc(vidId)}</b> — ready for hero showcase</span>`;
          const cur = Array.isArray(window.__enpagePendingDraftExtra.videos) ? window.__enpagePendingDraftExtra.videos.slice() : [];
          const title = $('wizFeatVidTitle').value.trim() || 'Introduction & How I Help';
          const existingIdx = cur.findIndex((v) => v.featured || v.id === 'vid_hero_intro');
          const entry = S.normalizeVideo({
            id: existingIdx >= 0 ? cur[existingIdx].id : 'vid_hero_intro',
            youtubeUrl: url,
            videoId: vidId,
            title,
            category: 'Introduction',
            featured: true,
            active: true,
          }, 0);
          if (existingIdx >= 0) cur[existingIdx] = Object.assign({}, cur[existingIdx], entry);
          else cur.unshift(entry);
          window.__enpagePendingDraftExtra.videos = cur;
        } else {
          prev.hidden = true;
          prev.innerHTML = '';
        }
      };

      $('wizFeatVidUrl').addEventListener('input', syncFeatVid);
      $('wizFeatVidTitle').addEventListener('input', syncFeatVid);

      if (uSlug) {
        S.getCreator(uSlug).then((rec) => {
          if (rec && Array.isArray(rec.videos) && rec.videos.length) {
            const fv = rec.videos.find((v) => v.featured) || rec.videos[0];
            if (fv) {
              const isStarter = fv.videoId && String(fv.videoId).startsWith('starter_');
              if (!isStarter) {
                $('wizFeatVidUrl').value = fv.youtubeUrl || S.youTubeWatchUrl(fv.videoId);
                $('wizFeatVidTitle').value = fv.title || '';
                syncFeatVid();
              }
            }
          }
        });
      }
    }
  }

  /* ==========================================================================
     PART 3: UPGRADED CREATOR DASHBOARD LIVE WORKSPACE
     ========================================================================== */
  let dashState = {
    tab: 'preview',
    previewMode: 'desktop',
    visitorPreview: false,
    orderSearch: '',
    orderFilter: 'all',
    leadSearch: '',
    leadFilter: 'all',
  };

  const hashTab = String(location.hash || '').replace(/^#/, '');
  if (['preview', 'overview', 'orders', 'leads', 'services', 'analytics'].includes(hashTab)) {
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
    const activeSvcsCount = (creator.services || []).filter((s) => s.active !== false).length;
    const activeVidsCount = (creator.videos || []).filter((v) => v.active !== false).length;
    const activePlan = Boolean(ctx && ctx.getUser && ctx.getUser().paid);
    const hasSampleItems = Boolean(
      creator.isStarterSeed ||
      (creator.services || []).some((s) => s.isSample) ||
      (creator.videos || []).some((v) => v.isSample) ||
      (creator.portfolioItems || []).some((p) => p.isSample)
    );
    const showWorkspaceSummary = dashState.tab !== 'preview';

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

    const svcStats = (creator.services || []).map((svc) => {
      const svcOrders = orders.filter((o) => o.serviceId === svc.id && o.fulfillmentStatus !== 'refunded');
      const rev = svcOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
      const views = Number((analytics.serviceViews && analytics.serviceViews[svc.id]) || 0);
      return { svc, orders: svcOrders.length, revenue: rev, views };
    });

    ws.innerHTML = `
      <!-- Segmented Workspace Tabs (My Live Profile loads first after login) -->
      <nav class="db-tabs" role="tablist" aria-label="Workspace views">
        <button type="button" role="tab" data-db-tab="preview" class="${dashState.tab === 'preview' ? 'on' : ''}">My Live Profile</button>
        <button type="button" role="tab" data-db-tab="overview" class="${dashState.tab === 'overview' ? 'on' : ''}">Overview &amp; links</button>
        <button type="button" role="tab" data-db-tab="orders" class="${dashState.tab === 'orders' ? 'on' : ''}">Orders &amp; buyers <span class="tabular">${orders.length}</span></button>
        <button type="button" role="tab" data-db-tab="leads" class="${dashState.tab === 'leads' ? 'on' : ''}">Leads <span class="tabular">${leads.length}</span></button>
        <button type="button" role="tab" data-db-tab="services" class="${dashState.tab === 'services' ? 'on' : ''}">Services, videos &amp; portfolio</button>
        <button type="button" role="tab" data-db-tab="analytics" class="${dashState.tab === 'analytics' ? 'on' : ''}">Analytics &amp; data</button>
      </nav>

      ${showWorkspaceSummary ? `
      <!-- Workspace Top Banner (Shown on Dashboard management tabs) -->
      <div class="db-hero">
        <div class="db-hero-copy">
          <div class="db-live-meta">
            <span>${activePlan ? 'Live portfolio' : 'Portfolio builder · Ready'}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(creator.name)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(activeSvcsCount)} service${activeSvcsCount === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(activeVidsCount)} YouTube video${activeVidsCount === 1 ? '' : 's'}</span>
          </div>
          <h2 class="serif">${esc(creator.headline || creator.name)}</h2>
          <p>Share your portfolio link, manage every service, photo, and YouTube video, inspect the live preview, and track every buyer order in one place.</p>
        </div>
        <div class="db-hero-actions">
          <a class="btn btn-clay" href="${esc(shareUrl)}" target="_blank" rel="noopener">View live portfolio →</a>
          <button type="button" class="btn btn-ghost" id="dbQuickAddSvc">+ Add service</button>
          <button type="button" class="btn btn-ghost" id="dbQuickAddVid">+ Add YouTube video</button>
          ${!activePlan ? `<button type="button" class="btn btn-ghost" id="dbGoCheckoutBtn">Activate plan →</button>` : ''}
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
      </div>` : ''}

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
                <p class="db-muted">Use on flyers, YouTube end-screens, reels, or client presentations.</p>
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

      <!-- TAB 4: SERVICES, VIDEOS & PORTFOLIO MANAGER -->
      <div class="db-panel-view" ${dashState.tab !== 'services' ? 'hidden' : ''}>
        ${hasSampleItems ? `
        <div class="db-starter-banner">
          <div>
            <b>Starter Live Demo layout loaded</b>
            <span>Your account starts with sample services, video slots, and case studies so your portfolio looks complete right away. Edit any item, clear samples to start blank, or reset anytime.</span>
          </div>
          <div class="db-starter-actions">
            <button type="button" class="db-row-act" id="dbClearSampleBtn">Clear sample items</button>
            <button type="button" class="db-row-act" id="dbResetStarterBtn">Reset starter layout</button>
          </div>
        </div>` : `
        <div class="db-starter-banner is-subtle">
          <div>
            <b>Want the starter showcase back?</b>
            <span>Restore the editable Live Demo starter services, video slots, process roadmap, and case studies anytime.</span>
          </div>
          <div class="db-starter-actions">
            <button type="button" class="db-row-act" id="dbResetStarterBtn">Restore starter layout</button>
          </div>
        </div>`}
        <!-- 4A. Services Manager with Images, Edit & Safe Delete -->
        <div class="panel db-card">
          <div class="db-toolbar">
            <div>
              <h3>Services &amp; packages (${(creator.services || []).length})</h3>
              <p class="db-muted">Upload cover photos or paste image URLs, add unlimited packages, edit pricing or deliverables, or delete any service safely.</p>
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
                <div class="db-mgr-thumb">
                  <img src="${esc(s.imageUrl ? safeHttpUrl(s.imageUrl) : makeArtDataUri(idx, s.category || 'Service', s.title))}" alt="${esc(s.title)}" referrerpolicy="no-referrer">
                </div>
                <div class="db-mgr-main">
                  <div class="db-mgr-title">
                    <span class="tabular db-muted-cell">${String(idx + 1).padStart(2, '0')}.</span>
                    <b>${esc(s.title)}</b>
                    <span class="db-mgr-meta">${esc(s.category || 'Core')} · ${esc(S.formatServicePrice(s))}${s.duration ? ' · ' + esc(s.duration) : ''}${s.featured ? ' · Featured' : ''}${s.active === false ? ' · Hidden' : ''}</span>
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

        <!-- 4B. YouTube Videos Manager -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>YouTube videos showcase (${(creator.videos || []).length})</h3>
              <p class="db-muted">Paste any YouTube watch, Shorts, or share link. Feature one in your hero and display the rest in Watch &amp; Learn.</p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="btn btn-clay db-btn-sm" id="dbAddVideoBtn">+ Add YouTube video</button>
            </div>
          </div>

          <form id="dbQuickVidForm" class="db-quick-vid-form">
            <input id="dbQuickVidUrl" type="url" placeholder="Paste any YouTube URL (e.g. https://youtu.be/... or youtube.com/shorts/...)" required>
            <input id="dbQuickVidTitle" placeholder="Video title (e.g. How We Work Together)">
            <button type="submit" class="btn btn-ghost db-btn-sm">Add video</button>
          </form>

          <div class="db-mgr-list">
            ${(creator.videos || []).length ? creator.videos.map((v, idx) => {
              const linkedSvc = v.linkedServiceId ? (creator.services || []).find((s) => s.id === v.linkedServiceId) : null;
              return `
              <div class="db-mgr-row ${v.active === false ? 'is-hidden' : ''}">
                <div class="db-mgr-thumb is-wide">
                  <img src="${esc(videoThumbSrc(v))}" alt="${esc(v.title)}" referrerpolicy="no-referrer">
                </div>
                <div class="db-mgr-main">
                  <div class="db-mgr-title">
                    <span class="tabular db-muted-cell">${String(idx + 1).padStart(2, '0')}.</span>
                    <b>${esc(v.title)}</b>
                    <span class="db-mgr-meta">${v.featured ? 'Featured in hero · ' : ''}${esc(v.category || 'Walkthrough')}${v.duration ? ' · ' + esc(v.duration) : ''}${linkedSvc ? ' · Linked: ' + esc(linkedSvc.title) : ''}${v.active === false ? ' · Hidden' : ''}</span>
                  </div>
                  ${v.description ? `<p>${esc(v.description)}</p>` : ''}
                </div>
                <div class="db-mgr-actions">
                  <button type="button" class="db-row-act" data-vid-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="db-row-act" data-vid-dn="${idx}" ${idx === creator.videos.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="db-row-act" data-vid-feat="${esc(v.id)}">${v.featured ? 'Hero featured ✓' : 'Feature in hero'}</button>
                  <button type="button" class="db-row-act" data-vid-toggle="${esc(v.id)}">${v.active === false ? 'Show' : 'Hide'}</button>
                  <button type="button" class="db-row-act" data-vid-edit="${esc(v.id)}">Edit</button>
                  <button type="button" class="db-row-act is-danger" data-vid-del="${esc(v.id)}">Delete</button>
                </div>
              </div>`;
            }).join('') : `<div class="db-empty"><p>No YouTube videos yet. Paste a link above or click <b>+ Add YouTube video</b> to bring your portfolio to life.</p></div>`}
          </div>
        </div>

        <!-- 4C. Portfolio Case Studies Manager -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Portfolio &amp; case studies (${(creator.portfolioItems || []).length})</h3>
              <p class="db-muted">Upload project photos or showcase metrics in your Selected Work bento grid.</p>
            </div>
            <button type="button" class="btn btn-clay db-btn-sm" id="dbAddWorkBtn">+ Add case study</button>
          </div>
          <div class="db-mgr-list">
            ${(creator.portfolioItems || []).length ? creator.portfolioItems.map((it, idx) => `
              <div class="db-mgr-row">
                <div class="db-mgr-thumb">
                  <img src="${esc(it.imageUrl ? safeHttpUrl(it.imageUrl) : makeArtDataUri(idx, it.category || 'Work', it.title))}" alt="${esc(it.title)}" referrerpolicy="no-referrer">
                </div>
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

        <!-- 4D. Profile Photo, Availability, Credentials & Process Roadmap -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Profile photo, availability, credentials &amp; process</h3>
              <p class="db-muted">Update your portrait photo, hero quick-facts, credentials strip, and how-we-work roadmap steps.</p>
            </div>
          </div>
          <form id="dbProfileMetaForm" class="db-meta-form">
            <div class="pf-field">
              <label>Profile photo / brand avatar</label>
              ${renderImagePickerMarkup({ id: 'dmAvatar', value: creator.avatarUrl || '', avatar: true })}
            </div>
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
              <textarea id="dmCreds" rows="3" placeholder="Certified Coach | Accredited&#10;Featured in Industry Press | 2025&#10;5+ Years Experience | 140+ projects">${esc((creator.credentials || []).map((c) => (c.detail ? `${c.label} | ${c.detail}` : c.label)).join('\n'))}</textarea>
            </div>
            <div class="pf-field">
              <label for="dmProcess">Process roadmap steps (one step per line: Step title | Short explanation)</label>
              <textarea id="dmProcess" rows="4">${esc((creator.processSteps || S.defaultProcessSteps()).map((st) => `${st.title} | ${st.detail}`).join('\n'))}</textarea>
            </div>
            <button type="submit" class="btn btn-clay db-btn-sm">Save portfolio details</button>
          </form>
        </div>
      </div>

      <!-- TAB 1: MY LIVE PROFILE (Default View with Direct Inline Controls + Visitor Preview Toggle) -->
      <div class="db-panel-view" ${dashState.tab !== 'preview' ? 'hidden' : ''}>
        <div class="panel db-card db-pv-panel">
          <div class="db-toolbar">
            <div>
              <h3>My Live Profile</h3>
              <p class="db-muted">${dashState.visitorPreview ? 'Visitor preview active — edit buttons hidden so you see your exact public storefront.' : 'Edit your profile photo, services, YouTube videos, case studies, process, and results right on the page below.'}</p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="db-row-act" id="dbPvEditProfile">Edit profile &amp; photo</button>
              <button type="button" class="db-row-act" id="dbPvAddSvc">+ Add service</button>
              <button type="button" class="db-row-act" id="dbPvAddVid">+ Add video</button>
              <button type="button" class="db-row-act ${dashState.visitorPreview ? 'on' : ''}" id="dbPvVisitorToggle">${dashState.visitorPreview ? 'Back to edit mode' : 'Visitor preview'}</button>
              <div class="db-pv-mode" role="group" aria-label="Preview viewport width">
                <button type="button" class="${dashState.previewMode !== 'mobile' ? 'on' : ''}" data-pv-mode="desktop">Desktop</button>
                <button type="button" class="${dashState.previewMode === 'mobile' ? 'on' : ''}" data-pv-mode="mobile">Mobile</button>
              </div>
              <a class="btn btn-clay db-btn-sm" href="${esc(shareUrl)}" target="_blank" rel="noopener">Open full page ↗</a>
            </div>
          </div>
          <div class="db-pv-browser">
            <div class="db-pv-bar">
              <span class="db-pv-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="db-pv-addr">${esc(shareUrl)}</span>
              <button type="button" class="db-row-act" id="dbPvCopyBtn">Copy link</button>
            </div>
            <div class="db-pv-stage ${dashState.previewMode === 'mobile' ? 'is-mobile' : ''}">
              <div id="dbLivePreviewMount" class="db-pv-mount"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 6: ANALYTICS & DATABASE-READY DATA -->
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
            <p>All portfolio pages, multi-services, YouTube videos, profile/service/case-study images, process steps, orders, leads, and live page views already flow through <code>window.EnpageStore</code>. When you pick a database later, pass a custom async driver object into <code>EnpageStore.useDriver(driver)</code> implementing <code>getCreator</code>, <code>saveCreator</code>, <code>listOrders</code>, <code>createOrder</code>, <code>updateOrderStatus</code>, <code>listLeads</code>, <code>createLead</code>, <code>getAnalytics</code>, and <code>recordPageView</code> — zero UI code needs to change.</p>
          </details>
        </div>
      </div>
    `;

    // Bind Header & Tabs (note dbEditStepsBtn / dbQuickAddSvc only mount when showWorkspaceSummary is true)
    $('dbEditStepsBtn')?.addEventListener('click', () => {
      if (ctx) {
        ctx.showWorkspace('setup');
        ctx.goStep(1);
      }
    });
    $('dbGoCheckoutBtn')?.addEventListener('click', () => {
      if (ctx) {
        ctx.showWorkspace('setup');
        ctx.goStep(5);
      }
    });
    $('dbQuickAddSvc')?.addEventListener('click', () => openServiceEditorModal(username, creator, null, renderLiveWorkspace));
    $('dbQuickAddVid')?.addEventListener('click', () => openVideoEditorModal(username, creator, null, renderLiveWorkspace));

    const setTab = (t) => {
      dashState.tab = t;
      try { history.replaceState(null, '', '#' + t); } catch {}
      renderLiveWorkspace();
    };
    ws.querySelectorAll('[data-db-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.dbTab)));
    ws.querySelectorAll('[data-jump-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.jumpTab)));

    // Starter Template Banner handlers
    $('dbClearSampleBtn')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Clear sample starter items?',
        message: 'Removes pre-filled sample services, starter video slots, and sample case studies so you can build completely from scratch. Your custom items and real orders stay untouched.',
        confirmLabel: 'Clear sample items',
        async onConfirm() {
          const fresh = await S.getCreator(username);
          const services = (fresh.services || []).filter((s) => !s.isSample);
          const videos = (fresh.videos || []).filter((v) => !v.isSample);
          const portfolioItems = (fresh.portfolioItems || []).filter((p) => !p.isSample);
          const credentials = (fresh.credentials || []).filter((c) => !c.isSample);
          await S.saveCreator(username, {
            isStarterSeed: false,
            samplesCleared: true,
            services,
            videos,
            portfolioItems,
            credentials,
          });
          showToast('Sample items cleared');
          renderLiveWorkspace();
        },
      });
    });

    $('dbResetStarterBtn')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Load Starter Live Demo layout?',
        message: 'Loads the editable starter showcase (4 services, 3 video slots, 3 case studies, credentials & 4-step process) matched to your currency.',
        confirmLabel: 'Load starter layout',
        async onConfirm() {
          const starter = S.buildStarterCreatorRecord({
            username,
            name: creator.name,
            email: creator.email,
            currency: curCode,
            country: creator.country,
            countryName: creator.countryName,
            phoneCode: creator.phoneCode,
            phoneNumber: creator.phoneNumber,
          });
          await S.saveCreator(username, {
            isStarterSeed: true,
            samplesCleared: false,
            headline: starter.headline,
            about: starter.about,
            program: starter.program,
            services: starter.services,
            videos: starter.videos,
            portfolioItems: starter.portfolioItems,
            credentials: starter.credentials,
            processSteps: starter.processSteps,
            guarantees: starter.guarantees,
            resultsList: starter.resultsList,
            customQa: starter.customQa,
            availabilityStatus: starter.availabilityStatus,
            nextOpening: starter.nextOpening,
            responseTime: starter.responseTime,
            clientsHelped: starter.clientsHelped,
          });
          showToast('Starter layout restored');
          renderLiveWorkspace();
        },
      });
    });

    // Embedded Live Page Preview mount + toolbar
    $('dbPvEditProfile')?.addEventListener('click', () => openProfileEditorModal(username, creator, renderLiveWorkspace));
    $('dbPvAddSvc')?.addEventListener('click', () => openServiceEditorModal(username, creator, null, renderLiveWorkspace));
    $('dbPvAddVid')?.addEventListener('click', () => openVideoEditorModal(username, creator, null, renderLiveWorkspace));
    $('dbPvVisitorToggle')?.addEventListener('click', () => {
      dashState.visitorPreview = !dashState.visitorPreview;
      renderLiveWorkspace();
    });
    ws.querySelectorAll('[data-pv-mode]').forEach((b) => {
      b.onclick = () => {
        dashState.previewMode = b.dataset.pvMode;
        const stage = ws.querySelector('.db-pv-stage');
        if (stage) stage.classList.toggle('is-mobile', dashState.previewMode === 'mobile');
        ws.querySelectorAll('[data-pv-mode]').forEach((btn) => btn.classList.toggle('on', btn === b));
      };
    });
    $('dbPvCopyBtn')?.addEventListener('click', () => copyText(shareUrl, 'Portfolio link copied'));
    if (dashState.tab === 'preview') {
      const mountEl = $('dbLivePreviewMount');
      if (mountEl) {
        renderPortfolioInto(mountEl, creator, {
          isBlueprint: false,
          embeddedPreview: true,
          ownerControls: !dashState.visitorPreview,
          onRefresh: renderLiveWorkspace,
        });
      }
    }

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
    $('dbAddServiceBtn')?.addEventListener('click', () => openServiceEditorModal(username, creator, null, renderLiveWorkspace));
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
        if (svc) openServiceEditorModal(username, creator, svc, renderLiveWorkspace);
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
      b.onclick = () => {
        const svc = (creator.services || []).find((s) => s.id === b.dataset.svcDel);
        openConfirmModal({
          title: `Delete "${svc ? svc.title : 'service'}"?`,
          message: 'This removes the service from your live portfolio immediately. Any past buyer orders stay safely preserved in your Orders & buyers tab.',
          confirmLabel: 'Delete service',
          async onConfirm() {
            const list = (creator.services || []).filter((s) => s.id !== b.dataset.svcDel).map((s, i) => Object.assign({}, s, { sortOrder: i }));
            await S.saveCreator(username, { services: list });
            showToast('Service deleted');
            renderLiveWorkspace();
          },
        });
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

    // YouTube Videos Manager actions
    $('dbAddVideoBtn')?.addEventListener('click', () => openVideoEditorModal(username, creator, null, renderLiveWorkspace));
    $('dbQuickVidForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = $('dbQuickVidUrl').value.trim();
      const vidId = S.parseYouTubeId(url);
      if (!vidId) {
        showToast('Enter a valid YouTube link (watch, youtu.be, or Shorts)');
        $('dbQuickVidUrl').focus();
        return;
      }
      const list = (creator.videos || []).slice();
      const title = $('dbQuickVidTitle').value.trim() || `Featured Video ${list.length + 1}`;
      const entry = S.normalizeVideo({
        id: S.uid('vid'),
        youtubeUrl: url,
        videoId: vidId,
        title,
        featured: list.length === 0,
        active: true,
        sortOrder: list.length,
      }, list.length);
      list.push(entry);
      await S.saveCreator(username, { videos: list });
      showToast('YouTube video added');
      renderLiveWorkspace();
    });
    ws.querySelectorAll('[data-vid-edit]').forEach((b) => {
      b.onclick = () => {
        const v = (creator.videos || []).find((x) => x.id === b.dataset.vidEdit);
        if (v) openVideoEditorModal(username, creator, v, renderLiveWorkspace);
      };
    });
    ws.querySelectorAll('[data-vid-feat]').forEach((b) => {
      b.onclick = async () => {
        const list = (creator.videos || []).map((v) =>
          Object.assign({}, v, { featured: v.id === b.dataset.vidFeat })
        );
        await S.saveCreator(username, { videos: list });
        showToast('Featured hero video updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-vid-toggle]').forEach((b) => {
      b.onclick = async () => {
        const list = (creator.videos || []).map((v) =>
          v.id === b.dataset.vidToggle ? Object.assign({}, v, { active: v.active === false }) : v
        );
        await S.saveCreator(username, { videos: list });
        showToast('Video visibility updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-vid-del]').forEach((b) => {
      b.onclick = () => {
        const v = (creator.videos || []).find((x) => x.id === b.dataset.vidDel);
        openConfirmModal({
          title: `Remove "${v ? v.title : 'video'}"?`,
          message: 'This removes the video from your portfolio hero and Watch & Learn gallery.',
          confirmLabel: 'Remove video',
          async onConfirm() {
            const list = (creator.videos || []).filter((x) => x.id !== b.dataset.vidDel).map((x, i) => Object.assign({}, x, { sortOrder: i }));
            await S.saveCreator(username, { videos: list });
            showToast('Video removed');
            renderLiveWorkspace();
          },
        });
      };
    });
    const reorderVid = async (idx, dir) => {
      const list = (creator.videos || []).slice();
      const target = idx + dir;
      if (target < 0 || target >= list.length) return;
      [list[idx], list[target]] = [list[target], list[idx]];
      list.forEach((v, i) => { v.sortOrder = i; });
      await S.saveCreator(username, { videos: list });
      renderLiveWorkspace();
    };
    ws.querySelectorAll('[data-vid-up]').forEach((b) => (b.onclick = () => reorderVid(Number(b.dataset.vidUp), -1)));
    ws.querySelectorAll('[data-vid-dn]').forEach((b) => (b.onclick = () => reorderVid(Number(b.dataset.vidDn), 1)));

    // Portfolio Case Studies Manager
    $('dbAddWorkBtn')?.addEventListener('click', () => openWorkEditorModal(username, creator, null, renderLiveWorkspace));
    ws.querySelectorAll('[data-work-edit]').forEach((b) => {
      b.onclick = () => {
        const item = (creator.portfolioItems || []).find((x) => x.id === b.dataset.workEdit);
        if (item) openWorkEditorModal(username, creator, item, renderLiveWorkspace);
      };
    });
    ws.querySelectorAll('[data-work-del]').forEach((b) => {
      b.onclick = () => {
        const item = (creator.portfolioItems || []).find((x) => x.id === b.dataset.workDel);
        openConfirmModal({
          title: `Remove "${item ? item.title : 'case study'}"?`,
          message: 'This removes the case study from your Selected Work portfolio grid.',
          confirmLabel: 'Remove case study',
          async onConfirm() {
            const list = (creator.portfolioItems || []).filter((x) => x.id !== b.dataset.workDel);
            await S.saveCreator(username, { portfolioItems: list });
            showToast('Case study removed');
            renderLiveWorkspace();
          },
        });
      };
    });

    // Profile Meta, Photo, Credentials & Process Roadmap form
    bindImagePicker(ws, 'dmAvatar', 512);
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
      const procs = ($('dmProcess').value || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, i) => {
          const [title, detail] = line.split('|').map((s) => s.trim());
          return { id: S.uid('proc'), step: String(i + 1).padStart(2, '0'), title, detail: detail || '' };
        });
      await S.saveCreator(username, {
        avatarUrl: $('dmAvatar')?.value.trim() || '',
        availabilityStatus: $('dmAvail').value.trim(),
        nextOpening: $('dmNext').value.trim(),
        responseTime: $('dmResp').value.trim(),
        clientsHelped: $('dmClients').value.trim(),
        credentials: creds,
        processSteps: procs.length ? procs : S.defaultProcessSteps(),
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
      } catch {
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
  }

  /* ---------------- Wire Everything Up ---------------- */
  window.__enpageRenderLiveWorkspace = renderLiveWorkspace;

  if ($('creatorRoot')) {
    initCreatorPortfolio();
  }

  if ($('demoPortfolioRoot')) {
    initBlueprintDemo();
  }

  if ($('liveWorkspace')) {
    mountWizardHelpers();
    if (!$('liveWorkspace').hidden) {
      renderLiveWorkspace();
    }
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

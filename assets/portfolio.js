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
    const returnFocus = document.activeElement;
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

    wrap.querySelector('.pf-modal-close').focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const controls = [...wrap.querySelectorAll('button,input,select,textarea,a[href],iframe,[tabindex="0"]')].filter(el=>!el.disabled && el.getClientRects().length);
        const first=controls[0], last=controls.at(-1);
        if (document.activeElement===(e.shiftKey?first:last)) {
          e.preventDefault();
          (e.shiftKey?last:first)?.focus();
        }
      }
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
      returnFocus?.focus({preventScroll:true});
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
    const videos = (p.videos || []).filter(v=>v.active!==false && ProfilePolicy.youtube(v.youtubeUrl));
    const isBp = Boolean(p.isBlueprint);
    const first = isBp ? 'the creator' : String(p.name || 'the creator').split(' ')[0];

    if (/\b(services?|packages?|offers?)\b/.test(q) && !/buy|book|checkout/.test(q)) {
      return services.length ? 'Current offers: ' + services.map(s=>s.title+' ('+S.formatServicePrice(s)+')').join(' · ') : 'No services are listed yet.';
    }
    if (!videos.length && /video|youtube|walkthrough/.test(q)) return 'No videos are listed yet.';

    const directAnswer=p.customQa?.find(item=>item.q?.toLowerCase()===q.trim());
    if (directAnswer?.a) return directAnswer.a;
    if (p.guides?.length) {
      const match=p.guides.find(g=>g.title.toLowerCase()===q) ||
        p.guides.find(g=>g.title.toLowerCase().split(/[^a-z0-9]+/).some(word=>word.length>=4 && q.includes(word)));
      if(match) return match.title+' · '+match.steps.split('\n').join(' ')+(match.tip?' '+match.tip:'');
      if(/guide|lesson|learn|start|practice/.test(q)) return 'Choose a guide: '+p.guides.map(g=>g.title).join(' · ')+'. Ask about a title for the steps.';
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

    // Compound question support (price + duration + refund/guarantee + availability)
    const parts = [];
    const matchedSvc = services.find((s) => {
      const titleLow = s.title.toLowerCase();
      const tokens = titleLow.split(/\s+/).filter((w) => w.length > 3);
      return q.includes(titleLow) || (tokens.length && tokens.filter((t) => q.includes(t)).length >= Math.min(2, tokens.length));
    });
    if (matchedSvc) {
      const price = S.formatServicePrice(matchedSvc);
      const del = matchedSvc.deliverables && matchedSvc.deliverables.length ? ` Includes: ${matchedSvc.deliverables.slice(0, 3).join(', ')}.` : '';
      const dur = matchedSvc.duration ? ` Duration: ${matchedSvc.duration}.` : '';
      parts.push(`${matchedSvc.title} is ${price}.${dur}${del}`);
    } else if (/service|offer|package|catalog|list|what do you do|sell|price|cost|rate|fee|how much/.test(q) && services.length) {
      const summary = services
        .slice(0, 5)
        .map((s) => `${s.title} (${S.formatServicePrice(s)}${s.duration ? ', ' + s.duration : ''})`)
        .join(' · ');
      parts.push(`Current offers: ${summary}.`);
    }
    if (/duration|how long|timeline|weeks?|months?/.test(q) && !matchedSvc && services.length) {
      const durs = services.filter((s) => s.duration).map((s) => `${s.title}: ${s.duration}`).join(' · ');
      if (durs) parts.push(`Durations: ${durs}.`);
    }
    if (/refund|cancel|guarantee|money back|risk/.test(q)) {
      if (p.isBlueprint) {
        parts.push('Refunds & cancellation: This is a sample demo (no payments taken). For Enpage plans, setup fees are refundable before work starts and monthly care can be cancelled anytime via enpage@brandique.in.');
      } else if (p.botPaymentInfo) {
        parts.push(`Refunds & payment terms: ${p.botPaymentInfo}`);
      } else if (Array.isArray(p.guarantees) && p.guarantees.length) {
        parts.push(`Guarantee: ${p.guarantees.map((g) => [g.title, g.detail].filter(Boolean).join(' — ')).join(' · ')}`);
      } else {
        parts.push(`No refund or guarantee policy is listed yet. Ask ${first} directly using the enquiry form below.`);
      }
    }
    if (/avail|open|slot|spot|book|buy|join|when|reply|response/.test(q)) {
      const avail = [p.availabilityStatus, p.nextOpening, p.responseTime, 'Use Request a call to suggest a time.'].filter(Boolean).join(' · ');
      if (avail) parts.push(avail);
    }
    if (parts.length > 1 || (parts.length === 1 && /refund|cancel|guarantee|money back/.test(q))) {
      return [...new Set(parts)].join('\n\n');
    }

    // 3. Match a specific service by title
    if (matchedSvc) return parts[0];

    // 4. List all services & prices
    if (parts.length) return parts[0];

    // 5. Recommend the right service
    if (/recommend|best|which|fit|right for me|start|choose|compare/.test(q)) {
      if (services.length >= 2) {
        const intro = services.find((s) => s.priceType === 'free') || services.slice().sort((a, b) => a.priceAmount - b.priceAmount)[0];
        const flag = services.find((s) => s.featured) || services[0];
        if (intro && flag && intro.id !== flag.id) {
          return `Compare "${intro.title}" (${S.formatServicePrice(intro)}) with "${flag.title}" (${S.formatServicePrice(flag)}).`;
        }
      }
      if (services.length === 1) {
        return `"${services[0].title}" (${S.formatServicePrice(services[0])}) is the best place to start right from the Services section.`;
      }
    }

    // 6. Credentials / process / work
    if (/credential|award|experience|certif|work|sample|portfolio|case stud|process|step/.test(q)) {
      const credParts = [];
      if (p.yearsExp) credParts.push(`${p.yearsExp} experience`);
      if (Array.isArray(p.portfolioItems) && p.portfolioItems.length) {
        credParts.push(`${p.portfolioItems.length} featured case stud${p.portfolioItems.length === 1 ? 'y' : 'ies'}`);
      }
      if (Array.isArray(p.processSteps) && p.processSteps.length) {
        credParts.push(`a ${p.processSteps.length}-step collaboration roadmap below`);
      }
      if (credParts.length) return `This page highlights ${credParts.join(', ')}. Click any case study card to inspect the full brief and measurable outcome.`;
    }

    if (p.sharedCopy) {
      if (/about|who|introduce/.test(q)) return [p.name,p.role,p.about,p.botIdeal].filter(Boolean).join(' · ');
      if (/include|deliver/.test(q) && p.botIncluded) return p.botIncluded;
      const contact = p.website || p.calendar || p.whatsapp || p.instagram || p.linkedin || p.youtube;
      return [p.availabilityStatus,p.nextOpening,p.responseTime,p.botHours,
        contact ? 'Use the links in Contact to reach the creator.' : 'No direct contact link is listed.'].filter(Boolean).join(' · ');
    }

    const handoff = p.isBlueprint
      ? 'Need help from a real person? Email enpage@brandique.in or try the sample enquiry form below.'
      : (p.whatsapp ? `Message ${first} on WhatsApp or use the enquiry form below.` : `Use the enquiry form below to ask ${first} directly.`);
    return `I don't have an exact answer for that yet. ${handoff}`;
  };

  /* ---------------- Blueprint Live Demo Builder (Zero Personal Names) ---------------- */
  function buildBlueprintDemoCreator() {

    const svc1Img = makeArtDataUri(0, 'Service Package 01', 'Flagship 1:1 Program · Hero Cover');
    const svc2Img = makeArtDataUri(1, 'Service Package 02', 'Focused Audit & Strategy Roadmap');
    const svc3Img = makeArtDataUri(2, 'Service Package 03', 'Live Cohort & Practical Toolkit');
    const svc4Img = makeArtDataUri(3, 'Service Package 04', 'Free Discovery Call Slot');

    return {
      isBlueprint: true,
      username: 'live-demo-blueprint',
      name: 'Sample Coach Page',
      role: 'Sample Role / Specialty',
      location: 'City, Country',
      currency: 'USD',
      phoneCode: '+1',
      availabilityStatus: 'Sample · Open for enquiries',
      nextOpening: 'Sample opening date',
      responseTime: 'Reply Speed (e.g. Under 2 hrs)',
      botLanguages: 'Sample languages',
      clientsHelped: '',
      yearsExp: '',
      headline: 'Your clear value headline goes here, explaining the outcome you deliver.',
      about: 'This interactive sample shows how your creator storefront looks to every visitor: image-backed services, case studies, clear workflow, client outcomes, and a checkout preview.',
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
          spotsLabel: 'Sample availability',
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
          spotsLabel: 'Sample schedule',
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
          spotsLabel: 'Sample cohort',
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
      videos: [],
      portfolioItems: [
        {
          id: 'bp_work_1',
          title: 'Case Study Slot 01 · Measurable Client Transformation',
          category: 'Transformation',
          client: 'Client Industry Sector',
          year: '2026',
          imageUrl: makeArtDataUri(1, 'Case Study 01', 'Upload Cover Photo or Use Metric Card'),
          metrics: '',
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
          metrics: '',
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
          metrics: '',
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
      processSteps: S.defaultProcessSteps(),
      resultsList: [
        { outcome: 'Testimonial Quote 01 — Replace with a verified client review describing their before state, your process, and the outcome achieved.', client: 'Client Role · Industry Sector', timeframe: '8 weeks' },
        { outcome: 'Testimonial Quote 02 — Visitors see social proof immediately after reviewing your services, videos, and step-by-step workflow.', client: 'Founder Role · Advisory Client', timeframe: '90-day sprint' },
        { outcome: 'Testimonial Quote 03 — Concise outcome-driven quotes build confidence right before visitors reach the FAQ and booking section.', client: 'Client Category · Program 01', timeframe: '6 weeks' },
      ],
      guarantees: [],
      customQa: [
        {q:'Can I make a payment here?',a:'This is a sample checkout. No payment or booking is made.'},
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
      if (targetEmail === sessEmail && usersMap[targetEmail]) {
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

  function getCurPlan(creator) {
    const raw =
      (creator && creator.plan) ||
      window.enpagePlan ||
      window.__enpageDashboardCtx?.getSelectedPlan?.() ||
      'complete';
    return ProfilePolicy.normalizePlan(raw);
  }

  function fmtUsdConverted(usd, curCode) {
    if (typeof window.enpageFmtUsd === 'function') {
      return window.enpageFmtUsd(usd, curCode);
    }
    return '$' + Number(usd || 0).toLocaleString('en-US');
  }

  function openUpgradeModal(requiredPlan, featureLabel, opts = {}) {
    const ctx = window.__enpageDashboardCtx;
    const currentId = ProfilePolicy.normalizePlan(opts.currentPlan || getCurPlan());
    let targetId = ProfilePolicy.normalizePlan(requiredPlan || ProfilePolicy.requiredPlanFor(featureLabel));
    if (currentId === 'complete' && targetId === 'starter') targetId = 'growth';
    if (currentId === 'starter' && targetId === 'starter') targetId = 'complete';
    if (currentId === 'growth') targetId = 'growth';

    const curPlan = ProfilePolicy.planLimits(currentId);
    const tgtPlan = ProfilePolicy.planLimits(targetId);
    const diff = ProfilePolicy.upgradeDiff(currentId, targetId);
    const curCode = String(
      opts.currency || ctx?.getCurrency?.() || localStorage.getItem('enpage_currency') || 'USD'
    ).toUpperCase();
    const market = opts.market || (curCode === 'INR' ? 'IN' : 'INTL');
    const qCur = ProfilePolicy.quotePlan(currentId, { market });
    const qTgt = ProfilePolicy.quotePlan(targetId, { market });
    const isPaid = window.enpagePaid === true;
    const pendingPlan = window.enpagePendingPlan ? ProfilePolicy.planLimits(window.enpagePendingPlan) : null;
    const username = opts.username || ctx?.getUsername?.() || '';
    const email = opts.email || ctx?.getEmail?.() || '';

    const diffLabel =
      diff.setupUsd > 0
        ? (market === 'IN'
            ? `+₹${diff.inrSetup.toLocaleString('en-IN')} setup difference (Global: +$${diff.setupUsd})`
            : `+$${diff.setupUsd} setup difference (India: +₹${diff.inrSetup.toLocaleString('en-IN')})`)
        : 'Included in your current tier';

    const mailSubject = encodeURIComponent(`Enpage plan upgrade request: ${curPlan.name} -> ${tgtPlan.name} (@${username || 'creator'})`);
    const mailBody = encodeURIComponent(
      `Hi Enpage team,\n\nPlease upgrade my creator account to ${tgtPlan.name}.\n\n` +
      `Username: @${username || 'not set'}\nAccount email: ${email || 'not set'}\n` +
      `Current plan: ${curPlan.name}\nTarget plan: ${tgtPlan.name}\n` +
      `Upgrade setup difference: ₹${diff.inrSetup.toLocaleString('en-IN')} (India INR) / $${diff.setupUsd} (Global USD)\n` +
      `New monthly care: ₹${tgtPlan.monthlyInr.toLocaleString('en-IN')}/mo (India) / $${tgtPlan.monthlyUsd}/mo (Global) · ${tgtPlan.editCap} edits/mo\n\nPlease share the upgrade payment link / instructions.`
    );

    const curFeats = ProfilePolicy.planFeatures(currentId).included;
    const tgtFeats = ProfilePolicy.planFeatures(targetId).included;

    const actionHtml = !isPaid && !pendingPlan && ctx?.setSelectedPlan
      ? `<button type="button" class="btn btn-clay" id="upSwitchPlanBtn">Switch to ${esc(tgtPlan.name)} →</button>`
      : (!isPaid && pendingPlan)
      ? `<a class="btn btn-clay" href="mailto:enpage@brandique.in?subject=${mailSubject}&body=${mailBody}">Request plan switch (${esc(tgtPlan.name)}) ↗</a>`
      : `<a class="btn btn-clay" href="mailto:enpage@brandique.in?subject=${mailSubject}&body=${mailBody}">Request upgrade via email ↗</a>`;

    openModal({
      kicker: `${tgtPlan.name} feature`,
      title: `Upgrade to unlock ${featureLabel || tgtPlan.name}`,
      size: 'md',
      bodyHtml: `
        <p style="margin:0 0 12px;color:var(--muted);line-height:1.55">
          Your current plan is <b>${esc(curPlan.name)}</b> (${curPlan.editCap} edits/mo). <b>${esc(featureLabel || 'This feature')}</b> is included in <b>${esc(tgtPlan.name)}</b>${currentId === 'starter' && targetId === 'complete' ? ' (and Growth)' : ''}.
        </p>
        <div class="ep-upgrade-box">
          <div><b>Current plan:</b> ${esc(curPlan.name)} (${esc(qCur.setupFormatted)} setup + ${esc(qCur.recurringLabel)} · 1st year ${esc(qCur.firstYearFormatted)})</div>
          <div><b>Required plan:</b> ${esc(tgtPlan.name)} (${esc(qTgt.setupFormatted)} setup + ${esc(qTgt.recurringLabel)} · 1st year ${esc(qTgt.firstYearFormatted)})</div>
          <div><b>Upgrade difference:</b> ${esc(diffLabel)}</div>
          ${!isPaid && pendingPlan ? `<div><b>Pending verification:</b> Your ${esc(pendingPlan.name)} receipt is awaiting admin review. Switching plans after payment requires paying the difference.</div>` : ''}
          ${isPaid ? `<div><b>How upgrades activate:</b> Email your request to <b>enpage@brandique.in</b>. Once verified, an admin switches your account to ${esc(tgtPlan.name)} immediately.</div>` : ''}
        </div>
        <table class="ep-upgrade-table">
          <thead>
            <tr>
              <th>Included in ${esc(curPlan.name)}</th>
              <th>Included in ${esc(tgtPlan.name)}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="vertical-align:top">
                <ul style="margin:0;padding-left:16px;display:grid;gap:4px">
                  ${curFeats.map((x) => `<li>${esc(x)}</li>`).join('')}
                </ul>
              </td>
              <td style="vertical-align:top">
                <ul style="margin:0;padding-left:16px;display:grid;gap:4px">
                  ${tgtFeats.map((x) => `<li>${esc(x)}</li>`).join('')}
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="pf-receipt-actions">
          ${actionHtml}
          <a class="btn btn-ghost" href="${esc(siteUrl('pricing/'))}" target="_blank" rel="noopener">Compare all plans ↗</a>
          <button type="button" class="btn btn-ghost" id="upCloseBtn">Close</button>
        </div>`,
      onMount(wrap, close) {
        wrap.querySelector('#upCloseBtn')?.addEventListener('click', close);
        wrap.querySelector('#upSwitchPlanBtn')?.addEventListener('click', () => {
          if (ctx?.setSelectedPlan?.(targetId)) {
            close();
            showToast(`Switched to ${tgtPlan.name}`);
          }
        });
      },
    });
  }

  window.__enpageOpenUpgradeModal = openUpgradeModal;

  function openProfileEditorModal(username, creator, onSaved) {
    const c = creator || {};
    const curPlan = getCurPlan(c);
    const allowProofStats = ProfilePolicy.allows(curPlan, 'resultsList');
    const allowCalendar = ProfilePolicy.allows(curPlan, 'calendarBooking');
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
            <label for="peHead">Hero headline</label>
            <input id="peHead" value="${esc(c.headline || '')}" placeholder="Clear promise explaining who you help and the result you deliver">
          </div>
          <div class="pf-field">
            <label for="peExperience">Experience (optional)${allowProofStats ? '' : ' <span class="ep-lock-tag">Complete</span>'}</label>
            <input id="peExperience" value="${esc(allowProofStats ? c.yearsExp : '')}" ${allowProofStats ? '' : 'disabled placeholder="Available on Complete"'}>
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
              <label for="peClients">Clients helped / proof stat${allowProofStats ? '' : ' <span class="ep-lock-tag">Complete</span>'}</label>
              <input id="peClients" value="${esc(allowProofStats ? (c.clientsHelped || '') : '')}" ${allowProofStats ? 'placeholder="e.g. 50+ clients"' : 'disabled placeholder="Available on Complete"'}>
            </div>
          </div>
          <div class="pf-form-grid2">
            <div class="pf-field">
              <label for="peEmail">Public email · optional</label>
              <input type="email" id="peEmail" value="${esc(c.publicEmail)}">
              <label for="pePhone">Public phone · optional</label>
              <input type="tel" pattern="[+0-9 ()\\-]{5,30}" id="pePhone" value="${esc(c.publicPhone)}">
              <small>Only these public details appear under Enquiry request. Clear a field to remove it.</small>
              <label for="peWa">WhatsApp number (with country code)</label>
              <input id="peWa" value="${esc(c.whatsapp || '')}" placeholder="e.g. +91 98765 43210">
            </div>
            <div class="pf-field">
              <label for="peCal">Calendar booking link${allowCalendar ? ' (Calendly / Google Calendar)' : ' <span class="ep-lock-tag">Complete</span>'}</label>
              <input id="peCal" value="${esc(allowCalendar ? (c.calendar || '') : '')}" ${allowCalendar ? 'placeholder="https://cal.com/your-name"' : 'disabled placeholder="Available on Complete & Growth"'}>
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
          if (!name) return;
          const locVal = wrap.querySelector('#peLoc').value.trim();
          const waVal = wrap.querySelector('#peWa').value.trim();
          const saved = await S.saveCreator(username, {
            avatarUrl: wrap.querySelector('#peAvatar').value.trim(),
            name,
            role: wrap.querySelector('#peRole').value.trim(),
            location: locVal,
            city: locVal,
            botLanguages: wrap.querySelector('#peLang').value.trim(),
            headline,
            ...(allowProofStats ? {
              yearsExp: wrap.querySelector('#peExperience').value.trim(),
              clientsHelped: wrap.querySelector('#peClients').value.trim(),
            } : {}),
            about: wrap.querySelector('#peAbout').value.trim(),
            availabilityStatus: wrap.querySelector('#peAvail').value.trim(),
            nextOpening: wrap.querySelector('#peNext').value.trim(),
            responseTime: wrap.querySelector('#peResp').value.trim(),
            publicPhone: wrap.querySelector('#pePhone').value.trim(),
            publicEmail: wrap.querySelector('#peEmail').value.trim(),
            whatsapp: waVal,
            ...(allowCalendar ? { calendar: safeHttpUrl(wrap.querySelector('#peCal').value) } : {}),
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
    const curPlan = getCurPlan(creator);
    const maxSvcs = ProfilePolicy.planLimits(curPlan).maxServices;
    const activeCount = ((creator && creator.services) || []).filter((x) => x && !x.isSample && x.active !== false).length;
    if (!existing && Number.isFinite(maxSvcs) && activeCount >= maxSvcs) {
      openUpgradeModal('complete', 'Unlimited Programs & Packages', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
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
    const curPlan = getCurPlan(creator);
    if (!ProfilePolicy.allows(curPlan, 'videos')) {
      openUpgradeModal('complete', 'YouTube Hero Video & Gallery', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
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
    const urlVal = isStarter ? '' : (v.youtubeUrl || '');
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
          const id = ProfilePolicy.youtube(urlInp.value);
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
          const vidId = ProfilePolicy.youtube(youtubeUrl);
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
    const curPlan = getCurPlan(creator);
    if (!ProfilePolicy.allows(curPlan, 'portfolioItems')) {
      openUpgradeModal('complete', 'Portfolio & Case Studies', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
    const it = existing || {
      title: '', category: 'Case study', client: '', year: '',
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

  // Guides use the same publish and preview policy as services.
  function assistantEditor(username,creator,refresh){
    const fields = {
      botGreeting:'Greeting',botIdeal:'Who this is for',botIncluded:'What is included',
      botHours:'Working hours',botSchedule:'Scheduling and communication',
      botPaymentInfo:'Payment and refund information',botPrereq:'Prerequisites'
    };
    openModal({
      title:'Assistant & FAQs',kicker:'Public answers',
      bodyHtml:`<form class="pf-co-form">
        <p>These answers are public after approval. Leave fields empty to remove them. Keep private instructions out of these fields.</p>
        <div class="pf-field"><label for="answer-tone">Greeting tone</label>
          <select id="answer-tone" name="botTone">${['warm','pro','energetic'].map(t=>`<option value="${t}" ${creator.botTone===t?'selected':''}>${t}</option>`).join('')}</select></div>
        ${Object.entries(fields).map(([key,label])=>`<div class="pf-field"><label for="answer-${key}">${label}</label>
          <textarea id="answer-${key}" name="${key}" rows="2">${esc(creator[key])}</textarea></div>`).join('')}
        <div class="guide-fields"></div>
        <button type="button" class="btn btn-ghost" data-add>+ Add question</button>
        <button class="btn btn-clay" type="submit">Save answers</button><p role="status"></p>
      </form>`,
      onMount(wrap,close){
        const form=wrap.querySelector('form');
        const list=form.querySelector('.guide-fields');
        function add(item={}){
          const row=document.createElement('fieldset');
          row.className='pf-field';
          row.innerHTML=`<label>Question<input required value="${esc(item.q)}"></label>
            <label>Answer<textarea required rows="3">${esc(item.a)}</textarea></label>
            <button type="button" class="db-row-act">Remove question</button>`;
          row.querySelector('button').onclick=()=>row.remove();
          list.append(row);
        }
        const questions=[...(creator.faqs||[]),...(creator.customQa||[])];
        questions.filter((q,i)=>q.q && questions.findIndex(x=>x.q===q.q)===i).forEach(add);
        form.querySelector('[data-add]').onclick=()=>{add();list.lastChild.querySelector('input').focus();};
        form.onsubmit=async event=>{
          event.preventDefault();
          const faqs=[...list.children].map(row=>({q:row.querySelector('input').value.trim(),a:row.querySelector('textarea').value.trim()}));
          try{
            const data=Object.fromEntries(new FormData(form));
            await S.saveCreator(username,{...data,faqs,customQa:[]});
            close();
            await refresh();
            showToast('Answers saved to your draft');
          } catch { form.querySelector('[role=status]').textContent='Could not save answers. Please try again.'; }
        };
      }
    });
  }

  function dashboardGuide(){
    const items=[
      ['Create your profile','In Edit steps, choose your specialty and check your name, country and suggested headline. Add your offer, optional contacts and assistant answers.'],
      ['Choose your plan','Review the plan in step 5. Confirmed payment opens Portfolio & orders. Saving a draft does not pay or publish.'],
      ['Edit profile & contact','In My profile, choose Edit profile to change your photo, headline, specialty, bio, calendar or public contact details. Clear optional fields to remove them.'],
      ['Manage offers and media','In Services, videos & portfolio, add or edit prices, images, deliverables, videos and projects. Use Delete to remove a draft item.'],
      ['Update the assistant','Choose Assistant & FAQs to write your answers. Add guides in My profile. Edit credentials, process and results in the preview.'],
      ['Check and publish','Use Visitor preview, including Mobile. In Overview & links, approve and publish. Share & QR is available after publication. Publish again after edits.'],
      ['Follow up','Use Leads for enquiries, Orders & buyers for recorded orders, and Analytics & data for visits and backups.']
    ];
    openModal({title:'Step-by-step guide',kicker:'Creator dashboard',
      bodyHtml:'<ol class="guide-steps">'+items.map(([title,copy])=>`<li><div><b>${title}</b><p>${copy}</p></div></li>`).join('')+'</ol>'});
  }

  function editGuides(username, creator, refresh) {
    const curPlan = getCurPlan(creator);
    if (!ProfilePolicy.allows(curPlan, 'guides')) {
      openUpgradeModal('complete', 'Learning Guides', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
    openModal({
      title:'Learning guides', kicker:'Portfolio',size:'lg',
      bodyHtml:`<form class="pf-co-form">
        <p>Give visitors a useful exercise. Each complete guide appears on your page and in the assistant after publication.</p>
        <div class="guide-fields"></div>
        <button type="button" class="btn btn-ghost" data-add>Add a guide</button>
        <button type="submit" class="btn btn-clay">Save guides</button>
        <p role="status"></p>
      </form>`,
      onMount(wrap, close) {
        const form = wrap.querySelector('form');
        const fields = form.querySelector('.guide-fields');
        function add(guide={}) {
          const row = document.createElement('fieldset');
          row.className='pf-field';
          row.innerHTML=`<legend>Guide</legend>
            <label>Title<input required name="title" value="${esc(guide.title)}"></label>
            <label>Introduction<textarea name="summary" required rows="2">${esc(guide.summary)}</textarea></label>
            <label>Steps, one per line<textarea required rows="5" name="steps">${esc(guide.steps)}</textarea></label>
            <label>Practice tip<textarea name="tip" rows="2">${esc(guide.tip)}</textarea></label>
            <button type="button" class="db-row-act">Remove guide</button>`;
          row.querySelector('button').onclick=()=>row.remove();
          fields.append(row);
        }
        (creator.guides||[]).forEach(add);
        if (!fields.children.length) add();
        form.querySelector('[data-add]').onclick=()=>{add();fields.lastChild.querySelector('input').focus();};
        form.onsubmit=async event=>{
          event.preventDefault();
          const guides=[...fields.children].map(row=>Object.fromEntries(
            [...row.querySelectorAll('[name]')].map(input=>[input.name,input.value.trim()])
          ));
          if (guides.some(g=>!g.title || !g.summary || !g.steps)) {
            form.querySelector('[role=status]').textContent='Complete each title, introduction and steps or remove the guide.';
            return;
          }
          try {
            await S.saveCreator(username,{guides});
            close();
            await refresh();
            showToast('Guides saved to your draft');
          } catch {
            form.querySelector('[role=status]').textContent='Could not save. Check your browser storage and try again.';
          }
        };
      }
    });
  }

  // This visitor tool never posts notes or adds offers to a creator's profile.
  function addVisitorTools(root,page,{beauty,guides,hasOffers,hasContent}) {
    const find = selector=>root.querySelector(selector);
    const hero=find('.pf-hero');
    const actions=find('.pf-hero-actions');
    const nav=find('.pf-jump-in');
    const mobile=find('.pf-mob-cta-bar');
    const extra=document.createElement('div');
    const jump=(id,label)=>{
      const link=document.createElement('a');
      link.href='#'+id;
      link.textContent=label;
      nav.append(link);
      return link;
    };
    const primary=(id,label)=>{
      const a=document.createElement('a');
      a.className='btn btn-clay';
      a.href='#'+id;
      a.textContent=label;
      actions.prepend(a);
      if (mobile) {
        const link=a.cloneNode(true);
        link.classList.add('pf-mob-btn-main');
        mobile.prepend(link);
      }
    };
    const target=find('#process') || find('#results') || find('#faq') || find('#book');
    target.before(extra);
    if (guides.length) {
      hero.classList.add('ep-teaching');
      if(!hasOffers) primary('guides','Explore guides ↓');
      jump('practice','Practice');
      extra.innerHTML=`<section id="practice" class="pf-section practice">
        <div class="wrap"><div><div class="kicker">Practice tracker</div>
        <h2>Make it a <em>routine.</em></h2>
        <p>Try one guide at a time. Tick each one as you go. Your progress lasts until you leave or reload this page.</p>
        <progress max="${guides.length}" value="0" aria-label="Guides practised"></progress>
        <output aria-live="polite">0 of ${guides.length} practised</output></div>
        <div class="practice-list">${guides.map(g=>`<label><input type="checkbox"><span>${esc(g.title)}</span></label>`).join('')}</div>
        </div></section>`;
      extra.onchange=()=>{
        const count=extra.querySelectorAll('input:checked').length;
        extra.querySelector('progress').value=count;
        extra.querySelector('output').textContent=count+' of '+guides.length+' practised';
      };
      if (beauty) {
        hero.classList.add('ep-beauty');
        const palettes=[
          ['Soft peach','#e7b396','#dc7d58','#9b4432','Sweep a peach tone across the lids, tap apricot blush onto the cheeks and finish with a terracotta lip.'],
          ['Rosewood','#b58281','#c45e6f','#772f45','Try a dusty rose eye, blend a pink flush across the cheeks and press a deeper berry shade into the lips.'],
          ['Warm bronze','#ad754c','#ac5541','#783e30','Blend bronze along the lash line, warm the cheeks with burnt coral and finish with a cocoa lip.']
        ];
        const palette=document.createElement('section');
        palette.id='colours';
        palette.className='pf-section ep-colours';
        palette.innerHTML=`<div class="wrap"><div>
          <div class="kicker">Colour pairings</div><h2>Build a <em>look.</em></h2>
          <p>Choose a palette to explore a combination for eyes, cheeks and lips. Adjust the depth to suit your skin tone.</p>
          <div class="colour-buttons" role="group" aria-label="Palette">${palettes.map(([name],i)=>`<button type="button" aria-pressed="${!i}">${name}</button>`).join('')}</div></div>
          <div class="colour-result" aria-live="polite"></div></div>`;
        const buttons=palette.querySelectorAll('button');
        function choose(i){
          const [name,eyes,cheeks,lips,description]=palettes[i];
          buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
          palette.querySelector('.colour-result').innerHTML=`<div class="colour-swatches">${[eyes,cheeks,lips].map((shade,j)=>`<div><i style="background:${shade}"></i>${['Eyes','Cheeks','Lips'][j]}</div>`).join('')}</div>
            <p><b>${name}.</b> ${description}</p>`;
        }
        buttons.forEach((b,i)=>b.onclick=()=>choose(i));
        choose(0);
        extra.prepend(palette);
        nav.insertBefore(jump('colours','Colour pairings'),nav.querySelector('[href="#practice"]'));
        if (!page.avatarUrl && !page.videos?.length) {
          const card=find('.pf-identity-card');
          card.insertAdjacentHTML('afterbegin',`<img class="makeup-art" alt="" src="${esc(siteUrl('assets/makeup.svg?v=79'))}">`);
        }
      }
    } else if (!hasContent) {
      hero.classList.add('ep-brief');
      nav.parentElement.hidden=false;
      if(mobile) mobile.hidden=false;
      jump('prepare','Prepare');
      jump('questions','Questions');
      if(!hasOffers) primary('prepare','Prepare a brief ↓');
      extra.innerHTML=`<section id="prepare" class="pf-section"><div class="wrap">
        <div class="kicker">Enpage visitor tool</div>
        <h2>Plan a conversation with <em>${esc(page.name)}.</em></h2>
        <p class="pf-sec-sub">Make a short brief to use when you get in touch. These notes stay on this page. Nothing is sent or saved.</p>
        <div class="guide-grid">
        ${[['Your goal','What would you like to achieve?'],['Your starting point','What have you tried so far?'],['Your priorities','What timing or format works for you?']].map(([title,hint],i)=>`
          <article><div class="guide-index">0${i+1}</div><h3>${title}</h3><label>${hint}<textarea rows="3" maxlength="1500"></textarea></label></article>`).join('')}
        </div>
        <button type="button" class="btn btn-clay">Copy my brief</button><p role="status"></p>
        </div></section>
        <section id="questions" class="pf-section practice"><div class="wrap">
        <div><div class="kicker">Enpage checklist</div><h2>Questions to <em>take along.</em></h2>
        <p>Choose the questions that matter to you before deciding to work together.</p></div>
        <div class="practice-list">${['What would a good first step look like for my goal?','What is included and what should I prepare?','How does scheduling work?','What are the total costs and cancellation terms?'].map(q=>`<label><input type="checkbox">${q}</label>`).join('')}</div>
        </div></section>`;
      extra.querySelector('button').onclick=async()=>{
        const notes=[...extra.querySelectorAll('textarea')].filter(t=>t.value.trim()).map(t=>t.closest('article').querySelector('h3').textContent+' — '+t.value.trim());
        const questions=[...extra.querySelectorAll('input:checked')].map(el=>el.parentElement.textContent);
        const status=extra.querySelector('[role=status]');
        if (!notes.length && !questions.length) { status.textContent='Add a note or select a question first.'; return; }
        const brief=['For '+page.name,...notes,...questions].join('\n');
        try { await navigator.clipboard.writeText(brief); status.textContent='Brief copied'; }
        catch { status.textContent=brief; }
      };
    }
    if (guides.length || !hasContent) {
      if (mobile) mobile.classList.add('ep-tools-bar');
      if(!hasOffers) {
        find('#services').hidden=true;
        root.querySelectorAll('a[href="#services"]').forEach(a=>a.remove());
      }
      for (const id of ['process','results','faq','book']) {
        const a=nav.querySelector('[href="#'+id+'"]');
        if(a) nav.append(a);
      }
    }
  }

  function guideSection(guides) {
    if(!guides.length) return '';
    return `<section id="guides" class="pf-section">
      <div class="wrap">
        <div class="kicker">Learning guides</div>
        <h2>Choose a <em>technique.</em></h2>
        <div class="guide-grid">${guides.map((g,i)=>`
          <article>
            <div class="guide-index"><span>Guide ${String(i+1).padStart(2,'0')}</span><span>${g.steps.split('\n').filter(Boolean).length} steps</span></div>
            <h3>${esc(g.title)}</h3>
            <p>${esc(g.summary)}</p>
            <button type="button" class="btn btn-ghost" data-guide="${i}" aria-label="Read guide · ${esc(g.title)}">Read guide <span aria-hidden="true">↗</span></button>
          </article>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function openGuide(g) {
    openModal({
      title:g.title,kicker:'Learning guide',
      bodyHtml:`<p>${esc(g.summary)}</p><ol class="guide-steps">${g.steps.split('\n').filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        ${g.tip?`<div class="guide-tip"><b>Practice tip</b><p>${esc(g.tip)}</p></div>`:''}`
    });
  }

  function openProcessCredsModal(username, creator, focusSection, onSaved) {
    const curPlan = getCurPlan(creator);
    const reqFeat = focusSection === 'creds' ? 'credentials' : 'processSteps';
    if (!ProfilePolicy.allows(curPlan, reqFeat)) {
      openUpgradeModal('complete', focusSection === 'creds' ? 'Credentials & Recognition' : 'Process Roadmap & Guarantees', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
    const credsTxt = (creator.credentials || []).map((c) => (c.detail ? `${c.label} | ${c.detail}` : c.label)).join('\n');
    const procTxt = (creator.processSteps || []).map((st) => `${st.title} | ${st.detail}`).join('\n');
    const guarTxt = (creator.guarantees || []).map((g) => `${g.title} | ${g.detail}`).join('\n');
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
            processSteps: procs,
            guarantees: guars,
          });
          close();
          showToast('Saved changes');
          if (typeof onSaved === 'function') await onSaved(saved);
        };
      },
    });
  }

  function openResultsEditorModal(username, creator, onSaved) {
    const curPlan = getCurPlan(creator);
    if (!ProfilePolicy.allows(curPlan, 'resultsList')) {
      openUpgradeModal('complete', 'Client Results & Testimonials', { currentPlan: curPlan, username, email: creator?.email });
      return;
    }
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
    const launcher = $('chatBtn');
    const isBp = Boolean(opts.isBlueprint);
    const isEmbedded = Boolean(opts.embeddedPreview);
    const canEdit = Boolean(isEmbedded && opts.ownerControls && !isBp && window.__enpageDashboardCtx);
    const refreshOwnerView = async () => {
      if (typeof opts.onRefresh === 'function') await opts.onRefresh();
    };
    const deepServiceId = opts.deepServiceId || '';
    const page = rawPage;
    const plan = isBp
      ? 'growth'
      : opts.plan
      ? ProfilePolicy.normalizePlan(opts.plan)
      : page.plan
      ? ProfilePolicy.normalizePlan(page.plan)
      : 'complete';
    const limits = ProfilePolicy.planLimits(plan);
    const svcCap = isBp ? Infinity : limits.maxServices;
    const hasFiniteSvcCap = !isBp && Number.isFinite(svcCap);
    const canVideos = isBp || ProfilePolicy.allows(plan, 'videos');
    const canWork = isBp || ProfilePolicy.allows(plan, 'portfolioItems');
    const canCreds = isBp || ProfilePolicy.allows(plan, 'credentials');
    const canProc = isBp || ProfilePolicy.allows(plan, 'processSteps');
    const canGuar = isBp || ProfilePolicy.allows(plan, 'guarantees');
    const canResults = isBp || ProfilePolicy.allows(plan, 'resultsList');
    const canGuides = isBp || ProfilePolicy.allows(plan, 'guides');
    const canCalendar = isBp || ProfilePolicy.allows(plan, 'calendarBooking');
    const r$ = (sel) => root.querySelector(sel);

    const allActiveServices = (page.services || [])
      .filter((s) => s.active !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const activeServices = hasFiniteSvcCap ? allActiveServices.slice(0, svcCap) : allActiveServices;
    const activeVideos = canVideos
      ? (page.videos || [])
          .filter(v=>v.active!==false && !v.isSample && ProfilePolicy.youtube(v.youtubeUrl))
          .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      : [];
    const featuredVideo = activeVideos.find((v) => v.featured) || activeVideos[0] || null;
    const portfolioItems = canWork && Array.isArray(page.portfolioItems) ? page.portfolioItems : [];
    const credentials = canCreds && Array.isArray(page.credentials) ? page.credentials : [];
    const guarantees = canGuar ? (page.guarantees || []) : [];
    const processSteps = canProc ? (page.processSteps || []) : [];
    const resList = canResults && !page.noResults && Array.isArray(page.resultsList) ? page.resultsList.filter((r) => r && r.outcome) : [];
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

    const guides = canGuides ? (page.guides || []) : [];
    const faqs = [];
    if (Array.isArray(page.customQa)) {
      page.customQa.forEach((item) => {
        if (item && item.q && item.a && (canVideos || !/video|walkthrough|youtube/i.test(item.q + ' ' + item.a))) {
          faqs.push({ q: item.q, a: item.a });
        }
      });
    }
    if (page.botPaymentInfo) faqs.push({ q: 'How do payments, installments, or refunds work?', a: page.botPaymentInfo });
    if (page.botSchedule) faqs.push({ q: 'What does the schedule and communication look like?', a: page.botSchedule });
    if (page.botPrereq) faqs.push({ q: 'Who is this best suited for and what do I need to start?', a: page.botPrereq });
    if (activeVideos.length) faqs.push({q:'Where can I watch the videos?',a:'Open Videos and choose a walkthrough.'});

    const svcCategories = ['All', ...new Set(activeServices.map((s) => s.category || 'Core'))];
    const vidCategories = ['All', ...new Set(activeVideos.map((v) => v.category || 'Walkthrough'))];
    const workCategories = ['All', ...new Set(portfolioItems.map((it) => it.category || 'Case study'))];

    const statsItems = [
      { value:activeServices.length, label:'Services' },
      canVideos && { value:activeVideos.length, label:'Videos' },
      canWork && { value:portfolioItems.length, label:'Selected projects' },
      canResults && { value:page.yearsExp, label:'Experience' },
      canResults && { value:page.clientsHelped, label:'Clients served' }
    ].filter(item=>item && item.value);

    const jumpLinks = [
      guides.length && ['#guides','Guides'],
      ['#services', 'Services'],
      activeVideos.length && ['#videos', 'Videos'],
      portfolioItems.length && ['#work', 'Selected work'],
      processSteps.length && ['#process','Process'],
      (resList.length || (canResults && page.results)) && ['#results', 'Results'],
      (faqs.length || guarantees.length) && ['#faq', 'FAQ'],
      ['#book', 'Request a call'],
    ].filter(Boolean);

    const avatarHtml = page.avatarUrl
      ? `<div class="pf-avatar pf-avatar-img"><img src="${esc(safeHttpUrl(page.avatarUrl))}" alt="${esc(page.name)}" referrerpolicy="no-referrer"></div>`
      : `<div class="pf-avatar">${esc(initials)}</div>`;

    root.innerHTML = `
      ${isBp ? `
      <div class="pf-bp-banner">
        <div class="wrap pf-bp-banner-in">
          <div>
            <b>Interactive Sample Demo</b>
            <span>Sample coach page — preview services, work and enquiries. No real payments or orders are processed.</span>
          </div>
          <a class="btn btn-clay pf-bp-cta" href="${esc(siteUrl('signin/#up'))}">Create yours →</a>
        </div>
      </div>` : ''}
      ${opts.draftPreview ? `
      <div class="pf-draft-banner" role="status">
        <div class="wrap pf-draft-banner-in">
          <div>
            <strong>Private draft preview</strong> — hidden from the public and search engines until payment is approved and you publish a completed profile.
          </div>
          <a class="btn btn-ghost" href="${esc(siteUrl('dashboard/'))}">Back to dashboard</a>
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
              ${page.about ? `<p class="pf-lead">${esc(page.about)}</p>` : ""}
              <div class="pf-hero-actions">
                ${activeServices.length || canEdit ? '<a class="btn btn-clay" href="#services">Explore services</a>' : ""}
                <a class="btn btn-ghost" href="${page.calendar ? esc(safeHttpUrl(page.calendar)) : '#book'}" ${page.calendar ? 'target="_blank" rel="noopener"' : ''}>Request a call</a>
              </div>
              ${socialLinks ? `<div class="creator-links pf-socials">${socialLinks}</div>` : ''}
            </div>

            <div class="pf-hero-media-col">
              <aside class="pf-identity-card">
                <div class="pf-id-top">
                  ${avatarHtml}
                  <div>
                    <h2 class="serif">${esc(page.name)}</h2>
                    <p>${esc(page.role || '')}${loc ? ' · ' + esc(loc) : ''}</p>
                  </div>
                </div>
                <dl class="pf-id-facts">
                  ${page.availabilityStatus ? `<div><dt>Availability</dt><dd>${esc(page.availabilityStatus)}</dd></div>` : ""}
                  ${page.nextOpening ? `<div><dt>Next opening</dt><dd>${esc(page.nextOpening)}</dd></div>` : ""}
                  ${page.responseTime ? `<div><dt>Response time</dt><dd>${esc(page.responseTime)}</dd></div>` : ""}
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
              </div>` : (canEdit && canVideos ? `
              <div class="pf-hero-vid-empty">
                <div>
                  <b>Add a featured YouTube video</b>
                  <span>Show visitors a quick intro right inside your hero section.</span>
                </div>
                <button type="button" class="pf-owner-sec-btn" data-owner-add-vid>+ Add YouTube video</button>
              </div>` : (canEdit && !canVideos ? `
              <div class="pf-hero-vid-empty">
                <div>
                  <b>Featured YouTube intro video <span class="ep-lock-tag">Complete</span></b>
                  <span>Upgrade to Complete to showcase a hero video and video gallery.</span>
                </div>
                <button type="button" class="pf-owner-sec-btn" data-owner-add-vid>Unlock video →</button>
              </div>` : '<p class="ep-no-video">No videos</p>'))}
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
      ${(credentials.length || (canEdit && canCreds)) ? `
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

      ${guideSection(guides)}

      <!-- 4. Image-Backed Multi-Service Storefront -->
      <section id="services" class="pf-section">
        <div class="wrap">
          <div class="pf-sec-head">
            <div>
              <div class="kicker">Services &amp; packages</div>
              <h2>Ways we can <em>work together.</em></h2>
              <p class="pf-sec-sub">Compare what’s included, timing and prices.</p>
            </div>
            <div class="pf-sec-head-tools">
              ${svcCategories.length > 2 ? `
                <div class="pf-filter-bar" id="svcFilterBar" role="tablist" aria-label="Filter services">
                  ${svcCategories.map((cat, idx) => `<button type="button" role="tab" class="${idx === 0 ? 'on' : ''}" data-svc-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
                </div>` : ''}
              ${canEdit ? `<button type="button" class="pf-owner-sec-btn" data-owner-add-svc>+ Add program${hasFiniteSvcCap && activeServices.length >= svcCap ? ' <span class="ep-lock-tag">Complete</span>' : ''}</button>` : ''}
            </div>
          </div>
          <div class="pf-services-grid" id="pfServicesGrid"></div>
        </div>
      </section>

      <!-- 5. Watch & Learn — YouTube Video Gallery -->
      ${(activeVideos.length || (canEdit && canVideos)) ? `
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
      ${(portfolioItems.length || (canEdit && canWork)) ? `
      <section id="work" class="pf-section ${activeVideos.length || (canEdit && canVideos) ? '' : 'pf-section-alt'}">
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
      ${(processSteps.length || (canEdit && canProc)) ? `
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
      </section>` : ""}

      <!-- 8. Dark Editorial Client Results & Testimonials -->
      ${(resList.length || (canResults && page.results) || (canEdit && canResults)) ? `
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
                    <figcaption>${esc([r.client, r.timeframe].filter(Boolean).join(' · '))}</figcaption>
                  </figure>`).join('')}
              </div>`
            : (canResults && page.results ? `<p class="big-quote" style="text-align:left;margin:18px 0 0">${esc(page.results)}</p>` : `<p style="color:#C8BFB3;margin:8px 0 0">Client testimonials are hidden or empty. Click "Edit results" to manage them.</p>`)}
        </div>
      </section>` : ''}

      <!-- 9. FAQs & Trust Guarantees -->
      ${faqs.length || guarantees.length ? `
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
      ${guarantees.length ? `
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
            </aside>` : ""}
          </div>
        </div>
      </section>` : ""}

      <!-- 10. Quick Discovery Call & Enquiry -->
      <section id="book" class="pf-section pf-section-alt">
        <div class="wrap">
          <div class="pf-book-grid">
            <div>
              <div class="kicker">Discovery call</div>
              <h2>Prefer to talk <em>first?</em></h2>
              <p class="pf-sec-sub">${isBp ? "Try the form with sample details. Nothing is sent." : "Suggest a time and describe your goals. This sends a request, without reserving a time."}</p>
              <div class="pf-book-facts">

                ${canCalendar && page.calendar ? `<div><a class="pf-text-link" href="${esc(safeHttpUrl(page.calendar))}" target="_blank" rel="noopener">Book on external calendar →</a></div>` : ''}
              </div>
            </div>
            <form id="pfLeadForm" class="pf-lead-form" novalidate>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="pfLname">Full name <span aria-hidden="true">*</span></label>
                  <input id="pfLname" required placeholder="Your name">
                </div>
                <div class="pf-field">
                  <label for="pfLphone">Phone / WhatsApp <span aria-hidden="true">*</span></label>
                  <input id="pfLphone" required placeholder="${esc((page.phoneCode || '+1') + ' 98765 43210')}">
                </div>
              </div>
              <div class="pf-form-grid2">
                <div class="pf-field">
                  <label for="pfLemail">Email address <span aria-hidden="true">*</span></label>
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
                <label for="pfLslot">Preferred call time &amp; timezone</label>
                <input id="pfLslot" placeholder="e.g. Weekdays 6:00 PM (Your timezone auto-detected)">
              </div>
              <div class="pf-field">
                <label for="pfLmsg">Tell me about your goal</label>
                <textarea id="pfLmsg" rows="3" placeholder="What outcome are you aiming for and when would you like to start?"></textarea>
              </div>
              <p class="pf-book-note" style="font-size:12px;opacity:0.85;margin:4px 0 10px 0;line-height:1.4">⏱ Direct follow-up within 24 business hours. No-show or rescheduled calls can be reorganized anytime.</p>
              <label class="pf-consent" for="pfLconsent">
                <input id="pfLconsent" type="checkbox" required>
                <span>I agree to share these details so ${esc(firstName)} can reply to my enquiry. See the <a href="${esc(siteUrl('privacy/'))}">Privacy Policy</a>.</span>
              </label>
              <button type="submit" class="btn btn-clay pf-submit-btn">${isBp ? 'Preview enquiry submission' : 'Send enquiry'}</button>
              <div id="pfLeadStatus" class="pf-form-status" role="status" aria-live="polite"></div>
            </form>
          </div>
        </div>
      </section>

      <!-- 11. Sticky Mobile Action Bar (Single sleek bar <= 56px) -->
      ${!isEmbedded ? `
      <div class="pf-mob-cta-bar" id="pfMobBar" aria-label="Quick actions">
        <a href="#services" class="btn btn-clay pf-mob-btn-main">Explore services</a>
        <a href="#book" class="btn btn-ghost pf-mob-btn-sec">Request a call</a>
        ${isBp ? '<button type="button" class="pf-mob-chat-btn" aria-controls="chat" aria-expanded="false" id="pfMobChatBtn" aria-label="Open assistant chat">Chat</button>' : ''}
      </div>` : ''}
    `;

    root.querySelectorAll('[data-guide]').forEach(btn=>{
      btn.onclick=()=>openGuide(guides[Number(btn.dataset.guide)]);
    });
    if (opts.shared) {
      if (opts.portable) r$('.pf-meta-line').insertAdjacentHTML('afterbegin','<span>Shared copy · unverified</span>');
      const book = r$('#book .wrap');
      book.innerHTML = '<div class="kicker">Discovery call</div><h2>Get in touch</h2>';
      const contacts = document.createElement('div');
      contacts.className = 'ep-actions';
      for (const [label,url] of [['WhatsApp',waUrl(page.whatsapp)],['Calendar',safeHttpUrl(page.calendar)],
          ['Website',safeSocialUrl(page.website,'web')],['Instagram',safeSocialUrl(page.instagram,'ig')],
          ['LinkedIn',safeSocialUrl(page.linkedin,'li')],['YouTube',safeSocialUrl(page.youtube,'yt')]]) {
        if (!/^https?:\/\//i.test(url)) continue;
        const a = document.createElement('a');
        Object.assign(a,{href:url,textContent:label,target:'_blank',rel:'noopener noreferrer',className:'btn btn-ghost'});
        contacts.append(a);
      }
      book.append(contacts);
      if (!contacts.children.length && !page.publicEmail && !page.publicPhone) {
        root.classList.add('ep-no-contact');
        book.closest('section').hidden = true;
        root.querySelectorAll('a[href="#book"]').forEach(a=>a.remove());
      }
      root.querySelectorAll('a[href="#book"]').forEach(a=>a.textContent='Contact');
      if (!activeServices.length) {
        root.querySelectorAll('a[href="#services"]').forEach(a=>a.remove());
        r$('#services').hidden=true;
        r$('.pf-hero-actions a')?.classList.replace('btn-ghost','btn-clay');
      }
    }

    if (!isBp && (page.publicPhone || page.publicEmail || (!opts.shared && page.whatsapp))) {
      const contacts = r$('#book .ep-actions') || r$('#book .pf-book-facts');
      for (const [label,url] of [[page.publicPhone,'tel:'+String(page.publicPhone||'').replace(/[^+0-9]/g,'')],
        [page.publicEmail,'mailto:'+page.publicEmail],[!opts.shared && page.whatsapp && 'WhatsApp',waUrl(page.whatsapp)]]) {
        if (!label || !url) continue;
        const a=document.createElement('a');
        Object.assign(a,{href:url,textContent:label,className:'ep-direct'});
        contacts.append(a);
      }
    }

    if (!isBp && !canEdit) {
      const hero = r$('.pf-hero');
      hero.classList.add('ep-public');
      const details = [
        ['Who it’s for',page.botIdeal],['What’s included',page.botIncluded],
        ['Working hours',page.botHours]
      ].filter(([,value])=>value);
      if (details.length) {
        const info = document.createElement('section');
        info.className='ep-intro wrap';
        info.innerHTML=details.map(([label,value])=>`<article><h2>${esc(label)}</h2><p>${esc(value)}</p></article>`).join('');
        r$('.pf-jump-bar').after(info);
      }
      const beauty=/make[ -]?up|beauty/i.test(page.role || '');
      if (!activeServices.length && !guides.length && !canEdit) {
        root.querySelectorAll('a[href="#services"]').forEach(a=>a.remove());
        r$('#services').hidden=true;
      }
      const hasContent=!!(activeServices.length || featuredVideo || portfolioItems.length || resList.length ||
        credentials.length || processSteps.length || faqs.length || guarantees.length || details.length);
      addVisitorTools(root,page,{beauty,guides,hasOffers:activeServices.length,hasContent});
      const sparse = opts.shared && !guides.length && !hasContent;
      if (sparse || guides.length) {
        if (!opts.portable && !isEmbedded) {
          const clean = value=>String(value||'').replace(/[\r\n]/g,' ').replace(/[\\,;]/g,'\\$&');
          const fields = ['BEGIN:VCARD','VERSION:3.0','FN:'+clean(page.name),
            page.role && 'TITLE:'+clean(page.role),'URL:'+siteUrl('creator/'+page.username),'END:VCARD'];
          const save=document.createElement('a');
          save.className='btn btn-ghost';
          save.download=page.username+'.vcf';
          save.href='data:text/vcard;charset=utf-8,'+encodeURIComponent(fields.filter(Boolean).join('\r\n')+'\r\n');
          save.textContent='Save contact';
          if (sparse) r$('.pf-hero-actions').append(save);
          else {
            save.className='pf-text-link';
            r$('.pf-id-cta')?.append(save);
          }
        }
        if (sparse) hero.classList.add('ep-card-only');
      }
      if (!opts.portable && !isEmbedded) {
        const tag=document.createElement('span');
        tag.textContent='@'+page.username;
        tag.className='ep-handle';
        r$('.pf-hero-copy').prepend(tag);
      }
    }
    // Wire Sticky Mobile Chat button & hide near booking/footer
    const mobChatBtn = r$('#pfMobChatBtn');
    if (mobChatBtn) {
      mobChatBtn.onclick = () => {
        if (typeof window.toggleChat === 'function') window.toggleChat();
      };
    }
    const mobBar = r$('#pfMobBar');
    const bookEl = r$('#book');
    if (!isEmbedded && !opts.shared && mobBar && bookEl && 'IntersectionObserver' in window) {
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
      const shareHref = opts.portable ? siteUrl('creator/?u='+encodeURIComponent(page.username)+'&service='+encodeURIComponent(svc.id))+location.hash : isBp ? siteUrl('demo/') : siteUrl(`creator/${encodeURIComponent(page.username)}?service=${encodeURIComponent(svc.id)}`);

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
                <button type="button" class="btn btn-clay pf-submit-btn" id="sdBuyBtn">${esc(!isBp ? 'Enquire' : svc.buyLabel || (svc.priceType === 'free' ? 'Book free call' : svc.priceType === 'custom' ? 'Request quote' : 'Buy now'))}</button>
                <button type="button" class="btn btn-ghost" id="sdAskBtn">Ask assistant</button>
                ${!isBp && !isEmbedded ? `<button type="button" class="pf-text-link" id="sdCopyLink" style="background:none;border:0;padding:6px 0;justify-content:center;cursor:pointer">Copy service link</button>` : ''}
              </div>
            </aside>
          </div>`,
        onMount(wrap, close) {
          wrap.querySelector('#sdBuyBtn').onclick = () => {
            close();
            
            openCheckoutModal(svc);
          };
          wrap.querySelector('#sdAskBtn').onclick = () => {
            close();
            if(isEmbedded){
              showToast(window.__enpagePortfolioReply('Tell me about '+svc.title,page));
              return;
            }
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
      const isRealYt = ProfilePolicy.youtube(vid.youtubeUrl);
      if (!isRealYt) return;
      const linkedSvc = vid.linkedServiceId ? activeServices.find((s) => s.id === vid.linkedServiceId) : null;

      openModal({
        kicker: [vid.category || 'Video', vid.duration].filter(Boolean).join(' · '),
        title: vid.title,
        size: 'lg',
        bodyHtml: `
          <div class="pf-vid-player">
            <iframe src="${esc(S.youTubeEmbedUrl(vid.videoId))}" title="${esc(vid.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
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
        grid.innerHTML = `<div class="pf-empty-card"><p>No services listed yet.</p></div>`;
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
                  <button type="button" class="btn btn-clay pf-buy-btn" data-buy-id="${esc(s.id)}">${esc(!isBp ? 'Enquire' : s.buyLabel || (s.priceType === 'free' ? 'Book free call' : s.priceType === 'custom' ? 'Request quote' : 'Buy now'))}</button>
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
            
            openCheckoutModal(svc);
          }
        };
      });
      grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
        btn.onclick = () => {
          const svc = activeServices.find((x) => x.id === btn.dataset.detailId);
          if (svc) {
            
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
              message: 'Removes this service from your draft. Existing orders stay safe in Orders & buyers.',
              confirmLabel: 'Delete service',
              async onConfirm() {
                const fresh = (await S.getCreator(page.username)) || page;
                const list = (fresh.services || []).filter((x) => x.id !== btn.dataset.ownerSvcDel).map((x, i) => Object.assign({}, x, { sortOrder: i }));
                await S.saveCreator(page.username, { services: list, ...(btn.dataset.ownerSvcDel==='svc_primary' ? {primaryRemoved:true,program:''} : {}) });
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
            ${activeServices[0] ? `<button type="button" class="btn btn-clay" id="csBookBtn">Enquire about a similar project</button>` : `<a class="btn btn-clay" href="#book" id="csJumpBook">Discuss a similar project</a>`}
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
      if (opts.shared) {
        if (root.classList.contains('ep-no-contact')) return showToast('No contact details have been added.');
        r$('#book').scrollIntoView();
        return;
      }
      if (!isBp) {
        const select = r$('#pfLservice');
        if(select && svc) select.value = svc.title;
        if(presetNote) r$('#pfLmsg').value = presetNote;
        r$('#pfLname')?.focus();
        return;
      }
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

              <p class="pf-co-notice">Sample checkout. Use fictional details. No payment is taken.</p>

              <div id="coErr" class="pf-co-err" role="alert"></div>
              <button type="submit" class="btn btn-clay pf-submit-btn" id="coSubmitBtn">
                Preview receipt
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
          const pm = 'preview';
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



            const btn = wrap.querySelector('#coSubmitBtn');
            btn.disabled = true;
            btn.textContent = 'Confirming order...';

            const order = {
                  orderRef: `ENP-PREVIEW-${Math.floor(1000 + Math.random() * 9000)}`,
                  serviceTitle: svc.title,
                  buyerName,
                  buyerEmail,
                  buyerPhone,
                  amount: svc.priceType === 'fixed' ? svc.priceAmount : 0,
                  currency: svc.currency || 'USD',
                  paymentMethod: pm,
                  createdAt: new Date().toISOString(),
                };
            const waConfirm = '';
            const body = wrap.querySelector('.pf-modal-body');
            wrap.querySelector('.pf-modal-kicker').textContent = isBp ? 'Preview receipt' : 'Order confirmed';
            wrap.querySelector('.pf-modal-head h3').textContent = isBp ? 'Sample buyer receipt' : 'You’re all set!';
            body.innerHTML = `
              <div class="pf-receipt">
                <div class="pf-receipt-mark" aria-hidden="true">✓</div>
                <p class="pf-receipt-lead">This receipt is an example. No order or payment was submitted.</p>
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
      const nameEl = r$('#pfLname');
      const phoneEl = r$('#pfLphone');
      const emailEl = r$('#pfLemail');
      const consentEl = r$('#pfLconsent');
      const statusEl = r$('#pfLeadStatus');
      const slotEl = r$('#pfLslot');
      const lname = nameEl.value.trim();
      const lphone = phoneEl.value.trim();
      const lemail = emailEl.value.trim();
      const lsvc = r$('#pfLservice').value;
      const lslot = slotEl ? slotEl.value.trim() : '';
      const lmsg = r$('#pfLmsg').value.trim();
      const fullMsg = [lslot ? 'Preferred time: ' + lslot : '', lmsg].filter(Boolean).join('\n');

      if (lname.length < 2) {
        statusEl.textContent = 'Please enter your full name.';
        nameEl.focus();
        return;
      }
      if (lphone.length < 5) {
        statusEl.textContent = 'Please enter a valid phone or WhatsApp number.';
        phoneEl.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lemail)) {
        statusEl.textContent = 'Please enter a valid email address.';
        emailEl.focus();
        return;
      }
      if (consentEl && !consentEl.checked) {
        statusEl.textContent = 'Please confirm the privacy checkbox before sending.';
        consentEl.focus();
        return;
      }

      if (isBp || isEmbedded) {
        statusEl.textContent = 'Preview only — nothing was sent or stored.';
        e.target.reset();
        showToast('Preview enquiry shown');
        return;
      }

      try {
        if (page.firebaseBacked) {
          await S.createLead(page.username, { name: lname, phone: lphone, email: lemail, serviceInterest: lsvc, message: fullMsg });
        } else {
          await epRequest('public/'+page.username+'/lead','POST',{name:lname,phone:lphone,email:lemail,serviceInterest:lsvc,message:fullMsg});
        }
        const coachRawPhone = String(page.phoneNumber || page.phone || page.whatsapp || '').replace(/[^0-9]/g, '');
        const waAlertText = encodeURIComponent(`Hi ${page.name || 'Coach'}, new discovery call enquiry received via your Enpage portfolio:\n\n👤 Name: ${lname}\n📞 Phone/WA: ${lphone}\n✉ Email: ${lemail}\n🎯 Service: ${lsvc || 'General enquiry'}\n⏰ Time: ${lslot || 'Flexible'}\n📝 Note: ${lmsg || 'None'}`);
        const waAlertUrl = coachRawPhone ? `https://api.whatsapp.com/send?phone=${coachRawPhone}&text=${waAlertText}` : `https://api.whatsapp.com/send?text=${waAlertText}`;
        const mailtoUrl = `mailto:${encodeURIComponent(page.publicEmail || page.email || '')}?subject=${encodeURIComponent('New Lead: ' + lname + ' — Discovery Call')}&body=${waAlertText}`;

        statusEl.innerHTML = `
          <div style="padding:14px;background:var(--card,#fff);border:1.5px solid #16a34a;border-radius:12px;margin-top:14px;color:var(--text,#111);box-shadow:0 2px 8px rgba(0,0,0,0.06)">
            <div style="display:flex;align-items:center;gap:8px;font-weight:700;color:#16a34a;margin-bottom:6px">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              Enquiry recorded successfully!
            </div>
            <p style="font-size:13px;margin:0 0 10px 0;line-height:1.4">Your request has been logged. Want instant confirmation? Connect directly with ${esc(firstName)} on WhatsApp:</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <a href="${waAlertUrl}" target="_blank" rel="noopener noreferrer" class="btn" style="background:#25D366;color:#fff;border:none;font-size:13px;padding:8px 14px;text-decoration:none;display:inline-flex;align-items:center;gap:6px;border-radius:8px;font-weight:600">
                <span>💬</span> Send WhatsApp alert
              </a>
              ${(page.publicEmail || page.email) ? `<a href="${mailtoUrl}" class="btn btn-ghost" style="font-size:13px;padding:8px 14px;text-decoration:none;border-radius:8px">✉ Email copy</a>` : ''}
            </div>
          </div>
        `;
      } catch {
        statusEl.textContent = 'We could not send your request. Please try again.';
        return;
      }
      e.target.reset();
      showToast('Enquiry sent');
    });

    try {
      const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const slotInput = r$('#pfLslot');
      if (slotInput && detectedTz && !slotInput.value) {
        slotInput.placeholder = `e.g. Weekdays 6:00 PM (${detectedTz})`;
      }
    } catch {}

    if(isBp && launcher) r$('.pf-jump-in')?.prepend(launcher);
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
    const params = new URLSearchParams(location.search);
    const handle = location.pathname.match(/\/creator\/([a-z0-9-]+)(?:\/index\.html|\/)?$/)?.[1];
    const slug = handle || S.slugify(params.get('u') || '');
    const published = $('publishedProfile');
    const portable = !handle && location.hash.startsWith('#p1.');
    $('chatBtn').hidden = true;
    root.textContent = 'Loading portfolio…';
    let page;
    let fb;
    try {
      if (published && handle) {
        const rawPublished = JSON.parse(published.textContent);
        page = ProfilePolicy.project(rawPublished, rawPublished.plan || undefined);
        page.username = slug;
        page.sharedCopy = true;
      } else if (portable) {
        try {
          page = await PortfolioShare.read(location.hash);
          if (page.plan) page = ProfilePolicy.project(page, page.plan);
          page.username = slug;
          page.sharedCopy = true;
        } catch {
          root.textContent = 'Unable to open this copy. Use the full link including #p1. or request a new QR code.';
          return;
        }
      } else if (slug) {
        if (!handle && ProfilePolicy.validUsername(slug) && (await profileDirectory().catch(()=>[])).includes(slug)) {
          const target = new URL(siteUrl('creator/'+slug));
          params.delete('u');
          target.search = params.toString();
          target.hash = location.hash;
          location.replace(target);
          return;
        }
        fb = await S.getFirebase?.();
        if (fb && fb.available) {
          page = await fb.getPublicCreator(slug).catch(() => null);
        }
        if (!page) {
          page = await epRequest('public/'+slug);
        }
      }
    } catch(error) {
      if(error.status!==404){
        root.textContent = 'Unable to load this page. Please retry.';
        return;
      }
    }
    const setRobots = value => {
      let tag = document.querySelector('meta[name="robots"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = 'robots';
        document.head.appendChild(tag);
      }
      tag.content = value;
    };
    setRobots('noindex,nofollow');
    if(!page){
      root.innerHTML = '<section class="page-hero"><div class="wrap"><div class="kicker">Not available</div><h1>This page isn’t live yet</h1><p class="lead">The creator may still be finishing their draft, or the link may be out of date.</p><p style="margin-top:20px"><a class="btn btn-clay" href="'+esc(siteUrl(''))+'">Back to Enpage home</a></p></div></section>';
      return;
    }
    const curUid = fb?.currentUser?.()?.uid || '';
    const isOwner = Boolean(curUid && page.ownerUid && curUid === page.ownerUid);
    const hasPlaceholder = v => /^your (role|best headline|name)/i.test(String(v || '').trim());
    const hasContent = Boolean(
      (page.services || []).length > 0 ||
      (page.guides || []).length > 0 ||
      (page.portfolioItems || []).length > 0 ||
      (page.about && String(page.about).trim().length >= 24 && !hasPlaceholder(page.about))
    );
    const isUnpublished = !page.sharedCopy && page.published !== true;
    const isIncomplete = !page.sharedCopy && !hasContent && (hasPlaceholder(page.headline) || hasPlaceholder(page.role) || !page.headline);
    if ((isUnpublished || isIncomplete) && !isOwner) {
      root.innerHTML = '<section class="page-hero"><div class="wrap"><div class="kicker">Draft preview</div><h1>This creator page is still in progress</h1><p class="lead">Pages stay private until setup is completed and published. Please check back soon or ask the creator for an updated link.</p><p style="margin-top:20px"><a class="btn btn-clay" href="'+esc(siteUrl(''))+'">Back to Enpage home</a></p></div></section>';
      return;
    }
    if (page.plan) {
      const projected = ProfilePolicy.project(page, page.plan);
      page = Object.assign(projected, {
        username: page.username || slug,
        sharedCopy: page.sharedCopy,
        firebaseBacked: page.firebaseBacked,
        ownerUid: page.ownerUid,
        published: page.published,
        plan: projected.plan || page.plan,
      });
    }
    const draftPreview = Boolean(isUnpublished || isIncomplete);
    if (!draftPreview && !page.sharedCopy && page.published === true) {
      setRobots('index,follow');
    }
    document.title = page.name + ' · Enpage';
    window.__enpageChatGreeting = ()=>CreatorTools.greeting(page);
    window.__enpageChatReply = CreatorTools.assistant(page,svc=>S.formatServicePrice(svc));
    await renderPortfolioInto(root,page,{shared:!!page.sharedCopy,portable,draftPreview,plan:page.plan,deepServiceId:params.get('service')});
    if (draftPreview) {
      $('chatBtn').hidden = true;
      const leadForm = root.querySelector('#pfLeadForm');
      if (leadForm) {
        leadForm.querySelectorAll('input,select,textarea,button').forEach(el => { el.disabled = true; });
        const st = root.querySelector('#pfLeadStatus');
        if (st) st.textContent = 'Enquiry form and assistant turn on automatically after payment approval and publishing.';
      }
      return;
    }
    CreatorTools.setupVisitor(page,siteUrl);
    if (published) return;
    if (portable) {
      const original = location.hash;
      document.addEventListener('click',event=>{
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;
        event.preventDefault();
        document.getElementById(link.hash.slice(1))?.scrollIntoView();
      });
      window.addEventListener('hashchange',()=>{ if(location.hash!==original) location.reload(); });
      return;
    }
    if (page.firebaseBacked) {
      if (!isOwner) {
        S.recordPageView(slug, { source: S.detectSource(), device: S.detectDevice() }).catch(() => {});
      }
    } else {
      epRequest('public/'+slug+'/visit','POST',{source:S.detectSource(),device:S.detectDevice()}).catch(()=>{});
    }
  }

  function initBlueprintDemo() {
    const root = $('demoPortfolioRoot');
    const render = () => {
      closeModal();
      const bp = buildBlueprintDemoCreator();
      const {code,amount,dial} = window.demoCurrency;
      bp.currency = code;
      bp.phoneCode = dial;
      for(const service of bp.services){
        service.currency = code;
        service.priceAmount = amount(service.priceAmount);
      }
      window.__creator = bp;
      window.__enpageChatGreeting = ()=>'Ask about the sample services, prices or enquiry form.';
      window.__enpageChatReply = q=>window.__enpagePortfolioReply(q,bp);
      return renderPortfolioInto(root,bp,{isBlueprint:true});
    };
    window.addEventListener('enpage-currency',render);
    render();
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
        ctx?.persistDraft();
      });
    }

    // 2B. Step 2: Multi-Service builder
    const step2 = $('step2');
    let extraServices = [];
    const curPlanId = () => ProfilePolicy.normalizePlan(ctx?.getSelectedPlan?.() || window.enpagePlan || 'complete');
    if (step2 && !$('wizMultiSvcBlock')) {
      const errEl = $('errStep2');
      const block = document.createElement('div');
      block.id = 'wizMultiSvcBlock';
      block.className = 'wiz-divider-block';
      block.innerHTML = `
        <div class="wiz-block-head">
          <div>
            <label class="wiz-block-title">Additional programs &amp; packages (optional)</label>
            <span class="wiz-hint">Your main program above is #1. Launch includes up to 3 total program blocks; Complete &amp; Growth unlock unlimited packages.</span>
          </div>
        </div>
        <div id="wizSvcLockBanner" class="ep-lock-inline" hidden>
          <div>
            <strong>Launch 3-program limit reached</strong>
            <span>Launch includes up to 3 active program blocks (2 extra beyond your main program). Switch to Complete for unlimited packages.</span>
          </div>
          <button type="button" class="btn btn-clay" id="wizUnlockSvcBtn">Switch to Complete →</button>
        </div>
        <div id="wizExtraSvcList" class="wiz-repeat-list"></div>
        <button type="button" class="wiz-add-btn" id="wizAddSvcBtn">+ Add another program</button>`;
      if (errEl) step2.insertBefore(block, errEl);
      else step2.appendChild(block);

      block.querySelector('#wizUnlockSvcBtn').onclick = () => {
        openUpgradeModal('complete', 'Unlimited Programs & Packages', { currentPlan: curPlanId(), username: uSlug, email: ctx?.getEmail?.() });
      };

      const maxExtrasForPlan = (pid) => {
        const cap = ProfilePolicy.planLimits(pid).maxServices;
        if (!Number.isFinite(cap)) return Infinity;
        return Math.max(0, cap - ($('program')?.value.trim() ? 1 : 0));
      };

      const syncDraft = () => {
        const details = ctx.collectDetails();
        window.__enpagePendingDraftExtra = window.__enpagePendingDraftExtra || {};
        const prevPrimary = window.__enpagePrimarySvcCarry || {};
        const primary = Object.assign({}, prevPrimary, {
          id: prevPrimary.id || 'svc_primary',
          title: ($('program')?.value || '').trim() || 'Signature Program',
          category: prevPrimary.category || 'Main offer',
          shortDesc: ($('about')?.value || '').trim() || ($('headline')?.value || '').trim(),
          deliverables: S.ensureDeliverables($('botIncluded')?.value || ''),
          priceType: details.priceType,
          priceAmount: S.parseNumericAmount($('priceAmount')?.value || 0),
          currency: getCur(),
          duration: details.duration,
          spotsLabel: details.spots,
          featured: true,
          active: prevPrimary.active !== false,
          sortOrder: 0,
        });
        const maxExtras = maxExtrasForPlan(curPlanId());
        const cappedExtras = Number.isFinite(maxExtras) ? extraServices.slice(0, maxExtras) : extraServices;
        const cleanExtras = cappedExtras.map((s, idx) =>
          S.normalizeService(Object.assign({}, s, { currency: s.currency || getCur(), sortOrder: idx + 1 }), idx + 1, getCur())
        );
        window.__enpagePendingDraftExtra.primaryRemoved = false;
        window.__enpagePendingDraftExtra.services = $('program')?.value.trim() ? [primary, ...cleanExtras] : cleanExtras;
        ctx?.persistDraft();
      };

      const renderExtraList = () => {
        const box = $('wizExtraSvcList');
        if (!box) return;
        const cap = ProfilePolicy.planLimits(curPlanId()).maxServices;
        const maxExtras = maxExtrasForPlan(curPlanId());
        const atLimit = Number.isFinite(cap) && extraServices.length >= maxExtras;
        if ($('wizSvcLockBanner')) $('wizSvcLockBanner').hidden = !atLimit;
        box.innerHTML = extraServices.map((s, i) => `
          <div class="wiz-repeat-item">
            <div class="wiz-repeat-grid">
              <input type="text" data-xs-k="title" data-xs-i="${i}" placeholder="Program name (e.g. 1:1 Strategy Audit)" value="${esc(s.title)}">
              <input type="text" data-xs-k="priceAmount" data-xs-i="${i}" inputmode="decimal" placeholder="Price (${esc(getCur())}, 0 = free)" value="${esc(s.priceType === 'free' ? '0' : s.priceAmount || '')}">
            </div>
            <div class="wiz-repeat-grid" style="margin-top:8px">
              <input type="text" data-xs-k="duration" data-xs-i="${i}" placeholder="Duration (e.g. 60 min, 4 weeks)" value="${esc(s.duration || '')}">
              <input type="text" data-xs-k="shortDesc" data-xs-i="${i}" placeholder="Short 1-line summary" value="${esc(s.shortDesc || '')}">
            </div>
            <button type="button" class="wiz-remove-btn" data-xs-rm="${i}" aria-label="Remove program">Remove</button>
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
        const cap = ProfilePolicy.planLimits(curPlanId()).maxServices;
        const maxExtras = maxExtrasForPlan(curPlanId());
        if (Number.isFinite(cap) && extraServices.length >= maxExtras) {
          openUpgradeModal('complete', 'Unlimited Programs & Packages', { currentPlan: curPlanId(), username: uSlug, email: ctx?.getEmail?.() });
          return;
        }
        extraServices.push(S.normalizeService({ title: '', priceAmount: 0, priceType: 'fixed', currency: getCur() }, extraServices.length + 1, getCur()));
        syncDraft();
        renderExtraList();
      };


      ['program', 'about', 'headline', 'priceAmount', 'currency', 'durationSelect', 'durationCustom', 'spotsSelect', 'spotsCustom', 'botIncluded'].forEach((id) => {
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
            window.__enpagePrimarySvcCarry = rec.services.find(s=>s.id==='svc_primary');
            extraServices = rec.services.filter(s=>s.id!=='svc_primary');
            renderExtraList();
          }
          if (Array.isArray(rec.videos)) {
            window.__enpagePendingDraftExtra.videos = ProfilePolicy.allows(curPlanId(), 'videos') ? rec.videos : [];
          }
        });
      }
    }

    // 2C. Step 3: Featured YouTube video URL quick field
    const step3 = $('step3');
    let cachedWizardVideos = Array.isArray(window.__enpagePendingDraftExtra.videos) ? window.__enpagePendingDraftExtra.videos.slice() : [];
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
        <div id="wizVidLockBanner" class="ep-lock-inline" hidden>
          <div>
            <strong>Featured YouTube video requires Complete</strong>
            <span>Launch pages do not include embedded YouTube hero or gallery videos. Switch to Complete to unlock video showcases.</span>
          </div>
          <button type="button" class="btn btn-clay" id="wizUnlockVidBtn">Switch to Complete →</button>
        </div>
        <div id="wizFeatVidFields" class="wiz-grid2">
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

      vBlock.querySelector('#wizUnlockVidBtn').onclick = () => {
        openUpgradeModal('complete', 'YouTube Hero Video & Gallery', { currentPlan: curPlanId(), username: uSlug, email: ctx?.getEmail?.() });
      };

      const syncFeatVid = () => {
        const allowVid = ProfilePolicy.allows(curPlanId(), 'videos');
        const url = $('wizFeatVidUrl').value.trim();
        const vidId = ProfilePolicy.youtube(url);
        const prev = $('wizFeatVidPrev');
        if (allowVid && vidId) {
          prev.hidden = false;
          prev.innerHTML = `<img src="${esc(S.youTubeThumb(vidId))}" alt="YouTube thumbnail" referrerpolicy="no-referrer"><span>YouTube ID parsed: <b>${esc(vidId)}</b> — ready for hero showcase</span>`;
          const cur = cachedWizardVideos.slice();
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
          cachedWizardVideos = cur;
          window.__enpagePendingDraftExtra.videos = cur;
        } else {
          prev.hidden = true;
          prev.innerHTML = '';
          if (!url) {
            cachedWizardVideos = cachedWizardVideos.filter((v) => !v.featured);
          }
          window.__enpagePendingDraftExtra.videos = allowVid ? cachedWizardVideos : [];
        }
        ctx?.persistDraft();
      };

      $('wizFeatVidUrl').addEventListener('input', syncFeatVid);
      $('wizFeatVidTitle').addEventListener('input', syncFeatVid);

      if (uSlug) {
        S.getCreator(uSlug).then((rec) => {
          if (rec && Array.isArray(rec.videos) && rec.videos.length) {
            cachedWizardVideos = rec.videos.slice();
            const fv = rec.videos.find((v) => v.featured && ProfilePolicy.youtube(v.youtubeUrl));
            if (fv) {
              const isStarter = fv.videoId && String(fv.videoId).startsWith('starter_');
              if (!isStarter) {
                $('wizFeatVidUrl').value = fv.youtubeUrl || S.youTubeWatchUrl(fv.videoId);
                $('wizFeatVidTitle').value = fv.title || '';
              }
            }
          }
        });
      }
    }

    const syncWizardPlanLocks = (planArg) => {
      const pId = ProfilePolicy.normalizePlan(planArg || curPlanId());
      const cap = ProfilePolicy.planLimits(pId).maxServices;
      const maxExtras = Number.isFinite(cap) ? Math.max(0, cap - ($('program')?.value.trim() ? 1 : 0)) : Infinity;
      const allowVid = ProfilePolicy.allows(pId, 'videos');
      if ($('wizSvcLockBanner')) $('wizSvcLockBanner').hidden = !(Number.isFinite(cap) && extraServices.length >= maxExtras);
      if ($('wizExtraSvcList')) $('wizExtraSvcList').hidden = false;
      if ($('wizAddSvcBtn')) $('wizAddSvcBtn').hidden = false;
      if ($('wizVidLockBanner')) $('wizVidLockBanner').hidden = allowVid;
      if ($('wizFeatVidFields')) $('wizFeatVidFields').hidden = !allowVid;
      if ($('wizFeatVidPrev') && !allowVid) $('wizFeatVidPrev').hidden = true;
      window.__enpagePendingDraftExtra.videos = allowVid ? cachedWizardVideos : [];
    };
    syncWizardPlanLocks();
    window.addEventListener('enpage-plan-changed', (e) => {
      syncWizardPlanLocks(e.detail);
    });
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
  if (['preview', 'overview', 'orders', 'leads', 'services', 'analytics', 'growth'].includes(hashTab)) {
    dashState.tab = hashTab;
  }

  async function renderLiveWorkspace() {
    const ws = $('liveWorkspace');
    if (!ws || !window.enpagePaid) return;
    const ctx = window.__enpageDashboardCtx;
    const username = ctx ? ctx.getUsername() : '';
    if (!username) return;

    const creator = await S.getCreator(username);
    if (!creator || creator.email !== ctx.getEmail()) {
      ws.textContent='Choose a different page address in Setup.';
      return;
    }
    const account = ctx.getUser();
    const isFirebase = Boolean(window.enpageFirebaseMode && !account.serverId);
    let remote;
    if (account.serverId) {
      try { remote = await epRequest('owner'); } catch {}
      if(!remote?.paid || remote.id!==account.serverId || creator.serverId!==remote.id){
        ws.innerHTML='<p role="alert">Session unavailable. <a href="'+esc(siteUrl('signin/'))+'">Sign in again</a>.</p>';
        return;
      }
    }
    const fbPub = isFirebase ? await window.EnpageFirebase?.getPublicCreator?.(username).catch(() => null) : null;
    const hasBackend = Boolean(remote || isFirebase);
    const activePlan = ProfilePolicy.normalizePlan(
      remote?.plan || (isFirebase ? window.enpagePlan : '') || account.selectedPlan || creator.plan || 'complete'
    );
    window.enpagePlan = activePlan;
    const limits = ProfilePolicy.planLimits(activePlan);
    const scopedCreator = Object.assign({}, creator, { plan: activePlan });
    const snapshot = ProfilePolicy.project(creator, activePlan);
    const orders = await S.listOrders(username);
    const leads = remote?.leads || await S.listLeads(username);
    const analytics = remote?.analytics || (isFirebase ? await S.getAnalytics(username) : {});
    const listed = !hasBackend && (await profileDirectory().catch(()=>[])).includes(username);
    const shareUrl = (remote?.profile || (isFirebase && fbPub?.published) || listed)
      ? siteUrl('creator/'+encodeURIComponent(remote?.slug || username))
      : '';
    const todayStr = new Date().toISOString().slice(0,10);
    const viewsTotal = analytics.totalViews || 0;
    const viewsToday = Number((analytics.dailyViews && analytics.dailyViews[todayStr]) || 0);
    const uniqueViews = analytics.uniqueSessionViews || 0;
    const validOrders = orders.filter((o) => o.fulfillmentStatus !== 'refunded');
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    const convRate = viewsTotal > 0 ? ((validOrders.length / viewsTotal) * 100).toFixed(1) : '0.0';
    const curCode = creator.currency || 'USD';
    const activeSvcsCount = snapshot.services.length;
    const activeVidsCount = snapshot.videos.length;
    const isPublishedLive = Boolean(shareUrl);
    const draftActiveSvcsCount = (creator.services || []).filter((s) => s && !s.isSample && s.active !== false).length;
    const maxSvcs = limits.maxServices;
    const hasFiniteSvcCap = Number.isFinite(maxSvcs);
    const excludedItems = [];
    if (hasFiniteSvcCap && draftActiveSvcsCount > maxSvcs) excludedItems.push(`${draftActiveSvcsCount - maxSvcs} extra program(s) beyond ${limits.name} cap (${maxSvcs})`);
    if (!limits.videos && (creator.videos || []).some((v) => v && !v.isSample && ProfilePolicy.youtube(v.youtubeUrl))) excludedItems.push('YouTube videos');
    if (!limits.portfolioItems && (creator.portfolioItems || []).length) excludedItems.push('case studies');
    if (!limits.credentials && (creator.credentials || []).length) excludedItems.push('credentials strip');
    if (!limits.processSteps && (creator.processSteps || []).length) excludedItems.push('process roadmap');
    if (!limits.resultsList && !creator.noResults && (creator.resultsList || []).some((r) => r && r.outcome)) excludedItems.push('client results');
    if (!limits.guides && (creator.guides || []).length) excludedItems.push('learning guides');
    const canAddAnotherSvc = !hasFiniteSvcCap || draftActiveSvcsCount < maxSvcs;
    if(remote?.slug || isFirebase) {
      $('username').readOnly = true;
      $('username').title='This address stays fixed after publication.';
    }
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
      <section class="ep-profile">
        <div class="ep-photo">${snapshot.avatarUrl ? '<img alt="" src="'+esc(snapshot.avatarUrl)+'">' : esc((snapshot.name||username).split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())}</div>
        <div>
          <div class="kicker">@${esc(remote?.slug || username)} · ${listed?'Published · local edits pending':shareUrl?'Published · editing draft':hasBackend?'Unpublished draft':'On this device'} <span class="ep-plan-pill ${activePlan === 'starter' ? 'is-starter' : activePlan === 'growth' ? 'is-growth' : ''}">${esc(limits.name)}</span></div>
          <h2>${esc(snapshot.name || username)}</h2>
          <p>${esc(snapshot.role || snapshot.headline || 'Add your role and a short introduction')}</p>
        </div>
        <div class="ep-actions">
          <button class="btn btn-ghost" id="dbPvEditProfile">Edit profile &amp; contact</button>
          <button class="btn btn-ghost" id="editAnswers">Assistant &amp; FAQs</button>
          ${activePlan !== 'growth' ? `<button type="button" class="btn btn-ghost" id="epUpgradePlanBtn">Upgrade plan →</button>` : ''}
          <button class="btn btn-clay" id="epShare"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2h5v5H2zM11 2h5v5h-5zM2 11h5v5H2zM10 11h3v3h3M11 16h-1M16 10v2"/></svg> ${hasBackend&&!shareUrl?'Publish &amp; share':'Share &amp; QR'}</button>
        </div>
      </section>
      <!-- Segmented Workspace Tabs (My profile loads first after login) -->
      <nav class="db-tabs" role="tablist" aria-label="Workspace views">
        <button type="button" role="tab" data-db-tab="preview" class="${dashState.tab === 'preview' ? 'on' : ''}">My profile</button>
        <button type="button" role="tab" data-db-tab="overview" class="${dashState.tab === 'overview' ? 'on' : ''}">Overview &amp; links</button>
        <button type="button" role="tab" data-db-tab="orders" class="${dashState.tab === 'orders' ? 'on' : ''}">Orders &amp; buyers <span class="tabular">${orders.length}</span></button>
        <button type="button" role="tab" data-db-tab="leads" class="${dashState.tab === 'leads' ? 'on' : ''}">Leads <span class="tabular">${leads.length}</span></button>
        <button type="button" role="tab" data-db-tab="services" class="${dashState.tab === 'services' ? 'on' : ''}">Services, videos &amp; portfolio</button>
        <button type="button" role="tab" data-db-tab="analytics" class="${dashState.tab === 'analytics' ? 'on' : ''}">Analytics &amp; data${limits.analyticsFull ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
        <button type="button" role="tab" data-db-tab="growth" class="${dashState.tab === 'growth' ? 'on' : ''}">Custom domain &amp; care${limits.customDomain ? '' : ' <span class="ep-lock-tag">Growth</span>'}</button>
      </nav>

      ${showWorkspaceSummary ? `
      <!-- Workspace Top Banner (Shown on Dashboard management tabs) -->
      <div class="db-hero">
        <div class="db-hero-copy">
          <div class="db-live-meta">
          <span>${isPublishedLive ? 'Published · edits remain in draft' : 'Unpublished draft'}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(limits.name)} (${limits.editCap} edits/mo)</span>
            <span aria-hidden="true">·</span>
            <span>${esc(creator.name)}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(activeSvcsCount)}${hasFiniteSvcCap ? '/' + maxSvcs : ''} program${activeSvcsCount === 1 ? '' : 's'}</span>
            ${limits.videos ? `<span aria-hidden="true">·</span><span>${activeVidsCount ? activeVidsCount + ' videos' : 'No videos'}</span>` : ''}
          </div>
          <h2 class="serif">${esc(creator.headline || creator.name)}</h2>
          <p>${hasBackend ? 'Approve your changes in Overview after checking the visitor preview.' : 'Check My profile, then export changes for site owner approval in Share &amp; QR.'}</p>
        </div>
        <div class="db-hero-actions">
          ${shareUrl ? `<a class="btn btn-clay" href="${esc(shareUrl)}" target="_blank" rel="noopener">View live portfolio →</a>` : ""}
          <button type="button" class="btn btn-ghost" id="dbQuickAddSvc">+ Add service${canAddAnotherSvc ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
          <button type="button" class="btn btn-ghost" id="dbQuickAddVid">+ Add YouTube video${limits.videos ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
        </div>
      </div>

      <!-- Persistent 5-Metric KPI Strip -->
      <div class="db-kpi-row">
        <div class="db-kpi">
          <span>Live page views</span>
          <b class="serif tabular">${viewsTotal.toLocaleString('en-US')}</b>
          <small>${viewsToday} today (UTC) · ${uniqueViews} unique sessions</small>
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
            <h3>${shareUrl ? 'Published page' : 'Draft portfolio'} (${esc(limits.name)})</h3>
            <p class="db-muted">${isFirebase ? 'Saved in Enpage Cloud (Firebase). Review your details before publishing.' : 'Drafts stay in this browser. Review your details before sharing.'}</p>
            ${excludedItems.length ? `
              <div class="ep-lock-inline" style="margin:0 0 12px">
                <div>
                  <strong>Included on Complete &amp; Growth only: ${esc(excludedItems.join(', '))}</strong>
                  <span>Your ${esc(limits.name)} plan publishes ${hasFiniteSvcCap ? 'up to ' + maxSvcs + ' programs' : 'unlimited programs'}, guided chat, booking requests &amp; leads (${limits.editCap} edits/mo). Upgrade to publish these drafted sections.</span>
                </div>
                <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Complete features">Upgrade plan →</button>
              </div>` : ''}
            ${hasBackend ? `
              <p>Address: ${esc(remote?.slug || username)}</p>
              <label><input id="approveContent" type="checkbox"> I reviewed the visitor preview and confirm these details, prices, claims and results are mine to publish.</label>
              <button class="btn btn-clay" type="button" id="approvePage">${shareUrl?'Update public page':'Publish page'}</button>
              ${shareUrl ? '<button type="button" class="db-row-act" id="withdrawPage">Unpublish</button>' : ''}
            ` : '<p>Use Share &amp; QR to export your public details. The site owner must publish updates on GitHub Pages.</p>'}
            <p id="publicationStatus" role="status"></p>
            ${shareUrl ? `
            <div class="share-box">
              <input id="dbShareInput" readonly value="${esc(shareUrl)}" aria-label="Portfolio share link">
              <button type="button" id="dbCopyShareBtn">Copy</button>
            </div>
            <div class="db-tracked-row" ${hasBackend?'':'hidden'}>
              <button type="button" class="db-mini-btn" data-copy-src="ig">Copy Instagram link</button>
              <button type="button" class="db-mini-btn" data-copy-src="wa">Copy WhatsApp link</button>
              <button type="button" class="db-mini-btn" data-copy-src="yt">Copy YouTube link</button>
              <button type="button" class="db-mini-btn" id="dbDownloadQr">Download QR Code</button>
            </div>
            ` : ""}
          </div>

          <div class="panel db-card">
            <div class="db-card-head">
              <div>
                <h3>Live page views (last 7 days)</h3>
                <p class="db-muted">Deduped automatically so refreshes don’t inflate counts.</p>
              </div>
              <button type="button" class="db-link-act" data-jump-tab="analytics">Full analytics →</button>
            </div>
            ${limits.analyticsFull ? buildDailyChartSVG(analytics.dailyViews, 7) : `
              <div class="ep-lock-card">
                <span class="kicker">Complete feature</span>
                <h4>7-day &amp; 14-day view trends</h4>
                <p>Your Launch plan tracks total live views in the overview card. Upgrade to Complete for daily visitor charts, traffic sources, device stats and CSV/JSON exports.</p>
                <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Analytics & Visitor Trends">Upgrade to Complete →</button>
              </div>`}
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
              </div>` : `<div class="db-empty"><p>No orders yet. The demo checkout does not create orders.</p><button type="button" class="btn btn-ghost" id="dbViewDraft">Preview your portfolio</button></div>`}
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
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportOrdersCsv">Export CSV${limits.exportData ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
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
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportLeadsCsv">Export CSV${limits.exportData ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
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
              <p>${leads.length ? 'No leads match your filter.' : 'No enquiries yet. Requests from your published page will appear here.'}</p>
            </div>`}
        </div>
      </div>

      <!-- TAB 4: SERVICES, VIDEOS & PORTFOLIO MANAGER -->
      <div class="db-panel-view" ${dashState.tab !== 'services' ? 'hidden' : ''}>
        <p class="db-muted">Manage your draft here. Inactive programs and videos stay private.${hasFiniteSvcCap ? ` ${limits.name} includes up to ${maxSvcs} active programs and ${limits.editCap} edit requests/month.` : ` ${limits.name} includes ${limits.editCap} edit requests/month.`}</p>
        <!-- 4A. Services Manager with Images, Edit & Safe Delete -->
        <div class="panel db-card">
          <div class="db-toolbar">
            <div>
              <h3>Programs &amp; packages (${(creator.services || []).length}${hasFiniteSvcCap ? ` · up to ${maxSvcs} on ${limits.name}` : ''})</h3>
              <p class="db-muted">${hasFiniteSvcCap ? `Your ${limits.name} plan includes up to ${maxSvcs} active program blocks. Upgrade to Complete for unlimited packages.` : 'Upload cover photos or paste image URLs, add unlimited packages, edit pricing or deliverables, or delete any service safely.'}</p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="btn btn-clay db-btn-sm" id="dbAddServiceBtn">+ Add program${canAddAnotherSvc ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
            </div>
          </div>
          ${hasFiniteSvcCap && draftActiveSvcsCount > maxSvcs ? `
            <div class="ep-lock-inline" style="margin:0 0 14px">
              <div>
                <strong>Only your top ${maxSvcs} active programs publish on ${esc(limits.name)}</strong>
                <span>You have ${draftActiveSvcsCount} active programs drafted. Remove extras or upgrade to Complete to publish all packages.</span>
              </div>
              <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Unlimited Programs & Packages">Upgrade plan →</button>
            </div>` : ''}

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
                    <span class="db-mgr-meta">${esc(s.category || 'Core')} · ${esc(S.formatServicePrice(s))}${s.duration ? ' · ' + esc(s.duration) : ''}${s.featured ? ' · Featured' : ''}${s.active === false ? ' · Hidden' : ''}${hasFiniteSvcCap && idx >= maxSvcs && s.active !== false ? ` · Excluded beyond ${limits.name} limit (${maxSvcs})` : ''}</span>
                  </div>
                  ${s.shortDesc ? `<p>${esc(s.shortDesc)}</p>` : ''}
                </div>
                <div class="db-mgr-actions">
                  <button type="button" class="db-row-act" data-svc-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button>
                  <button type="button" class="db-row-act" data-svc-dn="${idx}" ${idx === creator.services.length - 1 ? 'disabled' : ''} title="Move down">↓</button>
                  <button type="button" class="db-row-act" data-svc-link="${esc(s.id)}">Share link</button>
                  <button type="button" class="db-row-act" data-svc-toggle="${esc(s.id)}">${s.active === false ? 'Show' : 'Hide'}</button>
                  <button type="button" class="db-row-act" data-svc-dup="${esc(s.id)}">Duplicate${canAddAnotherSvc ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
                  <button type="button" class="db-row-act" data-svc-edit="${esc(s.id)}">Edit</button>
                  <button type="button" class="db-row-act is-danger" data-svc-del="${esc(s.id)}">Delete</button>
                </div>
              </div>`).join('') : `<div class="db-empty"><p>No programs yet. Click <b>+ Add program</b> above to create your first offer.</p></div>`}
          </div>
        </div>

        <!-- 4B. YouTube Videos Manager -->
        <div class="panel db-card" style="margin-top:18px">
          ${limits.videos ? `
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
          ` : `
          <div class="ep-lock-card">
            <span class="kicker">Complete feature</span>
            <h3>YouTube hero video &amp; Watch &amp; Learn gallery</h3>
            <p>Launch pages support a direct YouTube channel link inside your profile card, while embedded hero videos and Watch &amp; Learn galleries are included in Complete and Growth.</p>
            <ul>
              <li>Feature a walkthrough video inside your hero section</li>
              <li>Show unlimited YouTube videos with auto-extracted thumbnails &amp; lightbox player</li>
            </ul>
            <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="YouTube Hero Video & Gallery">Upgrade to Complete →</button>
          </div>`}
        </div>

        <!-- 4C. Portfolio Case Studies Manager -->
        <div class="panel db-card" style="margin-top:18px">
          ${limits.portfolioItems ? `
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
          ` : `
          <div class="ep-lock-card">
            <span class="kicker">Complete feature</span>
            <h3>Portfolio &amp; case studies bento grid</h3>
            <p>Showcase detailed project visuals, client challenges, metrics, and outcomes on Complete or Growth.</p>
            <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Portfolio & Case Studies">Upgrade to Complete →</button>
          </div>`}
        </div>

        <!-- 4D. Profile Photo, Availability, Credentials & Process Roadmap -->
        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Profile photo &amp; availability${limits.credentials ? ', credentials &amp; process' : ''}</h3>
              <p class="db-muted">Update your portrait photo and hero quick-facts${limits.credentials ? ', plus credentials strip and process roadmap steps' : ''}.</p>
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
              ${limits.credentials ? `
              <div class="pf-field">
                <label for="dmClients">Clients helped / proof number</label>
                <input id="dmClients" value="${esc(creator.clientsHelped || '')}" placeholder="e.g. 120+ clients">
              </div>` : ''}
            </div>
            ${limits.credentials ? `
            <div class="pf-field">
              <label for="dmCreds">Credentials, awards &amp; featured-in (one per line: Label | Optional detail)</label>
              <textarea id="dmCreds" rows="3" placeholder="Certified Coach | Accredited&#10;Featured in Press | 2025&#10;5+ Years Experience | 140+ projects">${esc((creator.credentials || []).map((c) => (c.detail ? `${c.label} | ${c.detail}` : c.label)).join('\n'))}</textarea>
            </div>
            <div class="pf-field">
              <label for="dmProcess">Process roadmap steps (one step per line: Step title | Short explanation)</label>
              <textarea id="dmProcess" rows="4">${esc((creator.processSteps || []).map((st) => `${st.title} | ${st.detail}`).join('\n'))}</textarea>
            </div>` : `
            <div class="ep-lock-inline" style="margin:6px 0 12px">
              <div>
                <strong>Credentials, process roadmap &amp; client proof stats require Complete</strong>
                <span>Launch includes portrait photo, availability, next opening and response time. Upgrade to showcase badges, proof counts and workflow steps.</span>
              </div>
              <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Credentials, Process Roadmap & Proof Stats">Upgrade plan →</button>
            </div>`}
            <button type="submit" class="btn btn-clay db-btn-sm">Save portfolio details</button>
          </form>
        </div>
      </div>

      <!-- TAB 1: MY LIVE PROFILE (Default View with Direct Inline Controls + Visitor Preview Toggle) -->
      <div class="db-panel-view" ${dashState.tab !== 'preview' ? 'hidden' : ''}>
        <div class="panel db-card db-pv-panel">
          <div class="db-toolbar">
            <div>
              <h3>Portfolio preview</h3>
              <p class="db-muted">${dashState.visitorPreview ? 'Preview of your current draft. Forms do not submit here.' : hasBackend ? 'Edit here and approve updates in Overview.' : 'Check your visitor preview before sharing a copy.'}</p>
            </div>
            <div class="db-toolbar-actions">

              <button type="button" class="db-row-act" id="dbPvAddSvc">+ Add program${canAddAnotherSvc ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
              <button type="button" class="db-row-act" id="dbGuides">${snapshot.guides.length ? "Edit guides" : "+ Add guide"}${limits.guides ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
              <button type="button" class="db-row-act" id="dbPvAddVid">+ Add video${limits.videos ? '' : ' <span class="ep-lock-tag">Complete</span>'}</button>
              <button type="button" class="db-row-act ${dashState.visitorPreview ? 'on' : ''}" id="dbPvVisitorToggle">${dashState.visitorPreview ? 'Back to edit mode' : 'Visitor preview'}</button>
              <div class="db-pv-mode" role="group" aria-label="Preview viewport width">
                <button type="button" class="${dashState.previewMode !== 'mobile' ? 'on' : ''}" data-pv-mode="desktop">Desktop</button>
                <button type="button" class="${dashState.previewMode === 'mobile' ? 'on' : ''}" data-pv-mode="mobile">Mobile</button>
              </div>
          ${shareUrl ? `<a class="btn btn-clay db-btn-sm" href="${esc(shareUrl)}" target="_blank" rel="noopener">Open full page ↗</a>` : ""}
            </div>
          </div>
          <div class="db-pv-browser">
            <div class="db-pv-bar">
              <span class="db-pv-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="db-pv-addr">${esc(shareUrl || 'Draft · unpublished')}</span>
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
        ${!limits.analyticsFull ? `
        <div class="panel db-card">
          <div class="ep-lock-card">
            <span class="kicker">Complete feature</span>
            <h3>Full visitor analytics, conversion breakdown &amp; JSON backups</h3>
            <p>Your Launch plan includes total live view counts in the overview KPI strip. Upgrade to Complete (or Growth) to unlock 14-day view charts, referral sources, mobile vs desktop split, per-service conversion metrics, CSV exports, and JSON backups.</p>
            <ul>
              <li>14-day daily unique &amp; repeat visitor graphs</li>
              <li>Referral tracking (Instagram, WhatsApp, YouTube, Search)</li>
              <li>CSV export for Orders &amp; Leads + full JSON archive backup</li>
            </ul>
            <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="complete" data-upgrade-feat="Full Analytics & Backups">Upgrade to Complete →</button>
          </div>
        </div>
        ` : `${hasBackend ? `
        <div class="db-ov-grid">
          <div class="panel db-card">
            <h3>14-day live page views</h3>
            <p>One unique session per browser session cookie. Repeat views count toward total views. Signed-in owner visits and previews are excluded.</p>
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
              </div>` : `<p class="db-muted">No traffic data recorded yet. Visits from other browsers appear here after publication.</p>`}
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

        ` : '<div class="panel db-card"><h3>Analytics unavailable</h3><p class="db-muted">Shared copies do not track visits. Analytics requires a published page on a connected server.</p></div>'}

        <div class="panel db-card" style="margin-top:18px">
          <div class="db-toolbar">
            <div>
              <h3>Database &amp; backup</h3>
              <p class="db-muted">Exports cover this browser’s draft and local history. Export server enquiries separately from Leads.</p>
            </div>
            <div class="db-toolbar-actions">
              <button type="button" class="btn btn-ghost db-btn-sm" id="dbExportJsonBtn">Export JSON backup</button>
              <label class="btn btn-ghost db-btn-sm db-file-btn">Import JSON<input type="file" id="dbImportJsonInput" accept="application/json" hidden></label>
            </div>
          </div>

        </div>`}
      </div>

      <!-- TAB 7: GROWTH (2ND PAGE, A/B TEST, CUSTOM DOMAIN & 10 EDITS/MO) -->
      <div class="db-panel-view" ${dashState.tab !== 'growth' ? 'hidden' : ''}>
        ${!limits.customDomain ? `
        <div class="panel db-card">
          <div class="ep-lock-card">
            <span class="kicker">Growth exclusive</span>
            <h3>2nd webinar page, WhatsApp broadcast setup, A/B headline test &amp; 10 edits/mo</h3>
            <p>Growth includes every feature in Complete plus a dedicated second page (webinar or workshop), WhatsApp broadcast guidance, A/B headline testing, monthly funnel report + 30-min call, custom domain setup, and priority same-day support.</p>
            <ul>
              <li>2nd dedicated webinar / workshop page + A/B headline test</li>
              <li>WhatsApp broadcast setup guidance + monthly 30-min funnel call</li>
              <li>10 edit requests / month + priority same-day desk via <b>enpage@brandique.in</b></li>
            </ul>
            <button type="button" class="btn btn-clay db-btn-sm" data-upgrade-plan="growth" data-upgrade-feat="Growth (2nd Page, A/B Test & 10 Edits/mo)">Upgrade to Growth →</button>
          </div>
        </div>
        ` : `
        <div class="db-growth-grid">
          <div class="panel db-card">
            <h3>Custom domain setup</h3>
            <p class="db-muted">Point a domain or subdomain you own to Enpage. Our team verifies your SSL certificate within 24 hours.</p>
            <form id="dbGrowthDomainForm" class="pf-co-form" style="margin-top:12px">
              <div class="pf-field">
                <label for="dgDomain">Your custom domain or subdomain</label>
                <input id="dgDomain" value="${esc(creator.customDomain || '')}" placeholder="e.g. studio.yourdomain.com">
              </div>
              <div class="pf-receipt-actions">
                <button type="submit" class="btn btn-clay db-btn-sm">Save domain</button>
                <a class="btn btn-ghost db-btn-sm" href="mailto:enpage@brandique.in?subject=${encodeURIComponent('Growth Custom Domain Setup (@' + username + ')')}&body=${encodeURIComponent('Hi Enpage Growth desk,\n\nPlease verify and connect my custom domain:\nDomain: ' + (creator.customDomain || '[enter domain]') + '\nUsername: @' + username + '\nAccount email: ' + ctx.getEmail())}">Request DNS verification ↗</a>
              </div>
            </form>
            <div class="db-dns-box">
              <b>Recommended DNS record at your registrar (GoDaddy, Cloudflare, Namecheap):</b><br>
              Type: <code>CNAME</code> · Name: <code>studio</code> (or <code>www</code>) · Target: <code>cname.enpage.brandique.in</code> · TTL: Auto
            </div>
          </div>

          <div class="panel db-card">
            <h3>Growth Priority Desk (10 edits/mo · same-day support)</h3>
            <p class="db-muted">Submit your 2nd webinar/workshop page brief, A/B headline variants, WhatsApp broadcast note, or up to 10 monthly edit requests.</p>
            <form id="dbGrowthCareForm" class="pf-co-form" style="margin-top:12px">
              <div class="pf-field">
                <label for="dgNote">Update instructions / A/B headline &amp; 2nd page notes</label>
                <textarea id="dgNote" rows="5" placeholder="Describe your 2nd webinar/workshop page, A/B headline test ideas, or monthly edit requests (10/mo included)...">${esc(creator.growthConciergeNote || '')}</textarea>
              </div>
              <div class="pf-receipt-actions">
                <button type="submit" class="btn btn-clay db-btn-sm">Save growth brief</button>
                <a class="btn btn-ghost db-btn-sm" id="dgSendCareBtn" href="mailto:enpage@brandique.in?subject=${encodeURIComponent('Growth Same-Day Request (@' + username + ')')}&body=${encodeURIComponent('Hi Enpage Growth desk,\n\nPlease apply the following update to my page (@' + username + '):\n\n' + (creator.growthConciergeNote || ''))}">Send to priority desk ↗</a>
              </div>
            </form>
          </div>
        </div>`}
      </div>
    `;

    $('epUpgradePlanBtn')?.addEventListener('click', () => {
      const nextTier = activePlan === 'starter' ? 'complete' : 'growth';
      const feat = activePlan === 'starter' ? 'Complete features (copy, calendar & proof)' : 'Growth (2nd page, A/B test & 10 edits/mo)';
      openUpgradeModal(nextTier, feat, { currentPlan: activePlan, username, email: ctx.getEmail() });
    });
    ws.querySelectorAll('[data-upgrade-plan]').forEach((btn) => {
      btn.onclick = () => {
        openUpgradeModal(btn.dataset.upgradePlan, btn.dataset.upgradeFeat, {
          currentPlan: activePlan,
          username,
          email: ctx.getEmail(),
        });
      };
    });

    $('dbQuickAddSvc')?.addEventListener('click', () => openServiceEditorModal(username, scopedCreator, null, renderLiveWorkspace));
    $('dbQuickAddVid')?.addEventListener('click', () => openVideoEditorModal(username, scopedCreator, null, renderLiveWorkspace));

    ws.querySelectorAll('[data-db-tab]').forEach(tab=>{
      tab.setAttribute('aria-selected',String(tab.dataset.dbTab===dashState.tab));
    });
    const setTab = (t) => {
      dashState.tab = t;
      try { history.replaceState(null, '', '#' + t); } catch {}
      renderLiveWorkspace().then(()=>ws.querySelector('[aria-selected="true"]')?.focus({preventScroll:true}));
    };
    ws.querySelectorAll('[data-db-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.dbTab)));
    ws.querySelectorAll('[data-jump-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.jumpTab)));

    const publish = async (withdraw) => {
      const status = $('publicationStatus');
      if (!withdraw && !$('approveContent').checked) {
        status.textContent = 'Review the visitor preview and confirm your content first.';
        return;
      }
      status.textContent = 'Saving…';
      try {
        if (isFirebase) {
          const fb = window.EnpageFirebase || (await S.getFirebase?.());
          if (!fb || !fb.available) throw new Error('Firebase unavailable');
          if (withdraw) await fb.unpublishCreator(username);
          else await fb.publishCreator(username, creator);
        } else {
          const owner = await epRequest('owner');
          if (owner.id !== account.serverId) throw new Error();
          await epRequest('owner/'+(remote.slug || username),withdraw?'DELETE':'PUT',{approved:true,profile:snapshot});
        }
        await renderLiveWorkspace();
        showToast(withdraw?'Unpublished':'Public page saved');
      } catch(error){
        status.textContent=error.status===409?'Address already taken. Choose another in Setup.':'Unable to save. Check your session and try again.';
      }
    };
    $('approvePage')?.addEventListener('click',()=>publish(false));
    $('withdrawPage')?.addEventListener('click',()=>publish(true));
    $('dbViewDraft')?.addEventListener('click',()=>ws.querySelector('[data-db-tab="preview"]').click());
    $('editAnswers').onclick=()=>assistantEditor(username,creator,renderLiveWorkspace);
    $('epShare').onclick = () => {
      if (hasBackend && !shareUrl) return ws.querySelector('[data-db-tab="overview"]').click();
      PortfolioShare.show(snapshot,shareUrl || siteUrl('creator/?u='+encodeURIComponent(username)),!!shareUrl,hasBackend ? '' : username);
    };
    if(!shareUrl) $('dbPvCopyBtn')?.remove();
    const publishedSvcs = remote?.profile?.services || fbPub?.services || [];
    ws.querySelectorAll('[data-svc-link]').forEach(el=>{
      if(!publishedSvcs.some(s=>s.id===el.dataset.svcLink)) el.remove();
    });

    if (listed) ws.querySelector('.db-tracked-row')?.remove();
    // Embedded Live Page Preview mount + toolbar
    $('dbPvEditProfile')?.addEventListener('click', () => openProfileEditorModal(username, scopedCreator, renderLiveWorkspace));
    $('dbPvAddSvc')?.addEventListener('click', () => openServiceEditorModal(username, scopedCreator, null, renderLiveWorkspace));
    $('dbGuides')?.addEventListener('click',()=>editGuides(username,scopedCreator,renderLiveWorkspace));
    $('dbPvAddVid')?.addEventListener('click', () => openVideoEditorModal(username, scopedCreator, null, renderLiveWorkspace));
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
        renderPortfolioInto(mountEl, dashState.visitorPreview ? snapshot : scopedCreator, {
          isBlueprint: false,
          embeddedPreview: true,
          ownerControls: !dashState.visitorPreview,
          plan: activePlan,
          onRefresh: renderLiveWorkspace,
        });
      }
    }

    // Overview share buttons
    $('dbCopyShareBtn')?.addEventListener('click', () => copyText(shareUrl, 'Portfolio link copied'));
    $('dbDownloadQr')?.addEventListener('click', () => {
      const targetUrl = shareUrl || siteUrl('creator/?u=' + encodeURIComponent(username));
      try {
        if (typeof PortfolioShare !== 'undefined' && PortfolioShare.qrImage) {
          const imgUrl = PortfolioShare.qrImage(targetUrl);
          const a = document.createElement('a');
          a.href = imgUrl;
          a.download = `enpage-qr-${username || 'portfolio'}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          showToast('QR code downloaded');
        } else {
          $('epShare')?.click();
        }
      } catch {
        $('epShare')?.click();
      }
    });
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
      if (!limits.exportData) {
        openUpgradeModal('complete', 'CSV & JSON Data Exports', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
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
        if(remote) await epRequest('owner/lead/'+encodeURIComponent(sel.dataset.leadSt),'POST',{status:sel.value});
        else await S.updateLeadStatus(username, sel.dataset.leadSt, sel.value);
        showToast('Lead status updated');
        renderLiveWorkspace();
      };
    });
    ws.querySelectorAll('[data-copy-txt]').forEach((b) => {
      b.onclick = () => copyText(b.dataset.copyTxt, 'Email copied');
    });
    $('dbExportLeadsCsv')?.addEventListener('click', () => {
      if (!limits.exportData) {
        openUpgradeModal('complete', 'CSV & JSON Data Exports', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
      S.exportCsv(
        `enpage-leads-${username}.csv`,
        ['Name', 'Email', 'Phone', 'Service Interest', 'Message', 'Source', 'Status', 'Date'],
        filteredLeads.map((l) => [l.name, l.email, l.phone, l.serviceInterest, l.message, l.source, l.status, l.at || formatDateTime(l.createdAt)])
      );
      showToast('Leads CSV exported');
    });

    // Services Manager actions
    $('dbAddServiceBtn')?.addEventListener('click', () => openServiceEditorModal(username, scopedCreator, null, renderLiveWorkspace));

    ws.querySelectorAll('[data-svc-edit]').forEach((b) => {
      b.onclick = () => {
        const svc = (creator.services || []).find((x) => x.id === b.dataset.svcEdit);
        if (svc) openServiceEditorModal(username, creator, svc, renderLiveWorkspace);
      };
    });
    ws.querySelectorAll('[data-svc-link]').forEach((b) => {
      b.onclick = () => {
        const sep = shareUrl.includes('?') ? '&' : '?';
        copyText(`${shareUrl}${sep}service=${encodeURIComponent(b.dataset.svcLink)}`, 'Service link copied');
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
        if (hasFiniteSvcCap && draftActiveSvcsCount >= maxSvcs) {
          openUpgradeModal('complete', 'Unlimited Programs & Packages', { currentPlan: activePlan, username, email: ctx.getEmail() });
          return;
        }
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
          message: 'This removes the service from your draft. Any past buyer orders stay safely preserved in your Orders & buyers tab.',
          confirmLabel: 'Delete service',
          async onConfirm() {
            const list = (creator.services || []).filter((s) => s.id !== b.dataset.svcDel).map((s, i) => Object.assign({}, s, { sortOrder: i }));
            await S.saveCreator(username, { services: list, ...(b.dataset.svcDel==='svc_primary' ? {primaryRemoved:true,program:''} : {}) });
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
    $('dbAddVideoBtn')?.addEventListener('click', () => openVideoEditorModal(username, scopedCreator, null, renderLiveWorkspace));
    $('dbQuickVidForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!limits.videos) {
        openUpgradeModal('complete', 'YouTube Hero Video & Gallery', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
      const url = $('dbQuickVidUrl').value.trim();
      const vidId = ProfilePolicy.youtube(url);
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
        if (v) openVideoEditorModal(username, scopedCreator, v, renderLiveWorkspace);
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
    $('dbAddWorkBtn')?.addEventListener('click', () => openWorkEditorModal(username, scopedCreator, null, renderLiveWorkspace));
    ws.querySelectorAll('[data-work-edit]').forEach((b) => {
      b.onclick = () => {
        const item = (creator.portfolioItems || []).find((x) => x.id === b.dataset.workEdit);
        if (item) openWorkEditorModal(username, scopedCreator, item, renderLiveWorkspace);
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
      const patch = {
        avatarUrl: $('dmAvatar')?.value.trim() || '',
        availabilityStatus: $('dmAvail').value.trim(),
        nextOpening: $('dmNext').value.trim(),
        responseTime: $('dmResp').value.trim(),
      };
      if (limits.credentials && $('dmCreds') && $('dmProcess')) {
        patch.clientsHelped = $('dmClients')?.value.trim() || '';
        patch.credentials = ($('dmCreds').value || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [label, detail] = line.split('|').map((s) => s.trim());
            return { id: S.uid('cred'), label, detail: detail || '' };
          });
        patch.processSteps = ($('dmProcess').value || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, i) => {
            const [title, detail] = line.split('|').map((s) => s.trim());
            return { id: S.uid('proc'), step: String(i + 1).padStart(2, '0'), title, detail: detail || '' };
          });
      }
      await S.saveCreator(username, patch);
      showToast('Portfolio details saved');
      renderLiveWorkspace();
    });

    // Growth Care custom domain & concierge brief forms
    $('dbGrowthDomainForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!limits.customDomain) {
        openUpgradeModal('growth', 'Custom Domain Setup', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
      const dom = ($('dgDomain')?.value || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (dom && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dom)) {
        showToast('Enter a valid domain like studio.yourdomain.com');
        $('dgDomain')?.focus();
        return;
      }
      await S.saveCreator(username, { customDomain: dom });
      showToast(dom ? 'Custom domain saved' : 'Custom domain cleared');
      renderLiveWorkspace();
    });

    $('dbGrowthCareForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!limits.growthConcierge) {
        openUpgradeModal('growth', 'Priority Concierge Desk', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
      const note = ($('dgNote')?.value || '').trim();
      await S.saveCreator(username, { growthConciergeNote: note });
      showToast('Concierge brief saved');
      renderLiveWorkspace();
    });

    // JSON Backup Export & Import
    $('dbExportJsonBtn')?.addEventListener('click', async () => {
      if (!limits.exportData) {
        openUpgradeModal('complete', 'Full Analytics & Backups', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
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
      if (!limits.exportData) {
        openUpgradeModal('complete', 'Full Analytics & Backups', { currentPlan: activePlan, username, email: ctx.getEmail() });
        return;
      }
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const bundle = JSON.parse(text);
        if(bundle.creator?.username!==username || bundle.creator.email!==ctx.getEmail()) throw new Error('Wrong account');
        if (account.serverId) bundle.creator.serverId = account.serverId;
        await S.importCreatorBundle(bundle);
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
    $('dashboardHelp').onclick=dashboardGuide;
    if(!window.enpagePaid) mountWizardHelpers();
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

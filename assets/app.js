// Enpage demo chatbot + lead capture
const msgs = document.getElementById('msgs');
let greeted = false;

function toggleChat() {
  const c = document.getElementById('chat');
  c.classList.toggle('open');
  if (c.classList.contains('open') && !greeted) {
    greeted = true;
    addMsg("Hi! I'm Sarah's assistant. Ask me about the price, the program, or how to join.", 'bot');
  }
}

function addMsg(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who;
  d.textContent = text;
  msgs.appendChild(d);
  msgs.scrollTop = msgs.scrollHeight;
}

function botReply(q) {
  q = q.toLowerCase();
  if (q.includes('price') || q.includes('cost') || q.includes('much') || q.includes('pay'))
    return "The 12-Week Reset is $499, or 2 payments of $260. Want me to save your spot? Just fill the short form on this page.";
  if (q.includes('long') || q.includes('duration') || q.includes('week'))
    return "The program runs for 12 weeks, with weekly check-ins and daily message support from Sarah.";
  if (q.includes('join') || q.includes('book') || q.includes('start') || q.includes('spot') || q.includes('sign'))
    return "Easy — fill the form on this page with your name and number, and Sarah will message you with the next steps. Only 5 spots are left in this batch.";
  if (q.includes('food') || q.includes('diet') || q.includes('eat') || q.includes('meal'))
    return "No starving and no crash diet. Sarah builds a simple food plan around meals you already like.";
  if (q.includes('result') || q.includes('lose') || q.includes('kg') || q.includes('weight'))
    return "Most clients lose 6 to 10 kg in the 12 weeks when they follow the plan. Emily lost 9 kg in 10 weeks.";
  if (q.includes('workout') || q.includes('gym') || q.includes('exercise') || q.includes('train'))
    return "Workouts are 30–45 minutes, at home or in the gym — your choice. Sarah adjusts them to your level.";
  if (q.includes('hi') || q.includes('hello') || q.includes('hey'))
    return "Hello! Ask me about the price, the program length, or how to join.";
  return "Good question — Sarah can answer that personally. Leave your name and number in the form on this page and she will message you. Or ask me about price, duration, or joining.";
}

function ask(q) {
  addMsg(q, 'me');
  setTimeout(() => addMsg(botReply(q), 'bot'), 450);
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
    document.getElementById('leads').innerHTML =
      "<b style='color:var(--clay)'>Done, " + lead.name + ".</b> Your details are saved. Sarah will message you soon.<br><br>" +
      "<b>Coach leads list (demo):</b><br>" +
      all.map((l, i) => (i + 1) + ". " + l.name + " · " + l.phone + " · " + l.email + " · " + l.goal).join("<br>");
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

// Fast navigation: prefetch pages + active link + mobile bottom nav
(function () {
  const pages = ['index.html','how-it-works.html','features.html','pricing.html','faq.html','demo.html','signin.html'];
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    if (a.getAttribute('href') === here) a.classList.add('active');
  });
  const prefetch = href => {
    if (document.querySelector(`link[rel="prefetch"][href="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
  };
  // prefetch everything when browser is idle -> clicks feel instant
  const idle = window.requestIdleCallback || (f => setTimeout(f, 400));
  idle(() => pages.forEach(p => { if (p !== here) prefetch(p); }));
  document.querySelectorAll('a[href$=".html"]').forEach(a => {
    const go = () => prefetch(a.getAttribute('href'));
    a.addEventListener('pointerenter', go, { once: true });
    a.addEventListener('touchstart', go, { once: true, passive: true });
  });
  // mobile bottom navigation (app-like)
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.innerHTML = [
    ['index.html','⌂','Home'],['features.html','✦','Features'],
    ['pricing.html','◈','Pricing'],['demo.html','▶','Demo'],['signin.html','◉','Sign in']
  ].map(([h,i,t]) => `<a href="${h}" class="${h === here ? 'active' : ''}"><b>${i}</b>${t}</a>`).join('');
  document.body.appendChild(nav);
})();

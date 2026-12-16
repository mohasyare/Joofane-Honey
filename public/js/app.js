import { api, onData } from './data.js';
import { APP } from './config.js';
import { COUNTRIES, regionsOf, countryName, flag, money, dialCode } from './geo.js';
import { uploaderHTML, bindUploader, effPrice, wasPrice, onSale, stars } from './ui.js';
import { mountScene } from './scene.js';
import { LANGS, setupI18n } from './i18n.js';
import { parseMapLink, isMapLink, setCategories } from './ui.js';
import { $, $$, esc, ic, CATEGORIES, cat, grad, VEHICLES, PAY, STATUS, statusTag, payTag, productCard, shopCard, shopAvatar, imgOf, placeholder, safeUrl, fmtNum, fmtDate, ago, toast, modal, confirmBox, formData, mapEmbed, mapLink, waLink } from './ui.js';
import { S, cart, recent, saved, setCountry, theme, allListings, isAdmin, prefs, ACCENTS, mergeAccountLists } from './state.js';
import { viewSell, viewDashboard } from './seller.js';
import { viewAdmin } from './admin.js';
import { viewCalendar, viewClock, startReminderWatch, tickClocks } from './tools.js';
import { initAI } from './ai.js';
import { qrSvg } from './qr.js';

const view = () => $('#view');
const go = (h) => { location.hash = h; };
export const routeTo = go;

// ---------------- shell ----------------
function shell() {
  document.body.insertAdjacentHTML('afterbegin', `<div class="bgfx" aria-hidden="true"><i></i><i></i><i></i></div>
  ${api.mode === 'demo' ? `<div class="demo-bar">Demo mode: data is saved only in this browser. Connect Firebase in <b>js/config.js</b> to go live.</div>` : ''}
  <div class="top"><div class="wrap"><span class="ann" id="ann">${esc(APP.tagline)}</span>
    <span class="live hide-m" style="background:none;padding:0;color:#bbf7d0"><span id="hvis">…</span></span>
    <a class="pill" href="#/clock" title="World clock">${ic('clock', 'sm')}<span id="hclock">--:--</span></a>
    <button class="pill" data-act="lang" style="border:0;color:inherit;cursor:pointer">${ic('globe', 'sm')}${esc((prefs.get().lang || 'en').toUpperCase())}${S.country ? ' · ' + flag(S.country) : ''}</button><span class="pill">$ USD</span></div></div>
  <div class="mhead"><button class="mh-b" id="mmenu" aria-label="Menu">${ic('menu')}</button>
    <a class="mh-loc" href="#/account"><small>Deliver to</small><b><span id="mloc">Home</span>${ic('down', 'sm')}</b></a>
    <a class="mh-logo" href="#/" id="mlogo" aria-label="Home"></a><span class="grow"></span>
    <a class="mh-b" href="#/orders" aria-label="My orders">${ic('bell')}<span class="badge" id="mbell" hidden>0</span></a>
    <a class="mh-b" href="#/cart" aria-label="Cart">${ic('cart')}<span class="badge" id="mcart" hidden>0</span></a></div>
  <header class="main"><div class="wrap">
    <a class="logo" href="#/" id="hlogo"></a>
    <form class="search" id="hsearch" role="search"><span class="muted">${ic('search', 'sm')}</span><input name="q" placeholder="Search Sidr honey, honeycomb, gift boxes…" aria-label="Search" autocomplete="off"></form>
    <a class="hbtn" href="#/browse" style="display:none" id="msearch" aria-label="Search">${ic('search')}</a>
    <select class="hbtn hide-m" id="hcountry" aria-label="Country" style="max-width:170px"><option value="">${'🌍'} All countries</option>${COUNTRIES.map(c => `<option value="${c.code}">${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select>
    <a class="hbtn round hide-m" href="#/calendar" title="Calendar & reminders">${ic('calendar')}</a>
    <button class="hbtn round hide-m" id="htheme" title="Light / dark">${ic('moon')}</button>
    <a class="hbtn round hide-m" href="#/settings" title="Settings">${ic('settings')}</a>
    <a class="hbtn round hide-m" href="#/saved" title="Saved items">${ic('heart')}<span class="badge" id="hsaved" hidden>0</span></a>
    <a class="hbtn round" href="#/cart" aria-label="Cart">${ic('cart')}<b class="hide-m" id="hcartt" style="font-size:14px">$0.00</b><span class="badge" id="hcart" hidden>0</span></a>
    <a class="hbtn round" href="#/account" id="hacct" aria-label="Account"><span id="hav">${ic('user')}</span><span class="hide-m" id="hname">Sign in</span></a>
  </div>
  <nav class="catbar"><div class="wrap">${CATEGORIES.map(c => `<a href="#/browse?cat=${c.id}" data-cat="${c.id}">${ic(c.icon, 'sm')}${esc(c.name)}</a>`).join('')}<a href="#/wholesale">${ic('truck', 'sm')}Wholesale & weekly delivery</a><a href="#/shipping">${ic('globe', 'sm')}Worldwide shipping</a></div></nav></header>
  <main><div class="wrap" id="view"></div></main>
  <footer><div class="wrap"><div class="cols">
    <div><div class="logo" style="color:#fff" id="flogo"></div>
      <p style="color:#94a3b8;max-width:400px">Pure Somali Sidr and Qasil honey — delivered in Mogadishu within hours and shipped to families and businesses worldwide.</p>
      <span class="live"><i></i><span id="fvis">Visitors</span></span>
      <p class="small" style="color:#fbbf24;margin-top:14px">● 100% pure · lab-tested honey</p></div>
    <div><h4>Store location</h4>
      <div class="finfo">${ic('pin', 'sm')}<span>${esc(APP.address)}<br><a target="_blank" rel="noopener" href="${mapLink(0, 0, APP.mapQuery)}" style="color:#60a5fa;display:inline;margin:0">Khariidadda / Map</a></span></div>
      ${APP.phone ? `<div class="finfo">${ic('call', 'sm')}<span>${esc(APP.phone)}</span></div>` : ''}${APP.email ? `<div class="finfo">${ic('send', 'sm')}<span>${esc(APP.email)}</span></div>` : ''}
      <div class="finfo">${ic('clock', 'sm')}<span>${esc(APP.hours)}</span></div></div>
    <div><h4>Accepted payment methods</h4><p class="small" style="color:#94a3b8;margin:0">Mobile money, cards and cash:</p>
      <div class="paychips"><span>EVC Plus</span><span>ZAAD</span><span>Sahal</span><span>WAAFI</span><span>Visa / Mastercard</span><span>Flutterwave</span><span>Paystack</span><span>Cash on delivery</span></div></div>
    <div><h4>Shop</h4><a href="#/browse?cat=honey">Honey</a><a href="#/browse?cat=comb">Honeycomb</a><a href="#/browse?cat=gifts">Gift boxes</a><a href="#/wholesale">Wholesale & weekly delivery</a><a href="#/shipping">Worldwide shipping</a><a href="#/orders">Track my order</a><a href="#/calendar">Calendar & reminders</a><a href="#/clock">World clock</a><a href="#" data-ai>AI assistant</a><a href="#/page/about">About us</a><a href="#/page/faq">Help & FAQ</a><a href="#/page/terms">Terms</a><a href="#/page/privacy">Privacy</a>
      ${APP.supportWhatsApp ? `<a class="btn wa sm" style="display:inline-flex;color:#fff;margin-top:10px" target="_blank" rel="noopener" href="${waLink(APP.supportWhatsApp, 'Hello Hooyo Honey')}">${ic('whatsapp', 'sm')}Chat on WhatsApp</a>` : ''}</div>
  </div><p class="small" style="color:#64748b;margin-top:26px;border-top:1px solid #1e293b;padding-top:18px">© ${new Date().getFullYear()} JOOFANE HONEY. All rights reserved. · 100% pure honey · Secure payments · Worldwide shipping.</p></div></footer>
  ${APP.supportWhatsApp ? `<a class="wa-fab" target="_blank" rel="noopener" href="${waLink(APP.supportWhatsApp, 'Hello Hooyo Honey')}" aria-label="WhatsApp">${ic('whatsapp')}</a>` : ''}
  <nav class="bnav">
    <a href="#/" data-nav="home">${ic('home')}Home</a><a href="#/browse" data-nav="browse">${ic('grid')}Explore</a>
    <a href="#/cart" data-nav="cart" class="mid"><span class="mb">${ic('bag')}<span class="badge" id="bcart" hidden>0</span></span>Cart</a>
    <a href="#/wholesale" data-nav="wholesale">${ic('truck')}Wholesale</a>
    <a href="#/account" data-nav="account">${ic('user')}Me</a></nav>
  <div id="toasts"></div>`);
  $('#mmenu').onclick = openDrawer;
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 40), { passive: true });
  $('#hsearch').onsubmit = (e) => { e.preventDefault(); go('#/browse?q=' + encodeURIComponent(e.target.q.value.trim())); };
  $('#hcountry').value = S.country; $('#hcountry').onchange = (e) => { setCountry(e.target.value); render(); };
  $('#htheme').onclick = () => { prefs.set({ theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' }); $('#htheme').innerHTML = ic(theme.get() === 'dark' ? 'sun' : 'moon'); };
  $('#htheme').innerHTML = ic(theme.get() === 'dark' ? 'sun' : 'moon');
  if (matchMedia('(max-width:720px)').matches) $('#msearch').style.display = 'inline-flex';
  document.addEventListener('cart', paintCart); document.addEventListener('saved', paintCart); paintCart();
}
function paintCart() {
  const n = cart.count(); for (const id of ['#hcart', '#bcart', '#mcart']) { const b = $(id); if (b) { b.textContent = n; b.hidden = !n; } }
  const t = $('#hcartt'); if (t) { const g = cart.byShop(); t.textContent = g.length === 1 || !g.length ? money(cart.items().reduce((s, i) => s + i.price * i.qty, 0), g[0]?.currency || 'USD') : n + ' items'; }
  const sv = $('#hsaved'); if (sv) { const k = saved.ids().length; sv.textContent = k; sv.hidden = !k; }
}
function paintUser() {
  $('#hname').textContent = S.user ? S.user.name.split(' ')[0] : 'Sign in';
  $('#hav').innerHTML = S.user && safeUrl(S.user.photo) ? `<img class="avatar" src="${esc(safeUrl(S.user.photo))}" alt="">` : ic('user');
  const ml = $('#mloc'); if (ml) ml.textContent = S.user?.city || (S.user?.country ? countryName(S.user.country) : '') || (S.country ? countryName(S.country) : 'Home');
  api.myOrders().then(os => { const n = os.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, b = $('#mbell'); if (b) { b.textContent = n; b.hidden = !n; } }).catch(() => {});
}
function openDrawer() {
  document.querySelector('.drawer')?.remove();
  const p = prefs.get(), cur = document.documentElement.classList.contains('night') ? 'night' : p.theme;
  const L = (h, i, t) => `<a href="${h}">${ic(i)}<span>${esc(t)}</span>${ic('right', 'sm')}</a>`;
  const d = document.createElement('div'); d.className = 'drawer';
  d.innerHTML = `<div class="dw-bg"></div><aside class="dw"><div class="row between"><div class="logo">${$('#mlogo').innerHTML}<b>${esc((S.settings || {}).brandName || APP.name)}</b></div><button class="mh-b" data-x aria-label="Close">${ic('x')}</button></div>
    <div class="dw-clock"><span>${ic('clock', 'sm')}<b data-clk="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}"></b></span><span class="small" data-date="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}"></span></div>
    <div class="themesw" role="group" aria-label="Screen mode">${[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark'], ['night', 'sparkle', 'Night']].map(([v, i, t]) => `<button data-dth="${v}" class="${cur === v ? 'on' : ''}">${ic(i, 'sm')}${t}</button>`).join('')}</div>
    <nav>${CATEGORIES.map(c => L('#/browse?cat=' + c.id, c.icon, c.name)).join('')}
    ${L('#/orders', 'receipt', 'My orders & tracking')}${L('#/saved', 'heart', 'Saved items')}${L('#/recent', 'history', 'Recently viewed')}${L('#/shipping', 'globe', 'Worldwide shipping')}
    ${L('#/feedback', 'send', 'Send feedback')}${L('#/calendar', 'calendar', 'Calendar & reminders')}${L('#/clock', 'clock', 'World clock')}${L('#/settings', 'settings', 'Settings')}${L('#/page/about', 'leaf', 'About us')}${L('#/page/faq', 'bot', 'Help & FAQ')}
    ${isAdmin() ? L('#/admin', 'shield', 'Admin manager') : ''}</nav>
    <button class="btn ghost" data-lang style="width:100%">${ic('globe', 'sm')}Language & country</button></aside>`;
  document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('open')); try { tickClocks(); } catch (e) {}
  const close = () => { d.classList.remove('open'); setTimeout(() => d.remove(), 300); };
  d.querySelector('.dw-bg').onclick = close; d.querySelector('[data-x]').onclick = close; $$('nav a', d).forEach(a => a.addEventListener('click', close));
  d.querySelector('[data-lang]').onclick = () => { close(); langModal(); };
  $$('[data-dth]', d).forEach(b => b.onclick = () => { prefs.set({ theme: b.dataset.dth }); $$('[data-dth]', d).forEach(x => x.classList.toggle('on', x === b)); });
}
export function paintBrand() {
  const st = S.settings || {}, name = st.brandName || APP.name, sub = st.brandSub || APP.sub, logo = safeUrl(st.logo);
  const mk = logo ? `<span class="mk"><img src="${esc(logo)}" alt=""></span>` : `<span class="mk">${ic('drop')}</span>`;
  $('#hlogo').innerHTML = `${mk}<span>${esc(name)}<span class="sub">${esc(sub)}</span><small>${esc(st.brandTagline || 'Pure honey · shipped worldwide')}</small></span>`;
  const ml = $('#mlogo'); if (ml) ml.innerHTML = brandMark();
  $('#flogo').innerHTML = `${mk}${esc(name)} <span class="sub" style="color:#fbbf24">${esc(sub)}</span>`;
  document.title = name.charAt(0) + name.slice(1).toLowerCase() + ' ' + sub.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase());
  if (logo) { let l = document.querySelector('link[rel=icon]'); if (l) l.href = logo; }
  prefs.apply();
}
async function paintVisitors() {
  try { const v = await api.hit(); const t = `${fmtNum(v.total)} visits · ${fmtNum(v.today)} today`; $('#hvis').textContent = t; $('#fvis').textContent = t; S.visits = v; } catch (e) {}
}

// ---------------- router ----------------
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
let renderId = 0, freshT;
// soft = quiet refresh (new data arrived): no grey boxes, keep the scroll position
// One queue for "run after the page is on screen" callbacks (all modules use it)
let AQ = [], rendering = 0;
window.__after = (fn) => { if (rendering) AQ.push(fn); else setTimeout(fn, 0); };
const runAfter = () => { const q = AQ; AQ = []; setTimeout(() => q.forEach(f => { try { f(); } catch (e) { console.error(e); } }), 0); };
let lastPath = '', lastHtml = '';
// soft = quiet refresh (new data arrived): keep scroll, and do nothing if the page looks the same
export async function render(soft = false) {
  if (soft && soft.type) soft = false; // called by hashchange event
  const id = ++renderId;
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  document.body.classList.toggle('at-home', path === '/');
  for (const a of $$('.bnav a')) a.classList.toggle('on', ('/' + (a.dataset.nav === 'home' ? '' : a.dataset.nav)) === path || (a.dataset.nav === 'home' && path === '/'));
  for (const a of $$('.catbar a')) a.classList.toggle('on', a.dataset.cat && a.dataset.cat === q.cat);
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      const y = window.scrollY, v = view(), empty = !v.children.length || v.querySelector('.boot');
      // keep the current page on screen while the next one loads (no grey flash); thin progress bar instead
      const bar = soft ? 0 : setTimeout(() => { if (id === renderId) document.body.classList.add('loading'); }, 120);
      if (empty && !soft) v.innerHTML = '<div class="boot card pad" style="text-align:center;margin:40px auto;max-width:420px"><div class="spin"></div></div>';
      AQ = [];
      try {
        rendering++; let html; try { html = await fn(m, q, id); } finally { rendering = Math.max(0, rendering - 1); } clearTimeout(bar);
        if (id !== renderId) return;
        document.body.classList.remove('loading');
        if (typeof html === 'string') {
          if (soft && path === lastPath && html === lastHtml) { AQ = []; return; } // nothing changed: leave the page alone
          v.innerHTML = html; lastPath = path; lastHtml = html;
        }
        runAfter();
      } catch (e) { clearTimeout(bar); document.body.classList.remove('loading'); console.error(e); if (id === renderId && !soft) { v.innerHTML = errorBox(e); lastHtml = ''; } }
      if (!soft) window.scrollTo(0, 0); else if (window.scrollY !== y) window.scrollTo(0, y);
      return;
    }
  }
  v_notfound();
}
function v_notfound() { view().innerHTML = `<div class="empty">${ic('search')}<h2>Page not found</h2><p><a class="btn mt" href="#/">Go home</a></p></div>`; }
export const errorBox = (e) => `<div class="card pad center"><div class="empty" style="padding:20px">${ic('refresh')}<h3>Something went wrong</h3><p class="muted">${esc(e.message || e)}</p>
  <p class="muted small">If your internet is weak, wait a moment and try again.</p><button class="btn" data-act="reload">${ic('refresh', 'sm')}Try again</button></div></div>`;
const needLogin = () => { toast('Please sign in first'); go('#/login?next=' + encodeURIComponent(location.hash)); return '<div></div>'; };
const after = (fn) => (window.__after ? window.__after(fn) : setTimeout(fn, 0));

// ---------------- live mini calendar ----------------
function paintMiniCal() {
  const box = document.getElementById('minical'); if (!box) return;
  const t = new Date(), y = t.getFullYear(), m = t.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  box.innerHTML = `<div class="row between"><b>${t.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}</b></div><div class="mcal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span class="dh">${d}</span>`).join('')}${'<span></span>'.repeat(first)}${[...Array(n)].map((_, i) => `<span class="${i + 1 === t.getDate() ? 'today' : ''}">${i + 1}</span>`).join('')}</div>`;
}
function tickCountdowns() {
  document.querySelectorAll('[data-cd]').forEach(e => {
    let end = e.dataset.cd;
    if (end === 'cutoff') { const c = new Date(); c.setHours(14, 0, 0, 0); if (Date.now() > c.getTime()) { e.textContent = 'Tomorrow'; return; } end = c.getTime(); }
    const s = Math.max(0, Math.floor((+end - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60;
    e.textContent = (d ? d + 'd ' : '') + [h, mi, se].map(v => String(v).padStart(2, '0')).join(':');
  });
}
setInterval(tickCountdowns, 1000);
const _render0 = render; 

// ---------------- HOME ----------------
let slideTimer = null;
const SHIP = ['SO', 'DJ', 'ET', 'KE', 'UG', 'AE', 'SA', 'QA', 'TR', 'GB', 'SE', 'NO', 'DK', 'FI', 'NL', 'DE', 'US', 'CA', 'AU'];
route(/^\/$/, async () => {
  const all = await allListings();
  const rec = recent.ids().map(id => all.find(l => l.id === id)).filter(Boolean);
  const best = [...all].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8);
  const honey = all.filter(l => l.category === 'honey' || l.category === 'comb');
  const deals = all.filter(l => l.oldPrice > l.price);
  const pick = (id) => all.find(l => l.images?.[0]?.includes(id) && l.kind !== 'service' && l.category !== 'wholesale') || all.find(l => l.images?.[0]?.includes(id));
  const slides = [pick('h_sidr1kg'), pick('h_qasil'), pick('h_gift'), pick('h_comb')].filter(Boolean);
  const BADGE = { honey: 'Pure Sidr • Lab tested', gifts: 'Perfect for Eid • Ships worldwide', comb: 'Straight from the hive', wholesale: 'Hotels • Shops • Restaurants' };
  const TRUST = { honey: [['leaf', '100% pure & raw'], ['globe', 'Shipped worldwide'], ['wallet', 'Sahal & EVC accepted']] };
  const slideHTML = (l) => { const tr = TRUST[l.category] || [['truck', 'Fast delivery'], ['globe', 'Shipped worldwide'], ['wallet', 'EVC, ZAAD, Sahal & cards']];
    return `<div class="slide-in"><span class="badge2">${ic('sparkle', 'sm')}${esc(BADGE[l.category] || 'Hooyo quality')}</span>
      <h1>${esc(l.title)}</h1><p>${esc((l.description || '').slice(0, 170))}</p>
      <div class="cta"><a class="btn main" href="#/p/${esc(l.id)}">${ic('cart', 'sm')}Shop now — ${money(effPrice(l), l.currency)}</a><a class="btn ghost" href="#/browse?cat=${esc(l.category)}">View all ${esc(cat(l.category).name.toLowerCase())}</a></div>
      <div class="trustrow">${tr.map(([i, t]) => `<span>${ic(i)}${esc(t)}</span>`).join('')}</div></div>`; };
  const cardHTML = (l) => `<div class="hcard mini slide-in">${safeUrl(l.images?.[0]) ? `<img src="${esc(safeUrl(l.images[0]))}" alt="${esc(l.title)}">` : placeholder(l)}
      <div class="cap"><div><b>${esc(l.title)}</b><small>${wasPrice(l) ? 'Was ' + money(wasPrice(l), l.currency) + ' · ' : ''}In stock</small></div><span class="pr">${money(effPrice(l), l.currency)}</span></div></div>`;
  after(() => {
    clearInterval(slideTimer); let i = 0;
    const show = (n) => { i = (n + slides.length) % slides.length; const t = $('#htext'), v = $('#hvis2'); if (!t) { clearInterval(slideTimer); return; } t.innerHTML = slideHTML(slides[i]); v.innerHTML = cardHTML(slides[i]); $$('.dots button').forEach((d, k) => d.classList.toggle('on', k === i)); };
    $$('.dots button').forEach((d, k) => d.onclick = () => { show(k); clearInterval(slideTimer); slideTimer = setInterval(() => show(i + 1), 6500); });
    if (slides.length > 1) slideTimer = setInterval(() => show(i + 1), 6500);
    $$('[data-req]').forEach(b => b.onclick = (e) => { e.preventDefault(); requestService(b.dataset.req || ''); });
  });
  const storyImg = pick('h_comb') || slides[0];
  after(() => {
    const sc = $('#scene'); if (sc) { window.__sceneStop?.(); window.__sceneStop = mountScene(sc); }
    $$('[data-th]').forEach(b => b.onclick = () => { prefs.set({ theme: b.dataset.th }); $$('[data-th]').forEach(x => x.classList.toggle('on', x === b)); $('#htheme').innerHTML = ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'); });
    paintMiniCal(); const hj = $('#hijri'); try { hj.textContent = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) {}
    const track = $('#ads'); if (track) {
      const cards = $$('.ad', track); let i = 0; const seen = new Set();
      const show = (k) => { i = (k + cards.length) % cards.length; track.scrollTo({ left: cards[i].offsetLeft - track.offsetLeft, behavior: 'smooth' }); $$('.addots button').forEach((d, n) => d.classList.toggle('on', n === i)); const id = cards[i].dataset.ad; if (!seen.has(id)) { seen.add(id); api.adHit(id, 'views'); } };
      $$('.addots button').forEach((d, n) => d.onclick = () => show(n)); show(0);
      clearInterval(window.__adT); if (cards.length > 1) window.__adT = setInterval(() => document.contains(track) ? show(i + 1) : clearInterval(window.__adT), 5500);
      cards.forEach(c => c.addEventListener('click', () => api.adHit(c.dataset.ad, 'clicks')));
    }
    $$('[data-adf]').forEach(c => { api.adHit(c.dataset.adf, 'views'); c.addEventListener('click', () => api.adHit(c.dataset.adf, 'clicks')); });
  });
  const ads = await api.ads().catch(() => []), topAds = ads.filter(x => x.placement !== 'feed'), feedAds = ads.filter(x => x.placement === 'feed');
  const fl = S.settings.flash, flashOn = fl && fl.ends > Date.now();
  const p = prefs.get(); const curTheme = document.documentElement.classList.contains('night') ? 'night' : p.theme === 'auto' ? 'auto' : p.theme;
  const prods = all.filter(l => l.kind !== 'service' && l.category !== 'wholesale');
  const sig = [...prods].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 6);
  const bundles = [pick('h_gift'), all.find(l => l.category === 'wholesale'), all.find(l => /subscription/i.test(l.title))].filter(Boolean);
  const BTAG = (l) => l.category === 'wholesale' ? 'MEGA BUNDLE' : /subscription/i.test(l.title) ? 'MONTHLY' : 'FAMILY GIFT';
  const special = pick('h_black') || deals[0] || prods[0];
  const promoImg = pick('h_qasil') || prods[0];
  const promo = flashOn ? { t: fl.name, s: `Up to ${fl.pct}% OFF`, s2: 'on selected honey', link: '#/browse?cat=' + (fl.cat || '') } : topAds[0] ? { t: topAds[0].title, s: topAds[0].text || '', s2: '', link: topAds[0].link || '#/browse' } : { t: 'Honey Week', s: 'Fresh harvest', s2: 'pure Sidr & Qasil', link: '#/browse?cat=honey' };
  const orders = S.user ? await api.myOrders().catch(() => []) : [];
  const live = orders.find(o => !['delivered', 'cancelled'].includes(o.status)) || null;
  const STEP = { pending: 0, confirmed: 0, packed: 1, out_for_delivery: 2, delivered: 3 };
  const si = live ? (STEP[live.status] ?? 0) : -1;
  const pts = Math.floor(orders.filter(o => o.status !== 'cancelled').reduce((t, o) => t + (+o.total || 0), 0) * 10);
  const nextPts = Math.max(1000, Math.ceil((pts + 1) / 1000) * 1000);
  const img = (l) => safeUrl(l?.images?.[0]) ? `<img src="${esc(safeUrl(l.images[0]))}" alt="${esc(l.title)}" loading="lazy">` : placeholder(l);
  const short = (c) => c.name.split(/ & | and /)[0];
  after(() => { const fs = $('#fsearch'); if (fs) fs.onsubmit = (e) => { e.preventDefault(); go('#/browse?q=' + encodeURIComponent(e.target.q.value.trim())); }; });
  return `
  <section class="fhero bleed"><div class="scene fh-bg" id="scene"><img src="img/hero-bees.jpg" alt="Bees on dripping honeycomb"><canvas aria-hidden="true"></canvas></div>
    <div class="fh-in"><h1 class="brush"><span>Pure Honey,</span><em>Delivered Fast</em></h1><i class="swoosh" aria-hidden="true"></i>
      <p>Raw, natural &amp; fresh from the hive.</p>
      <div class="themesw sm" role="group" aria-label="Screen mode">${[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark'], ['night', 'sparkle', 'Night']].map(([v, i, t]) => `<button data-th="${v}" class="${curTheme === v ? 'on' : ''}" aria-label="${t}">${ic(i, 'sm')}<span>${t}</span></button>`).join('')}</div></div>
    <form class="fsearch" id="fsearch" role="search"><span class="fs-i">${ic('search')}</span><input name="q" placeholder="Search for honey, honeycomb, gifts…" aria-label="Search" autocomplete="off"><a class="fs-b" href="#/browse" aria-label="Filters">${ic('sliders')}</a></form>
  </section>
  <div class="ftiles">${CATEGORIES.map((c, k) => `<a class="ft${k ? '' : ' on'}" href="#/browse?cat=${c.id}">${ic(c.icon)}<span>${esc(short(c))}</span></a>`).join('')}<a class="ft" href="#/shipping">${ic('globe')}<span>Shipping</span></a><a class="ft" href="#/browse?sort=deal">${ic('tag')}<span>Deals</span></a></div>
  ${flashOn ? `<a class="flash mt" href="#/browse?cat=${esc(fl.cat || '')}"><span class="gi" style="background:linear-gradient(140deg,#ff7a1a,#e8540c)">${ic('sparkle')}</span><div class="grow"><b>⚡ ${esc(fl.name)} — ${fl.pct}% off ${esc(fl.cat ? cat(fl.cat).name.toLowerCase() : 'everything')}</b><div class="small">Ends in <span class="cd" data-cd="${fl.ends}"></span></div></div><span class="btn sm">Shop now ${ic('right', 'sm')}</span></a>` : ''}
  <div class="fsec"><h2>Signature Honey <i class="doodle">${ic('star', 'sm')}</i></h2><a href="#/browse?sort=views">View all ${ic('right', 'sm')}</a></div>
  <div class="fsig">${sig.map((l, k) => `<a class="sg" href="#/p/${esc(l.id)}">${img(l)}${k < 3 ? '<span class="lime">BESTSELLER</span>' : onSale(l) ? '<span class="lime">SALE</span>' : ''}<div class="sg-t"><b>${esc(l.title)}</b><span class="pr">${money(effPrice(l), l.currency)}</span></div>${(l.stock ?? 1) > 0 ? `<button class="fplus" data-quick="${esc(l.id)}" aria-label="Add ${esc(l.title)} to cart">${ic('plus')}</button>` : ''}</a>`).join('')}</div>
  <div class="fsec"><h2>${ic('users')} Family Bundles <small>Perfect for sharing!</small></h2><a href="#/browse?cat=gifts">View all ${ic('right', 'sm')}</a></div>
  <div class="fbund">${bundles.map(l => `<a class="bd" href="#/p/${esc(l.id)}"><div class="bd-t"><span class="lime">${BTAG(l)}</span><b>${esc(l.title)}</b><small>${esc((l.description || '').split(/[.—]/)[0].slice(0, 70))}</small><span class="pr">${money(effPrice(l), l.currency)}${l.unit ? `<i> / ${esc(l.unit)}</i>` : ''}</span></div><div class="bd-i">${img(l)}</div><span class="farrow">${ic('right')}</span></a>`).join('')}</div>
  <div class="fpair">
    ${special ? `<a class="fspec" href="#/p/${esc(special.id)}"><h3>Beekeeper Specials</h3><small class="hand">Made with ❤️ by our beekeepers</small><b>${esc(special.title)}</b><p>${esc((special.description || '').slice(0, 64))}…</p><span class="pr">${money(effPrice(special), special.currency)}</span><div class="fs-img">${img(special)}</div><button class="fplus" data-quick="${esc(special.id)}" aria-label="Add to cart">${ic('plus')}</button></a>` : ''}
    <a class="fpromo" href="${esc(promo.link)}"><h3>${esc(promo.t)}</h3><p><b>${esc(promo.s)}</b>${promo.s2 ? `<br>${esc(promo.s2)}` : ''}</p><span class="btn-lime">Order Now</span>${promoImg ? `<div class="fp-img">${img(promoImg)}</div>` : ''}</a>
  </div>
  <div class="fpair">
    <div class="ftrack"><h3>Live Order Tracker</h3><small class="hand">${live ? 'Your order is on the way!' : S.user ? 'No active order right now' : 'Sign in to track your orders'}</small><span class="tr-i">${ic('truck')}</span>
      <div class="steps4">${['Confirmed', 'Preparing', 'On way', 'Delivered'].map((t, k) => `<span class="${k < si ? 'done' : k === si ? 'now' : ''}"><i>${k < si ? ic('check', 'sm') : ic(['check', 'box', 'car', 'home'][k], 'sm')}</i>${t}</span>`).join('')}</div>
      <div class="row between"><span class="eta">${live ? 'Updated ' + esc(ago(live.updatedAt || live.createdAt)) : 'City delivery in about 2 hours'}</span><a class="btn-out" href="${live ? '#/order/' + esc(live.id) : S.user ? '#/browse' : '#/login'}">${live ? 'Track Order' : S.user ? 'Order now' : 'Sign in'}</a></div></div>
    <div class="frew"><h3>Honey Rewards</h3><small class="hand">Earn 10 points for every $1</small><span class="tr-i">${ic('star')}</span>
      <div class="rw-box"><div><small>Your points</small><b class="rw-p">${pts.toLocaleString('en-US')} <i></i></b></div><div><small>Next reward</small><b>${nextPts.toLocaleString('en-US')} pts ${ic('gift', 'sm')}</b></div></div>
      <div class="rw-bar"><i style="width:${Math.min(100, Math.round(pts / nextPts * 100))}%"></i></div>
      <a class="btn-out lime" href="#/orders">View Rewards</a></div>
  </div>
  <div class="homegrid mt2">
    <div class="card pad livecal"><div class="row between"><div><div class="small muted">Today</div><div class="lc-time" data-clk="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}"></div><div class="small" data-date="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}"></div><div class="small muted" id="hijri"></div></div><span class="gi">${ic('calendar')}</span></div>
      <div id="minical" class="mt"></div>
      <div class="li small" style="border:0;padding-bottom:0">${ic('truck', 'sm')}<span class="grow">Same-day honey delivery — order before 2:00 PM</span><b class="cd" data-cd="cutoff"></b></div>
      <a class="small" style="color:var(--brand);font-weight:600" href="#/calendar">Open calendar & reminders ${ic('right', 'sm')}</a></div>
    <div class="adwrap">${topAds.length ? `<div class="ads" id="ads">${topAds.map(x => `<a class="ad" href="${esc(x.link || '#/')}" data-ad="${esc(x.id)}"><img src="${esc(safeUrl(x.image))}" alt=""><div class="adtx"><span class="tag" style="background:rgba(255,255,255,.2);color:#fff">Sponsored</span><h3>${esc(x.title)}</h3><p>${esc(x.text || '')}</p><span class="btn sm">${esc(x.cta || 'Shop now')}</span></div></a>`).join('')}</div><div class="addots">${topAds.map((_, i) => `<button class="${i ? '' : 'on'}" aria-label="Ad ${i + 1}"></button>`).join('')}</div>` : `<div class="card pad">${S.settings.announcement ? esc(S.settings.announcement) : ''}</div>`}</div>
  </div>
  ${rec.length ? `<div class="sec-h"><h2>${ic('history')} Recently viewed</h2><a href="#/recent">See all</a></div><div class="hscroll">${rec.slice(0, 12).map(productCard).join('')}</div>` : ''}
  <div class="sec-h"><h2>${ic('drop')} Our honey</h2><a href="#/browse?cat=honey">See all</a></div><div class="hscroll">${honey.map(productCard).join('')}</div>
  ${feedAds.map(x => `<a class="ad feed mt2" href="${esc(x.link || '#/')}" data-adf="${esc(x.id)}"><img src="${esc(safeUrl(x.image))}" alt=""><div class="adtx"><span class="tag" style="background:rgba(255,255,255,.2);color:#fff">Sponsored</span><h3>${esc(x.title)}</h3><p>${esc(x.text || '')}</p><span class="btn sm">${esc(x.cta || 'Learn more')}</span></div></a>`).join('')}
  <section class="svcband mt2"><span class="k">${ic('truck', 'sm')}Wholesale & weekly delivery</span><h2>Honey for hotels, shops and restaurants</h2>
    <p>Tell us what you need and how often. We reply with a wholesale price and a delivery schedule — daily, weekly or monthly.</p>
    <div class="steps"><span><i>1</i>Choose products</span><span><i>2</i>Quantity & schedule</span><span><i>3</i>Get a quote</span><span><i>4</i>Truck delivery</span></div>
    <button class="btn" data-req="" style="height:52px;padding:0 28px;border-radius:14px;font-size:16px">${ic('send', 'sm')}Request wholesale price</button></section>
  <section class="story mt2">${storyImg ? `<img src="${esc(safeUrl(storyImg.images[0]))}" alt="Honeycomb">` : ''}<div><span class="tag" style="background:var(--brand-soft);color:var(--brand)">${ic('leaf', 'sm')} From the hive to your home</span>
    <h2 style="font-size:32px;margin-top:12px">Why families trust Hooyo honey</h2>
    <ul>${[['Raw and pure', 'Never heated, never mixed with sugar — just honey as the bees made it.'], ['From Somali mountains', 'Sidr and Qasil honey from the hills of Sanaag and Woqooyi Galbeed.'], ['Lab tested', 'Every harvest is checked for purity before it is jarred.'], ['Delivered fresh', 'Sealed jars delivered in Mogadishu within hours and shipped worldwide.']].map(([t, p]) => `<li>${ic('check')}<div><b>${esc(t)}</b><div class="muted small">${esc(p)}</div></div></li>`).join('')}</ul></div></section>
  ${deals.length ? `<div class="sec-h"><h2>Deals</h2><a href="#/browse?sort=deal">See all</a></div><div class="hscroll">${deals.map(productCard).join('')}</div>` : ''}
  <div class="sec-h"><h2>${ic('globe')} We ship worldwide</h2><a href="#/shipping">Shipping info</a></div>
  <div class="flags">${SHIP.map(c => `<span>${flag(c)} ${esc(countryName(c))}</span>`).join('')}<span>+ every other country</span></div>
  <div class="badges4 mt2">${[['leaf', '#fef3c7', '#b45309', '100% pure honey', 'Raw, unheated and lab-tested every harvest.'], ['truck', '#dcfce7', '#16a34a', '2-hour city delivery', 'Motorbike in the city, car and truck for big orders.'], ['globe', '#dbeafe', '#2563eb', 'Worldwide shipping', 'International courier to the diaspora and businesses.'], ['wallet', '#fce7f3', '#be185d', 'Sahal & EVC accepted', 'Mobile money with SMS reference, cards and cash.']].map(([i, bg, fg, t, p]) => `<div class="b"><span class="ib" style="background:${bg};color:${fg}">${ic(i)}</span><div><b>${esc(t)}</b><span class="small muted">${esc(p)}</span></div></div>`).join('')}</div>`;
});

// ---------------- WHOLESALE & SHIPPING ----------------
route(/^\/wholesale$/, async () => {
  const all = await allListings(); const W = all.filter(l => l.category === 'wholesale' || l.category === 'honey' || l.category === 'comb');
  after(() => $$('[data-req]').forEach(b => b.onclick = () => requestService('')));
  return `<section class="svcband"><span class="k">${ic('truck', 'sm')}Wholesale & weekly delivery</span><h2>Supply your hotel, shop or restaurant</h2>
    <p>Daily, weekly or monthly delivery of pure Sidr and Qasil honey at wholesale prices. Truck delivery in the city; container and air cargo abroad.</p>
    <button class="btn" data-req="" style="height:52px;padding:0 28px;border-radius:14px;font-size:16px">${ic('send', 'sm')}Request wholesale price</button></section>
    <div class="badges4 mt2">${[['gift', 'Gift boxes in bulk', 'Branded jars for companies and weddings.'], ['drop', 'From 10 kg', 'Sidr and Qasil honey in bulk tins.'], ['calendar', 'Weekly schedule', 'We deliver on the same day every week.'], ['receipt', 'Monthly invoice', 'For registered businesses.']].map(([i, t, p]) => `<div class="b"><span class="ib" style="background:var(--brand-soft);color:var(--brand)">${ic(i)}</span><div><b>${esc(t)}</b><span class="small muted">${esc(p)}</span></div></div>`).join('')}</div>
    <div class="sec-h"><h2>Popular for businesses</h2></div><div class="grid">${W.map(productCard).join('')}</div>
    <p class="mt2"><a class="btn ghost" href="#/requests">${ic('receipt', 'sm')}My wholesale requests</a></p>`;
});
route(/^\/shipping$/, async () => {
  const shop = await api.shop(APP.storeId).catch(() => null); const dl = shop?.delivery || {};
  return `<h1>${ic('globe')} Delivery & worldwide shipping</h1>
  <div class="grid2 mt"><div class="card pad"><h3>Delivery options</h3>${Object.entries(VEHICLES).filter(([k]) => dl[k]?.on).map(([k, v]) => `<div class="li">${ic(v.icon)}<span class="grow">${esc(v.name)}</span><b>${dl[k].fee ? money(dl[k].fee, shop.currency) : 'Free'}</b></div>`).join('')}</div>
  <div class="card pad"><h3>How it works</h3><div class="li">${ic('truck')}<div><b>Mogadishu & nearby</b><div class="small muted">Motorbike within 2 hours, car or truck for big orders.</div></div></div>
    <div class="li">${ic('globe')}<div><b>International</b><div class="small muted">Honey and gift boxes ship by international courier, sealed and packed to travel safely.</div></div></div>
    <div class="li">${ic('receipt')}<div><b>Tracking</b><div class="small muted">Follow every step on the order page: confirmed, packed, on the way, delivered — with the driver and vehicle details.</div></div></div></div></div>
  <div class="sec-h"><h2>Countries we ship to</h2></div><div class="flags">${SHIP.map(c => `<span>${flag(c)} ${esc(countryName(c))}</span>`).join('')}<span>+ every other country by courier</span></div>`;
});
const empty = (t) => `<div class="empty" style="grid-column:1/-1">${ic('box')}<div>${esc(t)}</div></div>`;

// ---------------- BROWSE ----------------
route(/^\/browse$/, async (m, q) => {
  const all = await allListings();
  // every product is shown in every country (the store ships worldwide); your own country first
  let L = [...all]; if (S.country) L.sort((a, b) => (b.country === S.country) - (a.country === S.country));
  if (q.cat) L = L.filter(l => l.category === q.cat);
  if (q.kind) L = L.filter(l => l.kind === q.kind);
  if (q.q) { const w = q.q.toLowerCase().split(/\s+/).filter(Boolean); L = L.filter(l => w.every(x => `${l.title} ${l.description} ${l.shopName} ${l.brand || ''} ${cat(l.category).name} ${l.region || ''} ${countryName(l.country)}`.toLowerCase().includes(x))); }
  if (q.max) L = L.filter(l => l.price <= +q.max);
  const sort = q.sort || 'new';
  L.sort(sort === 'low' ? (a, b) => a.price - b.price : sort === 'high' ? (a, b) => b.price - a.price : sort === 'views' ? (a, b) => (b.views || 0) - (a.views || 0) : sort === 'deal' ? (a, b) => ((b.oldPrice || b.price) - b.price) / (b.oldPrice || 1) - ((a.oldPrice || a.price) - a.price) / (a.oldPrice || 1) : (a, b) => b.createdAt - a.createdAt);
  const link = (o) => '#/browse?' + new URLSearchParams(Object.fromEntries(Object.entries({ ...q, ...o }).filter(([, v]) => v))).toString();
  after(() => {
    const f = $('#bsearch'); f.onsubmit = (e) => { e.preventDefault(); go(link({ q: f.q.value.trim() })); };
    $('#bsort').onchange = (e) => go(link({ sort: e.target.value }));
    $('#bcountry').onchange = (e) => { setCountry(e.target.value); $('#hcountry').value = e.target.value; render(); };
  });
  return `<div class="row between wrapf"><h1>${q.cat ? esc(cat(q.cat).name) : q.kind === 'service' ? 'Services you can book' : q.q ? 'Results for “' + esc(q.q) + '”' : 'Explore everything'}</h1><span class="muted">${L.length} found</span></div>
  <form id="bsearch" class="row mt"><input class="in" name="q" value="${esc(q.q || '')}" placeholder="Search products, shops, places…"><button class="btn">${ic('search', 'sm')}</button></form>
  <div class="row wrapf mt"><div class="chips grow"><a class="chip ${!q.cat ? 'on' : ''}" href="${link({ cat: '' })}">All</a>${CATEGORIES.map(c => `<a class="chip ${q.cat === c.id ? 'on' : ''}" href="${link({ cat: c.id })}">${ic(c.icon, 'sm')}${esc(c.name)}</a>`).join('')}</div></div>
  <div class="row wrapf mt"><select class="in" id="bcountry" style="max-width:240px"><option value="">🌍 All countries</option>${COUNTRIES.map(c => `<option value="${c.code}" ${S.country === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select>
    <select class="in" id="bsort" style="max-width:200px">${[['new', 'Newest'], ['views', 'Most viewed'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['deal', 'Biggest discount']].map(([v, t]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <a class="chip ${q.kind === 'service' ? 'on' : ''}" href="${link({ kind: q.kind === 'service' ? '' : 'service' })}">${ic('calendar', 'sm')}Services only</a></div>
  <div class="grid mt">${L.map(productCard).join('') || empty('Nothing found. Try another word or country.')}</div>`;
});

route(/^\/recent$/, async () => {
  const all = await allListings(); const rec = recent.ids().map(id => all.find(l => l.id === id)).filter(Boolean);
  after(() => { const b = $('#clr'); if (b) b.onclick = () => { recent.clear(); render(); }; });
  return `<div class="row between"><h1>${ic('history')} Recently viewed</h1>${rec.length ? '<button class="btn ghost sm" id="clr">Clear</button>' : ''}</div><div class="grid mt">${rec.map(productCard).join('') || empty('Products you open will show here.')}</div>`;
});

// ---------------- PRODUCT ----------------
route(/^\/p\/(.+)$/, async ([, id]) => {
  const l = await api.listing(id); if (!l) throw new Error('This product was removed or does not exist.');
  const shop = await api.shop(l.shopId); recent.add(id); api.addView(id); l.views = (l.views || 0) + 1;
  const now = effPrice(l), was = wasPrice(l), off = was ? Math.round((1 - now / was) * 100) : 0;
  const imgs = (l.images || []).map(safeUrl).filter(Boolean);
  const RV = await api.reviews(id).catch(() => []), avg = RV.length ? RV.reduce((s, r) => s + r.rating, 0) / RV.length : 0;
  const more = (await allListings()).filter(x => x.shopId === l.shopId && x.id !== l.id).slice(0, 8);
  const svc = l.kind === 'service';
  after(() => {
    let qty = 1; const qi = $('#qty');
    $$('[data-q]').forEach(b => b.onclick = () => { qty = Math.max(1, Math.min(+(l.stock || 999), qty + +b.dataset.q)); qi.value = qty; });
    if (qi) qi.oninput = () => { qty = Math.max(1, parseInt(qi.value) || 1); };
    $$('.thumbs img').forEach(t => t.onclick = () => { $('.gal .main img').src = t.src; $$('.thumbs img').forEach(x => x.classList.toggle('on', x === t)); });
    const add = (buy) => {
      let when = null;
      if (svc) { when = $('#bk').value; if (!when) { toast('Choose a date and time for your booking', 'bad'); return; } when = new Date(when).getTime(); if (when < Date.now()) { toast('Choose a time in the future', 'bad'); return; } }
      if (!svc && l.stock <= 0) { toast('Out of stock', 'bad'); return; }
      cart.add(l, svc ? 1 : qty, when); toast(svc ? 'Booking added to cart' : 'Added to cart', 'ok'); if (buy) go('#/checkout/' + l.shopId);
    };
    $('#add').onclick = () => add(false); $('#buy').onclick = () => add(true);
    const rf = $('#rvf'); if (rf) { let rating = 5; const paintR = () => $$('#rate button').forEach(b => b.classList.toggle('on', +b.dataset.r <= rating)); $$('#rate button').forEach(b => b.onclick = () => { rating = +b.dataset.r; paintR(); }); paintR();
      rf.onsubmit = async (e) => { e.preventDefault(); try { await api.addReview({ listingId: id, rating, text: rf.text.value.trim() }); toast('Thank you for your review!', 'ok'); render(); } catch (err) { toast(err.message, 'bad'); } }; }
    $('#heart').onclick = () => { const on = saved.toggle(l.id); $('#heart').classList.toggle('on', on); toast(on ? 'Saved' : 'Removed from saved'); };
  });
  const dl = shop?.delivery || {};
  return `<a class="muted small" href="#/browse?cat=${esc(l.category)}">${ic('left', 'sm')} ${esc(cat(l.category).name)}</a>
  <div class="pp mt">
    <div class="gal"><div class="main">${imgs[0] ? `<img src="${esc(imgs[0])}" alt="${esc(l.title)}">` : placeholder(l)}</div>
      ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((s, i) => `<img src="${esc(s)}" class="${i ? '' : 'on'}" alt="">`).join('')}</div>` : ''}</div>
    <div>
      <div class="row wrapf">${svc ? `<span class="tag violet">${ic('calendar', 'sm')} Bookable service</span>` : ''}${l.brand ? `<span class="tag">${esc(l.brand)}</span>` : ''}<span class="tag">${ic('eye', 'sm')} ${fmtNum(l.views)} views</span></div>
      <h1 style="margin-top:10px">${esc(l.title)}</h1>
      ${RV.length ? `<a href="#reviews" class="row small mt" style="gap:6px">${stars(avg)}<b>${avg.toFixed(1)}</b><span class="muted">(${RV.length} reviews)</span></a>` : ''}
      <div class="row mt" style="align-items:baseline"><span class="price-big">${money(now, l.currency)}</span>${l.unit && !['piece', 'service'].includes(l.unit) ? `<span class="muted">/ ${esc(l.unit)}</span>` : ''}${off ? `<span class="muted" style="text-decoration:line-through">${money(was, l.currency)}</span><span class="tag bad">-${off}%</span>` : ''}</div>
      ${onSale(l) ? `<div class="flash" style="margin-top:10px;padding:10px 14px"><b>⚡ Flash sale</b><span class="grow"></span><span class="small">Ends in <b class="cd" data-cd="${l.saleEnds}"></b></span></div>` : ''}
      <p class="muted" style="white-space:pre-wrap">${esc(l.description || '')}</p>
      ${svc ? `<label class="f">Choose date & time${l.durationMin ? ` (about ${l.durationMin} min)` : ''}</label><input class="in" type="datetime-local" id="bk" style="max-width:280px">`
      : `<div class="row mt">${l.stock > 0 ? `<div class="qty"><button data-q="-1" aria-label="Less">−</button><input id="qty" value="1" inputmode="numeric" aria-label="Quantity"><button data-q="1" aria-label="More">+</button></div><span class="muted small">${l.stock < 10 ? `<b style="color:var(--warn)">Only ${l.stock} left</b>` : 'In stock'}</span>` : '<span class="tag bad">Out of stock</span>'}</div>`}
      <div class="row mt wrapf"><button class="hbtn round heart ${saved.has(l.id) ? 'on' : ''}" id="heart" aria-label="Save">${ic('heart')}</button><button class="btn" id="buy">${ic('wallet', 'sm')}${svc ? 'Book now' : 'Buy now'}</button><button class="btn ghost" id="add">${ic('cart', 'sm')}Add to cart</button>
        ${shop?.phone ? `<a class="btn wa" target="_blank" rel="noopener" href="${waLink(shop.whatsapp || shop.phone, 'Hi, I am interested in: ' + l.title)}">${ic('whatsapp', 'sm')}WhatsApp</a>` : ''}</div>
      <div class="feat mt">${Object.entries(VEHICLES).filter(([k]) => dl[k]?.on).map(([k, v]) => `<div>${ic(v.icon, 'sm')}<span>${esc(v.name)}${dl[k].fee ? ' · ' + money(dl[k].fee, shop.currency) : k === 'pickup' ? '' : ' · Free'}</span></div>`).join('')}</div>
      ${shop ? `<div class="mt2">${shopCard(shop)}</div><p class="small muted">${ic('globe', 'sm')} Delivers to: ${(shop.shipsTo || []).includes('*') ? 'all countries' : (shop.shipsTo || []).map(c => flag(c) + ' ' + esc(countryName(c))).join(', ')}</p>` : ''}
    </div></div>
  <section class="card pad mt2" id="reviews"><div class="row between wrapf"><h2>Reviews</h2>${RV.length ? `<div class="row">${stars(avg, 18)}<b style="font-size:20px">${avg.toFixed(1)}</b><span class="muted">${RV.length} reviews</span></div>` : ''}</div>
    ${RV.length ? `<div class="mt" style="display:grid;gap:6px;max-width:420px">${[5, 4, 3, 2, 1].map(n => { const c = RV.filter(r => r.rating === n).length; return `<div class="row small" style="gap:8px"><span style="width:14px">${n}</span>${ic('star', 'sm')}<div style="flex:1;height:8px;border-radius:8px;background:var(--chip)"><div style="height:100%;width:${c / RV.length * 100}%;background:#f59e0b;border-radius:8px"></div></div><span class="muted" style="width:20px">${c}</span></div>`; }).join('')}</div>` : ''}
    ${RV.map(r => `<div class="li" style="align-items:flex-start"><span class="gi" style="width:38px;height:38px;border-radius:50%;font-weight:800">${esc((r.name || '?')[0])}</span><div class="grow"><div class="row between"><b class="small">${esc(r.name)}${r.verified ? ' <span class="tag ok" style="font-size:10px;padding:1px 6px">✓ Verified buyer</span>' : ''}</b><span class="small muted">${ago(r.at)}</span></div>${stars(r.rating, 13)}<p class="small" style="margin:4px 0 0">${esc(r.text)}</p></div></div>`).join('') || '<p class="muted">No reviews yet — be the first.</p>'}
    ${S.user ? `<form id="rvf" class="mt"><h3>Write a review</h3><div class="rate" id="rate">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-r="${n}" aria-label="${n} stars">${ic('star')}</button>`).join('')}</div><textarea class="in mt" name="text" maxlength="1000" required placeholder="How was the taste, freshness and delivery?"></textarea><button class="btn mt">${ic('send', 'sm')}Post review</button></form>` : `<p class="small"><a style="color:var(--brand);font-weight:600" href="#/login?next=${encodeURIComponent('#/p/' + id)}">Sign in</a> to write a review.</p>`}</section>
  ${more.length ? `<div class="sec-h"><h2>More from ${esc(l.shopName)}</h2></div><div class="hscroll">${more.map(productCard).join('')}</div>` : ''}`;
});

// ---------------- SHOPS ----------------
route(/^\/shops$/, async (m, q) => {
  let shops = await api.shops();
  if (S.country) shops = shops.filter(s => s.country === S.country || (s.shipsTo || []).includes(S.country) || (s.shipsTo || []).includes('*'));
  if (q.type) shops = shops.filter(s => s.type === q.type);
  return `<div class="row between wrapf"><h1>All shops</h1><a class="btn" href="#/sell">${ic('plus', 'sm')}Open your shop</a></div>
  <div class="chips mt"><a class="chip ${!q.type ? 'on' : ''}" href="#/shops">All</a>${CATEGORIES.map(c => `<a class="chip ${q.type === c.id ? 'on' : ''}" href="#/shops?type=${c.id}">${ic(c.icon, 'sm')}${esc(c.name)}</a>`).join('')}</div>
  <div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr))">${shops.map(shopCard).join('') || empty('No shops found.')}</div>`;
});
route(/^\/s\/(.+)$/, async ([, id]) => {
  const s = await api.shop(id); if (!s) throw new Error('Shop not found.');
  const L = await api.listings({ shopId: id }); const c = cat(s.type);
  const mine = S.user && (S.user.uid === s.ownerId || isAdmin());
  return `<div class="shop-cover" style="background:${s.color ? `linear-gradient(120deg,${esc(s.color)},#0f172a)` : grad(c)}">
    <div class="row" style="position:relative;z-index:1;gap:16px;flex-wrap:wrap">${shopAvatar(s, 72)}<div class="grow"><h1>${esc(s.name)}</h1>
      <div style="opacity:.9">${esc(c.name)} · ${flag(s.country)} ${esc([s.city, s.region, countryName(s.country)].filter(Boolean).join(', '))}</div>
      ${s.status !== 'active' ? `<span class="tag warn mt">${esc(s.status)}</span>` : `<span class="tag" style="background:rgba(255,255,255,.18);color:#fff;margin-top:8px">${ic('shield', 'sm')} Verified shop</span>`}</div>
      ${mine ? `<a class="btn" style="background:#fff;color:#0f172a" href="#/dashboard/${esc(s.id)}">${ic('settings', 'sm')}Manage</a>` : ''}</div></div>
  <div class="grid2 mt"><div class="card pad"><h3>About</h3><p class="muted" style="white-space:pre-wrap">${esc(s.description || '')}</p>
    <div class="li">${ic('pin')}<div>${esc(s.address || '')}<div class="small muted">${esc([s.city, s.region, countryName(s.country)].filter(Boolean).join(', '))}</div></div></div>
    ${s.hours ? `<div class="li">${ic('clock')}<div>${esc(s.hours)}</div></div>` : ''}
    ${s.phone ? `<div class="li">${ic('call')}<a href="tel:${esc(s.phone)}">${esc(s.phone)}</a><span class="grow"></span><a class="btn wa sm" target="_blank" rel="noopener" href="${waLink(s.whatsapp || s.phone, 'Hello ' + s.name)}">${ic('whatsapp', 'sm')}WhatsApp</a></div>` : ''}
    <div class="li">${ic('truck')}<div class="small">${Object.entries(VEHICLES).filter(([k]) => s.delivery?.[k]?.on).map(([k, v]) => esc(v.name)).join(' · ') || 'Contact shop for delivery'}</div></div>
    <div class="li">${ic('wallet')}<div class="small">${Object.entries(PAY).filter(([k]) => s.payments?.[k]).map(([k, v]) => esc(v.name.split(' —')[0])).join(' · ')}</div></div></div>
    <div class="card pad"><h3>Location</h3><div class="mt">${mapEmbed(s.lat, s.lng) || `<div class="empty">${ic('map')}No map pin yet</div>`}</div><a class="btn ghost sm mt" target="_blank" rel="noopener" href="${mapLink(s.lat, s.lng, [s.address, s.city, countryName(s.country)].join(' '))}">${ic('map', 'sm')}Open in Google Maps</a></div></div>
  <div class="sec-h"><h2>Products & services (${L.length})</h2></div><div class="grid">${L.map(productCard).join('') || empty('No products yet.')}</div>`;
});

// ---------------- CART & CHECKOUT ----------------
route(/^\/cart$/, async () => {
  const groups = cart.byShop();
  after(() => {
    $$('[data-inc]').forEach(b => b.onclick = () => { const it = cart.items().find(i => i.key === b.dataset.k); cart.setQty(b.dataset.k, it.qty + +b.dataset.inc); render(); });
    $$('[data-rm]').forEach(b => b.onclick = () => { cart.remove(b.dataset.rm); render(); });
  });
  if (!groups.length) return `<h1>Cart</h1><div class="card mt">${empty('Your cart is empty.')}<p class="center" style="padding-bottom:20px"><a class="btn" href="#/browse">Start shopping</a></p></div>`;
  return `<h1>Cart</h1><p class="muted">Each shop delivers and is paid separately.</p>` + groups.map(g => {
    const sub = g.items.reduce((s, i) => s + i.price * i.qty, 0);
    return `<div class="card pad mt"><div class="row between"><h3>${ic('store', 'sm')} ${esc(g.shopName)}</h3><span class="muted small">${g.items.length} item(s)</span></div>
    ${g.items.map(i => `<div class="li"><div class="thumb">${imgOf(i)}</div><div class="grow"><a href="#/p/${esc(i.id)}" style="font-weight:600">${esc(i.title)}</a>
      <div class="small muted">${money(i.price, i.currency)}${i.bookingAt ? ' · ' + ic('calendar', 'sm') + ' ' + fmtDate(i.bookingAt) : ''}</div></div>
      ${i.kind === 'service' ? '' : `<div class="qty"><button data-inc="-1" data-k="${esc(i.key)}">−</button><input value="${i.qty}" readonly><button data-inc="1" data-k="${esc(i.key)}">+</button></div>`}
      <b style="min-width:80px;text-align:right">${money(i.price * i.qty, i.currency)}</b><button class="x" data-rm="${esc(i.key)}" aria-label="Remove">${ic('trash', 'sm')}</button></div>`).join('')}
    <div class="row between mt"><span>Subtotal <b>${money(sub, g.currency)}</b></span><a class="btn" href="#/checkout/${esc(g.shopId)}">Checkout ${ic('right', 'sm')}</a></div></div>`;
  }).join('');
});

route(/^\/checkout\/(.+)$/, async ([, shopId]) => {
  if (!S.user) return needLogin();
  const g = cart.byShop().find(x => x.shopId === shopId); if (!g) { go('#/cart'); return ''; }
  const shop = await api.shop(shopId); if (!shop || shop.status !== 'active') throw new Error('This shop is not taking orders right now.');
  if (S.settings.storeOpen === false) throw new Error(S.settings.closedMessage || 'The store is closed for new orders right now. Please come back soon.');
  let disc = 0, coupon = null;
  // re-check prices from the database so the cart can't be tampered with
  for (const i of g.items) { const l = await api.listing(i.id); if (!l) throw new Error(i.title + ' is no longer available. Remove it from your cart.'); i.price = effPrice(l); }
  const freeOver = +(S.settings.freeOver || 0), feeFor = (dm) => { if (!dm) return 0; const f = +(shop.delivery[dm].fee || 0); return freeOver && dm !== 'courier' && sub - disc >= freeOver ? 0 : f; };
  const sub = g.items.reduce((s, i) => s + i.price * i.qty, 0);
  const dOpts = Object.entries(VEHICLES).filter(([k]) => shop.delivery?.[k]?.on);
  const auto = (await api.payReady().catch(() => ({}))).ready && (shop.currency || 'USD').toUpperCase() === 'USD';
  const pOpts = Object.entries(PAY).filter(([k, v]) => v.online ? (shop.payments?.[k] && S.settings.cardPayments === true) : (shop.payments?.[k] || (auto && v.manual && shop.payments?.[k] !== false)));
  const ships = shop.shipsTo || [];
  const prof = S.user;
  after(() => {
    const f = $('#co'); const regionBox = () => { const r = regionsOf(f.country.value); $('#rg').innerHTML = r.length ? `<select class="in" name="region" required><option value="">Choose region…</option>${r.map(x => `<option ${x === (prof.region || '') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input class="in" name="region" placeholder="State / province / region" value="${esc(prof.region || '')}">`; };
    f.country.onchange = () => { regionBox(); upd(); }; regionBox();
    const upd = () => {
      // orders from any country: abroad, delivery goes by international courier
      const abroad = shop.country && f.country.value && f.country.value !== shop.country, cour = f.querySelector('input[name=dmethod][value=courier]');
      if (cour) { $$('input[name=dmethod]', f).forEach(r => { const off = abroad && r.value !== 'courier'; r.disabled = off; r.closest('.opt')?.classList.toggle('off', off); }); if (abroad && !cour.checked) cour.checked = true; if (!abroad && f.dmethod?.value === 'courier' && cour.dataset.auto) { const first = f.querySelector('input[name=dmethod]:not([value=courier])'); if (first) first.checked = true; } cour.dataset.auto = abroad ? '1' : ''; }
      const dm = f.dmethod?.value, fee = feeFor(dm); $('#dfee').textContent = fee || !dm ? money(fee, shop.currency) : 'Free';
      const fo = $('#freeo'); if (fo) fo.innerHTML = !freeOver || dm === 'courier' ? '' : sub - disc >= freeOver ? `<span style="color:var(--ok)">${ic('check', 'sm')} You get free delivery</span>` : `Add ${money(freeOver - (sub - disc), shop.currency)} more for free delivery`; $('#tot').textContent = money(sub - disc + fee, shop.currency);
      $('#discrow').hidden = !disc; $('#disc').textContent = '−' + money(disc, shop.currency);
      $$('.opt').forEach(o => o.classList.toggle('on', o.querySelector('input').checked));
      const pm = f.pmethod?.value; const keep = f.payphone?.value; $('#payinfo').innerHTML = pm && PAY[pm].manual && auto ? `<div class="card pad mt paybox"><div class="row" style="gap:10px"><span class="gi">${ic('wallet')}</span><div><b>Pay ${money(sub - disc + fee, shop.currency)} instantly with ${esc(PAY[pm].name)}</b><div class="small muted">After you place the order, a payment request comes to this number. Enter your PIN on the phone to approve — the money goes straight to ${esc(storeName())}.</div></div></div><label class="f">${esc(PAY[pm].name)} number</label><input class="in" name="payphone" type="tel" inputmode="tel" required placeholder="61 xxx xxxx" value="${esc(keep || f.phone.value || '')}"><div class="small muted mt">${ic('shield', 'sm')} Secure · WaafiPay · no card or PIN is ever saved</div></div>` : pm && PAY[pm].manual ? `<div class="card pad mt" style="background:var(--brand-soft)"><b>Send ${money(sub - disc + fee, shop.currency)} by ${esc(PAY[pm].name)} to:</b><div style="font-size:24px;font-weight:800;margin:6px 0">${esc(shop.payments[pm])}</div><div class="small muted">Then type the reference / transaction ID from your SMS below. The shop checks it before sending your order.</div><label class="f">SMS reference</label><input class="in" name="ref" required placeholder="e.g. 8A21XK"></div>` : pm && PAY[pm].online ? `<p class="small muted mt">${ic('lock', 'sm')} You'll be sent to a secure payment page. We never see your card number.</p>` : pm === 'cod' ? `<p class="small muted mt">Pay the driver when your order arrives.</p>` : '';
      const ok = !ships.length || ships.includes('*') || ships.includes(f.country.value); $('#shipwarn').hidden = ok; $('#place').disabled = !ok;
    };
    f.onchange = (e) => { if (!['ref', 'code', 'payphone'].includes(e.target.name)) upd(); }; upd();
    $('#applyc').onclick = async () => {
      const code = f.code.value.trim().toUpperCase(); if (!code) return;
      const c = await api.coupon(code).catch(() => null); const msg = $('#cmsg');
      const bad = (t) => { disc = 0; coupon = null; msg.style.color = 'var(--bad)'; msg.textContent = t; upd(); };
      if (!c || !c.active) return bad('This code is not valid.');
      if (c.expires && c.expires < Date.now()) return bad('This code has expired.');
      if (c.maxUses && (c.used || 0) >= c.maxUses) return bad('This code has been used up.');
      if (sub < (c.minOrder || 0)) return bad('Spend at least ' + money(c.minOrder, shop.currency) + ' to use this code.');
      disc = Math.round(Math.min(sub, c.type === 'percent' ? sub * c.value / 100 : c.value) * 100) / 100; coupon = { code: c.code, discount: disc };
      msg.style.color = 'var(--ok)'; msg.textContent = `✓ ${c.code} applied — you save ${money(disc, shop.currency)}`; upd();
    };
    $('#geo').onclick = () => navigator.geolocation?.getCurrentPosition(p => { f.lat.value = p.coords.latitude.toFixed(5); f.lng.value = p.coords.longitude.toFixed(5); f.mapLink.value = `https://www.google.com/maps?q=${f.lat.value},${f.lng.value}`; toast('Location added', 'ok'); }, () => toast('Could not get your location — you can paste a map link', 'bad'), { enableHighAccuracy: true, timeout: 10000 });
    f.mapLink.onchange = () => { const pos = parseMapLink(f.mapLink.value); if (pos) { f.lat.value = pos.lat; f.lng.value = pos.lng; toast('Map location found ✓', 'ok'); } else if (f.mapLink.value && !isMapLink(f.mapLink.value)) toast('Use a Google Maps, Apple Maps or OpenStreetMap link', 'bad'); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f); const btn = $('#place'); btn.disabled = true; btn.textContent = 'Placing order…';
      try {
        const dm = d.dmethod, fee = feeFor(dm), pm = d.pmethod;
        if (!pm) throw new Error('Choose how to pay');
        const ord = await api.createOrder({
          shopId, sellerId: shop.ownerId, shopName: shop.name, buyerName: d.name, buyerPhone: d.phone, currency: shop.currency,
          items: g.items.map(i => ({ id: i.id, title: i.title, price: i.price, qty: i.qty, kind: i.kind || 'product', bookingAt: i.bookingAt || null })),
          subtotal: sub, deliveryFee: fee, discount: disc, coupon: coupon || null, total: Math.round((sub - disc + fee) * 100) / 100,
          address: { country: d.country, region: d.region || '', city: d.city, street: d.street, notes: d.notes || '', lat: d.lat ? +d.lat : null, lng: d.lng ? +d.lng : null, mapLink: (isMapLink(d.mapLink) || parseMapLink(d.mapLink)) ? d.mapLink : '' },
          delivery: { method: dm || 'pickup', fee }, payment: { method: pm, reference: d.ref || '', ...(PAY[pm].manual && auto ? { auto: true, phone: d.payphone || '' } : {}) },
          paymentStatus: PAY[pm].manual && !auto ? 'pending_verification' : 'unpaid',
        });
        api.updateProfile({ phone: d.phone, country: d.country, region: d.region || '', city: d.city, street: d.street, ...(d.mapLink ? { mapLink: d.mapLink, lat: d.lat ? +d.lat : null, lng: d.lng ? +d.lng : null } : {}) }).catch(() => {});
        cart.clearShop(shopId);
        if (PAY[pm].online) { toast('Opening secure payment…'); try { await api.startCardPayment(ord.id, PAY[pm].provider); } catch (e) { toast('Card payment is not available right now. Your order is saved — choose another way to pay with the store.', 'bad'); go('#/order/' + ord.id); return; } }
        if (PAY[pm].manual && auto) { await payFlow(ord, d.payphone); go('#/order/' + ord.id + '?thanks=1'); return; }
        toast('Order placed!', 'ok'); go('#/order/' + ord.id + '?thanks=1');
      } catch (err) { toast(err.message, 'bad'); btn.disabled = false; btn.textContent = 'Place order'; }
    };
  });
  return `<a class="muted small" href="#/cart">${ic('left', 'sm')} Back to cart</a><h1 class="mt">Checkout — ${esc(shop.name)}</h1>
  <form id="co" class="grid2 mt" style="align-items:start"><div>
    <div class="card pad"><h3>${ic('pin', 'sm')} Delivery address</h3>
      <div class="grid2" style="gap:10px"><div><label class="f">Full name</label><input class="in" name="name" required value="${esc(prof.name || '')}"></div>
      <div><label class="f">Phone</label><input class="in" name="phone" required type="tel" value="${esc(prof.phone || dialCode(prof.country || shop.country) + ' ')}"></div></div>
      <label class="f">Country</label><select class="in" name="country" required>${COUNTRIES.map(c => `<option value="${c.code}" ${(prof.country || S.country || shop.country) === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select>
      <p class="small" id="shipwarn" style="color:var(--bad)" hidden>${ic('x', 'sm')} This shop does not deliver to that country.</p>
      <div class="grid2" style="gap:10px"><div><label class="f">Region</label><div id="rg"></div></div><div><label class="f">City / town</label><input class="in" name="city" required value="${esc(prof.city || '')}"></div></div>
      <label class="f">Street, district, landmark</label><input class="in" name="street" required placeholder="e.g. Hodan, near KM4 junction" value="${esc(prof.street || '')}">
      <label class="f">Map link (optional)</label><input class="in" name="mapLink" inputmode="url" placeholder="Paste a Google Maps link" value="${esc(prof.mapLink || '')}">
      <label class="f">Notes for the driver (optional)</label><input class="in" name="notes" placeholder="Gate colour, best time to call…">
      <input type="hidden" name="lat" value="${esc(prof.lat ?? '')}"><input type="hidden" name="lng" value="${esc(prof.lng ?? '')}"><button type="button" class="btn ghost sm mt" id="geo">${ic('pin', 'sm')}Use my current location</button></div>
    <div class="card pad mt"><h3>${ic('truck', 'sm')} Delivery method</h3><div style="display:grid;gap:8px;margin-top:10px">${dOpts.map(([k, v], i) => `<label class="opt"><input type="radio" name="dmethod" value="${k}" ${i === 0 ? 'checked' : ''}>${ic(v.icon)}<span class="grow">${esc(v.name)}</span><b>${shop.delivery[k].fee ? money(shop.delivery[k].fee, shop.currency) : 'Free'}</b></label>`).join('') || '<p class="muted">The shop will contact you about delivery.</p>'}</div></div>
  </div><div>
    <div class="card pad"><h3>${ic('wallet', 'sm')} Payment</h3><div style="display:grid;gap:8px;margin-top:10px">${pOpts.map(([k, v], i) => `<label class="opt"><input type="radio" name="pmethod" value="${k}" ${i === 0 ? 'checked' : ''}>${ic(v.icon)}<span class="grow">${esc(v.name)}</span></label>`).join('') || '<p class="muted">This shop has not set up payments yet.</p>'}</div><div id="payinfo"></div></div>
    <div class="card pad mt"><h3>Summary</h3>${g.items.map(i => `<div class="row between small" style="margin:8px 0"><span>${esc(i.title)} × ${i.qty}${i.bookingAt ? '<br><span class="muted">' + fmtDate(i.bookingAt) + '</span>' : ''}</span><b>${money(i.price * i.qty, shop.currency)}</b></div>`).join('')}
      <div class="row mt" style="gap:8px"><input class="in" name="code" placeholder="Discount code" style="text-transform:uppercase"><button type="button" class="btn ghost" id="applyc">Apply</button></div><div class="small" id="cmsg" style="margin:6px 0"></div>
      <div class="row between" style="border-top:1px solid var(--line);padding-top:10px"><span>Delivery</span><b id="dfee"></b></div>
      <div class="row between" id="discrow" hidden style="color:var(--ok)"><span>Discount</span><b id="disc"></b></div><div class="small muted" id="freeo"></div>
      <div class="row between" style="font-size:20px;margin-top:8px"><span>Total</span><b id="tot"></b></div>
      <button class="btn block mt" id="place" ${pOpts.length ? '' : 'disabled'}>Place order</button><p class="small muted center">${ic('shield', 'sm')} Protected checkout</p></div>
  </div></form>`;
});

// ---------------- ORDERS ----------------
route(/^\/orders$/, async (m, q = {}) => {
  if (!S.user) return needLogin();
  const GR = { confirm: ['To confirm', ['pending']], processing: ['Processing', ['confirmed', 'packed']], shipping: ['On the way', ['out_for_delivery']], delivered: ['Delivered', ['delivered']], cancelled: ['Cancelled', ['cancelled']] };
  const ALL = await api.myOrders(); const O = q.s && GR[q.s] ? ALL.filter(o => GR[q.s][1].includes(o.status)) : ALL;
  return `<h1>My orders</h1><div class="chips mt" style="flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none"><a class="chip ${!q.s ? 'on' : ''}" href="#/orders">All (${ALL.length})</a>${Object.entries(GR).map(([k, [t, st]]) => `<a class="chip ${q.s === k ? 'on' : ''}" href="#/orders?s=${k}">${t} (${ALL.filter(o => st.includes(o.status)).length})</a>`).join('')}</div><div class="card mt">${O.length ? O.map(o => `<a class="li pad" style="padding:14px 18px" href="#/order/${esc(o.id)}"><div class="thumb" style="display:grid;place-items:center">${ic(STATUS[o.status]?.[2] || 'box')}</div><div class="grow"><b>${esc(shopLabel(o))}</b><div class="small muted">${o.items.length} item(s) · ${fmtDate(o.createdAt)}</div></div><div style="text-align:right">${statusTag(o.status)}<div><b>${money(o.total, o.currency)}</b></div></div></a>`).join('') : empty('No orders yet.')}</div>`;
});
// ---------------- PRINTABLE RECEIPT ----------------
route(/^\/receipt\/(.+)$/, async ([, id]) => {
  if (!S.user) return needLogin();
  const o = await api.order(id); if (!o) throw new Error('Order not found.');
  const cur = o.currency || 'USD', A = o.address || {}, st = S.settings || {};
  const no = id.slice(-6).toUpperCase(), when = fmtDate(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const disc = +(o.discount || 0), fee = +(o.deliveryFee || 0), sub = +(o.subtotal ?? (o.items || []).reduce((t, i) => t + i.price * i.qty, 0));
  after(() => { $('#rprint').onclick = () => window.print(); });
  return `<div class="rbar no-print"><a class="btn ghost" href="#/order/${esc(id)}">${ic('left', 'sm')} Back</a><button class="btn" id="rprint">${ic('receipt', 'sm')} Print / Save as PDF</button></div>
  <p class="small muted no-print center">To save a PDF: tap Print, then choose "Save as PDF" as the printer.</p>
  <article class="rcpt">
    <div class="r-h"><div class="r-brand"><span class="r-mk">${brandMark()}</span><div><b>${esc(st.brandName || APP.name)}</b><small>${esc(st.brandSub || APP.sub)}</small></div></div>
      <div class="r-title"><h2>RECEIPT</h2><span>#${esc(no)}</span></div></div>
    <div class="r-top"><div class="r-info">
    <div class="r-meta"><div><small>Date</small><b>${esc(when)}</b></div><div><small>Status</small><b>${esc(STATUS[o.status]?.[0] || o.status)}</b></div><div><small>Payment</small><b>${esc((PAY[o.payment?.method]?.name || o.payment?.method || '').split(' —')[0])}</b><span class="r-pay ${o.paymentStatus === 'paid' ? 'ok' : ''}">${esc(o.paymentStatus === 'paid' ? 'PAID' : o.paymentStatus === 'pending_verification' ? 'CHECKING' : 'NOT PAID')}</span></div></div>
    <div class="r-two"><div><small>Billed to</small><b>${esc(o.buyerName || S.user.name || '')}</b><div>${esc(o.buyerPhone || '')}</div><div>${esc(o.buyerEmail || '')}</div></div>
      <div><small>Deliver to</small><b>${esc([A.street, A.city].filter(Boolean).join(', '))}</b><div>${esc([A.region, countryName(A.country)].filter(Boolean).join(', '))}</div>${A.notes ? `<div>${esc(A.notes)}</div>` : ''}<div>${esc(VEHICLES[o.delivery?.method]?.name || '')}</div></div></div>
    </div>
    <aside class="r-qrs">${qrSvg(receiptLink(id), { size: 132, dark: '#1c1917', level: 'Q', label: 'Receipt QR code' })}<b>Scan to verify</b><span>Order #${esc(no)}</span></aside></div>
    <table class="r-t"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>
      ${(o.items || []).map(i => `<tr><td>${esc(i.title)}</td><td>${+i.qty}</td><td>${money(i.price, cur)}</td><td>${money(i.price * i.qty, cur)}</td></tr>`).join('')}</tbody></table>
    <div class="r-tot"><div><span>Subtotal</span><b>${money(sub, cur)}</b></div>${disc ? `<div><span>Discount${o.coupon?.code ? ' (' + esc(o.coupon.code) + ')' : ''}</span><b>−${money(disc, cur)}</b></div>` : ''}<div><span>Delivery</span><b>${money(fee, cur)}</b></div><div class="r-grand"><span>Total</span><b>${money(o.total, cur)}</b></div></div>
    ${o.sellerNote ? `<p class="r-note"><b>Note:</b> ${esc(o.sellerNote)}</p>` : ''}
    <div class="r-f"><b>Thank you for your order!</b><div>${esc([APP.address, APP.phone, APP.email].filter(Boolean).join(' · '))}</div><div>${esc(location.host)}</div></div>
  </article>`;
});

route(/^\/member\/(.+)$/, async ([, raw]) => {
  if (!S.user) return needLogin();
  const uid = decodeURIComponent(raw), me = S.user.uid === uid, staff = isAdmin() || S.user.role === 'seller';
  if (!me && !staff) return `<div class="empty">${ic('qr')}<h2>Hooyo Honey member card</h2><p class="muted">This QR code belongs to a member of the store. Only store staff can open member details.</p><a class="btn mt" href="#/">Go shopping</a></div>`;
  let u = null, O = [];
  try { u = me ? S.user : await api.getUser(uid); } catch (e) { return `<div class="empty">${ic('lock')}<h2>Admins only</h2><p class="muted">Sign in with the owner's admin account to open this member's details.</p></div>`; }
  if (!u) return `<div class="empty">${ic('qr')}<h2>Member not found</h2><p class="muted">This account may have been deleted.</p></div>`;
  u.uid = u.uid || uid;
  try { O = me ? await api.myOrders() : await api.ordersOf(uid); } catch (e) { O = []; }
  const spent = O.filter(o => o.status !== 'cancelled').reduce((t, o) => t + (+o.total || 0), 0);
  after(() => { $('#mqr') && ($('#mqr').onclick = () => memberQr(u)); $('#mscan') && ($('#mscan').onclick = scanQr); });
  const rows = [['user', 'Full name', u.name], ['send', 'Email', u.email], ['call', 'Phone', u.phone], ['pin', 'Address', fullAddr(u)], ['calendar', 'Member since', u.createdAt ? fmtDate(u.createdAt, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], ['tag', 'Member no.', memberNo(u)]].filter(r => r[2]);
  return `<div class="card pad mcard"><div class="row" style="gap:14px">${safeUrl(u.photo) ? `<img class="mav" src="${esc(safeUrl(u.photo))}" alt="">` : `<span class="mav">${esc((u.name || '?')[0])}</span>`}<div class="grow"><span class="tag ok">${ic('check', 'sm')} Verified member</span><h1 style="margin:6px 0 0">${esc(u.name || '')}</h1><div class="muted small">${esc(memberNo(u))} · ${esc(u.role === 'admin' ? 'Owner' : u.role === 'seller' ? 'Store manager' : 'Customer')}</div></div>
    <button class="pqr" id="mqr" aria-label="Show QR code">${qrSvg(memberLink(u), { size: 76, dark: '#1c1917', label: 'Member QR code' })}</button></div>
    <div class="wrows mt">${rows.map(([i, k, v]) => `<div>${ic(i, 'sm')}<span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="row wrapf mt" style="gap:8px">${u.phone ? `<a class="btn ghost sm" href="tel:${esc(u.phone)}">${ic('call', 'sm')}Call</a><a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(waLink(u.phone, 'Hello ' + (u.name || '').split(' ')[0] + ', this is ' + storeName() + '.'))}">${ic('send', 'sm')}WhatsApp</a>` : ''}${u.mapLink ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(u.mapLink)}">${ic('map', 'sm')}Open in Maps</a>` : ''}${staff ? `<button class="btn ghost sm" id="mscan">${ic('scan', 'sm')}Scan another</button>` : ''}</div></div>
  <div class="acc-stats mt"><a><b>${O.length}</b><span>${ic('receipt', 'sm')}Orders</span></a><a><b>${money(spent, O[0]?.currency || 'USD')}</b><span>${ic('wallet', 'sm')}Spent</span></a><a><b>${O.filter(o => o.status === 'delivered').length}</b><span>${ic('home', 'sm')}Delivered</span></a><a><b>${O.filter(o => !['delivered', 'cancelled'].includes(o.status)).length}</b><span>${ic('truck', 'sm')}Open</span></a></div>
  <div class="card pad mt"><h3 style="margin-top:0">Orders</h3>${O.map(o => `<a class="li" href="#/${me ? 'order' : 'receipt'}/${esc(o.id)}"><span class="gi sm">${ic(STATUS[o.status]?.[2] || 'box', 'sm')}</span><div class="grow"><b class="small">#${esc(o.id.slice(-6).toUpperCase())} · ${esc((o.items || []).map(i => i.title).join(', ').slice(0, 50))}</b><div class="small muted">${fmtDate(o.createdAt)} · ${statusTag(o.status)} ${payTag ? payTag(o.paymentStatus) : ''}</div></div><b>${money(o.total, o.currency)}</b></a>`).join('') || '<p class="muted small">No orders yet.</p>'}</div>`;
});

route(/^\/scan$/, async () => {
  if (!S.user) return needLogin();
  after(() => { $('#scgo').onclick = scanQr; scanQr(); });
  return `<div class="empty">${ic('scan')}<h2>Scan a QR code</h2><p class="muted">Scan a customer's member card or a receipt to open it.</p><button class="btn mt" id="scgo">${ic('scan', 'sm')}Start camera</button></div>`;
});

route(/^\/order\/(.+)$/, async ([, id], q) => {
  if (!S.user) return needLogin();
  const o = await api.order(id); if (!o) throw new Error('Order not found.');
  const shop = await api.shop(o.shopId).catch(() => null);
  const payAuto = PAY[o.payment?.method]?.manual && o.paymentStatus !== 'paid' && (o.currency || 'USD').toUpperCase() === 'USD' ? (await api.payReady().catch(() => ({}))).ready : false;
  after(() => { const b = $('#paynow'); if (b) b.onclick = async () => { await payFlow(o, o.payment?.phone || o.buyerPhone || S.user.phone || '', true); render(); }; });
  const steps = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
  const idx = o.status === 'cancelled' ? -1 : steps.indexOf(o.status);
  const myRv = o.status !== 'cancelled' ? await api.myReviews().catch(() => []) : [];
  const rated = Object.fromEntries(myRv.map(r => [r.listingId, r.rating]));
  after(() => {
    $$('.rateit').forEach(box => { let val = 0; const id_ = box.dataset.item;
      $$('[data-rs]', box).forEach(b => b.onclick = () => { val = +b.dataset.rs; $$('[data-rs]', box).forEach(x => x.classList.toggle('on', +x.dataset.rs <= val)); box.querySelector('.rmore').hidden = false; });
      const sb = box.querySelector('[data-rsend]'); if (sb) sb.onclick = async () => { if (!val) return toast('Tap the stars first', 'bad'); sb.disabled = true;
        try { await api.addReview({ listingId: id_, rating: val, text: (box.querySelector('input')?.value || '').trim().slice(0, 1000), orderId: o.id, verified: true }); toast('Thank you for rating!', 'ok'); render(true); } catch (e) { sb.disabled = false; toast(e.message, 'bad'); } };
    });
  });
  const d = o.delivery || {}; const v = VEHICLES[d.method] || VEHICLES.motorbike;
  if (q.thanks) after(() => { thanksCard(o); history.replaceState(null, '', '#/order/' + id); });
  after(() => { const c = $('#cancel'); if (c) c.onclick = async () => { if (await confirmBox('Cancel this order?')) { await api.updateOrder(id, { status: 'cancelled' }, 'Cancelled by buyer'); toast('Order cancelled'); render(); } }; });
  return `<a class="muted small" href="#/orders">${ic('left', 'sm')} My orders</a>
  <div class="row between wrapf mt"><h1>Order #${esc(id.slice(-6).toUpperCase())}</h1><div class="row">${statusTag(o.status)}${payTag(o.paymentStatus)}</div></div>
  <a class="rq-card mt" href="#/receipt/${esc(id)}"><div class="grow"><b>${ic('receipt', 'sm')} Your receipt</b><span>Order #${esc(id.slice(-6).toUpperCase())} · ${money(o.total, o.currency)}</span><span class="btn sm" style="margin-top:10px">${ic('receipt', 'sm')} Print receipt / Save PDF</span></div><div class="rq-code">${qrSvg(receiptLink(id), { size: 104, dark: '#1c1917', level: 'Q', label: 'Receipt QR code' })}<small>Scan to verify</small></div></a>
  ${o.status !== 'cancelled' ? `<div class="card pad mt"><div class="row between wrapf"><h3 style="margin:0">${ic('star', 'sm')} Rate your items</h3><a class="small" style="color:var(--brand);font-weight:600" href="#/feedback?order=${esc(id)}">${ic('send', 'sm')} Send feedback</a></div>
    <p class="small muted" style="margin:4px 0 6px">${o.status === 'delivered' ? 'Your order was delivered. How was it?' : 'Rate what you bought. Your stars help other customers.'}</p>
    ${(o.items || []).map(i => `<div class="rateit" data-item="${esc(i.id)}"><b class="small">${esc(i.title)}</b>${rated[i.id] ? `<span class="rdone">${'★'.repeat(rated[i.id])}<i>${'★'.repeat(5 - rated[i.id])}</i> You rated this</span>` : `<div class="fstars sm">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rs="${n}" aria-label="${n} stars">★</button>`).join('')}</div><div class="rmore row" hidden><input class="in" maxlength="300" placeholder="A few words (optional)"><button class="btn sm" data-rsend>${ic('check', 'sm')}Send</button></div>`}</div>`).join('')}</div>` : ''}
  <div class="card pad mt">${o.status === 'cancelled' ? `<p class="center" style="color:var(--bad)">${ic('x')} This order was cancelled.</p>` : `<div class="track"><div class="bar" style="width:${Math.max(0, idx) / 4 * 88}%"></div>${steps.map((s, i) => { const h = (o.history || []).filter(x => x.status === s).pop(); return `<div class="st ${i <= idx ? 'done' : ''} ${i === idx ? 'cur' : ''}"><span class="dot">${ic(STATUS[s][2], 'sm')}</span><span>${esc(STATUS[s][0])}</span>${h && i <= idx ? `<small class="muted" style="font-weight:500">${new Date(h.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>` : ''}</div>`; }).join('')}</div>`}</div>
  <div class="grid2 mt" style="align-items:start"><div>
    <div class="card pad"><h3>Delivery</h3><div class="vehicle mt"><div class="vi">${ic(v.icon, 'lg')}</div><div class="grow"><b>${esc(v.name)}</b>
      ${d.driverName ? `<div class="small">Driver: <b>${esc(d.driverName)}</b> ${d.driverPhone ? `· <a href="tel:${esc(d.driverPhone)}">${esc(d.driverPhone)}</a>` : ''}</div>` : '<div class="small muted">The shop will add the driver when your order leaves.</div>'}
      ${d.vehicle || d.plate ? `<div class="small">Vehicle: ${esc(d.vehicle || '')} ${d.plate ? `· Plate <b>${esc(d.plate)}</b>` : ''}</div>` : ''}${d.eta ? `<div class="small">Arrives: <b>${esc(d.eta)}</b></div>` : ''}</div></div>
      <div class="li mt">${ic('pin')}<div>${esc(o.address?.street || '')}<div class="small muted">${esc([o.address?.city, o.address?.region, countryName(o.address?.country)].filter(Boolean).join(', '))}</div>${o.address?.notes ? `<div class="small">“${esc(o.address.notes)}”</div>` : ''}</div></div>
      ${o.address?.lat ? mapEmbed(+o.address.lat, +o.address.lng) : ''}${o.address?.mapLink ? `<a class="small" style="color:var(--brand);font-weight:600" target="_blank" rel="noopener" href="${esc(o.address.mapLink)}">${ic('map', 'sm')} Open in Maps</a>` : ''}</div>
    <div class="card pad mt"><h3>History</h3>${(o.history || []).slice().reverse().map(h => `<div class="li"><span class="tag ${STATUS[h.status]?.[1] || ''}">${esc(STATUS[h.status]?.[0] || h.status)}</span><span class="grow small">${esc(h.note || '')}</span><span class="small muted">${fmtDate(h.at)}</span></div>`).join('')}</div>
  </div><div>
    <div class="card pad"><div class="row between"><h3>${esc(shopLabel(o))}</h3>${shop?.phone ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${waLink(shop.whatsapp || shop.phone, 'About my order #' + id.slice(-6).toUpperCase())}">${ic('whatsapp', 'sm')}Chat</a>` : ''}</div>
      ${o.items.map(i => `<div class="row between small" style="margin:10px 0"><span>${esc(i.title)} × ${i.qty}${i.bookingAt ? `<br><span class="tag violet">${ic('calendar', 'sm')} ${fmtDate(i.bookingAt)}</span>` : ''}</span><b>${money(i.price * i.qty, o.currency)}</b></div>`).join('')}
      <div class="row between small"><span>Delivery</span><b>${money(o.deliveryFee, o.currency)}</b></div>${o.discount ? `<div class="row between small" style="color:var(--ok)"><span>Discount ${esc(o.coupon?.code || '')}</span><b>−${money(o.discount, o.currency)}</b></div>` : ''}
      <div class="row between" style="font-size:20px;border-top:1px solid var(--line);margin-top:10px;padding-top:10px"><span>Total</span><b>${money(o.total, o.currency)}</b></div>
      <div class="li mt">${ic('wallet')}<div class="grow">${esc(PAY[o.payment?.method]?.name || o.payment?.method || '')}${o.payment?.reference ? `<div class="small muted">Ref: ${esc(o.payment.reference)}</div>` : ''}</div>${payTag(o.paymentStatus)}</div>
      ${o.paymentStatus !== 'paid' && PAY[o.payment?.method]?.manual && o.status !== 'cancelled' && o.buyerId === S.user.uid && payAuto ? `<button class="btn block mt" id="paynow">${ic('wallet', 'sm')}Pay ${money(o.total, o.currency)} now with ${esc(PAY[o.payment.method].name)}</button>` : ''}
      ${o.payment?.transactionId ? `<div class="small muted mt">${ic('check', 'sm')} Transaction ID <b class="mono">${esc(o.payment.transactionId)}</b>${o.payment.paidAt ? ' · ' + fmtDate(o.payment.paidAt) : ''}</div>` : ''}
      ${o.paymentStatus === 'unpaid' && PAY[o.payment?.method]?.online && S.settings.cardPayments === true && o.status !== 'cancelled' ? `<button class="btn block mt" data-act="pay" data-id="${esc(id)}" data-prov="${esc(PAY[o.payment.method].provider)}">${ic('lock', 'sm')}Pay now</button>` : ''}
      ${o.status === 'pending' && o.buyerId === S.user.uid ? `<button class="btn ghost block mt" id="cancel">Cancel order</button>` : ''}</div>
    <p class="small muted mt">Placed ${fmtDate(o.createdAt)} · Updated ${ago(o.updatedAt || o.createdAt)}</p></div></div>`;
});
window.payNow = async (id, provider) => { try { toast('Opening secure payment…'); await api.startCardPayment(id, provider); render(); } catch (e) { toast(e.message, 'bad'); } };

// ---------------- SERVICE REQUESTS ----------------
const PRODUCTS_W = ['Sidr honey', 'Qasil honey', 'Black seed honey', 'Honeycomb', 'Gift boxes (corporate / Eid)', 'Mixed order'];
export async function requestService() {
  if (!S.user) { toast('Please sign in first'); go('#/login?next=' + encodeURIComponent('#/wholesale')); return; }
  modal('Wholesale & weekly delivery', `<form id="rq">
    <label class="f">1. What do you need?</label><select class="in" name="product">${PRODUCTS_W.map(s => `<option>${esc(s)}</option>`).join('')}</select>
    <div class="grid2" style="gap:10px"><div><label class="f">2. Quantity</label><input class="in" name="qty" required placeholder="e.g. 20 trays, 10 kg"></div>
    <div><label class="f">How often?</label><select class="in" name="freq"><option>One time</option><option>Daily</option><option>Weekly</option><option>Monthly</option></select></div></div>
    <label class="f">Business name</label><input class="in" name="name" required value="${esc(S.user.name)}">
    <div class="grid2" style="gap:10px"><div><label class="f">Phone / WhatsApp</label><input class="in" name="phone" required value="${esc(S.user.phone || '')}"></div>
    <div><label class="f">Country</label><select class="in" name="country">${COUNTRIES.map(c => `<option value="${c.code}" ${(S.user.country || 'SO') === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select></div></div>
    <label class="f">Details</label><textarea class="in" name="details" required maxlength="3000" placeholder="Delivery address, preferred day and time, packaging…"></textarea>
    <button class="btn block mt" id="rqsend">${ic('send', 'sm')}3. Get my wholesale quote</button></form>`, (m, close) => {
    const f = m.querySelector('#rq');
    f.onsubmit = async (e) => { e.preventDefault(); const d = formData(f); m.querySelector('#rqsend').disabled = true;
      try { await api.createRequest({ shopId: APP.storeId, service: `${d.product} · ${d.freq}`, device: d.qty, details: `${d.details}\nCountry: ${countryName(d.country)}`, photos: [], handover: 'pickup', name: d.name, phone: d.phone }); toast('Request sent — we will reply with a price soon', 'ok'); close(); go('#/requests'); }
      catch (err) { toast(err.message, 'bad'); m.querySelector('#rqsend').disabled = false; } };
  });
}
window.requestService = requestService;
export const REQ = { new: ['Waiting for quote', 'warn'], quoted: ['Quote ready', 'blue'], accepted: ['Accepted', 'ok'], in_progress: ['In progress', 'violet'], done: ['Done', 'ok'], declined: ['Declined', 'bad'], cancelled: ['Cancelled', 'bad'] };
export const reqTag = (s) => `<span class="tag ${(REQ[s] || [])[1] || ''}">${esc((REQ[s] || [s])[0])}</span>`;
route(/^\/requests$/, async () => {
  if (!S.user) return needLogin();
  const R = await api.myRequests();
  after(() => {
    $('#newrq').onclick = () => requestService('');
    $$('[data-acc]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.acc.split(':'); await api.updateRequest(id, { status: st }); toast(st === 'accepted' ? 'Quote accepted — the shop will contact you' : 'Request cancelled', st === 'accepted' ? 'ok' : ''); render(); });
  });
  return `<div class="row between wrapf"><h1>${ic('truck')} Wholesale requests</h1><button class="btn" id="newrq">${ic('plus', 'sm')}New request</button></div>
  ${R.map(r => `<div class="card pad mt"><div class="row between wrapf"><div><b>${esc(r.service)}</b>${r.device ? ` · ${esc(r.device)}` : ''}<div class="small muted">${ago(r.createdAt)} · Quantity: ${esc(r.device || '')}</div></div>${reqTag(r.status)}</div>
    <p class="small" style="white-space:pre-wrap">${esc(r.details)}</p>${(r.photos || []).length ? `<div class="row wrapf">${r.photos.map(u => `<img src="${esc(safeUrl(u))}" style="width:60px;height:60px;object-fit:cover;border-radius:10px">`).join('')}</div>` : ''}
    ${r.quote ? `<div class="qcard" style="border-color:var(--brand)"><div class="row between"><b>Quote</b><span class="price-big" style="font-size:24px">${money(r.quote.price, r.quote.currency)}</span></div><div class="small">${esc(r.quote.time || '')}</div><div class="small muted">${esc(r.quote.note || '')}</div>
      ${r.status === 'quoted' ? `<div class="row mt"><button class="btn ok sm" data-acc="${esc(r.id)}:accepted">${ic('check', 'sm')}Accept quote</button><button class="btn ghost sm" data-acc="${esc(r.id)}:cancelled">Decline</button></div>` : ''}</div>` : r.status === 'new' ? `<div class="row mt"><button class="btn ghost sm" data-acc="${esc(r.id)}:cancelled">Cancel request</button></div>` : ''}</div>`).join('') || `<div class="card mt">${empty('No wholesale requests yet.')}</div>`}`;
});

// ---------------- SAVED ----------------
route(/^\/saved$/, async () => {
  const all = await allListings(); const L = saved.ids().map(id => all.find(l => l.id === id)).filter(Boolean);
  return `<h1>${ic('heart')} Saved items</h1><div class="grid mt">${L.map(productCard).join('') || empty('Tap the heart on any product to save it here.')}</div>`;
});

// ---------------- AUTH & ACCOUNT ----------------
// ---------------- WELCOME & THANK-YOU CARDS ----------------
const shopLabel = (o) => (o.shopId === APP.storeId || /joofane/i.test(o.shopName || '')) ? storeName() : (o.shopName || '');
const storeName = () => { const n = (S.settings.brandName || APP.name || '').trim(), sub = (S.settings.brandSub || '').trim(); const t = (x) => x.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); return t(sub && !n.toLowerCase().includes(sub.toLowerCase()) ? `${n} ${sub}` : n); };
// {name} {fullname} {store} — the store name always follows Branding (old default text is updated too)
const fill = (s, v) => String(s || '').replace(/Joofane Honey/g, '{store}').replace(/\{(\w+)\}/g, (_, k) => k === 'store' ? storeName() : (v[k] ?? ''));
const fullAddr = (u) => [u.street, u.city, u.region, countryName(u.country)].filter(Boolean).join(', ');
export const SKEP = '<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 35h30"/><path d="M11 35c0-3 1-5 2-6h22c1 1 2 3 2 6"/><path d="M13 29c0-3 1-5 3-6h16c2 1 3 3 3 6"/><path d="M16 23c0-3 2-6 4-7h8c2 1 4 4 4 7"/><path d="M20 16c0-3 2-6 4-7 2 1 4 4 4 7"/><path d="M21 35v-4a3 3 0 0 1 6 0v4"/></svg>';
export const brandMark = () => { const l = safeUrl(S.settings.logo); return l ? `<img src="${esc(l)}" alt="">` : SKEP; };
const cardBrand = () => `<span class="mk">${brandMark()}</span><div><b>${esc(S.settings.brandName || APP.name)}</b><small>${esc(S.settings.brandSub || APP.sub)}</small></div>`;
// ---------------- QR CODES (real, scannable) ----------------
// ---------------- REAL MOBILE MONEY: request → PIN on the phone → paid ----------------
export function payFlow(o, phone, ask) {
  return new Promise((done) => {
    const name = PAY[o.payment?.method]?.name || 'mobile money', amt = money(o.total, o.currency);
    const start = (num) => {
      const close = modal('Pay ' + amt, `<div class="payw"><div class="payw-ph">${ic('wallet')}<i></i><i></i></div>
        <h3>Check your phone</h3><p>A payment request for <b>${amt}</b> from <b>${esc(storeName())}</b> was sent to <b>${esc(num)}</b> (${esc(name)}).</p>
        <ol class="small muted"><li>Wait for the pop-up on your phone (a few seconds).</li><li>Check the amount and enter your <b>PIN</b>.</li><li>Keep this screen open — it updates by itself.</li></ol>
        <div class="payw-bar"><span></span></div></div>`, () => {}, { lock: true });
      api.waafiPay(o.id, num).then((r) => {
        close();
        if (r && r.ok) return modal('Payment received', `<div class="payok">${ic('check')}<h3>Paid ${esc(money(r.amount ?? o.total, o.currency))}</h3><p class="muted">Thank you! ${esc(storeName())} has received your money.</p>${r.transactionId ? `<div class="li">${ic('receipt', 'sm')}<span class="grow small">Transaction ID</span><b class="mono">${esc(r.transactionId)}</b></div>` : ''}</div><button class="btn block mt" data-close>${ic('check', 'sm')}Done</button>`, (m, c) => { m.querySelector('[data-close]').onclick = () => { c(); done(true); }; confetti(m); });
        const pend = r && r.pending;
        modal(pend ? 'Waiting for approval' : 'Payment not completed', `<div class="payno ${pend ? 'wait' : ''}">${ic(pend ? 'clock' : 'x')}<p>${esc(r?.error || 'The payment was not completed.')}</p></div>
          <div class="row mt" style="gap:8px">${pend ? '' : `<button class="btn grow" data-again>${ic('wallet', 'sm')}Try again</button>`}<button class="btn ghost grow" data-close>${pend ? 'OK' : 'Later'}</button></div>
          ${pend ? '' : `<p class="small muted center mt">You can also pay later from <b>My orders</b>.</p>`}`, (m, c) => {
          m.querySelector('[data-close]').onclick = () => { c(); done(false); };
          const ag = m.querySelector('[data-again]'); if (ag) ag.onclick = () => { c(); askNum(); };
        });
      }).catch((e) => { close(); toast(e.message, 'bad'); done(false); });
    };
    const askNum = () => modal('Pay ' + amt + ' with ' + name, `<form id="pf"><label class="f">${esc(name)} number</label><input class="in" name="n" type="tel" inputmode="tel" required value="${esc(phone || '')}" placeholder="61 xxx xxxx"><p class="small muted">A request comes to this phone — approve it with your PIN.</p><button class="btn block mt">${ic('send', 'sm')}Send payment request</button></form>`, (m, c) => {
      m.querySelector('#pf').onsubmit = (e) => { e.preventDefault(); const n = e.target.n.value.trim(); phone = n; c(); start(n); };
    });
    if (ask || !phone) askNum(); else start(phone);
  });
}
export const siteBase = () => location.origin + location.pathname.replace(/index\.html$/, '');
export const memberLink = (u) => `${siteBase()}#/member/${encodeURIComponent(u.uid)}`;
export const receiptLink = (id) => `${siteBase()}#/receipt/${encodeURIComponent(id)}`;
export const memberNo = (u) => u.memberNo ? '#' + u.memberNo : 'HY-' + String(u.uid || '').slice(-6).toUpperCase();
export function saveQrPng(svgEl, name) {
  const xml = new XMLSerializer().serializeToString(svgEl), img = new Image(), px = 1024;
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, px, px); const a = document.createElement('a'); a.download = name; a.href = c.toDataURL('image/png'); a.click(); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}
export function memberQr(u) {
  const link = memberLink(u);
  modal('My QR code', `<div class="qrcard"><div class="wtop">${cardBrand()}</div>
    <div class="qrbox">${qrSvg(link, { size: 230, dark: '#1c1917', level: 'H', label: 'Member QR code' })}<span class="qrmk">${brandMark()}</span></div>
    <b class="qrname">${esc(u.name || '')}</b><div class="qrno">Member ${esc(memberNo(u))}</div>
    <p class="small muted center">Show this code at the shop, on pick-up or to the driver. Staff scan it to open your account and orders.</p></div>
    <div class="row mt" style="gap:8px"><button class="btn ghost grow" data-save>${ic('download', 'sm')}Save image</button>${navigator.share ? `<button class="btn ghost grow" data-share>${ic('send', 'sm')}Share</button>` : ''}<button class="btn grow" data-close>${ic('check', 'sm')}Done</button></div>`, (m, close) => {
    m.querySelector('[data-close]').onclick = close;
    m.querySelector('[data-save]').onclick = () => saveQrPng(m.querySelector('svg.qr'), `hooyo-member-${memberNo(u).replace(/\W/g, '')}.png`);
    const sh = m.querySelector('[data-share]'); if (sh) sh.onclick = () => navigator.share({ title: 'My Hooyo Honey member card', url: link }).catch(() => {});
  });
}
// Scan a QR with the camera (Android Chrome and others with BarcodeDetector); otherwise explain the phone camera works too.
export function scanQr() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
    modal('Scan a QR code', `<p>Open your phone's <b>Camera</b> app and point it at the QR code on a receipt or member card — the link opens in the store.</p><button class="btn block mt" data-close>OK</button>`, (m, close) => { m.querySelector('[data-close]').onclick = close; });
    return;
  }
  let stream = null, stop = false;
  const close = modal('Scan a QR code', `<div class="scanbox"><video playsinline muted></video><i></i></div><p class="small muted center">Point the camera at a receipt or member QR code.</p>`, async (m) => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const v = m.querySelector('video'); v.srcObject = stream; await v.play();
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      const tick = async () => {
        if (stop || !document.body.contains(v)) { stream.getTracks().forEach(t => t.stop()); return; }
        try { const r = await det.detect(v); if (r[0]) { const raw = r[0].rawValue || ''; const h = raw.indexOf('#/'); stream.getTracks().forEach(t => t.stop()); stop = true; close();
          if (h >= 0 && /^(https?:\/\/)?[^#]*hooyo|^https?:\/\//.test(raw) && /#\/(member|receipt|order)\//.test(raw)) go(raw.slice(h)); else toast('Not a Hooyo Honey code: ' + raw.slice(0, 60), 'bad'); return; } } catch (e) {}
        requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { toast('Camera not allowed', 'bad'); }
  });
}
window.scanQr = scanQr;
export const CARD_DESIGNS = [['honey', 'Honey glow'], ['midnight', 'Midnight gold'], ['pearl', 'Pearl white'], ['aurora', 'Aurora'], ['ticket', 'Ticket'], ['royal', 'Royal frame']];
export function welcomeCard(u, again = false) {
  try { if (u?.uid) localStorage.setItem('jf_wc_' + u.uid, '1'); } catch (e) {}
  const c = { title: 'Welcome, {name}!', message: '', color: '#d97706', ...(S.settings.cards?.welcome || {}) };
  const first = (u.name || '').split(' ')[0], logo = safeUrl(S.settings.logo);
  const rows = [['user', 'Full name', u.name], ['send', 'Email', u.email], ['call', 'Phone', u.phone], ['pin', 'Address', fullAddr(u)], ['calendar', 'Registered', u.createdAt ? fmtDate(u.createdAt) : ''], ['tag', 'Member no.', u.uid ? memberNo(u) : '']].filter(r => r[2]);
  modal(again ? 'My welcome card' : 'Welcome!', `<div class="wcard d-${esc(c.design || 'honey')}" style="--c:${esc(c.color)}"><div class="wtop">${cardBrand()}<span class="grow"></span>${safeUrl(u.photo) ? `<img class="wav" src="${esc(safeUrl(u.photo))}" alt="">` : `<span class="wav">${esc(first[0] || '?')}</span>`}</div>
    <h2>${esc(fill(c.title, { name: first, fullname: u.name }))}</h2><p>${esc(fill(c.message, { name: first, fullname: u.name }))}</p>
    <div class="wrows">${rows.map(([i, k, v]) => `<div>${ic(i, 'sm')}<span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    ${u.mapLink ? `<a class="wmap" target="_blank" rel="noopener" href="${esc(u.mapLink)}">${ic('map', 'sm')} Open in Maps</a>` : ''}
    ${c.offer ? `<div class="woffer">${ic('tag', 'sm')} ${esc(c.offer)}</div>` : ''}
    ${u.uid ? `<div class="wqr"><div class="wqr-c">${qrSvg(memberLink(u), { size: 96, dark: '#1c1917', label: 'Member QR code' })}</div><div><b>Your member QR</b><span>Scan to open ${esc(first)}'s account · ${esc(memberNo(u))}</span></div></div>` : ''}</div>
    <div class="row mt" style="gap:8px">${u.uid ? `<button class="btn ghost grow" data-qr>${ic('qr', 'sm')}My QR code</button>` : ''}<button class="btn grow" data-close>${ic('check', 'sm')}${again ? 'Close' : 'Start shopping'}</button></div>`, (m, close) => { m.querySelector('[data-close]').onclick = close; const q = m.querySelector('[data-qr]'); if (q) q.onclick = () => { close(); memberQr(u); }; confetti(m); });
}
export function thanksCard(o) {
  const c = { title: 'Thank you, {name}!', message: '', color: '#16a34a', ...(S.settings.cards?.thanks || {}) };
  const first = (o.buyerName || S.user?.name || '').split(' ')[0];
  modal('Thank you!', `<div class="wcard d-${esc(c.design || 'honey')}" style="--c:${esc(c.color)}"><div class="wtop">${cardBrand()}</div><div class="wcheck">${ic('check', 'lg')}</div>
    <h2 class="center">${esc(fill(c.title, { name: first }))}</h2><p class="center">${esc(fill(c.message, { name: first }))}</p>
    <div class="wrows"><div>${ic('receipt', 'sm')}<span>Order</span><b>#${esc(o.id.slice(-6).toUpperCase())}</b></div><div>${ic('box', 'sm')}<span>Items</span><b>${o.items.reduce((s, i) => s + i.qty, 0)}</b></div><div>${ic('wallet', 'sm')}<span>Total</span><b>${money(o.total, o.currency)}</b></div><div>${ic('clock', 'sm')}<span>Time</span><b>${fmtDate(o.createdAt)}</b></div><div>${ic('pin', 'sm')}<span>Delivery</span><b>${esc([o.address?.street, o.address?.city, countryName(o.address?.country)].filter(Boolean).join(', '))}</b></div></div>
    <div class="steps5">${['Order placed', 'Confirmed', 'Packed', 'On the way', 'Delivered'].map((s, i) => `<span class="${i === 0 ? 'on' : ''}"><i>${i + 1}</i>${s}</span>`).join('')}</div></div>
    <button class="btn block mt" data-close>${ic('receipt', 'sm')}View my order</button>`, (m, close) => { m.querySelector('[data-close]').onclick = close; confetti(m); });
}
function confetti(root) {
  if (!document.documentElement.classList.contains('anim')) return;
  const box = root.closest('.modal') || root; const cols = ['#f59e0b', '#fbbf24', '#16a34a', '#2563eb', '#e11d48'];
  for (let i = 0; i < 36; i++) { const s = document.createElement('i'); s.className = 'conf'; s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * .4}s;transform:rotate(${Math.random() * 360}deg)`; box.appendChild(s); setTimeout(() => s.remove(), 2200); }
}

// ---------------- LANGUAGE & COUNTRY ----------------
export function langModal() {
  const cur = prefs.get().lang || 'en';
  modal('Language & country', `<div class="langs">${LANGS.map(l => `<button class="opt ${l.code === cur ? 'on' : ''}" data-lang="${l.code}"><span style="font-size:24px">${l.flag}</span><b class="grow">${esc(l.name)}</b>${l.code === cur ? ic('check') : ''}</button>`).join('')}</div>
    <label class="f mt">Country</label><select class="in" id="lcountry"><option value="">🌍 All countries</option>${COUNTRIES.map(c => `<option value="${c.code}" ${S.country === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select>
    <p class="small muted">Prices are shown in each shop's currency. Delivery options depend on your country.</p><button class="btn block mt" id="lsave">${ic('check', 'sm')}Save</button>`, (m, close) => {
    let pick = cur; m.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { pick = b.dataset.lang; m.querySelectorAll('[data-lang]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelector('#lsave').onclick = async () => { const c = m.querySelector('#lcountry').value; setCountry(c); prefs.set({ lang: pick }); if (S.user) await api.updateProfile({ lang: pick, ...(c ? { country: c } : {}) }).catch(() => {}); close(); location.reload(); };
  });
}
window.langModal = langModal;

// ---------------- AUTH ----------------
route(/^\/login$/, async (m, q) => {
  if (S.user) { go(q.next || '#/account'); return ''; }
  const next = q.next || '#/';
  after(() => {
    let mode = q.mode === 'up' ? 'up' : 'in'; const f = $('#auth');
    const rb = () => { const r = regionsOf(f.country.value); $('#srg').innerHTML = r.length ? `<select class="in" name="region"><option value="">—</option>${r.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : `<input class="in" name="region">`; if (!f.phone.value || /^\+\d+\s*$/.test(f.phone.value)) f.phone.value = dialCode(f.country.value) + ' '; };
    f.country.onchange = rb; rb();
    const paint = () => { $$('[data-mode]').forEach(a => a.classList.toggle('on', a.dataset.mode === mode)); $('#nm').hidden = mode !== 'up'; for (const k of ['name', 'phone', 'city']) f[k].required = mode === 'up'; $('#asub').textContent = mode === 'up' ? 'Create account' : 'Sign in'; f.password.autocomplete = mode === 'up' ? 'new-password' : 'current-password'; };
    $$('[data-mode]').forEach(a => a.onclick = (e) => { e.preventDefault(); mode = a.dataset.mode; paint(); }); paint();
    $('#sgeo').onclick = () => navigator.geolocation?.getCurrentPosition(p => { f.mapLink.value = `https://www.google.com/maps?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; toast('Location added', 'ok'); }, () => toast('Location not allowed — you can paste a map link', 'bad'), { enableHighAccuracy: true, timeout: 10000 });
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f), btn = $('#asub'); btn.disabled = true;
      try {
        if (mode === 'up') {
          if (d.mapLink && !isMapLink(d.mapLink) && !parseMapLink(d.mapLink)) throw new Error('Map link must be a Google Maps, Apple Maps or OpenStreetMap link');
          const pos = parseMapLink(d.mapLink);
          await api.signUp(d.name.trim(), d.email, d.password, { phone: d.phone.trim(), country: d.country, region: d.region || '', city: d.city.trim(), street: d.street.trim(), mapLink: d.mapLink.trim(), lat: pos?.lat ?? null, lng: pos?.lng ?? null, lang: prefs.get().lang || 'en' });
          setCountry(d.country); go(next); setTimeout(() => S.user && !document.querySelector('.wcard') && welcomeCard(S.user), 400);
        } else { await api.signIn(d.email, d.password); toast('Welcome!', 'ok'); go(next); }
      } catch (err) { toast(niceAuth(err), 'bad'); btn.disabled = false; }
    };
    $('#google').onclick = async () => { try { await api.googleSignIn(); go(next); } catch (err) { toast(niceAuth(err), 'bad'); } };
    $('#forgot').onclick = async (e) => { e.preventDefault(); if (!f.email.value) return toast('Type your email first'); try { await api.resetPassword(f.email.value); toast('Password reset email sent', 'ok'); } catch (err) { toast(niceAuth(err), 'bad'); } };
    $$('[data-demo]').forEach(b => b.onclick = async () => { await api.demoLogin(b.dataset.demo); go(b.dataset.demo === 'admin' ? '#/admin' : b.dataset.demo === 'seller' ? '#/dashboard' : next); });
  });
  const cc = S.country || APP.defaultCountry;
  return `<div class="card pad authcard"><div class="center"><span class="logo" style="justify-content:center"><span class="mk">${safeUrl(S.settings.logo) ? `<img src="${esc(safeUrl(S.settings.logo))}" alt="">` : ic('drop')}</span></span><h2 class="mt">Welcome to ${esc(S.settings.brandName || APP.name)}</h2><p class="muted">Order pure honey and track delivery</p></div>
  <div class="tabs mt"><a href="#" data-mode="in">Sign in</a><a href="#" data-mode="up">Create account</a></div>
  <form id="auth" autocomplete="on"><div id="nm">
    <label class="f">Full name</label><input class="in" name="name" autocomplete="name" maxlength="80" placeholder="e.g. Abdi Warsame Hassan">
    <div class="grid2" style="gap:10px"><div><label class="f">Country</label><select class="in" name="country" autocomplete="country">${COUNTRIES.map(c => `<option value="${c.code}" ${cc === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select></div><div><label class="f">Region</label><div id="srg"></div></div></div>
    <div class="grid2" style="gap:10px"><div><label class="f">City</label><input class="in" name="city" autocomplete="address-level2"></div><div><label class="f">Phone</label><input class="in" name="phone" type="tel" autocomplete="tel"></div></div>
    <label class="f">Street, house, landmark</label><input class="in" name="street" autocomplete="street-address" maxlength="160">
    <label class="f">Map link (optional)</label><div class="row" style="gap:8px"><input class="in" name="mapLink" inputmode="url" placeholder="Paste a Google Maps link"><button type="button" class="btn ghost" id="sgeo" aria-label="Use my current location">${ic('pin', 'sm')}</button></div></div>
  <label class="f">Email</label><input class="in" name="email" type="email" required autocomplete="email">
  <label class="f">Password</label><input class="in" name="password" type="password" required minlength="6" autocomplete="current-password">
  <button class="btn block mt" id="asub">Sign in</button></form>
  <div class="row between small mt"><a href="#" id="forgot" class="muted">Forgot password?</a><a href="#" data-act="lang" class="muted">${ic('globe', 'sm')} Language</a></div>
  <button class="btn ghost block mt" id="google"><b style="color:#4285f4">G</b> Continue with Google</button>
  ${api.mode === 'demo' ? `<div class="card pad mt" style="background:var(--brand-soft);border:0"><b class="small">Try the demo as:</b><div class="row wrapf mt"><button class="btn sm" data-demo="customer">${ic('user', 'sm')}Customer</button><button class="btn sm ok" data-demo="seller">${ic('store', 'sm')}Store manager</button><button class="btn sm warn" data-demo="admin">${ic('shield', 'sm')}Owner (admin)</button></div></div>` : ''}</div>`;
});
const niceAuth = (e) => { const c = e.code || ''; return c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') ? 'Wrong email or password.' : c.includes('email-already') ? 'This email already has an account.' : c.includes('weak-password') ? 'Password must be at least 6 characters.' : c.includes('popup') ? 'Sign-in window was closed.' : c.includes('too-many') ? 'Too many tries. Wait a few minutes.' : (e.message || 'Something went wrong'); };

// ---------------- ACCOUNT ----------------
route(/^\/account$/, async () => {
  if (!S.user) return needLogin();
  const u = S.user;
  const [shops, O, all] = await Promise.all([api.myShops().catch(() => []), api.myOrders().catch(() => []), allListings().catch(() => [])]);
  const G = [['confirm', 'To confirm', 'receipt', ['pending']], ['processing', 'Processing', 'box', ['confirmed', 'packed']], ['shipping', 'On the way', 'truck', ['out_for_delivery']], ['delivered', 'Delivered', 'home', ['delivered']], ['cancelled', 'Cancelled', 'x', ['cancelled']]];
  const pts = Math.floor(O.filter(o => o.status !== 'cancelled').reduce((t, o) => t + (+o.total || 0), 0) * 10);
  const byId = (ids) => ids.map(id => all.find(l => l.id === id)).filter(Boolean);
  const recL = byId(recent.ids()).slice(0, 12), savL = byId(saved.ids()).slice(0, 12);
  const accExtra = `
  <div class="acc-stats mt">${[['receipt', 'Orders', O.length, '#/orders'], ['heart', 'Saved', saved.ids().length, '#/saved'], ['history', 'Viewed', recent.ids().length, '#/recent'], ['star', 'Points', pts.toLocaleString('en-US'), '#/orders']].map(([i, t, v, h]) => `<a href="${h}"><b>${v}</b><span>${ic(i, 'sm')}${t}</span></a>`).join('')}</div>
  <div class="card pad mt"><div class="row between"><h3 style="margin:0">My orders</h3><a class="small" style="color:var(--brand);font-weight:600" href="#/orders">View all ${ic('right', 'sm')}</a></div>
    <div class="ostat">${G.map(([k, t, i, st]) => { const n = O.filter(o => st.includes(o.status)).length; return `<a href="#/orders?s=${k}"><span class="oi">${ic(i)}${n ? `<i>${n}</i>` : ''}</span>${t}</a>`; }).join('')}</div>
    ${O.slice(0, 3).map(o => `<a class="li" href="#/order/${esc(o.id)}"><span class="gi sm">${ic(STATUS[o.status]?.[2] || 'box', 'sm')}</span><div class="grow"><b class="small">${esc((o.items || []).map(i => i.title).join(', ').slice(0, 60))}</b><div class="small muted">${fmtDate(o.createdAt)} · ${statusTag(o.status)}</div></div><b>${money(o.total, o.currency)}</b></a>`).join('') || '<p class="muted small" style="margin:10px 0 0">No orders yet. <a style="color:var(--brand);font-weight:600" href="#/browse">Start shopping</a></p>'}</div>
  ${recL.length ? `<div class="sec-h mt2"><h2>${ic('history')} Recently viewed</h2><a href="#/recent">See all</a></div><div class="hscroll">${recL.map(productCard).join('')}</div>` : ''}
  ${savL.length ? `<div class="sec-h mt2"><h2>${ic('heart')} Saved for later</h2><a href="#/saved">See all</a></div><div class="hscroll">${savL.map(productCard).join('')}</div>` : ''}
  <h3 class="mt2">Services</h3>`;
  after(() => {
    const f = $('#prof'); const rb = () => { const r = regionsOf(f.country.value); $('#prg').innerHTML = r.length ? `<select class="in" name="region"><option value="">—</option>${r.map(x => `<option ${x === u.region ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input class="in" name="region" value="${esc(u.region || '')}">`; };
    f.country.onchange = rb; rb();
    $('#pgeo').onclick = () => navigator.geolocation?.getCurrentPosition(p => { f.mapLink.value = `https://www.google.com/maps?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; toast('Location added — press Save', 'ok'); }, () => toast('Location not allowed', 'bad'), { enableHighAccuracy: true, timeout: 10000 });
    f.onsubmit = async (e) => { e.preventDefault(); const d = formData(f); if (d.mapLink && !isMapLink(d.mapLink) && !parseMapLink(d.mapLink)) return toast('Use a Google Maps, Apple Maps or OpenStreetMap link', 'bad'); const pos = parseMapLink(d.mapLink); await api.updateProfile({ ...d, lat: pos?.lat ?? null, lng: pos?.lng ?? null }); paintUser(); toast('Saved', 'ok'); render(); };
    $('#out').onclick = async () => { go('#/'); await api.signOut(); toast('Signed out'); };
    $('#wcard').onclick = () => welcomeCard(S.user, true);
    $('#myqr').onclick = () => memberQr(S.user); $('#pqr').onclick = () => memberQr(S.user);
    $('#scanq') && ($('#scanq').onclick = scanQr);
    bindUploader('upPhoto', async (file) => { const url = await api.uploadImage(file, 320); await api.updateProfile({ photo: url }); S.user.photo = url; paintUser(); return url; });
    $('#cam').onchange = async (e) => { const file = e.target.files[0]; if (!file) return; try { const url = await api.uploadImage(file, 320); await api.updateProfile({ photo: url }); S.user.photo = url; paintUser(); toast('Photo updated', 'ok'); render(); } catch (err) { toast(err.message, 'bad'); } };
  });
  return `<div class="card pad prof-head">${uploaderHTML('upPhoto', u.photo, true, 'Change photo')}<div class="grow"><h1>Hi, ${esc(u.name.split(' ')[0])}</h1><div class="muted">${esc(u.email)}</div>
    <div class="small muted">Member since ${u.createdAt ? fmtDate(u.createdAt, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</div>
    <div class="row wrapf mt"><span class="tag ${u.role === 'admin' ? 'warn' : u.role === 'seller' ? 'ok' : 'blue'}">${esc(u.role === 'admin' ? 'Owner' : u.role === 'seller' ? 'Store manager' : 'Customer')}</span><button class="btn ghost sm" id="wcard">${ic('sparkle', 'sm')}My welcome card</button><button class="btn ghost sm" id="myqr">${ic('qr', 'sm')}My QR code</button>${isAdmin() || u.role === 'seller' ? `<button class="btn ghost sm" id="scanq">${ic('scan', 'sm')}Scan QR</button>` : ''}<label class="btn ghost sm">${ic('upload', 'sm')}Take photo<input type="file" accept="image/*" capture="user" id="cam" hidden></label><a class="btn ghost sm" href="#/settings">${ic('settings', 'sm')}Settings</a></div></div><button class="pqr" id="pqr" aria-label="My QR code">${qrSvg(memberLink(u), { size: 76, dark: '#1c1917', label: 'Member QR code' })}<small>${esc(memberNo(u))}</small></button></div>
  ${accExtra}
  <div class="kpis mt"><a class="kpi" href="#/orders"><div class="k">${ic('receipt', 'sm')}My orders</div><div class="v">${ic('right')}</div></a>
    ${shops.length || isAdmin() ? `<a class="kpi" href="#/dashboard" style="border-color:var(--brand)"><div class="k">${ic('store', 'sm')}Store dashboard</div><div class="v">${ic('right')}</div></a>` : ''}
    <a class="kpi" href="#/calendar"><div class="k">${ic('calendar', 'sm')}Calendar</div><div class="v">${ic('right')}</div></a>
    <a class="kpi" href="#/feedback" style="border-color:var(--or)"><div class="k">${ic('send', 'sm')}Send feedback</div><div class="v">${ic('right')}</div></a>
    <a class="kpi" href="#/requests"><div class="k">${ic('truck', 'sm')}Wholesale requests</div><div class="v">${ic('right')}</div></a>
    <a class="kpi" href="#/saved"><div class="k">${ic('heart', 'sm')}Saved items</div><div class="v">${saved.ids().length}</div></a>
    <a class="kpi" href="#/recent"><div class="k">${ic('history', 'sm')}Recently viewed</div><div class="v">${recent.ids().length}</div></a>
    ${isAdmin() ? `<a class="kpi" href="#/admin" style="border-color:var(--warn)"><div class="k">${ic('shield', 'sm')}Admin manager</div><div class="v">${ic('right')}</div></a>` : ''}</div>
  <form id="prof" class="card pad mt" style="max-width:720px"><h3>Profile</h3>
    <div class="grid2" style="gap:10px"><div><label class="f">Full name</label><input class="in" name="name" value="${esc(u.name)}" required maxlength="80"></div><div><label class="f">Phone</label><input class="in" name="phone" type="tel" value="${esc(u.phone || '')}"></div></div>
    <label class="f">Email</label><input class="in" value="${esc(u.email)}" disabled>
    <div class="grid2" style="gap:10px"><div><label class="f">Country</label><select class="in" name="country">${COUNTRIES.map(c => `<option value="${c.code}" ${(u.country || S.country || APP.defaultCountry) === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select></div><div><label class="f">Region</label><div id="prg"></div></div></div>
    <div class="grid2" style="gap:10px"><div><label class="f">City</label><input class="in" name="city" value="${esc(u.city || '')}"></div><div><label class="f">Street, house, landmark</label><input class="in" name="street" value="${esc(u.street || '')}" maxlength="160"></div></div>
    <label class="f">Map link (optional)</label><div class="row" style="gap:8px"><input class="in" name="mapLink" inputmode="url" value="${esc(u.mapLink || '')}" placeholder="Paste a Google Maps link"><button type="button" class="btn ghost" id="pgeo" aria-label="Use my current location">${ic('pin', 'sm')}</button></div>
    ${u.lat ? `<div class="mt">${mapEmbed(+u.lat, +u.lng)}</div>` : ''}${u.mapLink ? `<a class="small" style="color:var(--brand);font-weight:600" target="_blank" rel="noopener" href="${esc(u.mapLink)}">${ic('map', 'sm')} Open in Maps</a>` : ''}
    <div class="row mt"><button class="btn">Save</button><span class="grow"></span><button type="button" class="btn ghost" id="out">${ic('logout', 'sm')}Sign out</button></div></form>`;
});

// ---------------- FEEDBACK (choices, stars, message, hand-written note) ----------------
export const FB_TYPES = [['praise', '😊', 'Praise'], ['idea', '💡', 'Suggestion'], ['order', '📦', 'Order & delivery'], ['product', '🍯', 'Product quality'], ['app', '📱', 'App problem'], ['complaint', '⚠️', 'Complaint']];
const FB_STATUS = { new: ['New', 'warn'], read: ['Seen', 'blue'], resolved: ['Resolved', 'ok'] };
export function fbItem(x, admin = false) {
  const T = FB_TYPES.find(t => t[0] === x.type) || ['', '💬', 'Feedback'];
  return `<div class="card pad mt fbi" data-fb="${esc(x.id)}"><div class="row between wrapf"><b>${T[1]} ${esc(T[2])}</b><span class="row" style="gap:6px">${x.rating ? `<span class="fbst">${'★'.repeat(x.rating)}<i>${'★'.repeat(5 - x.rating)}</i></span>` : ''}<span class="tag ${FB_STATUS[x.status || 'new'][1]}">${FB_STATUS[x.status || 'new'][0]}</span></span></div>
    <div class="small muted">${admin ? `${esc(x.name || '')} · ${esc(x.email || '')} · ` : ''}${fmtDate(x.createdAt)}${x.orderId ? ` · <a style="color:var(--brand)" href="#/${admin ? 'receipt' : 'order'}/${esc(x.orderId)}">Order #${esc(x.orderId.slice(-6).toUpperCase())}</a>` : ''}</div>
    ${x.text ? `<p style="margin:8px 0 0;white-space:pre-wrap">${esc(x.text)}</p>` : ''}
    ${safeUrl(x.drawing) ? `<img class="fbdraw" src="${esc(safeUrl(x.drawing))}" alt="Hand-written note">` : ''}
    ${x.reply ? `<div class="fbreply">${ic('send', 'sm')}<div><b class="small">Reply from the store</b><p style="margin:2px 0 0">${esc(x.reply)}</p></div></div>` : ''}
    ${admin ? `<div class="row wrapf mt" style="gap:6px"><button class="btn ghost sm" data-fbs="read">${ic('eye', 'sm')}Seen</button><button class="btn ghost sm" data-fbs="resolved">${ic('check', 'sm')}Resolved</button><button class="btn sm" data-fbr>${ic('send', 'sm')}Reply</button><button class="btn ghost sm" data-fbd>${ic('trash', 'sm')}Delete</button></div>` : ''}</div>`;
}
route(/^\/feedback$/, async (m, q = {}) => {
  if (!S.user) return needLogin();
  const [mine, orders] = await Promise.all([api.myFeedback().catch(() => []), api.myOrders().catch(() => [])]);
  after(() => {
    const f = $('#fbf'); let rating = 0;
    $$('[data-fs]', f).forEach(b => b.onclick = () => { rating = +b.dataset.fs; $$('[data-fs]', f).forEach(x => x.classList.toggle('on', +x.dataset.fs <= rating)); });
    const cv = $('#pad'), ctx = cv.getContext('2d'); let down = false, dirty = false, last = null, pen = '#1c1917';
    const fit = () => { const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * 2); cv.height = Math.round(r.height * 2); ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, cv.width, cv.height); dirty = false; };
    fit();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 2, (e.clientY - r.top) * 2]; };
    cv.onpointerdown = (e) => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); };
    cv.onpointermove = (e) => { if (!down) return; const p = pos(e); ctx.strokeStyle = pen; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; dirty = true; };
    cv.onpointerup = cv.onpointercancel = () => { down = false; };
    $('#padclr').onclick = fit;
    $$('[data-pc]').forEach(b => b.onclick = () => { pen = b.dataset.pc; $$('[data-pc]').forEach(x => x.classList.toggle('on', x === b)); });
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f);
      if (!d.type) return toast('Choose what your feedback is about', 'bad');
      if (!(d.text || '').trim() && !dirty) return toast('Write a message or write by hand', 'bad');
      let drawing = '';
      if (dirty) { const c2 = document.createElement('canvas'), sc = Math.min(1, 700 / cv.width); c2.width = Math.round(cv.width * sc); c2.height = Math.round(cv.height * sc); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); drawing = c2.toDataURL('image/jpeg', .72); }
      const b = f.querySelector('button[type=submit]'); b.disabled = true;
      try { await api.sendFeedback({ type: d.type, rating, text: (d.text || '').trim().slice(0, 2000), orderId: d.orderId || '', ...(drawing ? { drawing } : {}) }); toast('Thank you! We received your feedback', 'ok'); render(); }
      catch (err) { b.disabled = false; console.error(err); toast(err.code === 'permission-denied' ? 'Feedback is not switched on yet: the store needs to update its database rules.' : err.message, 'bad'); }
    };
  });
  return `<h1>Feedback</h1><p class="muted">Tell us what you think. We read every message and reply here.</p>
  <form id="fbf" class="card pad mt" style="max-width:720px">
    <h3 style="margin-top:0">What is it about?</h3>
    <div class="fbtypes">${FB_TYPES.map(([k, e, t]) => `<label class="fbt"><input type="radio" name="type" value="${k}" ${q.type === k ? 'checked' : ''}><span><b>${e}</b>${t}</span></label>`).join('')}</div>
    <h3 class="mt2">How was your experience?</h3>
    <div class="fstars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-fs="${n}" aria-label="${n} stars">★</button>`).join('')}</div>
    ${orders.length ? `<label class="f mt2">About an order (optional)</label><select class="in" name="orderId"><option value="">—</option>${orders.slice(0, 20).map(o => `<option value="${esc(o.id)}" ${q.order === o.id ? 'selected' : ''}>#${esc(o.id.slice(-6).toUpperCase())} · ${fmtDate(o.createdAt)} · ${money(o.total, o.currency)}</option>`).join('')}</select>` : ''}
    <label class="f mt2">Your message</label><textarea class="in" name="text" rows="4" maxlength="2000" placeholder="Write your feedback…"></textarea>
    <div class="row between wrapf mt2"><h3 style="margin:0">${ic('edit', 'sm')} Or write by hand</h3><div class="row" style="gap:6px">${['#1c1917', '#e8540c', '#2563eb'].map((c, i) => `<button type="button" class="pcol ${i ? '' : 'on'}" data-pc="${c}" style="background:${c}" aria-label="Pen colour"></button>`).join('')}<button type="button" class="btn ghost sm" id="padclr">${ic('trash', 'sm')}Clear</button></div></div>
    <canvas id="pad" class="fbpad" aria-label="Write with your finger"></canvas>
    <p class="small muted" style="margin:6px 0 0">Write or draw with your finger or a pen.</p>
    <button class="btn block mt" type="submit">${ic('send', 'sm')} Send feedback</button></form>
  ${mine.length ? `<h3 class="mt2">My feedback</h3>${mine.map(x => fbItem(x)).join('')}` : ''}`;
});

// ---------------- PAGES (About, FAQ, Terms, Privacy) ----------------
const PAGES = { about: 'About us', faq: 'Help & FAQ', terms: 'Terms', privacy: 'Privacy' };
route(/^\/page\/(\w+)$/, async ([, k]) => {
  const txt = S.settings.pages?.[k]; if (!PAGES[k]) throw new Error('Page not found');
  return `<div class="card pad" style="max-width:780px;margin:0 auto"><h1>${esc(PAGES[k])}</h1>${String(txt || 'Coming soon.').split('\n').map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
});

// ---------------- SETTINGS ----------------
async function permState(name) { try { const r = await navigator.permissions.query({ name }); return r.state; } catch (e) { return name === 'notifications' && 'Notification' in window ? (Notification.permission === 'default' ? 'prompt' : Notification.permission === 'granted' ? 'granted' : 'denied') : 'prompt'; } }
const permTag = (s) => s === 'granted' ? '<span class="tag ok">Allowed</span>' : s === 'denied' ? '<span class="tag bad">Blocked</span>' : '<span class="tag">Not asked yet</span>';
route(/^\/settings$/, async () => {
  const p = prefs.get(); const lang = LANGS.find(l => l.code === (p.lang || 'en'));
  const [pn, pl, pc] = await Promise.all([permState('notifications'), permState('geolocation'), permState('camera')]);
  after(() => {
    $$('[data-theme-set]').forEach(b => b.onclick = () => { prefs.set({ theme: b.dataset.themeSet }); render(); });
    $$('[data-accent]').forEach(b => b.onclick = () => { prefs.set({ accent: b.dataset.accent }); render(); });
    for (const k of ['glass', 'motion', 'alerts']) $('#s_' + k).onchange = (e) => { prefs.set({ [k]: e.target.checked }); toast('Saved', 'ok'); };
    $('#s_lang').onclick = langModal;
    const blocked = () => toast('Blocked — allow it in your phone or browser settings for this site', 'bad');
    $('#p_notif').onclick = async () => { if (!('Notification' in window)) return toast('This browser has no notifications', 'bad'); const r = await Notification.requestPermission(); if (r === 'granted') { toast('Notifications on', 'ok'); try { new Notification(S.settings.brandName || 'Hooyo Honey', { body: 'Notifications are working ✓', icon: 'icons/icon-192.png' }); } catch (e) {} } else blocked(); render(); };
    $('#p_loc').onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(() => { toast('Location allowed', 'ok'); render(); }, (e) => { e.code === 1 ? blocked() : toast('Could not read location', 'bad'); render(); }, { timeout: 10000 }) : toast('No location on this device', 'bad');
    $('#p_cam').onclick = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach(t => t.stop()); toast('Camera allowed', 'ok'); } catch (e) { e.name === 'NotAllowedError' ? blocked() : toast('No camera available here', 'bad'); } render(); };
    $('#p_photo').onchange = (e) => { if (e.target.files.length) toast('Photos can be chosen ✓', 'ok'); };
    $('#s_clear').onclick = () => { recent.clear(); toast('History cleared'); };
    $('#s_reset').onclick = () => { try { localStorage.removeItem('jf_prefs'); } catch (e) {} prefs.apply(); render(); toast('Settings reset'); };
  });
  const row = (icn, t, d, ctl) => `<div class="set-row"><span class="gi">${ic(icn)}</span><div class="grow"><b>${t}</b><div class="small muted">${d}</div></div>${ctl}</div>`;
  const sw = (id, on) => `<label class="sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></label>`;
  return `<h1>${ic('settings')} Settings</h1><p class="muted">Make the app look and work the way you like.</p>
  <div class="grid2 mt" style="align-items:start"><div>
  <div class="card pad"><h3>Appearance</h3>
    ${row('sun', 'Theme', 'Light, dark, night or follow your phone', `<div class="seg">${[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark'], ['night', 'sparkle', 'Night'], ['auto', 'refresh', 'Auto']].map(([v, i, t]) => `<button data-theme-set="${v}" class="${p.theme === v ? 'on' : ''}">${ic(i, 'sm')}${t}</button>`).join('')}</div>`)}
    <div class="set-row" style="flex-wrap:wrap"><span class="gi">${ic('sparkle')}</span><div class="grow"><b>Accent colour</b><div class="small muted">Buttons, links and highlights</div></div>
      <div class="swatches"><button data-accent="" class="${!p.accent ? 'on' : ''}" title="Store colour" style="background:conic-gradient(${S.settings.brandColor || '#d97706'} 0 50%,#fff 0)"></button>${Object.entries(ACCENTS).map(([k, [c]]) => `<button data-accent="${k}" class="${p.accent === k ? 'on' : ''}" title="${k}" style="background:${c}"></button>`).join('')}</div></div>
    ${row('grid', 'Glass effect', 'Frosted see-through cards and menus', sw('s_glass', p.glass))}
    ${row('sparkle', 'Animations', 'Smooth motion, animated bees and honey', sw('s_motion', p.motion))}
    ${row('globe', 'Language & country', `${lang?.flag || '🌍'} ${esc(lang?.name || 'English')} · ${S.country ? flag(S.country) + ' ' + esc(countryName(S.country)) : 'All countries'}`, `<button class="btn ghost sm" id="s_lang">Change</button>`)}</div>
  </div><div>
  <div class="card pad"><h3>Permissions</h3><p class="small muted" style="margin:0 0 6px">Like a phone app: allow only what you want. You can change these any time in your phone or browser settings.</p>
    ${row('bell', 'Notifications', 'Order updates, reminders and offers ' + permTag(pn), `<button class="btn ghost sm" id="p_notif">${pn === 'granted' ? 'Test' : 'Allow'}</button>`)}
    ${row('pin', 'Location', 'Fill your delivery address with one tap ' + permTag(pl), `<button class="btn ghost sm" id="p_loc">Allow</button>`)}
    ${row('upload', 'Camera', 'Take your profile photo ' + permTag(pc), `<button class="btn ghost sm" id="p_cam">Allow</button>`)}
    ${row('grid', 'Photos', 'Choose pictures from your gallery (asked when you pick one)', `<label class="btn ghost sm">Choose<input type="file" accept="image/*" id="p_photo" hidden></label>`)}</div>
  <div class="card pad mt"><h3>Notifications & privacy</h3>
    ${row('bell', 'In-app alerts', 'Show pop-up messages in the app', sw('s_alerts', p.alerts))}
    ${row('history', 'Recently viewed', 'Clear the products you looked at', `<button class="btn ghost sm" id="s_clear">Clear</button>`)}
    ${row('refresh', 'Reset settings', 'Go back to the store defaults', `<button class="btn ghost sm" id="s_reset">Reset</button>`)}
    ${S.user ? row('user', 'My profile', 'Name, photo, phone and address', `<a class="btn sm" href="#/account">Open</a>`) : ''}
    ${isAdmin() ? row('shield', 'Admin manager', 'Everything about the store', `<a class="btn sm" href="#/admin">Open</a>`) : ''}
    ${row('lock', 'Privacy', 'How we use your data', `<a class="btn ghost sm" href="#/page/privacy">Read</a>`)}</div></div></div>`;
});

route(/^\/sell(?:\/(.+))?$/, (m) => !S.user ? needLogin() : (isAdmin() || S.user.role === 'seller') ? viewSell(m[1]) : `<div class="empty">${ic('lock')}<h2>Store staff only</h2></div>`);
route(/^\/dashboard(?:\/([^/]+))?(?:\/([^/]+))?$/, (m) => S.user ? viewDashboard(m[1], m[2]) : needLogin());
route(/^\/admin(?:\/([^/]+))?$/, (m) => !S.user ? needLogin() : isAdmin() ? viewAdmin(m[1]) : `<div class="empty">${ic('lock')}<h2>Admins only</h2></div>`);
route(/^\/calendar$/, () => viewCalendar());
route(/^\/clock$/, () => viewClock());

// ---------------- boot ----------------
async function boot() {
  theme.apply(); prefs.apply();
  const T = (p, ms, msg) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error(msg)), ms))]);
  S.settings = {}; shell(); paintBrand();
  setupI18n(prefs.get().lang || 'en');
  const fail = (e) => { view().innerHTML = `${errorBox(e)}<div style="text-align:center;margin:14px"><button class="btn" data-act="reload">${ic('history', 'sm')} Try again</button></div>`; };
  view().innerHTML = '<div class="card pad" style="text-align:center;margin:40px auto;max-width:420px"><div class="spin"></div><p class="muted">Loading the store…</p></div>';
  try { await T(api.init(), 20000, 'The app could not connect to Firebase. Check your internet connection and try again.'); } catch (e) { console.error(e); fail(e); return; }
  S.settings = await T(api.settings(), 3000, 'settings timeout').catch(() => ({})); setCategories(S.settings.categories); paintBrand();
  addEventListener('jf:fresh', (ev) => { clearTimeout(freshT); if (ev.detail?.key === 'settings' && ev.detail.value) { S.settings = { ...S.settings, ...ev.detail.value }; setCategories(S.settings.categories); paintBrand(); } S.cache.t = 0; const h = location.hash || '#/'; const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); if (!busy && !document.querySelector('.modal-bg, .drawer') && /^#\/($|browse|p\/|wholesale|\?)/.test(h)) freshT = setTimeout(() => render(true), 250); });
  api.reviews().then((RV) => { const m = {}, n = {}; for (const r of RV) { m[r.listingId] = (m[r.listingId] || 0) + r.rating; n[r.listingId] = (n[r.listingId] || 0) + 1; } window.__ratings = Object.fromEntries(Object.keys(m).map(k => [k, m[k] / n[k]])); }).catch(() => {});
  if (S.settings.announcement) $('#ann').textContent = S.settings.announcement;
  onData(() => { S.cache.t = 0; });
  let first = true;
  api.onAuth((u) => {
    S.user = u; paintUser(); mergeAccountLists(u);
    if (first) { first = false; render(); } else render(true);
    // every new account gets the big welcome card once (email or Google sign-up)
    try { if (u && u.createdAt && Date.now() - u.createdAt < 15 * 60000 && !localStorage.getItem('jf_wc_' + u.uid)) setTimeout(() => S.user && !document.querySelector('.wcard') && welcomeCard(S.user), 900); } catch (e) {}
  });
  window.addEventListener('hashchange', render);
  paintVisitors(); setInterval(tickClocks, 1000); tickClocks();
  startReminderWatch(); initAI();
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a) return; e.preventDefault();
    if (a.dataset.act === 'lang') langModal(); else if (a.dataset.act === 'reload') location.reload(); else if (a.dataset.act === 'pay') window.payNow?.(a.dataset.id, a.dataset.prov); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-ai]')) { e.preventDefault(); window.openAI?.(); } });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-quick]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const l = (await allListings()).find(x => x.id === b.dataset.quick); if (!l) return;
    cart.add(l, 1); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 500); toast(l.title + ' added', 'ok');
  }, true);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();

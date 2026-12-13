import { api } from './data.js';
import { money, countryName } from './geo.js';
import { $, esc, ic, cat, imgOf, CATEGORIES } from './ui.js';
import { S, allListings, cart, recent } from './state.js';

// Somali → English words so the helper understands both languages
const SO = { malab: 'honey', ukun: 'egg', ukunta: 'egg', caano: 'milk', hilib: 'meat', taleefan: 'phone', telefoon: 'phone', mobilka: 'phone', gaari: 'car', baabuur: 'car', dhar: 'clothes', dirac: 'dirac', macawis: 'macawis', cunto: 'food', bariis: 'rice', sonkor: 'sugar', saliid: 'oil', qalab: 'parts', laptop: 'laptop', kombiyuutar: 'laptop', dawo: 'pharmacy', adeeg: 'service', hagaajin: 'repair', jaban: 'repair', raqiis: 'cheap' };
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s.]/gu, ' ').split(/\s+/).filter(Boolean).map(w => SO[w] || w);
const STOP = new Set('i want need buy find show me a an the for some do you have any please looking where is to of in on and with under below than less cheap price how much what are can get wax waxaan rabaa raba doonayaa iga iib ii keen ma haysaan maxaa yahay ah iyo'.split(' '));

async function localAnswer(text) {
  const t = text.toLowerCase(), words = norm(text);
  const has = (...k) => k.some(x => t.includes(x));
  if (has('wholesale', 'jumlad', 'hotel', 'restaurant', 'makhaayad', 'weekly', 'toddobaad', 'bulk', 'ganacsi', 'business'))
    return { text: 'We supply hotels, shops and restaurants with pure Sidr and Qasil honey — weekly, weekly or monthly. Send a wholesale request and we reply with a price and delivery schedule.', actions: [['Request wholesale price', '#/wholesale']] };
  if (has('ship', 'abroad', 'dibad', 'sweden', 'usa', 'uk', 'dubai', 'courier', 'international'))
    return { text: 'Yes — honey and gift boxes ship worldwide by international courier, sealed and safely packed. In Mogadishu we deliver within about 2 hours.', actions: [['Shipping info', '#/shipping']] };
  if (has('pure', 'real', 'saafi', 'dhab', 'fake', 'been'))
    return { text: 'Our honey is raw and pure: never heated, never mixed with sugar, and lab-tested every harvest. Sidr and Qasil come from the mountains of Sanaag and Woqooyi Galbeed.' };
  if (has('track', 'where is my order', 'dalab', 'order status', 'my order'))
    return { text: S.user ? 'Here are your orders. Open one to see the live status, the driver, the vehicle and plate number.' : 'Sign in to see your orders and track the delivery.', actions: [['My orders', '#/orders']] };
  if (has('pay', 'lacag', 'evc', 'zaad', 'sahal', 'waafi', 'card', 'stripe', 'flutterwave', 'paystack'))
    return { text: 'You can pay with EVC Plus, ZAAD, Sahal or WAAFI (send to the shop\'s number, then type the SMS reference), by card through Stripe, Flutterwave or Paystack, or cash on delivery — depending on what each shop accepts.' };
  if (has('deliver', 'gaarsiin', 'truck', 'shipping', 'country', 'wadan'))
    return { text: 'Each shop sets its own delivery: pick-up, motorbike, car or truck, with its fee, and the countries it delivers to. At checkout choose your country and region — you\'ll see if the shop delivers there.' };
  if (has('remind', 'xasuusi', 'calendar', 'jadwal'))
    return { text: 'Use the Calendar to add reminders (restock, call a supplier, a booking). Turn on alerts and you\'ll get a notification on time.', actions: [['Open calendar', '#/calendar']] };
  if (has('time', 'saac', 'clock')) return { text: 'It is ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' here. See every city on the world clock.', actions: [['World clock', '#/clock']] };
  if (has('cart', 'basket')) { const n = cart.count(); return { text: n ? `You have ${n} item(s) in your cart.` : 'Your cart is empty.', actions: [['Open cart', '#/cart']] }; }
  if (/^(hi|hello|salaam|asc|assalamu|hey|nabad)/.test(t)) return { text: 'Salaam! Looking for honey, honeycomb, a gift box or wholesale supply? Ask me anything.' };
  // product search
  const all = await allListings();
  const max = (t.match(/(?:under|below|less than|ka yar)\s*\$?\s*(\d+(?:\.\d+)?)/) || [])[1];
  const keys = words.filter(w => !STOP.has(w) && !/^\d/.test(w) && w.length > 1);
  const catHit = CATEGORIES.find(c => keys.some(k => c.name.toLowerCase().includes(k)));
  let hits = all.filter(l => { const hay = `${l.title} ${l.description} ${l.brand || ''} ${l.shopName} ${cat(l.category).name} ${l.region || ''} ${countryName(l.country)}`.toLowerCase(); return keys.some(k => hay.includes(k.replace(/s$/, ''))); });
  if (!hits.length && catHit) hits = all.filter(l => l.category === catHit.id);
  if (max) hits = hits.filter(l => l.price <= +max);
  if (S.country) hits.sort((a, b) => (b.country === S.country) - (a.country === S.country));
  hits.sort((a, b) => keys.filter(k => b.title.toLowerCase().includes(k)).length - keys.filter(k => a.title.toLowerCase().includes(k)).length);
  if (hits.length) return { text: `I found ${hits.length} match${hits.length > 1 ? 'es' : ''}${max ? ' under ' + max : ''}. Cheapest: ${money(Math.min(...hits.map(h => h.price)), hits[0].currency)}.`, items: hits.slice(0, 4), actions: [['See all results', '#/browse?q=' + encodeURIComponent(keys.join(' '))]] };
  return { text: 'I couldn\'t find that yet. Try another word (e.g. "Sidr", "Qasil", "honeycomb", "gift box"), or ask about shipping, wholesale or payment.', actions: [['Browse everything', '#/browse']] };
}

export function initAI() {
  document.body.insertAdjacentHTML('beforeend', `<button class="ai-fab" id="aifab" aria-label="AI helper">${ic('sparkle')}</button>
  <section class="ai-panel" id="aip" aria-label="AI helper"><div class="ai-head">${ic('bot')}<div class="grow"><b>Honey helper</b><div class="small" style="opacity:.85">Products, delivery & wholesale · English / Somali</div></div><button class="x" id="aix" style="background:rgba(255,255,255,.18);color:#fff">${ic('x', 'sm')}</button></div>
  <div class="ai-body" id="aib"></div>
  <div class="ai-sugg">${['Sidr honey', 'Honey under 25', 'Ship to Sweden?', 'Wholesale honey', 'Track my order'].map(s => `<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  <form class="ai-in" id="aif"><input name="q" placeholder="Ask anything… / Wax i weydii…" autocomplete="off" maxlength="500"><button class="btn" aria-label="Send">${ic('send', 'sm')}</button></form></section>`);
  const p = $('#aip'), body = $('#aib'), hist = [];
  const add = (who, html) => { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; };
  const open = () => { p.classList.add('open'); if (!body.children.length) add('bot', esc(`Salaam${S.user ? ' ' + S.user.name.split(' ')[0] : ''}! I'm the Joofane Honey helper. Ask me about our honey ("malab"), honeycomb, prices, worldwide shipping, wholesale or your order.`)); setTimeout(() => $('#aif').q.focus(), 50); };
  window.openAI = open;
  $('#aifab').onclick = () => p.classList.contains('open') ? p.classList.remove('open') : open();
  $('#aix').onclick = () => p.classList.remove('open');
  const ask = async (q) => {
    add('me', esc(q)); hist.push({ role: 'user', text: q });
    const typing = add('bot', '<span class="typing"><span></span><span></span><span></span></span>');
    let reply = null;
    if (api.mode === 'firebase') {
      const all = await allListings().catch(() => []);
      const ctx = all.slice(0, 80).map(l => `${l.id}|${l.title}|${l.price} ${l.currency}|${l.shopName}|${countryName(l.country)}`).join('\n');
      reply = await api.askAI(hist.slice(-8), { listings: ctx, country: S.country, user: S.user ? S.user.name : null });
    }
    let r;
    if (reply) { r = { text: reply, items: [] }; const ids = [...reply.matchAll(/\[\[([\w-]+)\]\]/g)].map(m => m[1]); if (ids.length) { const all = await allListings(); r.items = ids.map(id => all.find(l => l.id === id)).filter(Boolean); r.text = reply.replace(/\[\[[\w-]+\]\]/g, ''); } }
    else r = await localAnswer(q);
    typing.innerHTML = esc(r.text) + (r.items || []).map(l => `<a class="mini" href="#/p/${esc(l.id)}"><span class="thumb">${imgOf(l)}</span><span class="grow"><b class="small">${esc(l.title)}</b><br><span class="small">${money(l.price, l.currency)} · ${esc(l.shopName)}</span></span></a>`).join('') + (r.actions || []).map(([t, h]) => `<a class="chip mt" style="margin-top:8px;margin-right:6px" href="${esc(h)}">${esc(t)} ${ic('right', 'sm')}</a>`).join('');
    hist.push({ role: 'model', text: r.text });
    body.scrollTop = body.scrollHeight;
  };
  $('#aif').onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); if (q) { e.target.q.value = ''; ask(q); } };
  p.addEventListener('click', (e) => { const s = e.target.closest('[data-s]'); if (s) ask(s.dataset.s); if (e.target.closest('a[href^="#"]') && innerWidth < 720) p.classList.remove('open'); });
}

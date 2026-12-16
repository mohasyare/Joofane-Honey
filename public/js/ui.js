import { money, flag, countryName } from './geo.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Escape every piece of user text before it goes into HTML (stops script injection)
export const esc = (v) => String(v ?? '').replace(/[&<>"'`]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
export const safeUrl = (u) => { u = String(u || ''); return /^(https:|data:image\/|blob:|img\/[\w\-/]+\.(jpg|jpeg|png|webp)$)/i.test(u) ? u : ''; };

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L22 7H6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
  truck: '<path d="M1 6h13v10H1z"/><path d="M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  car: '<path d="M5 16H3v-4l2-5h14l2 5v4h-2"/><path d="M3 12h18"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/><path d="M9.5 16.5h5"/>',
  bike: '<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 10h6l3.5 7"/><path d="M9 10 8 7H5"/><path d="M15 10l-2-4h3"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 20 3-6 3 3v4"/><path d="M8 11l2-4 4 1 2 4"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 4v4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1.2"/><circle cx="15" cy="14" r="1.2"/><path d="M2 13v3M22 13v3"/>',
  sparkle: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  wallet: '<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15v13H5a2 2 0 0 1-2-2V5"/><circle cx="16" cy="13.5" r="1.3"/>',
  right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9.5 13.5c1.2 1.2 3.8 1.2 5 0"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  leaf: '<path d="M5 21c0-9 5-15 16-16-1 11-7 16-16 16z"/><path d="M5 21 14 12"/>',
  egg: '<path d="M12 3c-4 0-7 6-7 11a7 7 0 0 0 14 0c0-5-3-11-7-11z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  shirt: '<path d="M8 3 3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="m9 9 6 6"/>',
  cow: '<path d="M5 8c-2 0-3-2-3-3 2 0 3 1 4 2M19 8c2 0 3-2 3-3-2 0-3 1-4 2"/><path d="M6 7h12v8a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z"/><circle cx="10" cy="15" r=".8"/><circle cx="14" cy="15" r=".8"/>',
  basket: '<path d="M3 10h18l-2 10H5z"/><path d="m8 10 3-6M16 10l-3-6M9 14v3M15 14v3M12 14v3"/>',
  whatsapp: '<path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 9.5c.3 2 2.3 4 4.5 4.6l1.2-1.2 2 .9c-.2 1.2-1.3 1.9-2.4 1.7-3.1-.5-5.9-3.3-6.3-6.4-.1-1 .6-2 1.7-2.2l.9 2z"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-3.5 3.8-5.5 7-5.5s6 2 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4.3 1.5 5 4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 21v-5h-5"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  map: '<path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3z"/><path d="M9 3v15M15 6v15"/>',
  download: '<path d="M12 4v12m-5-5 5 5 5-5"/><path d="M4 20h16"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8c-2-4-6-4-6-1.5S9 8 12 8c3 0 6-.5 6-2.5S14 4 12 8z"/>',
  hex: '<path d="M12 2 20.5 7v10L12 22 3.5 17V7z"/><path d="M12 8l3.5 2v4L12 16l-3.5-2v-4z"/>',
};
export const ic = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.box}</svg>`;

export const CATEGORIES = [
  { id: 'honey', name: 'Honey', icon: 'drop', c1: '#f59e0b', c2: '#b45309' },
  { id: 'comb', name: 'Honeycomb & Raw', icon: 'hex', c1: '#fbbf24', c2: '#d97706' },
  { id: 'gifts', name: 'Gift Boxes & Bundles', icon: 'gift', c1: '#e11d48', c2: '#9f1239' },
  { id: 'wholesale', name: 'Wholesale', icon: 'truck', c1: '#16a34a', c2: '#14532d' },
  { id: 'services', name: 'Services', icon: 'wrench', c1: '#7c3aed', c2: '#4f46e5' },
];
export const ICONS = Object.keys(P);
// apply categories edited by the admin (kept in settings)
export function setCategories(list) { if (!Array.isArray(list) || !list.length) return; CATEGORIES.splice(0, CATEGORIES.length, ...list); }
// read a coordinate pair out of a Google/Apple/OSM map link
export function parseMapLink(url) {
  const s = String(url || ''); const m = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|ll|query|destination|daddr)=(-?\d+\.\d+)(?:%2C|,)\s*(-?\d+\.\d+)/i) || s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/) || s.match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (!m) return null; const lat = +m[1], lng = +m[2]; return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
export const isMapLink = (u) => /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\.com|www\.openstreetmap\.org)/i.test(String(u || ''));
export const cat = (id) => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
export const grad = (c) => `linear-gradient(135deg,${c.c1},${c.c2})`;

export const VEHICLES = {
  pickup: { name: 'Pick up at store', icon: 'walk' },
  motorbike: { name: 'Motorbike (bajaaj / boda)', icon: 'bike' },
  car: { name: 'Car delivery', icon: 'car' },
  truck: { name: 'Truck (big & wholesale)', icon: 'truck' },
  courier: { name: 'International courier (worldwide)', icon: 'globe' },
};
export const PAY = {
  card: { name: 'Card — Visa / Mastercard (Stripe)', icon: 'card', online: true, provider: 'stripe' },
  flutterwave: { name: 'Flutterwave — cards & mobile money (Africa)', icon: 'card', online: true, provider: 'flutterwave' },
  paystack: { name: 'Paystack — cards & bank (Africa)', icon: 'card', online: true, provider: 'paystack' },
  evc: { name: 'EVC Plus', icon: 'wallet', manual: true },
  zaad: { name: 'ZAAD', icon: 'wallet', manual: true },
  sahal: { name: 'Sahal', icon: 'wallet', manual: true },
  waafi: { name: 'WAAFI', icon: 'wallet', manual: true },
  cod: { name: 'Cash on delivery', icon: 'cash' },
};
export const STATUS = {
  pending: ['Order placed', 'warn', 'receipt'], confirmed: ['Confirmed', 'blue', 'check'], packed: ['Packed', 'violet', 'box'],
  out_for_delivery: ['On the way', 'blue', 'truck'], delivered: ['Delivered', 'ok', 'home'], cancelled: ['Cancelled', 'bad', 'x'],
};
export const PSTATUS = { unpaid: ['Not paid', 'bad'], pending_verification: ['Checking payment', 'warn'], paid: ['Paid', 'ok'], refunded: ['Refunded', 'violet'] };
export const statusTag = (s) => { const v = STATUS[s] || [s, '']; return `<span class="tag ${v[1]}">${esc(v[0])}</span>`; };
export const payTag = (s) => { const v = PSTATUS[s] || [s, '']; return `<span class="tag ${v[1]}">${esc(v[0])}</span>`; };

export function placeholder(l) {
  const c = cat(l.category);
  return `<div class="ph" style="background:${grad(c)}">${ic(c.icon)}<b>${esc(l.shopName || '')}</b></div>`;
}
export const imgOf = (l, cls = '') => safeUrl(l.images?.[0]) ? `<img class="${cls}" src="${esc(safeUrl(l.images[0]))}" alt="${esc(l.title)}" loading="lazy">` : placeholder(l);

// price right now (flash sale aware) — the server uses the same rule
export const onSale = (l) => l.salePrice != null && l.saleEnds > Date.now() && l.salePrice < l.price;
export const effPrice = (l) => onSale(l) ? l.salePrice : l.price;
export const wasPrice = (l) => onSale(l) ? l.price : (l.oldPrice > l.price ? l.oldPrice : 0);
export const stars = (r, size = 14) => `<span class="stars" style="--s:${size}px" aria-label="${(+r || 0).toFixed(1)} of 5">${[1, 2, 3, 4, 5].map(i => `<i style="--f:${Math.max(0, Math.min(1, r - i + 1)) * 100}%"></i>`).join('')}</span>`;
export function productCard(l) {
  const now = effPrice(l), was = wasPrice(l), off = was ? Math.round((1 - now / was) * 100) : 0;
  return `<a class="pc" href="#/p/${esc(l.id)}">
    <div class="im">${imgOf(l)}${off ? `<span class="off">${onSale(l) ? '⚡ ' : ''}-${off}%</span>` : ''}${l.kind === 'service' ? `<span class="svc tag violet">${ic('calendar', 'sm')}Book</span>` : ''}</div>
    <div class="bd"><div class="tt">${esc(l.title)}</div>
      <div><span class="pr">${money(now, l.currency)}</span>${off ? `<span class="old">${money(was, l.currency)}</span>` : ''}${l.unit && l.unit !== 'piece' && l.unit !== 'service' ? `<span class="muted small"> / ${esc(l.unit)}</span>` : ''}</div>
      <div class="meta"><span>${flag(l.country)} ${esc(l.region || countryName(l.country))}</span><span>${ic('eye', 'sm')} ${fmtNum(l.views || 0)}</span></div></div>
    ${(window.__ratings || {})[l.id] ? `<span class="rchip">★ ${window.__ratings[l.id].toFixed(1)}</span>` : ''}
    ${l.kind !== 'service' && (l.stock ?? 1) > 0 ? `<button class="qadd" data-quick="${esc(l.id)}" aria-label="Add ${esc(l.title)} to cart">${ic('plus')}</button>` : ''}</a>`;
}
export function shopAvatar(s, size = 52) {
  const c = cat(s.type), logo = safeUrl(s.logo);
  return `<div class="av" style="width:${size}px;height:${size}px;background:${s.color || ''};background-image:${s.color ? 'none' : grad(c)}">${logo ? `<img src="${esc(logo)}" alt="">` : esc((s.name || '?')[0])}</div>`;
}
export function shopCard(s) {
  return `<a class="sc" href="#/s/${esc(s.id)}">${shopAvatar(s)}<div class="grow" style="min-width:0"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.name)}</div>
    <div class="muted small">${esc(cat(s.type).name)}</div><div class="small">${flag(s.country)} ${esc(s.city || '')}${s.city ? ', ' : ''}${esc(countryName(s.country))}</div></div>${ic('right', 'sm')}</a>`;
}
export const fmtNum = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
export const fmtDate = (t, opts) => new Date(t).toLocaleString('en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' days ago'; };

export function toast(msg, type = '') {
  try { if (type !== 'bad' && JSON.parse(localStorage.getItem('jf_prefs') || '{}').alerts === false && !/saved|uploaded|placed|sent|signed/i.test(msg)) return; } catch (e) {}
  const t = document.createElement('div'); t.className = 'toast ' + type; t.innerHTML = (type === 'ok' ? ic('check') : type === 'bad' ? ic('x') : ic('bell')) + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
}
export function modal(title, body, onMount, opts = {}) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="mh"><h3>${esc(title)}</h3>${opts.lock ? '' : `<button class="x" aria-label="Close">${ic('x')}</button>`}</div><div class="mb">${body}</div></div>`;
  const close = () => bg.remove();
  if (!opts.lock) { bg.addEventListener('click', e => { if (e.target === bg) close(); }); bg.querySelector('.x').onclick = close; }
  document.body.appendChild(bg); onMount && onMount(bg.querySelector('.mb'), close); return close;
}
export const confirmBox = (text) => new Promise(res => {
  modal('Please confirm', `<p>${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-n>Cancel</button><button class="btn bad" data-y>Yes</button></div>`, (m, close) => {
    m.querySelector('[data-n]').onclick = () => { close(); res(false); }; m.querySelector('[data-y]').onclick = () => { close(); res(true); };
  });
});
export const formData = (form) => Object.fromEntries(new FormData(form).entries());
export const mapEmbed = (lat, lng) => (lat && lng) ? `<iframe class="map" loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.006},${+lng + 0.01},${+lat + 0.006}&layer=mapnik&marker=${lat},${lng}"></iframe>` : '';
export const mapLink = (lat, lng, q) => lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : `https://www.google.com/maps/search/${encodeURIComponent(q || '')}`;
export const waLink = (phone, text) => `https://wa.me/${String(phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(text || '')}`;

// ---- image uploader (logo, profile photo): click or drop a picture
export const uploaderHTML = (id, url, round = false, label = 'Upload') => `<label class="up-prev ${round ? 'round' : ''}" id="${id}" title="${esc(label)}">${safeUrl(url) ? `<img src="${esc(safeUrl(url))}" alt="">` : `<span class="muted">${ic('upload', 'lg')}</span>`}<span class="ov">${esc(label)}</span><input type="file" accept="image/*" hidden></label>`;
export function bindUploader(id, onFile) {
  const box = document.getElementById(id); if (!box) return;
  const run = async (file) => {
    if (!file || !file.type.startsWith('image/')) return toast('Please choose a picture', 'bad');
    if (file.size > 8 * 1024 * 1024) return toast('Picture is too big (max 8 MB)', 'bad');
    box.classList.add('busy'); let p = 0; const t = setInterval(() => { p = Math.min(95, p + 7); box.style.setProperty('--p', p + '%'); }, 80);
    try { const url = await onFile(file); box.querySelector('img, span.muted')?.remove(); box.insertAdjacentHTML('afterbegin', `<img src="${esc(safeUrl(url))}" alt="">`); toast('Uploaded', 'ok'); }
    catch (e) { toast(e.message, 'bad'); } finally { clearInterval(t); box.classList.remove('busy'); }
  };
  box.querySelector('input').onchange = (e) => run(e.target.files[0]);
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.style.borderColor = 'var(--brand)'; });
  box.addEventListener('drop', (e) => { e.preventDefault(); run(e.dataTransfer.files[0]); });
}

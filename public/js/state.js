// Shared state: signed-in user, cart, recently viewed, theme
import { api } from './data.js';
import { effPrice } from './ui.js';

const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
export const S = { user: null, settings: {}, country: LS.get('jf_country', ''), cache: {} };

// ---- cart (kept per shop because each shop delivers and gets paid separately)
export const cart = {
  items: () => LS.get('jf_cart', []),
  save(a) { LS.set('jf_cart', a); document.dispatchEvent(new Event('cart')); },
  add(l, qty = 1, bookingAt) {
    const a = cart.items(); const key = l.id + (bookingAt || '');
    const f = a.find(i => i.key === key);
    if (f) f.qty = Math.min(f.qty + qty, l.kind === 'service' ? 1 : (l.stock || 999));
    else a.push({ key, id: l.id, shopId: l.shopId, shopName: l.shopName, title: l.title, price: effPrice(l), currency: l.currency, qty, kind: l.kind, bookingAt: bookingAt || null, image: l.images?.[0] || '', category: l.category, unit: l.unit });
    cart.save(a);
  },
  setQty(key, q) { const a = cart.items(); const f = a.find(i => i.key === key); if (f) { f.qty = Math.max(1, q); cart.save(a); } },
  remove(key) { cart.save(cart.items().filter(i => i.key !== key)); },
  clearShop(shopId) { cart.save(cart.items().filter(i => i.shopId !== shopId)); },
  count: () => cart.items().reduce((s, i) => s + i.qty, 0),
  byShop() { const g = {}; for (const i of cart.items()) (g[i.shopId] = g[i.shopId] || { shopId: i.shopId, shopName: i.shopName, currency: i.currency, items: [] }).items.push(i); return Object.values(g); },
};

// ---- recently viewed (updated every time a product is opened)
export const recent = {
  ids: () => LS.get('jf_recent', []),
  add(id) { const a = recent.ids().filter(x => x !== id); a.unshift(id); LS.set('jf_recent', a.slice(0, 24)); queueSync(); },
  clear() { LS.set('jf_recent', []); queueSync(); },
};

export const setCountry = (c) => { S.country = c; LS.set('jf_country', c); };
export const theme = {
  get: () => LS.get('jf_theme', document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')),
  apply() { document.documentElement.dataset.theme = theme.get(); },
  toggle() { LS.set('jf_theme', theme.get() === 'dark' ? 'light' : 'dark'); theme.apply(); },
};
export const zones = { get: () => LS.get('jf_zones', ['Africa/Mogadishu', 'Africa/Nairobi', 'Asia/Dubai', 'Europe/London', 'America/Chicago', 'Europe/Stockholm']), set: (z) => LS.set('jf_zones', z) };
export const notified = { has: (id) => LS.get('jf_notified', []).includes(id), add: (id) => LS.set('jf_notified', [...LS.get('jf_notified', []).slice(-200), id]) };

export async function allListings(force) {
  if (!S.cache.listings || force || Date.now() - S.cache.t > 60000) { S.cache.listings = await api.listings(); S.cache.t = Date.now(); }
  return S.cache.listings;
}
export const isAdmin = () => S.user?.role === 'admin';

// ---- saved items (heart)
export const saved = {
  ids: () => LS.get('jf_saved', []),
  has: (id) => saved.ids().includes(id),
  toggle(id) { const a = saved.ids(); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.unshift(id); LS.set('jf_saved', a.slice(0, 200)); document.dispatchEvent(new Event('saved')); queueSync(); return i < 0; },
};

// ---- the account keeps its recently viewed and saved items on every device
let syncT;
export function queueSync() {
  clearTimeout(syncT);
  syncT = setTimeout(() => { if (S.user && api.mode === 'firebase') api.updateProfile({ recent: recent.ids().slice(0, 24), saved: saved.ids().slice(0, 200) }).catch(() => {}); }, 1500);
}
export function mergeAccountLists(u) {
  if (!u) return;
  const mix = (local, remote, n) => [...new Set([...(local || []), ...(remote || [])])].slice(0, n);
  const r = mix(recent.ids(), u.recent, 24), s = mix(saved.ids(), u.saved, 200);
  LS.set('jf_recent', r); LS.set('jf_saved', s);
  if (JSON.stringify(r) !== JSON.stringify(u.recent || []) || JSON.stringify(s) !== JSON.stringify(u.saved || [])) queueSync();
}

// ---- personal display settings
export const ACCENTS = { gold: ['#d97706', '#b45309', '#fff7e6'], blue: ['#2563eb', '#1d4ed8', '#eff4ff'], green: ['#16a34a', '#15803d', '#ecfdf3'], purple: ['#7c3aed', '#6d28d9', '#f5f0ff'], rose: ['#e11d48', '#be123c', '#fff1f3'], teal: ['#0d9488', '#0f766e', '#effcf9'] };
export const prefs = {
  get: () => ({ theme: 'dark', accent: '', glass: true, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, alerts: true, ...LS.get('jf_prefs', {}) }),
  set(p) { LS.set('jf_prefs', { ...prefs.get(), ...p }); prefs.apply(); },
  apply(brandColor) {
    const p = prefs.get(), r = document.documentElement;
    const th0 = p.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p.theme;
    const th = th0 === 'night' ? 'dark' : th0;
    r.dataset.theme = th; r.classList.toggle('night', th0 === 'night'); LS.set('jf_theme', th);
    const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = th0 === 'night' ? '#050403' : th === 'dark' ? '#0b1120' : '#d97706';
    r.classList.toggle('noglass', !p.glass); r.classList.toggle('anim', !!p.motion);
    const a = ACCENTS[p.accent];
    const set = (c1, c2, soft) => { r.style.setProperty('--brand', c1); r.style.setProperty('--brand2', c2); r.style.setProperty('--brand-soft', th === 'dark' ? 'color-mix(in srgb,' + c1 + ' 18%,#0b1120)' : soft); };
    if (a) set(...a); else if (brandColor || S.settings.brandColor) { const c = brandColor || S.settings.brandColor; set(c, 'color-mix(in srgb,' + c + ' 80%,#000)', 'color-mix(in srgb,' + c + ' 10%,#fff)'); }
    else ['--brand', '--brand2', '--brand-soft'].forEach(k => r.style.removeProperty(k));
  },
};

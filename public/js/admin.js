// ADMIN MANAGER — full management system for the store owner
import { api } from './data.js';
import { countryName, flag, money } from './geo.js';
import { ICONS, setCategories, parseMapLink, isMapLink, mapEmbed } from './ui.js';
import { COUNTRIES, regionsOf } from './geo.js';
import { $, $$, esc, ic, cat, grad, CATEGORIES, VEHICLES, PAY, STATUS, statusTag, payTag, imgOf, fmtNum, fmtDate, ago, toast, modal, confirmBox, formData, uploaderHTML, bindUploader, safeUrl } from './ui.js';
import { S } from './state.js';
import { APP } from './config.js';
import { render, paintBrand, reqTag, welcomeCard, thanksCard, CARD_DESIGNS, SKEP, fbItem } from './app.js';
import { listingForm, manageOrder } from './seller.js';

const after = (fn) => (window.__after ? window.__after(fn) : setTimeout(fn, 0));

// edit any order: items, quantities, prices, delivery fee, discount, customer and address
function editOrder(o) {
  if (!o) return;
  const disc = +(o.discount ?? Math.max(0, (+o.subtotal || 0) + (+o.deliveryFee || 0) - (+o.total || 0))) || 0, A = o.address || {};
  modal('Edit order #' + o.id.slice(-6).toUpperCase(), `<form id="eo">
    <h4 style="margin:0 0 8px">Items</h4>
    ${(o.items || []).map((i, k) => `<div class="row" style="gap:8px;margin-bottom:8px"><span class="grow small"><b>${esc(i.title)}</b></span><label class="small muted">Qty<input class="in" name="q${k}" type="number" min="0" step="1" value="${+i.qty || 0}" style="width:66px"></label><label class="small muted">Price<input class="in" name="p${k}" type="number" min="0" step="0.01" value="${+i.price || 0}" style="width:86px"></label></div>`).join('')}
    <p class="small muted" style="margin:0 0 8px">Set quantity to 0 to remove an item.</p>
    <div class="grid2" style="gap:10px"><div><label class="f">Delivery fee</label><input class="in" name="fee" type="number" min="0" step="0.01" value="${+o.deliveryFee || 0}"></div><div><label class="f">Discount</label><input class="in" name="disc" type="number" min="0" step="0.01" value="${disc}"></div></div>
    <div class="grid2" style="gap:10px"><div><label class="f">Customer name</label><input class="in" name="name" value="${esc(o.buyerName || '')}"></div><div><label class="f">Phone</label><input class="in" name="phone" type="tel" value="${esc(o.buyerPhone || '')}"></div></div>
    <div class="grid2" style="gap:10px"><div><label class="f">City</label><input class="in" name="city" value="${esc(A.city || '')}"></div><div><label class="f">Street, house, landmark</label><input class="in" name="street" value="${esc(A.street || '')}"></div></div>
    <label class="f">Note to customer</label><textarea class="in" name="note" rows="2">${esc(o.sellerNote || '')}</textarea>
    <div class="row between mt"><b id="eot"></b><button class="btn">${ic('check', 'sm')}Save changes</button></div></form>`, (m, close) => {
    const f = m.querySelector('#eo');
    const calc = () => { const items = (o.items || []).map((i, k) => ({ ...i, qty: Math.max(0, Math.floor(+f['q' + k].value || 0)), price: Math.max(0, +f['p' + k].value || 0) })).filter(i => i.qty > 0); const sub = Math.round(items.reduce((t, i) => t + i.price * i.qty, 0) * 100) / 100; const fee = Math.max(0, +f.fee.value || 0), d = Math.max(0, +f.disc.value || 0); return { items, sub, fee, d, tot: Math.max(0, Math.round((sub - d + fee) * 100) / 100) }; };
    const show = () => { m.querySelector('#eot').textContent = 'New total: ' + money(calc().tot, o.currency); }; f.oninput = show; show();
    f.onsubmit = async (e) => { e.preventDefault(); const c = calc(); if (!c.items.length) return toast('Keep at least one item, or set the order to Cancelled', 'bad');
      try { await api.updateOrder(o.id, { adminEdited: true, items: c.items, subtotal: c.sub, deliveryFee: c.fee, discount: c.d, total: c.tot, buyerName: f.name.value.trim(), buyerPhone: f.phone.value.trim(), address: { ...A, city: f.city.value.trim(), street: f.street.value.trim() }, sellerNote: f.note.value.trim() });
        log(`Edited order #${o.id.slice(-6).toUpperCase()} — total ${money(c.tot, o.currency)}`); toast('Order saved', 'ok'); close(); render(); } catch (err) { console.error(err); toast('Could not save: ' + (err.code || err.message), 'bad'); } };
  });
}
const log = (t) => api.addLog(t);
const DAY = 864e5;
const qs = () => new URLSearchParams(location.hash.split('?')[1] || '');
const link = (tab, o = {}) => `#/admin/${tab}?` + new URLSearchParams(Object.fromEntries(Object.entries({ ...Object.fromEntries(qs()), ...o }).filter(([, v]) => v !== '' && v != null))).toString();
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const paidOrders = (O) => O.filter(o => o.paymentStatus === 'paid' && o.status !== 'cancelled');

// bars: [[label, value]]
const bars = (rows, fmt = (v) => v, color = 'var(--brand)') => { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div style="display:grid;gap:8px">${rows.map(([l, v]) => `<div><div class="row between small"><span>${l}</span><b>${fmt(v)}</b></div><div style="height:9px;border-radius:9px;background:var(--chip);overflow:hidden;margin-top:4px"><div style="height:100%;width:${v / mx * 100}%;background:${color};border-radius:9px;transition:width .8s"></div></div></div>`).join('') || '<p class="muted">No data yet</p>'}</div>`; };
const columns = (vals, labels, fmt) => { const mx = Math.max(1, ...vals); return `<div style="display:flex;align-items:end;gap:4px;height:170px;margin-top:12px">${vals.map((v, i) => `<div title="${esc(labels[i])}: ${esc(fmt(v))}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0"><div style="width:100%;height:${Math.max(2, v / mx * 140)}px;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--brand),var(--brand2));box-shadow:inset 0 1px 0 rgba(255,255,255,.5)"></div><span class="small muted" style="font-size:9px;white-space:nowrap">${i % Math.ceil(vals.length / 10) ? '' : esc(labels[i])}</span></div>`).join('')}</div>`; };
function exportCSV(name, head, rows) {
  const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  modal('Export ' + name, `<p class="small muted">${rows.length} rows. Download a CSV file for Excel / Google Sheets, or copy it.</p><div class="row wrapf"><a class="btn" id="dl" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}" download="${esc(name)}.csv">${ic('download', 'sm')}Download CSV</a><button class="btn ghost" id="cp">Copy</button></div><textarea class="in mt" rows="6" readonly>${esc(csv.slice(0, 4000))}</textarea>`, (m) => {
    m.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(csv); toast('Copied', 'ok'); } catch (e) { m.querySelector('textarea').select(); toast('Select and copy the text'); } };
  });
}

export async function viewAdmin(tab = 'overview') {
  const sid = APP.storeId;
  const [shop, orders, users, listings, settings, reqs, FB] = await Promise.all([api.shop(sid), api.allOrders(), api.users(), api.listings({ includeHidden: true }), api.settings(), api.shopRequests(sid).catch(() => []), api.allFeedback().catch(() => [])]);
  const low = +(settings.lowStock ?? 10);
  const lowItems = listings.filter(l => l.kind !== 'service' && (l.stock ?? 0) <= low);
  const pendingOrders = orders.filter(o => o.status === 'pending'), verify = orders.filter(o => o.paymentStatus === 'pending_verification' && o.status !== 'cancelled'), newReq = reqs.filter(r => r.status === 'new');
  const TABS = [['overview', 'chart', 'Dashboard'], ['products', 'box', 'Products'], ['inventory', 'grid', 'Inventory', lowItems.length], ['orders', 'receipt', 'Orders', pendingOrders.length], ['payments', 'wallet', 'Payments', verify.length], ['delivery', 'truck', 'Delivery board', orders.filter(o => ['confirmed', 'packed', 'out_for_delivery'].includes(o.status)).length], ['customers', 'users', 'Customers'], ['wholesale', 'truck', 'Wholesale', newReq.length], ['coupons', 'tag', 'Discounts'], ['ads', 'sparkle', 'Ads'], ['reviews', 'star', 'Reviews'], ['reports', 'chart', 'Reports'], ['branding', 'sparkle', 'Branding'], ['users', 'users', 'People'], ['content', 'edit', 'Content'], ['settings', 'settings', 'Settings'], ['feedback', 'send', 'Feedback', FB.filter(x => (x.status || 'new') === 'new').length], ['activity', 'history', 'Activity']];
  if (api.mode === 'firebase' && shop && /joofane/i.test(shop.name || '') && !window.__renamed) {
    window.__renamed = true;
    (async () => { try {
      const nm = (shop.name || '').replace(/joofane/ig, 'Hooyo');
      await api.saveShop({ id: shop.id, name: nm });
      for (const l of listings) if (/joofane/i.test(l.shopName || '')) await api.saveListing({ id: l.id, shopId: l.shopId, shopName: nm });
      const fix = (o) => JSON.parse(JSON.stringify(o || {}).replace(/Joofane Honey/g, 'Hooyo Honey').replace(/Joofane/g, 'Hooyo'));
      const patch = {}; if (settings.pages) patch.pages = fix(settings.pages); if (settings.cards) patch.cards = fix(settings.cards);
      if (/joofane/i.test(settings.brandName || '')) patch.brandName = 'HOOYO';
      if (Object.keys(patch).length) await api.saveSettings(patch);
      S.settings = { ...S.settings, ...patch }; paintBrand(); log('Renamed store to ' + nm); toast('Store name updated to ' + nm, 'ok');
    } catch (e) { console.warn('rename', e); } })();
  }
  if (api.mode === 'firebase' && (!shop || !listings.length)) {
    after(() => { const b = $('#seed'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = 'Setting up… (about 20 seconds)'; try { const n = await api.seedStore(); toast(`Your store is ready with ${n} products`, 'ok'); render(); } catch (e) { console.error(e); b.disabled = false; b.textContent = 'Try again'; toast('Setup failed: ' + (e.code || e.message), 'err'); } }; });
    return `<div class="card pad" style="max-width:560px;margin:30px auto;text-align:center"><span class="gi" style="margin:0 auto 10px">${ic('box')}</span><h2>Set up your honey store</h2>
      <p class="muted">Your Firebase database is connected and empty. Tap once to add the Hooyo Honey shop with its 11 honey products and services, ads, discount codes and settings. You can edit or delete anything afterwards.</p>
      <button class="btn" id="seed" style="width:100%">${ic('sparkle', 'sm')} Set up my honey store</button></div>`;
  }
  let body = '';
  const cur = shop?.currency || 'USD', $m = (v) => money(v, cur);

  // ---------------- DASHBOARD ----------------
  if (tab === 'overview') {
    const now = Date.now(), today = new Date(); today.setHours(0, 0, 0, 0);
    const P = paidOrders(orders), inRange = (o, d) => o.createdAt >= now - d * DAY;
    const rev7 = sum(P.filter(o => inRange(o, 7)), o => o.total), revPrev = sum(P.filter(o => o.createdAt < now - 7 * DAY && inRange(o, 14)), o => o.total);
    const change = revPrev ? Math.round((rev7 - revPrev) / revPrev * 100) : 0;
    const days = [...Array(14)].map((_, i) => new Date(today.getTime() - (13 - i) * DAY));
    const perDay = days.map(d => sum(P.filter(o => o.createdAt >= d.getTime() && o.createdAt < d.getTime() + DAY), o => o.total));
    const alerts = [
      [pendingOrders.length, 'receipt', 'new orders waiting', link('orders', { f: 'pending' }), 'warn'],
      [verify.length, 'wallet', 'mobile-money payments to check', link('orders', { pay: 'pending_verification' }), 'warn'],
      [lowItems.length, 'box', `products low on stock (≤ ${low})`, '#/admin/inventory', 'bad'],
      [newReq.length, 'truck', 'wholesale requests waiting for a quote', '#/admin/wholesale', 'blue'],
    ].filter(a => a[0]);
    body = `
    <div class="kpis mt">${[['Products', 'box', `#/admin/products`, 'Add, edit, prices, photos'], ['Orders', 'receipt', '#/admin/orders', 'Status, drivers, payments'], ['Customers', 'users', '#/admin/customers', 'Who buys, how much'], ['Coupons', 'tag', '#/admin/coupons', 'Discount codes'], ['Reports', 'chart', '#/admin/reports', 'Sales and best sellers'], ['Delivery & payments', 'settings', `#/sell/${sid}`, 'Fees, countries, numbers']].map(([t, i, h, dd]) => `<a class="kpi" href="${h}" style="display:flex;gap:12px;align-items:center"><span class="gi">${ic(i)}</span><div><b>${t}</b><div class="small muted">${dd}</div></div></a>`).join('')}</div>
    ${alerts.length ? `<div class="card pad mt"><h3>${ic('bell', 'sm')} Needs your attention</h3>${alerts.map(([n, i, t, h, c]) => `<a class="li" href="${h}"><span class="tag ${c}" style="min-width:42px;justify-content:center;font-size:14px">${n}</span>${ic(i, 'sm')}<span class="grow">${t}</span>${ic('right', 'sm')}</a>`).join('')}</div>` : `<div class="card pad mt row">${ic('check')} All caught up — nothing waiting.</div>`}
    <div class="kpis mt">
      <div class="kpi"><div class="k">${ic('wallet', 'sm')}Sales, last 7 days</div><div class="v">${$m(rev7)}</div><div class="small" style="color:${change >= 0 ? 'var(--ok)' : 'var(--bad)'}">${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}% vs week before</div></div>
      <div class="kpi"><div class="k">${ic('receipt', 'sm')}Orders today</div><div class="v">${orders.filter(o => o.createdAt >= today.getTime()).length}</div><div class="small muted">${orders.length} all time</div></div>
      <div class="kpi"><div class="k">${ic('chart', 'sm')}Average order</div><div class="v">${$m(P.length ? sum(P, o => o.total) / P.length : 0)}</div></div>
      <div class="kpi"><div class="k">${ic('users', 'sm')}Customers</div><div class="v">${new Set(orders.map(o => o.buyerId)).size}</div></div>
      <div class="kpi"><div class="k">${ic('eye', 'sm')}Visits</div><div class="v">${fmtNum(S.visits?.total || 0)}</div><div class="small muted">${fmtNum(S.visits?.today || 0)} today</div></div></div>
    <div class="grid2 mt"><div class="card pad"><h3>Sales — last 14 days</h3>${columns(perDay, days.map(d => d.getDate() + '/' + (d.getMonth() + 1)), $m)}</div>
      <div class="card pad"><div class="row between"><h3>Latest orders</h3><a class="small" style="color:var(--brand)" href="#/admin/orders">All</a></div>${orders.slice(0, 6).map(o => `<div class="li"><div class="grow"><b class="small">#${esc(o.id.slice(-6).toUpperCase())} · ${esc(o.buyerName || '')}</b><div class="small muted">${flag(o.address?.country)} ${ago(o.createdAt)}</div></div>${statusTag(o.status)}<b class="small">${money(o.total, o.currency)}</b></div>`).join('')}</div></div>`;
  }

  // ---------------- PRODUCTS ----------------
  else if (tab === 'products') {
    const q = qs(), term = (q.get('q') || '').toLowerCase(), c = q.get('c') || '', vis = q.get('v') || '';
    const L = listings.filter(l => (!c || l.category === c) && (!vis || (vis === 'live' ? l.status === 'active' : l.status !== 'active')) && (!term || l.title.toLowerCase().includes(term)));
    body = `<div class="row wrapf between mt"><form id="pf" class="row grow" style="max-width:420px"><input class="in" name="q" placeholder="Search products…" value="${esc(q.get('q') || '')}"><button class="btn ghost">${ic('search', 'sm')}</button></form>
      <div class="row wrapf"><button class="btn ghost" id="exp">${ic('download', 'sm')}Export</button><button class="btn" id="addp">${ic('plus', 'sm')}Add product</button></div></div>
    <div class="chips mt"><a class="chip ${!c ? 'on' : ''}" href="${link('products', { c: '' })}">All (${listings.length})</a>${CATEGORIES.map(k => `<a class="chip ${c === k.id ? 'on' : ''}" href="${link('products', { c: k.id })}">${ic(k.icon, 'sm')}${esc(k.name)} (${listings.filter(l => l.category === k.id).length})</a>`).join('')}
      <a class="chip ${vis === 'live' ? 'on' : ''}" href="${link('products', { v: vis === 'live' ? '' : 'live' })}">Live</a><a class="chip ${vis === 'hidden' ? 'on' : ''}" href="${link('products', { v: vis === 'hidden' ? '' : 'hidden' })}">Hidden</a></div>
    <div class="card mt row wrapf" style="padding:10px 14px" id="bulk" hidden><b id="bn">0 selected</b><span class="grow"></span><button class="btn ghost sm" data-bulk="show">${ic('eye', 'sm')}Show</button><button class="btn ghost sm" data-bulk="hide">Hide</button><button class="btn ghost sm" data-bulk="price">± Price %</button><button class="btn bad sm" data-bulk="delete">${ic('trash', 'sm')}Delete</button></div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th><input type="checkbox" id="all"></th><th></th><th>Product</th><th>Price (${esc(cur)})</th><th>Old price</th><th>Stock</th><th>Views</th><th>Live</th><th></th></tr></thead><tbody>
    ${L.map(l => `<tr data-id="${esc(l.id)}"><td><input type="checkbox" class="sel"></td><td><div class="thumb">${imgOf(l)}</div></td><td><b>${esc(l.title)}</b><div class="small muted">${esc(cat(l.category).name)} · per ${esc(l.unit || 'piece')}</div></td>
      <td><input class="in" data-f="price" type="number" step="0.01" min="0" value="${esc(l.price)}" style="width:96px;height:36px"></td><td><input class="in" data-f="oldPrice" type="number" step="0.01" min="0" value="${esc(l.oldPrice || '')}" style="width:96px;height:36px"></td>
      <td><input class="in" data-f="stock" type="number" min="0" value="${esc(l.stock ?? 0)}" style="width:80px;height:36px;${(l.stock ?? 0) <= low ? 'border-color:var(--bad)' : ''}"></td><td>${fmtNum(l.views || 0)}</td>
      <td><label class="sw"><input type="checkbox" data-live ${l.status === 'active' ? 'checked' : ''}><span></span></label></td><td><button class="btn ghost sm" data-edit>${ic('edit', 'sm')}</button></td></tr>`).join('') || '<tr><td colspan="9" class="center muted" style="padding:30px">No products found</td></tr>'}</tbody></table></div>
    <p class="small muted">Change a price or stock and it saves automatically.</p>`;
    after(() => {
      $('#pf').onsubmit = (e) => { e.preventDefault(); location.hash = link('products', { q: e.target.q.value.trim() }); };
      $('#addp').onclick = () => listingForm(shop);
      $('#exp').onclick = () => exportCSV('products', ['ID', 'Product', 'Category', 'Price', 'Old price', 'Stock', 'Unit', 'Views', 'Live'], L.map(l => [l.id, l.title, cat(l.category).name, l.price, l.oldPrice || '', l.stock, l.unit, l.views || 0, l.status === 'active' ? 'yes' : 'no']));
      const byId = (tr) => listings.find(l => l.id === tr.dataset.id);
      $$('tr[data-id] [data-f]').forEach(inp => inp.onchange = async () => { const l = byId(inp.closest('tr')), f = inp.dataset.f, v = inp.value === '' ? null : +inp.value; try { await api.saveListing({ id: l.id, shopId: l.shopId, [f]: v }); log(`Changed ${f === 'oldPrice' ? 'old price' : f} of ${l.title} to ${v ?? '—'}`); toast('Saved', 'ok'); } catch (e) { toast(e.message, 'bad'); } });
      $$('tr[data-id] [data-live]').forEach(inp => inp.onchange = async () => { const l = byId(inp.closest('tr')); await api.saveListing({ id: l.id, shopId: l.shopId, status: inp.checked ? 'active' : 'draft' }); log(`${inp.checked ? 'Showed' : 'Hid'} ${l.title}`); toast(inp.checked ? 'Now live' : 'Hidden', 'ok'); });
      $$('tr[data-id] [data-edit]').forEach(b => b.onclick = () => listingForm(shop, byId(b.closest('tr'))));
      const selected = () => $$('tr[data-id] .sel:checked').map(c => byId(c.closest('tr')));
      const paint = () => { const n = selected().length; $('#bulk').hidden = !n; $('#bn').textContent = n + ' selected'; };
      $$('.sel').forEach(c => c.onchange = paint); $('#all').onchange = (e) => { $$('.sel').forEach(c => c.checked = e.target.checked); paint(); };
      $$('[data-bulk]').forEach(b => b.onclick = async () => {
        const items = selected(), act = b.dataset.bulk;
        if (act === 'delete' && !(await confirmBox(`Delete ${items.length} products? This cannot be undone.`))) return;
        let pct = 0; if (act === 'price') { pct = await new Promise(res => modal('Change prices', `<p class="small muted">Raise or lower ${items.length} prices by a percent (e.g. 10 or -15).</p><input class="in" id="pct" type="number" value="10"><button class="btn block mt" id="ok">Apply</button>`, (m, close) => { m.querySelector('#ok').onclick = () => { close(); res(+m.querySelector('#pct').value || 0); }; })); if (!pct) return; }
        for (const l of items) { if (act === 'delete') await api.deleteListing(l.id); else if (act === 'price') await api.saveListing({ id: l.id, shopId: l.shopId, price: Math.round(l.price * (1 + pct / 100) * 100) / 100 }); else await api.saveListing({ id: l.id, shopId: l.shopId, status: act === 'show' ? 'active' : 'draft' }); }
        log(`${act === 'delete' ? 'Deleted' : act === 'price' ? `Changed price ${pct > 0 ? '+' : ''}${pct}% for` : act === 'show' ? 'Showed' : 'Hid'} ${items.length} products`); toast('Done', 'ok'); render();
      });
    });
  }

  // ---------------- INVENTORY ----------------
  else if (tab === 'inventory') {
    const L = [...listings].filter(l => l.kind !== 'service').sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));
    const sold = {}; for (const o of paidOrders(orders).filter(o => o.createdAt > Date.now() - 30 * DAY)) for (const i of o.items) sold[i.id] = (sold[i.id] || 0) + i.qty;
    const value = sum(L, l => (l.stock || 0) * l.price);
    body = `<div class="kpis mt"><div class="kpi"><div class="k">${ic('box', 'sm')}Units in stock</div><div class="v">${fmtNum(sum(L, l => l.stock || 0))}</div></div><div class="kpi"><div class="k">${ic('wallet', 'sm')}Stock value</div><div class="v">${$m(value)}</div></div><div class="kpi"><div class="k">${ic('bell', 'sm')}Low stock</div><div class="v" style="color:var(--bad)">${lowItems.length}</div><div class="small muted">at or below ${low}</div></div></div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th></th><th>Product</th><th>In stock</th><th>Sold (30 days)</th><th>Days left</th><th>Restock</th></tr></thead><tbody>
    ${L.map(l => { const s30 = sold[l.id] || 0, days = s30 ? Math.round((l.stock || 0) / (s30 / 30)) : null; return `<tr data-id="${esc(l.id)}"><td><div class="thumb">${imgOf(l)}</div></td><td><b>${esc(l.title)}</b></td>
      <td><span class="tag ${(l.stock ?? 0) <= low ? 'bad' : (l.stock ?? 0) <= low * 2 ? 'warn' : 'ok'}">${l.stock ?? 0} ${esc(l.unit || '')}</span></td><td>${s30}</td><td>${days == null ? '—' : days < 7 ? `<b style="color:var(--bad)">${days} days</b>` : days + ' days'}</td>
      <td class="row"><input class="in" type="number" min="1" value="${Math.max(10, s30)}" style="width:80px;height:36px"><button class="btn sm" data-add>${ic('plus', 'sm')}Add</button></td></tr>`; }).join('')}</tbody></table></div>`;
    after(() => $$('[data-add]').forEach(b => b.onclick = async () => { const tr = b.closest('tr'), l = listings.find(x => x.id === tr.dataset.id), n = +tr.querySelector('input').value || 0; if (!n) return; await api.saveListing({ id: l.id, shopId: l.shopId, stock: (l.stock || 0) + n }); log(`Restocked ${l.title} +${n}`); toast(`Added ${n} to stock`, 'ok'); render(); }));
  }

  // ---------------- ORDERS ----------------
  else if (tab === 'orders') {
    const q = qs(), f = q.get('f') || 'all', pay = q.get('pay') || '', term = (q.get('q') || '').toLowerCase();
    const O = orders.filter(o => (f === 'all' || o.status === f) && (!pay || o.paymentStatus === pay) && (!term || `${o.id} ${o.buyerName} ${o.buyerPhone} ${o.address?.city}`.toLowerCase().includes(term)));
    body = `<div class="row wrapf between mt"><form id="of" class="row grow" style="max-width:420px"><input class="in" name="q" placeholder="Search name, phone, order #…" value="${esc(q.get('q') || '')}"><button class="btn ghost">${ic('search', 'sm')}</button></form><button class="btn ghost" id="exp">${ic('download', 'sm')}Export</button></div>
    <div class="chips mt">${['all', 'pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'].map(s => `<a class="chip ${f === s ? 'on' : ''}" href="${link('orders', { f: s })}">${s === 'all' ? 'All' : esc(STATUS[s][0])} (${s === 'all' ? orders.length : orders.filter(o => o.status === s).length})</a>`).join('')}</div>
    <div class="chips mt">${[['', 'Any payment'], ['paid', 'Paid'], ['pending_verification', 'Checking payment'], ['unpaid', 'Not paid']].map(([k, t]) => `<a class="chip ${pay === k ? 'on' : ''}" href="${link('orders', { pay: k })}">${t}</a>`).join('')}</div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Delivery</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>
    ${O.map(o => `<tr><td><b>#${esc(o.id.slice(-6).toUpperCase())}</b><div class="small muted">${fmtDate(o.createdAt)}</div></td><td>${esc(o.buyerName || '')}<div class="small muted">${flag(o.address?.country)} ${esc(o.address?.city || '')}</div></td>
      <td class="small">${o.items.map(i => esc(i.title) + ' ×' + i.qty).join('<br>')}</td><td><b>${money(o.total, o.currency)}</b>${o.coupon ? `<div class="small" style="color:var(--ok)">${esc(o.coupon.code)}</div>` : ''}</td>
      <td class="small">${esc(VEHICLES[o.delivery?.method]?.name || '')}${o.delivery?.driverName ? `<div class="muted">${esc(o.delivery.driverName)}</div>` : ''}</td><td class="small">${esc((PAY[o.payment?.method]?.name || '').split(' —')[0])}<br>${payTag(o.paymentStatus)}</td>
      <td><select class="in" data-st="${esc(o.id)}" style="height:36px;width:150px">${['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'].map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${esc(STATUS[s][0])}</option>`).join('')}</select></td>
      <td class="row" style="gap:4px"><button class="btn ghost sm" data-oe="${esc(o.id)}" aria-label="Edit order" title="Edit items, prices, customer">${ic('edit', 'sm')}</button><button class="btn ghost sm" data-o="${esc(o.id)}" aria-label="Delivery and payment" title="Delivery, driver, payment">${ic('truck', 'sm')}</button><a class="btn ghost sm" href="#/receipt/${esc(o.id)}" aria-label="Print receipt" title="Print receipt">${ic('receipt', 'sm')}</a><button class="btn ghost sm" data-odel="${esc(o.id)}" aria-label="Delete">${ic('trash', 'sm')}</button></td></tr>`).join('') || '<tr><td colspan="8" class="center muted" style="padding:30px">No orders</td></tr>'}</tbody></table></div>`;
    after(() => {
      $('#of').onsubmit = (e) => { e.preventDefault(); location.hash = link('orders', { q: e.target.q.value.trim() }); };
      $$('[data-st]').forEach(s => s.onchange = async () => { await api.updateOrder(s.dataset.st, { status: s.value }, 'Updated by store'); log(`Order #${s.dataset.st.slice(-6).toUpperCase()} → ${STATUS[s.value][0]}`); toast('Order updated', 'ok'); });
      $$('[data-o]').forEach(b => b.onclick = () => manageOrder(orders.find(o => o.id === b.dataset.o), shop));
      $$('[data-oe]').forEach(b => b.onclick = () => editOrder(orders.find(o => o.id === b.dataset.oe)));
      $$('[data-odel]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete order #' + b.dataset.odel.slice(-6).toUpperCase() + ' for good? (To keep a record, set it to Cancelled instead.)')) { await api.deleteOrder(b.dataset.odel); log('Deleted order #' + b.dataset.odel.slice(-6).toUpperCase()); toast('Order deleted'); render(); } });
      $('#exp').onclick = () => exportCSV('orders', ['Order', 'Date', 'Customer', 'Phone', 'Country', 'City', 'Items', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Currency', 'Payment', 'Payment status', 'Status'], O.map(o => [o.id, new Date(o.createdAt).toISOString().slice(0, 16), o.buyerName, o.buyerPhone, countryName(o.address?.country), o.address?.city, o.items.map(i => i.title + ' x' + i.qty).join('; '), o.subtotal, o.discount || 0, o.deliveryFee, o.total, o.currency, o.payment?.method, o.paymentStatus, o.status]));
    });
  }

  // ---------------- CUSTOMERS ----------------
  else if (tab === 'customers') {
    const map = {};
    for (const o of orders) { const k = o.buyerId; const c = map[k] = map[k] || { id: k, name: o.buyerName, phone: o.buyerPhone, country: o.address?.country, city: o.address?.city, orders: 0, spent: 0, last: 0 }; c.orders++; if (o.paymentStatus === 'paid' && o.status !== 'cancelled') c.spent += o.total; c.last = Math.max(c.last, o.createdAt); }
    for (const u of users) if (u.role === 'customer' && !map[u.uid]) map[u.uid] = { id: u.uid, name: u.name, email: u.email, country: u.country, orders: 0, spent: 0, last: u.createdAt };
    for (const u of users) if (map[u.uid]) map[u.uid].email = u.email;
    const C = Object.values(map).sort((a, b) => b.spent - a.spent), term = (qs().get('q') || '').toLowerCase();
    const shown = C.filter(c => !term || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(term));
    body = `<div class="kpis mt"><div class="kpi"><div class="k">${ic('users', 'sm')}Customers</div><div class="v">${C.length}</div></div><div class="kpi"><div class="k">${ic('refresh', 'sm')}Came back</div><div class="v">${C.filter(c => c.orders > 1).length}</div><div class="small muted">ordered more than once</div></div><div class="kpi"><div class="k">${ic('globe', 'sm')}Countries</div><div class="v">${new Set(C.map(c => c.country).filter(Boolean)).size}</div></div></div>
    <div class="row wrapf between mt"><form id="cf" class="row grow" style="max-width:420px"><input class="in" name="q" placeholder="Search customers…" value="${esc(qs().get('q') || '')}"><button class="btn ghost">${ic('search', 'sm')}</button></form><button class="btn ghost" id="exp">${ic('download', 'sm')}Export</button></div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th>Customer</th><th>Country</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead><tbody>
    ${shown.map((c, i) => `<tr><td><b>${esc(c.name || '—')}</b>${i < 3 && c.spent ? ' <span class="tag warn">Top</span>' : ''}<div class="small muted">${esc(c.email || c.phone || '')}</div></td><td>${c.country ? flag(c.country) + ' ' + esc(countryName(c.country)) : '—'}</td><td>${c.orders}</td><td><b>${$m(c.spent)}</b></td><td class="small muted">${c.last ? ago(c.last) : ''}</td></tr>`).join('')}</tbody></table></div>`;
    after(() => { $('#cf').onsubmit = (e) => { e.preventDefault(); location.hash = link('customers', { q: e.target.q.value.trim() }); }; $('#exp').onclick = () => exportCSV('customers', ['Name', 'Email', 'Phone', 'Country', 'Orders', 'Spent', 'Last order'], shown.map(c => [c.name, c.email, c.phone, countryName(c.country), c.orders, c.spent.toFixed(2), c.last ? new Date(c.last).toISOString().slice(0, 10) : ''])); });
  }

  // ---------------- WHOLESALE ----------------
  else if (tab === 'wholesale') {
    body = `<p class="muted mt">Requests from hotels, shops and families. Reply with a price and schedule.</p>` + (reqs.map(r => `<div class="card pad mt"><div class="row between wrapf"><div><b>${esc(r.service)}</b> · ${esc(r.device || '')}<div class="small muted">${esc(r.name)} · ${esc(r.phone)} · ${ago(r.createdAt)}</div></div>${reqTag(r.status)}</div>
      <p class="small" style="white-space:pre-wrap">${esc(r.details)}</p>${r.quote ? `<div class="qcard"><b>Quote: ${money(r.quote.price, r.quote.currency)}</b> · ${esc(r.quote.time || '')}<div class="small muted">${esc(r.quote.note || '')}</div></div>` : ''}
      <div class="row wrapf mt">${['new', 'quoted'].includes(r.status) ? `<button class="btn sm" data-quote="${esc(r.id)}">${ic('send', 'sm')}${r.quote ? 'Change quote' : 'Send quote'}</button><button class="btn ghost sm" data-rqs="${esc(r.id)}:declined">Decline</button>` : ''}${r.status === 'accepted' ? `<button class="btn sm" data-rqs="${esc(r.id)}:in_progress">Start supplying</button>` : ''}${r.status === 'in_progress' ? `<button class="btn ok sm" data-rqs="${esc(r.id)}:done">${ic('check', 'sm')}Mark done</button>` : ''}</div></div>`).join('') || `<div class="card pad mt center muted">No wholesale requests yet.</div>`);
    after(() => {
      $$('[data-rqs]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.rqs.split(':'); await api.updateRequest(id, { status: st }); log(`Wholesale request → ${st}`); toast('Updated', 'ok'); render(); });
      $$('[data-quote]').forEach(b => b.onclick = () => { const r = reqs.find(x => x.id === b.dataset.quote);
        modal('Send a quote', `<form id="qf"><label class="f">Price (${esc(cur)})</label><input class="in" name="price" type="number" min="0" step="0.01" required value="${esc(r.quote?.price ?? '')}"><label class="f">Delivery schedule</label><input class="in" name="time" required placeholder="e.g. Every Saturday 7–9 AM" value="${esc(r.quote?.time || '')}"><label class="f">Message</label><textarea class="in" name="note">${esc(r.quote?.note || '')}</textarea><button class="btn block mt">${ic('send', 'sm')}Send quote</button></form>`, (m, close) => {
          m.querySelector('#qf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); await api.updateRequest(r.id, { status: 'quoted', quote: { price: +d.price, currency: cur, time: d.time, note: d.note } }); log(`Quoted ${money(+d.price, cur)} to ${r.name}`); toast('Quote sent', 'ok'); close(); render(); };
        }); });
    });
  }

  // ---------------- COUPONS ----------------
  else if (tab === 'coupons') {
    const C = await api.coupons(); const fl = settings.flash, flashOn = fl && fl.ends > Date.now();
    body = `<div class="grid2 mt" style="align-items:start"><div class="card pad"><div class="row between"><h3>⚡ Flash sale</h3>${flashOn ? `<span class="tag bad">Live · ends in <b class="cd" data-cd="${fl.ends}"></b></span>` : '<span class="tag">Off</span>'}</div>
      <p class="small muted">Cut prices by a % for a limited time. Customers see the sale price, a countdown and a banner on the home page. Prices go back automatically when it ends.</p>
      ${flashOn ? `<div class="qcard"><b>${esc(fl.name)}</b> — ${fl.pct}% off ${esc(fl.cat ? cat(fl.cat).name : 'all products')}</div><button class="btn bad mt" id="stopf">${ic('x', 'sm')}Stop sale now</button>` : `<form id="ff"><label class="f">Sale name</label><input class="in" name="name" required value="Weekend Honey Sale"><div class="grid2" style="gap:10px"><div><label class="f">% off</label><input class="in" name="pct" type="number" min="1" max="80" value="15" required></div><div><label class="f">Products</label><select class="in" name="cat"><option value="">All products</option>${CATEGORIES.map(k => `<option value="${k.id}">${esc(k.name)}</option>`).join('')}</select></div></div><label class="f">Ends</label><input class="in" name="ends" type="datetime-local" required value="${new Date(Date.now() + 2 * DAY - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16)}"><button class="btn block mt">${ic('sparkle', 'sm')}Start flash sale</button></form>`}</div>
    <div class="card pad"><h3>${ic('truck', 'sm')} Free delivery</h3><p class="small muted">Local delivery (motorbike, car, truck) becomes free when the order reaches this amount. International courier is not included. Set 0 to turn off.</p>
      <form id="fdf" class="row"><input class="in" name="freeOver" type="number" min="0" step="1" value="${esc(settings.freeOver || 0)}" style="max-width:140px"><span class="muted">${esc(cur)}</span><button class="btn">Save</button></form></div></div>
    <div class="row between mt2"><h3 style="margin:0">Coupon codes</h3><button class="btn" id="newc">${ic('plus', 'sm')}New coupon</button></div>
    <div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${C.map(c => { const exp = c.expires && c.expires < Date.now(), full = c.maxUses && c.used >= c.maxUses; return `<div class="card pad"><div class="row between"><span class="gi" style="width:auto;padding:0 14px;height:40px;font-weight:800;letter-spacing:1px">${esc(c.code)}</span><span class="tag ${!c.active || exp || full ? 'bad' : 'ok'}">${!c.active ? 'Off' : exp ? 'Expired' : full ? 'Used up' : 'Active'}</span></div>
      <div class="price-big mt" style="font-size:26px">${c.type === 'percent' ? c.value + '% off' : $m(c.value) + ' off'}</div><div class="small muted">${c.minOrder ? 'Min order ' + $m(c.minOrder) + ' · ' : ''}${c.expires ? 'Until ' + fmtDate(c.expires, { day: 'numeric', month: 'short' }) : 'No end date'}</div>
      <div class="small mt">Used <b>${c.used || 0}</b>${c.maxUses ? ' / ' + c.maxUses : ''} times${c.note ? ' · ' + esc(c.note) : ''}</div>
      <div class="row mt"><label class="sw"><input type="checkbox" data-tog="${esc(c.code)}" ${c.active ? 'checked' : ''}><span></span></label><span class="grow"></span><button class="btn ghost sm" data-ed="${esc(c.code)}">${ic('edit', 'sm')}</button><button class="btn ghost sm" data-del="${esc(c.code)}">${ic('trash', 'sm')}</button></div></div>`; }).join('') || '<div class="card pad center muted">No coupons yet.</div>'}</div>`;
    const form = (c = { type: 'percent', value: 10, active: true }) => modal(c.code ? 'Edit coupon' : 'New coupon', `<form id="cf"><label class="f">Code</label><input class="in" name="code" required maxlength="20" pattern="[A-Za-z0-9_-]+" style="text-transform:uppercase" value="${esc(c.code || '')}" ${c.code ? 'readonly' : ''} placeholder="e.g. EID10">
      <div class="grid2" style="gap:10px"><div><label class="f">Type</label><select class="in" name="type"><option value="percent" ${c.type === 'percent' ? 'selected' : ''}>Percent off</option><option value="fixed" ${c.type === 'fixed' ? 'selected' : ''}>Amount off (${esc(cur)})</option></select></div><div><label class="f">Value</label><input class="in" name="value" type="number" min="0" step="0.01" required value="${esc(c.value)}"></div>
      <div><label class="f">Minimum order</label><input class="in" name="minOrder" type="number" min="0" step="0.01" value="${esc(c.minOrder || 0)}"></div><div><label class="f">Max uses (0 = unlimited)</label><input class="in" name="maxUses" type="number" min="0" value="${esc(c.maxUses || 0)}"></div></div>
      <label class="f">Ends on</label><input class="in" name="expires" type="date" value="${c.expires ? new Date(c.expires).toISOString().slice(0, 10) : ''}"><label class="f">Note</label><input class="in" name="note" value="${esc(c.note || '')}" placeholder="e.g. Eid promotion">
      <button class="btn block mt">${ic('check', 'sm')}Save coupon</button></form>`, (m, close) => {
      m.querySelector('#cf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); if (d.type === 'percent' && +d.value > 90) return toast('Percent must be 90 or less', 'bad');
        await api.saveCoupon({ code: d.code, type: d.type, value: +d.value, minOrder: +d.minOrder || 0, maxUses: +d.maxUses || 0, expires: d.expires ? new Date(d.expires + 'T23:59').getTime() : null, note: d.note, active: c.active !== false });
        log(`${c.code ? 'Edited' : 'Created'} coupon ${d.code.toUpperCase()}`); toast('Coupon saved', 'ok'); close(); render(); };
    });
    after(() => {
      const ff = $('#ff'); if (ff) ff.onsubmit = async (e) => { e.preventDefault(); const d = formData(ff), pct = Math.min(80, Math.max(1, +d.pct)), ends = new Date(d.ends).getTime(); if (ends <= Date.now()) return toast('Choose an end time in the future', 'bad');
        const L = listings.filter(l => !d.cat || l.category === d.cat); for (const l of L) await api.saveListing({ id: l.id, shopId: l.shopId, salePrice: Math.round(l.price * (1 - pct / 100) * 100) / 100, saleEnds: ends });
        await api.saveSettings({ flash: { name: d.name, pct, cat: d.cat, ends } }); S.settings = await api.settings(); log(`Started flash sale "${d.name}" ${pct}% on ${L.length} products`); toast('Flash sale is live!', 'ok'); render(); };
      const sf = $('#stopf'); if (sf) sf.onclick = async () => { if (!(await confirmBox('Stop the flash sale now?'))) return; for (const l of listings.filter(l => l.saleEnds)) await api.saveListing({ id: l.id, shopId: l.shopId, saleEnds: 0 }); await api.saveSettings({ flash: null }); S.settings = await api.settings(); log('Stopped flash sale'); toast('Sale stopped'); render(); };
      $('#fdf').onsubmit = async (e) => { e.preventDefault(); const v = +e.target.freeOver.value || 0; await api.saveSettings({ freeOver: v }); S.settings = await api.settings(); log(v ? `Free delivery over ${money(v, cur)}` : 'Turned off free delivery'); toast('Saved', 'ok'); };
      $('#newc').onclick = () => form();
      $$('[data-ed]').forEach(b => b.onclick = () => form(C.find(c => c.code === b.dataset.ed)));
      $$('[data-tog]').forEach(t => t.onchange = async () => { const c = C.find(x => x.code === t.dataset.tog); await api.saveCoupon({ ...c, active: t.checked }); log(`Turned coupon ${c.code} ${t.checked ? 'on' : 'off'}`); toast(t.checked ? 'Coupon on' : 'Coupon off', 'ok'); render(); });
      $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete coupon ' + b.dataset.del + '?')) { await api.deleteCoupon(b.dataset.del); log('Deleted coupon ' + b.dataset.del); render(); } });
    });
  }

  // ---------------- ADS ----------------
  else if (tab === 'ads') {
    const A = await api.ads(true);
    body = `<div class="row between mt"><p class="muted" style="margin:0">Banners on the home page: the big slider at the top, or a wide banner between sections.</p><button class="btn" id="newad">${ic('plus', 'sm')}New ad</button></div>
    <div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${A.map(x => { const live = x.active && (!x.start || x.start <= Date.now()) && (!x.end || x.end > Date.now()); const ctr = x.views ? (x.clicks / x.views * 100).toFixed(1) : '0.0'; return `<div class="card" style="overflow:hidden;padding:0"><div style="position:relative;height:150px"><img src="${esc(safeUrl(x.image))}" alt="" style="width:100%;height:100%;object-fit:cover"><span class="tag ${live ? 'ok' : 'bad'}" style="position:absolute;top:10px;left:10px">${live ? 'Showing' : !x.active ? 'Off' : x.end && x.end < Date.now() ? 'Ended' : 'Scheduled'}</span><span class="tag" style="position:absolute;top:10px;right:10px">${x.placement === 'feed' ? 'Between sections' : 'Top slider'}</span></div>
      <div class="pad"><b>${esc(x.title)}</b><div class="small muted">${esc(x.text || '')}</div><div class="row small mt" style="gap:14px"><span>${ic('eye', 'sm')} ${fmtNum(x.views || 0)} views</span><span>${ic('right', 'sm')} ${fmtNum(x.clicks || 0)} clicks</span><b>${ctr}% click rate</b></div>
      <div class="small muted">${x.start ? fmtDate(x.start, { day: 'numeric', month: 'short' }) : 'Now'} → ${x.end ? fmtDate(x.end, { day: 'numeric', month: 'short' }) : 'no end'}</div>
      <div class="row mt"><label class="sw"><input type="checkbox" data-atog="${esc(x.id)}" ${x.active ? 'checked' : ''}><span></span></label><span class="grow"></span><button class="btn ghost sm" data-aed="${esc(x.id)}">${ic('edit', 'sm')}</button><button class="btn ghost sm" data-adel="${esc(x.id)}">${ic('trash', 'sm')}</button></div></div></div>`; }).join('') || '<div class="card pad muted center">No ads yet.</div>'}</div>`;
    const day = (t) => t ? new Date(t).toISOString().slice(0, 10) : '';
    const form = (x = { placement: 'top', active: true, link: '#/browse' }) => modal(x.id ? 'Edit ad' : 'New ad', `<form id="adf"><div class="uploader">${uploaderHTML('upAd', x.image, false, 'Ad picture')}<p class="small muted" style="max-width:240px">Wide picture works best (for example 1600 × 700). You can also use a product photo.</p></div>
      <label class="f">Title</label><input class="in" name="title" required maxlength="60" value="${esc(x.title || '')}"><label class="f">Text</label><input class="in" name="text" maxlength="160" value="${esc(x.text || '')}">
      <div class="grid2" style="gap:10px"><div><label class="f">Button text</label><input class="in" name="cta" maxlength="24" value="${esc(x.cta || 'Shop now')}"></div><div><label class="f">Where it opens</label><select class="in" name="link">${[['#/browse', 'All products'], ...CATEGORIES.map(k => ['#/browse?cat=' + k.id, k.name]), ['#/wholesale', 'Wholesale page'], ['#/shipping', 'Shipping page'], ...listings.map(l => ['#/p/' + l.id, 'Product: ' + l.title])].map(([v, t]) => `<option value="${esc(v)}" ${x.link === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <div><label class="f">Show from</label><input class="in" type="date" name="start" value="${day(x.start)}"></div><div><label class="f">Until</label><input class="in" type="date" name="end" value="${day(x.end)}"></div></div>
      <label class="f">Placement</label><select class="in" name="placement"><option value="top" ${x.placement !== 'feed' ? 'selected' : ''}>Top slider (home)</option><option value="feed" ${x.placement === 'feed' ? 'selected' : ''}>Wide banner between sections</option></select>
      <button class="btn block mt">${ic('check', 'sm')}Save ad</button></form>`, (m, close) => {
      let img = x.image || ''; bindUploader('upAd', async (file) => { img = await api.uploadImage(file, 1600); return img; });
      m.querySelector('#adf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); if (!img) return toast('Add a picture first', 'bad');
        await api.saveAd({ id: x.id, title: d.title, text: d.text, cta: d.cta, link: d.link, placement: d.placement, image: img, active: x.active !== false, start: d.start ? new Date(d.start + 'T00:00').getTime() : null, end: d.end ? new Date(d.end + 'T23:59').getTime() : null });
        log(`${x.id ? 'Edited' : 'Created'} ad "${d.title}"`); toast('Ad saved', 'ok'); close(); render(); };
    });
    after(() => {
      $('#newad').onclick = () => form();
      $$('[data-aed]').forEach(b => b.onclick = () => form(A.find(x => x.id === b.dataset.aed)));
      $$('[data-atog]').forEach(t => t.onchange = async () => { const x = A.find(y => y.id === t.dataset.atog); await api.saveAd({ ...x, active: t.checked }); log(`Turned ad "${x.title}" ${t.checked ? 'on' : 'off'}`); toast('Saved', 'ok'); render(); });
      $$('[data-adel]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this ad?')) { await api.deleteAd(b.dataset.adel); log('Deleted an ad'); render(); } });
    });
  }

  // ---------------- REVIEWS ----------------
  else if (tab === 'reviews') {
    const RV = await api.reviews(), avg = RV.length ? RV.reduce((s, r) => s + r.rating, 0) / RV.length : 0;
    body = `<div class="kpis mt"><div class="kpi"><div class="k">${ic('star', 'sm')}Average rating</div><div class="v">${avg.toFixed(1)} / 5</div></div><div class="kpi"><div class="k">${ic('users', 'sm')}Reviews</div><div class="v">${RV.length}</div></div></div>
    <div class="card pad mt">${RV.map(r => { const l = listings.find(x => x.id === r.listingId); return `<div class="li" style="align-items:flex-start"><div class="thumb">${l ? imgOf(l) : ''}</div><div class="grow"><b class="small">${esc(r.name)}</b> · <span class="small muted">${esc(l?.title || '')} · ${ago(r.at)}</span><div style="color:#f59e0b">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div><p class="small" style="margin:2px 0">${esc(r.text)}</p></div><button class="btn ghost sm" data-rdel="${esc(r.id)}">${ic('trash', 'sm')}</button></div>`; }).join('') || '<p class="muted center">No reviews yet.</p>'}</div>`;
    after(() => $$('[data-rdel]').forEach(b => b.onclick = async () => { if (await confirmBox('Remove this review?')) { await api.deleteReview(b.dataset.rdel); log('Removed a review'); render(); } }));
  }

  // ---------------- REPORTS ----------------
  else if (tab === 'payments') {
    const q = qs(), f = q.get('f') || 'all', term = (q.get('q') || '').toLowerCase();
    const [PAYS, pr] = await Promise.all([api.allPayments().catch(() => []), api.payReady().catch(() => ({ ready: false }))]);
    const live = orders.filter(o => o.status !== 'cancelled');
    const amt = (o) => +(o.payment?.paidAmount ?? o.total) || 0;
    const when = (o) => o.payment?.paidAt || o.updatedAt || o.createdAt;
    const paid = live.filter(o => o.paymentStatus === 'paid'), check = live.filter(o => o.paymentStatus === 'pending_verification'), unpaid = live.filter(o => o.paymentStatus === 'unpaid' && o.payment?.method !== 'cod'), cod = live.filter(o => o.payment?.method === 'cod' && o.paymentStatus !== 'paid');
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const m0 = new Date(d0.getFullYear(), d0.getMonth(), 1).getTime();
    const today = paid.filter(o => when(o) >= d0.getTime()), month = paid.filter(o => when(o) >= m0);
    const autoPaid = paid.filter(o => o.payment?.provider === 'waafipay' || o.payment?.transactionId);
    const failed = PAYS.filter(x => x.status === 'failed' || x.status === 'unknown');
    const vals = [...Array(14)].map((_, i) => { const s = d0.getTime() - (13 - i) * DAY; return sum(paid.filter(o => when(o) >= s && when(o) < s + DAY), amt); });
    const labels = [...Array(14)].map((_, i) => { const d = new Date(d0.getTime() - (13 - i) * DAY); return d.getDate() + '/' + (d.getMonth() + 1); });
    const byM = {}; for (const o of paid) { const k = o.payment?.method || '?'; byM[k] = (byM[k] || 0) + amt(o); }
    const pool = f === 'paid' ? paid : f === 'check' ? check : f === 'unpaid' ? unpaid : f === 'cod' ? cod : live;
    const R = pool.filter(o => !term || `${o.id} ${o.buyerName} ${o.buyerPhone} ${o.payment?.phone} ${o.payment?.reference} ${o.payment?.transactionId}`.toLowerCase().includes(term)).sort((x, y) => when(y) - when(x));
    const modeTag = pr.ready ? `<span class="tag ok">● ON${pr.mode === 'live' ? ' · LIVE' : pr.mode === 'sandbox' ? ' · TEST (sandbox)' : ' · DEMO'}</span>` : '<span class="tag bad">● OFF</span>';
    body = `<div class="card pad mt paycon ${pr.ready ? 'on' : ''}"><div class="row wrapf between" style="gap:10px"><div class="row" style="gap:12px"><span class="gi">${ic('wallet')}</span><div><b>Automatic mobile money — EVC Plus · ZAAD · Sahal · WAAFI</b><div class="small muted">${pr.ready ? 'Customers approve with their PIN. The money goes straight into your WaafiPay merchant account and the order is marked Paid by itself.' : 'Customers send money by hand and type the SMS reference; you confirm each one below.'}</div></div></div>${modeTag}</div>
      ${pr.ready ? (pr.mode === 'sandbox' ? `<p class="small mt" style="color:var(--warn)">${ic('shield', 'sm')} Test mode: no real money moves. Set <code>WAAFI_MODE</code> to <code>live</code> in Vercel to take real payments.</p>` : '') : `<details class="mt"><summary class="small"><b>How to switch it on</b></summary><ol class="small">
        <li>Open a <b>WaafiPay merchant account</b> for the store (WAAFI / Hormuud / Telesom offices). You receive a <b>Merchant UID</b>, <b>API User ID</b> and <b>API Key</b>.</li>
        <li>Firebase → Project settings → Service accounts → <b>Generate new private key</b> (a JSON file).</li>
        <li>Vercel → hooyo-honey → Settings → <b>Environment Variables</b>: add <code>WAAFI_MERCHANT_UID</code>, <code>WAAFI_API_USER_ID</code>, <code>WAAFI_API_KEY</code>, <code>WAAFI_MODE</code> = <code>sandbox</code> (test) or <code>live</code>, and <code>FIREBASE_SERVICE_ACCOUNT</code> = the whole JSON. Then delete the JSON file from your phone.</li>
        <li>Vercel → Deployments → <b>Redeploy</b>. This card turns green.</li></ol></details>`}</div>
    <div class="card pad mt"><label class="row" style="gap:10px;align-items:center"><input type="checkbox" id="cardon" ${settings.cardPayments === true ? 'checked' : ''}><span><b>Card payments (Stripe / Flutterwave / Paystack)</b><div class="small muted">Turn on only after the payment server (Cloud Functions, Blaze plan) and the provider keys are set up. While off, customers don't see card options.</div></span></label></div>
    <div class="kpis mt">
      <div class="kpi"><div class="k">${ic('wallet', 'sm')}Money received</div><div class="v">${$m(sum(paid, amt))}</div><div class="small muted">${paid.length} paid orders</div></div>
      <div class="kpi"><div class="k">${ic('calendar', 'sm')}Today</div><div class="v">${$m(sum(today, amt))}</div><div class="small muted">${today.length} payments</div></div>
      <div class="kpi"><div class="k">${ic('chart', 'sm')}This month</div><div class="v">${$m(sum(month, amt))}</div><div class="small muted">${month.length} payments</div></div>
      <a class="kpi" href="${link('payments', { f: 'check' })}"><div class="k">${ic('clock', 'sm')}Waiting to check</div><div class="v" style="color:var(--warn)">${$m(sum(check, amt))}</div><div class="small muted">${check.length} to confirm</div></a>
      <a class="kpi" href="${link('payments', { f: 'unpaid' })}"><div class="k">${ic('x', 'sm')}Not paid yet</div><div class="v">${$m(sum(unpaid, amt))}</div><div class="small muted">${unpaid.length} orders${failed.length ? ' · ' + failed.length + ' failed tries' : ''}</div></a>
      <a class="kpi" href="${link('payments', { f: 'cod' })}"><div class="k">${ic('cash', 'sm')}Cash to collect</div><div class="v">${$m(sum(cod, amt))}</div><div class="small muted">${cod.length} cash on delivery</div></a>
    </div>
    <div class="grid2 mt"><div class="card pad"><h3 style="margin-top:0">Money in — last 14 days</h3>${columns(vals, labels, $m)}</div>
      <div class="card pad"><h3 style="margin-top:0">By payment method</h3>${bars(Object.entries(byM).sort((x, y) => y[1] - x[1]).map(([k, v]) => [esc((PAY[k]?.name || k).split(' —')[0]), v]), $m, '#16a34a')}<p class="small muted mt">${autoPaid.length} paid automatically · ${paid.length - autoPaid.length} confirmed by hand</p></div></div>
    <div class="row wrapf between mt"><form id="pf2" class="row grow" style="max-width:420px"><input class="in" name="q" placeholder="Search name, phone, reference, transaction…" value="${esc(q.get('q') || '')}"><button class="btn ghost">${ic('search', 'sm')}</button></form><button class="btn ghost" id="pexp">${ic('download', 'sm')}Export</button></div>
    <div class="chips mt">${[['all', 'All'], ['paid', 'Paid'], ['check', 'Waiting to check'], ['unpaid', 'Not paid'], ['cod', 'Cash on delivery']].map(([k, t]) => `<a class="chip ${f === k ? 'on' : ''}" href="${link('payments', { f: k })}">${t}</a>`).join('')}</div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th>Date</th><th>Order</th><th>Customer</th><th>Method</th><th>Phone · reference</th><th>Transaction ID</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
      ${R.map(o => `<tr><td class="small">${fmtDate(when(o))}</td><td><a href="#/receipt/${esc(o.id)}"><b>#${esc(o.id.slice(-6).toUpperCase())}</b></a></td><td class="small"><b>${esc(o.buyerName || '')}</b><div class="muted">${esc(o.buyerPhone || '')}</div></td>
        <td class="small">${esc((PAY[o.payment?.method]?.name || o.payment?.method || '').split(' —')[0])}${o.payment?.auto ? ' <span class="tag ok" style="font-size:10px">AUTO</span>' : ''}</td>
        <td class="small mono">${esc(o.payment?.phone || '')}${o.payment?.reference ? `<div class="muted">${esc(o.payment.reference)}</div>` : ''}</td><td class="small mono">${esc(o.payment?.transactionId || '—')}</td>
        <td><b>${money(amt(o), o.currency)}</b></td><td>${payTag(o.paymentStatus)}</td>
        <td class="row" style="gap:6px">${o.paymentStatus === 'pending_verification' ? `<button class="btn ok sm" data-pok="${esc(o.id)}">${ic('check', 'sm')}Received</button><button class="btn ghost sm" data-pno="${esc(o.id)}">${ic('x', 'sm')}Not received</button>` : o.paymentStatus !== 'paid' ? `<button class="btn ghost sm" data-pok="${esc(o.id)}">${ic('check', 'sm')}Mark paid</button>` : `<a class="btn ghost sm" href="#/receipt/${esc(o.id)}">🧾</a>`}</td></tr>`).join('') || `<tr><td colspan="9" class="muted center">No payments here yet.</td></tr>`}
    </tbody></table></div>
    ${failed.length ? `<div class="card pad mt"><h3 style="margin-top:0">${ic('x', 'sm')} Payment tries that did not go through</h3>${failed.slice(0, 20).map(x => `<div class="li"><div class="grow small"><b>#${esc(String(x.orderId || '').slice(-6).toUpperCase())} · ${esc(x.buyerName || '')}</b> · ${esc(x.wallet || x.method || '')} ${esc(x.phone || '')}<div class="muted">${esc(x.responseMsg || x.error || x.status)}${x.responseCode ? ' (' + esc(x.responseCode) + ')' : ''}</div></div><b>${money(x.amount, x.currency)}</b><span class="small muted" style="margin-left:8px">${fmtDate(x.createdAt)}</span></div>`).join('')}</div>` : ''}`;
    after(() => {
      $('#cardon').onchange = async (e) => { await api.saveSettings({ cardPayments: e.target.checked }); S.settings = await api.settings(); log('Card payments ' + (e.target.checked ? 'ON' : 'OFF')); toast('Saved', 'ok'); };
      $('#pf2').onsubmit = (e) => { e.preventDefault(); location.hash = link('payments', { q: e.target.q.value.trim() }); };
      $$('[data-pok]').forEach(b => b.onclick = async () => { const o = orders.find(x => x.id === b.dataset.pok); if (!o || !(await confirmBox(`Confirm you received ${money(o.total, o.currency)} for order #${o.id.slice(-6).toUpperCase()}?`))) return;
        await api.updateOrder(o.id, { paymentStatus: 'paid', payment: { ...o.payment, paidAmount: +o.total, paidAt: Date.now(), confirmedBy: S.user.name || S.user.email || '' } }); log(`Payment received ${money(o.total, o.currency)} — order #${o.id.slice(-6).toUpperCase()}`); toast('Marked as paid', 'ok'); render(); });
      $$('[data-pno]').forEach(b => b.onclick = async () => { const o = orders.find(x => x.id === b.dataset.pno); if (!o || !(await confirmBox('Mark this payment as NOT received? The customer will see "Not paid".'))) return;
        await api.updateOrder(o.id, { paymentStatus: 'unpaid', sellerNote: 'We could not find your payment. Please check the reference or pay again.' }); log(`Payment not received — order #${o.id.slice(-6).toUpperCase()}`); toast('Marked as not paid'); render(); });
      $('#pexp').onclick = () => exportCSV('payments', ['Date', 'Order', 'Customer', 'Phone', 'Method', 'Wallet number', 'Reference', 'Transaction ID', 'Amount', 'Currency', 'Status'], R.map(o => [new Date(when(o)).toISOString(), o.id, o.buyerName, o.buyerPhone, PAY[o.payment?.method]?.name || o.payment?.method, o.payment?.phone || '', o.payment?.reference || '', o.payment?.transactionId || '', amt(o), o.currency, o.paymentStatus]));
    });
  }
  else if (tab === 'reports') {
    const days = +(qs().get('d') || 30), from = Date.now() - days * DAY;
    const P = paidOrders(orders).filter(o => o.createdAt >= from), all = orders.filter(o => o.createdAt >= from);
    const rev = sum(P, o => o.total), items = sum(P, o => sum(o.items, i => i.qty)), disc = sum(P, o => o.discount || 0);
    const buckets = Math.min(days, 30), size = days / buckets, start = new Date(from); start.setHours(0, 0, 0, 0);
    const vals = [...Array(buckets)].map((_, i) => sum(P.filter(o => o.createdAt >= start.getTime() + i * size * DAY && o.createdAt < start.getTime() + (i + 1) * size * DAY), o => o.total));
    const labels = [...Array(buckets)].map((_, i) => { const d = new Date(start.getTime() + i * size * DAY); return d.getDate() + '/' + (d.getMonth() + 1); });
    const group = (key, lab) => { const m = {}; for (const o of P) { const k = key(o); m[k] = (m[k] || 0) + o.total; } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => [lab(k), v]); };
    const prod = {}; for (const o of P) for (const i of o.items) { const p = prod[i.id] = prod[i.id] || { t: i.title, q: 0, r: 0 }; p.q += i.qty; p.r += i.price * i.qty; }
    const top = Object.values(prod).sort((a, b) => b.r - a.r).slice(0, 8);
    body = `<div class="row wrapf between mt"><div class="seg">${[7, 30, 90, 365].map(n => `<button data-d="${n}" class="${days === n ? 'on' : ''}">${n === 365 ? '1 year' : n + ' days'}</button>`).join('')}</div><button class="btn ghost" id="exp">${ic('download', 'sm')}Export</button></div>
    <div class="kpis mt"><div class="kpi"><div class="k">${ic('wallet', 'sm')}Paid sales</div><div class="v">${$m(rev)}</div></div><div class="kpi"><div class="k">${ic('receipt', 'sm')}Paid orders</div><div class="v">${P.length}</div><div class="small muted">${all.length} placed · ${all.filter(o => o.status === 'cancelled').length} cancelled</div></div>
      <div class="kpi"><div class="k">${ic('chart', 'sm')}Average order</div><div class="v">${$m(P.length ? rev / P.length : 0)}</div></div><div class="kpi"><div class="k">${ic('box', 'sm')}Items sold</div><div class="v">${items}</div></div><div class="kpi"><div class="k">${ic('tag', 'sm')}Discounts given</div><div class="v">${$m(disc)}</div></div></div>
    <div class="card pad mt"><h3>Sales over time</h3>${columns(vals, labels, $m)}</div>
    <div class="grid2 mt"><div class="card pad"><h3>Best-selling products</h3>${bars(top.map(p => [esc(p.t) + ` <span class="muted">×${p.q}</span>`, p.r]), $m)}</div>
      <div class="card pad"><h3>Sales by country</h3>${bars(group(o => o.address?.country || '?', k => flag(k) + ' ' + esc(countryName(k))), $m, '#2563eb')}</div>
      <div class="card pad"><h3>Payment methods</h3>${bars(group(o => o.payment?.method, k => esc((PAY[k]?.name || k).split(' —')[0])), $m, '#16a34a')}</div>
      <div class="card pad"><h3>Delivery methods</h3>${bars(group(o => o.delivery?.method, k => esc(VEHICLES[k]?.name || k)), $m, '#7c3aed')}</div></div>`;
    after(() => { $$('[data-d]').forEach(b => b.onclick = () => location.hash = link('reports', { d: b.dataset.d })); $('#exp').onclick = () => exportCSV(`sales-${days}-days`, ['Product', 'Units sold', 'Revenue'], Object.values(prod).map(p => [p.t, p.q, p.r.toFixed(2)])); });
  }

  // ---------------- BRANDING ----------------
  else if (tab === 'branding') {
    let logo = settings.logo || '';
    body = `<form id="bf" class="grid2 mt" style="align-items:start"><div class="card pad"><h3>Logo</h3><p class="small muted">Square picture works best (PNG or JPG). Shown in the header, footer and browser tab.</p>
      <div class="uploader">${uploaderHTML('upLogo', logo, false, 'Upload logo')}<div><button type="button" class="btn ghost sm" id="rmLogo">${ic('trash', 'sm')}Remove logo</button><p class="small muted">Tip: drag a picture onto the box.</p></div></div>
      <h3 class="mt2">Store name</h3><label class="f">Name</label><input class="in" name="brandName" maxlength="30" value="${esc(settings.brandName || APP.name)}">
      <label class="f">Second line</label><input class="in" name="brandSub" maxlength="30" value="${esc(settings.brandSub || APP.sub)}">
      <label class="f">Tagline</label><input class="in" name="brandTagline" maxlength="60" value="${esc(settings.brandTagline || 'Pure honey · shipped worldwide')}"></div>
    <div class="card pad"><h3>Store colour</h3><div class="row mt"><input type="color" name="brandColor" class="in" style="width:80px;padding:4px" value="${esc(settings.brandColor || '#d97706')}"><div class="swatches">${['#d97706', '#b45309', '#2563eb', '#16a34a', '#7c3aed', '#e11d48', '#0d9488'].map(c => `<button type="button" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
      <h3 class="mt2">Preview</h3><div class="card pad mt" style="background:#0b1120;color:#fff"><div class="logo" id="bprev"></div></div><button class="btn block mt2">${ic('check', 'sm')}Save branding</button></div></form>`;
    after(() => {
      const f = $('#bf');
      const prev = () => { const d = formData(f); $('#bprev').innerHTML = `${safeUrl(logo) ? `<span class="mk"><img src="${esc(safeUrl(logo))}" alt=""></span>` : `<span class="mk" style="color:var(--or)">${SKEP}</span>`}<span style="color:#fff">${esc(d.brandName)}<span class="sub" style="color:${esc(d.brandColor)}">${esc(d.brandSub)}</span><small style="color:#94a3b8">${esc(d.brandTagline)}</small></span>`; };
      f.oninput = prev; prev();
      bindUploader('upLogo', async (file) => { logo = await api.uploadImage(file, 512); prev(); return logo; });
      $('#rmLogo').onclick = () => { logo = ''; $('#upLogo img')?.remove(); prev(); toast('Logo removed — press Save'); };
      $$('[data-c]').forEach(b => b.onclick = () => { f.brandColor.value = b.dataset.c; prev(); });
      f.onsubmit = async (e) => { e.preventDefault(); const d = formData(f); await api.saveSettings({ logo, brandName: d.brandName.trim(), brandSub: d.brandSub.trim(), brandTagline: d.brandTagline.trim(), brandColor: d.brandColor }); S.settings = await api.settings(); paintBrand(); log('Updated branding'); toast('Branding saved', 'ok'); };
    });
  }

  // ---------------- PEOPLE (staff & customers, full details) ----------------
  else if (tab === 'users') {
    const term = (qs().get('q') || '').toLowerCase(), roleF = qs().get('r') || '';
    const U = users.filter(u => (!roleF || u.role === roleF) && (!term || `${u.name} ${u.email} ${u.phone} ${u.city}`.toLowerCase().includes(term))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const RN = { customer: 'Customer', seller: 'Store manager', admin: 'Owner / admin' };
    body = `<div class="kpis mt">${[['', 'All', users.length], ['customer', 'Customers', users.filter(u => u.role === 'customer').length], ['seller', 'Managers', users.filter(u => u.role === 'seller').length], ['admin', 'Owners', users.filter(u => u.role === 'admin').length]].map(([r, t, n]) => `<a class="kpi" href="${link('users', { r })}" style="${roleF === r ? 'border-color:var(--brand)' : ''}"><div class="k">${ic('users', 'sm')}${t}</div><div class="v">${n}</div></a>`).join('')}</div>
    <div class="row wrapf between mt"><form id="uf" class="row grow" style="max-width:420px"><input class="in" name="q" placeholder="Search name, email, phone…" value="${esc(qs().get('q') || '')}"><button class="btn ghost">${ic('search', 'sm')}</button></form><button class="btn ghost" id="exp">${ic('download', 'sm')}Export</button></div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th>Person</th><th>Phone</th><th>Address</th><th>Registered</th><th>Role</th><th></th></tr></thead><tbody>
    ${U.map(u => `<tr><td><div class="row" style="gap:10px">${safeUrl(u.photo) ? `<img class="avatar" src="${esc(safeUrl(u.photo))}" alt="">` : `<span class="gi" style="width:34px;height:34px;border-radius:50%;font-weight:800">${esc((u.name || '?')[0])}</span>`}<div><b>${esc(u.name || '')}</b><div class="small muted">${esc(u.email || '')}</div></div></div></td>
      <td class="small">${esc(u.phone || '—')}</td><td class="small">${u.country ? flag(u.country) + ' ' : ''}${esc([u.street, u.city, u.region].filter(Boolean).join(', ') || '—')}${u.mapLink ? `<br><a style="color:var(--brand)" target="_blank" rel="noopener" href="${esc(u.mapLink)}">${ic('map', 'sm')} Map</a>` : ''}</td>
      <td class="small muted">${u.createdAt ? fmtDate(u.createdAt) : ''}</td>
      <td><select class="in" data-role="${esc(u.uid)}" style="height:36px;width:160px" ${u.uid === S.user.uid ? 'disabled' : ''}>${Object.entries(RN).map(([r, t]) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
      <td class="row" style="gap:4px"><button class="btn ghost sm" data-ucard="${esc(u.uid)}" title="Welcome card">${ic('sparkle', 'sm')}</button><button class="btn ghost sm" data-uedit="${esc(u.uid)}" title="Edit">${ic('edit', 'sm')}</button>${u.uid !== S.user.uid ? `<button class="btn ghost sm" data-udel="${esc(u.uid)}" title="Delete">${ic('trash', 'sm')}</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="center muted" style="padding:30px">Nobody found</td></tr>'}</tbody></table></div>
    <p class="small muted">Store manager: products, orders, wholesale, store dashboard. Owner / admin: everything.</p>`;
    after(() => {
      $('#uf').onsubmit = (e) => { e.preventDefault(); location.hash = link('users', { q: e.target.q.value.trim() }); };
      $('#exp').onclick = () => exportCSV('people', ['Name', 'Email', 'Phone', 'Country', 'Region', 'City', 'Street', 'Map link', 'Role', 'Registered'], U.map(u => [u.name, u.email, u.phone, countryName(u.country), u.region, u.city, u.street, u.mapLink, RN[u.role], u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 16) : '']));
      $$('[data-role]').forEach(s => s.onchange = async () => { if (s.value === 'admin' && !(await confirmBox('Give this person full owner access?'))) { render(); return; } await api.setRole(s.dataset.role, s.value); log(`Changed role of ${users.find(u => u.uid === s.dataset.role)?.name} to ${RN[s.value]}`); toast('Role updated', 'ok'); });
      $$('[data-ucard]').forEach(b => b.onclick = () => welcomeCard(users.find(u => u.uid === b.dataset.ucard), true));
      $$('[data-udel]').forEach(b => b.onclick = async () => { const u = users.find(x => x.uid === b.dataset.udel); if (!(await confirmBox(`Delete ${u.name}'s profile? Their orders are kept.`))) return; try { await api.deleteUser(u.uid); log('Deleted person ' + u.name); toast('Deleted'); render(); } catch (e) { toast(e.message, 'bad'); } });
      $$('[data-uedit]').forEach(b => b.onclick = () => { const u = users.find(x => x.uid === b.dataset.uedit);
        modal('Edit ' + (u.name || ''), `<form id="ue"><div class="grid2" style="gap:10px"><div><label class="f">Full name</label><input class="in" name="name" required value="${esc(u.name || '')}"></div><div><label class="f">Phone</label><input class="in" name="phone" value="${esc(u.phone || '')}"></div>
          <div><label class="f">Country</label><select class="in" name="country">${COUNTRIES.map(c => `<option value="${c.code}" ${u.country === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select></div><div><label class="f">Region</label><div id="uer"></div></div>
          <div><label class="f">City</label><input class="in" name="city" value="${esc(u.city || '')}"></div><div><label class="f">Street</label><input class="in" name="street" value="${esc(u.street || '')}"></div></div>
          <label class="f">Map link</label><input class="in" name="mapLink" value="${esc(u.mapLink || '')}"><label class="f">Email (sign-in)</label><input class="in" value="${esc(u.email || '')}" disabled>
          <p class="small muted">Registered ${u.createdAt ? fmtDate(u.createdAt) : '—'}</p><button class="btn block">${ic('check', 'sm')}Save</button></form>`, (m, close) => {
          const f = m.querySelector('#ue'), rb = () => { const r = regionsOf(f.country.value); m.querySelector('#uer').innerHTML = r.length ? `<select class="in" name="region"><option value="">—</option>${r.map(x => `<option ${x === u.region ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input class="in" name="region" value="${esc(u.region || '')}">`; };
          f.country.onchange = rb; rb();
          f.onsubmit = async (e) => { e.preventDefault(); const d = formData(f); if (d.mapLink && !isMapLink(d.mapLink) && !parseMapLink(d.mapLink)) return toast('Use a Google Maps, Apple Maps or OpenStreetMap link', 'bad'); const pos = parseMapLink(d.mapLink); await api.updateUser(u.uid, { ...d, lat: pos?.lat ?? null, lng: pos?.lng ?? null }); log('Edited details of ' + d.name); toast('Saved', 'ok'); close(); render(); };
        }); });
    });
  }

  // ---------------- DELIVERY BOARD (5 stages) ----------------
  else if (tab === 'delivery') {
    const ST = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
    const recent = orders.filter(o => o.status !== 'cancelled' && (o.status !== 'delivered' || o.createdAt > Date.now() - 3 * DAY));
    body = `<p class="muted mt">Move each order through the 5 delivery stages. Customers see every change live on their order page.</p>
    <div class="board mt">${ST.map((s, si) => { const col = recent.filter(o => o.status === s); return `<div class="bcol"><div class="row between"><b>${si + 1}. ${esc(STATUS[s][0])}</b><span class="tag ${STATUS[s][1]}">${col.length}</span></div>
      ${col.map(o => `<div class="bcard"><div class="row between"><b class="small">#${esc(o.id.slice(-6).toUpperCase())}</b>${payTag(o.paymentStatus)}</div><div class="small"><b>${esc(o.buyerName || '')}</b> · ${money(o.total, o.currency)}</div>
        <div class="small muted">${flag(o.address?.country)} ${esc([o.address?.street, o.address?.city].filter(Boolean).join(', '))}</div><div class="small muted">${ic(VEHICLES[o.delivery?.method]?.icon || 'truck', 'sm')} ${esc(VEHICLES[o.delivery?.method]?.name || '')}${o.delivery?.driverName ? ' · ' + esc(o.delivery.driverName) : ''}</div>
        <div class="row mt" style="gap:6px">${si > 0 ? `<button class="btn ghost sm" data-mv="${esc(o.id)}:${ST[si - 1]}" aria-label="Back">${ic('left', 'sm')}</button>` : ''}<button class="btn ghost sm grow" data-o="${esc(o.id)}">${ic('edit', 'sm')}Driver</button>${si < 4 ? `<button class="btn sm" data-mv="${esc(o.id)}:${ST[si + 1]}" title="Move to: ${esc(STATUS[ST[si + 1]][0])}" aria-label="Move to ${esc(STATUS[ST[si + 1]][0])}">${ic('right', 'sm')}</button>` : ''}</div></div>`).join('') || '<p class="small muted center">Empty</p>'}</div>`; }).join('')}</div>`;
    after(() => {
      $$('[data-mv]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.mv.split(':'); const o = orders.find(x => x.id === id); if (st === 'out_for_delivery' && !o.delivery?.driverName) { toast('Add the driver first', 'bad'); manageOrder(o, shop); return; } await api.updateOrder(id, { status: st }, STATUS[st][0]); log(`Order #${id.slice(-6).toUpperCase()} → ${STATUS[st][0]}`); toast(STATUS[st][0], 'ok'); render(); });
      $$('[data-o]').forEach(b => b.onclick = () => manageOrder(orders.find(o => o.id === b.dataset.o), shop));
    });
  }

  // ---------------- CONTENT: cards, pages, categories ----------------
  else if (tab === 'content') {
    const cards = { welcome: { title: 'Welcome, {name}!', message: '', color: '#d97706', offer: '' }, thanks: { title: 'Thank you, {name}!', message: '', color: '#16a34a' }, ...(settings.cards || {}) };
    const pages = settings.pages || {};
    body = `<div class="grid2 mt" style="align-items:start"><form id="cf" class="card pad"><h3>${ic('sparkle', 'sm')} Welcome & thank-you cards</h3><p class="small muted">Shown when someone registers and after every order. Use {name} for the person's first name and {store} for your store name.</p>
      ${[['welcome', 'Welcome card (new account)'], ['thanks', 'Thank-you card (after order)']].map(([k, t]) => `<h4 class="mt2" style="margin-bottom:4px">${t}</h4><label class="f">Title</label><input class="in" name="${k}_title" maxlength="80" value="${esc(cards[k].title || '')}">
        <label class="f">Message</label><textarea class="in" name="${k}_message" maxlength="400">${esc(cards[k].message || '')}</textarea>${k === 'welcome' ? `<label class="f">Gift / offer line</label><input class="in" name="welcome_offer" maxlength="120" value="${esc(cards.welcome.offer || '')}">` : ''}
        <label class="f">Design</label><div class="dpick">${CARD_DESIGNS.map(([d, t]) => `<label class="dp d-${d}" style="--c:${esc(cards[k].color || '#d97706')}"><input type="radio" name="${k}_design" value="${d}" ${(cards[k].design || 'honey') === d ? 'checked' : ''}><span class="sw"><i></i><i></i><i></i></span><small>${t}</small></label>`).join('')}</div>
        <div class="row mt"><label class="small">Colour</label><input type="color" class="in" name="${k}_color" value="${esc(cards[k].color || '#d97706')}" style="width:70px;padding:4px"><button type="button" class="btn ghost sm" data-prev="${k}">${ic('eye', 'sm')}Preview</button></div>`).join('')}
      <p class="small muted mt">The cards always use your logo and store name from <b>Branding</b>, so they change by themselves when you update them.</p>
      <button class="btn block mt2">${ic('check', 'sm')}Save cards</button></form>
    <div><form id="pgf" class="card pad"><h3>${ic('receipt', 'sm')} Information pages</h3>${[['about', 'About us'], ['faq', 'Help & FAQ'], ['terms', 'Terms'], ['privacy', 'Privacy']].map(([k, t]) => `<label class="f">${t} <a class="small" style="color:var(--brand)" href="#/page/${k}">view</a></label><textarea class="in" name="${k}" rows="3" maxlength="5000">${esc(pages[k] || '')}</textarea>`).join('')}<button class="btn block mt">${ic('check', 'sm')}Save pages</button></form>
    <div class="card pad mt"><div class="row between"><h3>${ic('grid', 'sm')} Categories</h3><button class="btn sm" id="addcat">${ic('plus', 'sm')}Add</button></div><p class="small muted">Rename, recolour, change the icon, add or remove categories.</p>
      ${CATEGORIES.map((c, i) => `<div class="li"><span class="ci gi" style="background:${grad(c)}">${ic(c.icon)}</span><div class="grow"><b>${esc(c.name)}</b><div class="small muted">${listings.filter(l => l.category === c.id).length} products</div></div><button class="btn ghost sm" data-cedit="${i}">${ic('edit', 'sm')}</button><button class="btn ghost sm" data-cdel="${i}">${ic('trash', 'sm')}</button></div>`).join('')}</div></div></div>`;
    after(() => {
      const cf = $('#cf'), read = () => { const d = formData(cf); return { welcome: { title: d.welcome_title, message: d.welcome_message, color: d.welcome_color, offer: d.welcome_offer, design: d.welcome_design || 'honey' }, thanks: { title: d.thanks_title, message: d.thanks_message, color: d.thanks_color, design: d.thanks_design || 'honey' } }; };
      cf.addEventListener('input', (e) => { if (/_color$/.test(e.target.name)) { const k = e.target.name.split('_')[0]; $$(`[name=${k}_design]`, cf).forEach(r => r.closest('.dp').style.setProperty('--c', e.target.value)); } });
      $$('[data-prev]').forEach(b => b.onclick = () => { const keep = S.settings.cards; S.settings.cards = read(); if (b.dataset.prev === 'welcome') welcomeCard({ ...S.user }, true); else thanksCard({ id: 'preview00001', buyerName: S.user?.name || 'Customer', items: [{ title: 'Sidr Honey — 1 kg', qty: 2 }], total: 76, currency: 'USD', createdAt: Date.now(), address: { city: S.user?.city || 'Mogadishu', country: S.user?.country || 'SO' } }); S.settings.cards = keep; });
      cf.onsubmit = async (e) => { e.preventDefault(); await api.saveSettings({ cards: read() }); S.settings = await api.settings(); log('Updated welcome / thank-you cards'); toast('Cards saved', 'ok'); };
      $('#pgf').onsubmit = async (e) => { e.preventDefault(); await api.saveSettings({ pages: formData(e.target) }); S.settings = await api.settings(); log('Updated information pages'); toast('Pages saved', 'ok'); };
      const saveCats = async (list, msg) => { await api.saveSettings({ categories: list }); S.settings = await api.settings(); setCategories(list); log(msg); toast('Saved — reloading menu', 'ok'); setTimeout(() => location.reload(), 600); };
      const catForm = (c, i) => modal(i == null ? 'New category' : 'Edit category', `<form id="ctf"><label class="f">Name</label><input class="in" name="name" required maxlength="40" value="${esc(c.name || '')}">
        <label class="f">Icon</label><div class="iconpick">${ICONS.map(n => `<label><input type="radio" name="icon" value="${n}" ${c.icon === n ? 'checked' : ''} hidden><span>${ic(n)}</span></label>`).join('')}</div>
        <div class="row mt"><label class="small">Colours</label><input type="color" class="in" name="c1" value="${esc(c.c1 || '#f59e0b')}" style="width:64px;padding:4px"><input type="color" class="in" name="c2" value="${esc(c.c2 || '#b45309')}" style="width:64px;padding:4px"></div><button class="btn block mt">${ic('check', 'sm')}Save</button></form>`, (m, close) => {
        m.querySelector('#ctf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); const list = CATEGORIES.map(x => ({ ...x })); const item = { id: c.id || d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) + '-' + Date.now().toString(36).slice(-3), name: d.name.trim(), icon: d.icon || 'box', c1: d.c1, c2: d.c2 }; if (i == null) list.push(item); else list[i] = item; close(); await saveCats(list, (i == null ? 'Added' : 'Edited') + ' category ' + item.name); };
      });
      $('#addcat').onclick = () => catForm({}, null);
      $$('[data-cedit]').forEach(b => b.onclick = () => catForm(CATEGORIES[+b.dataset.cedit], +b.dataset.cedit));
      $$('[data-cdel]').forEach(b => b.onclick = async () => { const c = CATEGORIES[+b.dataset.cdel], n = listings.filter(l => l.category === c.id).length; if (n) return toast(`Move or delete its ${n} products first`, 'bad'); if (!(await confirmBox('Delete category ' + c.name + '?'))) return; await saveCats(CATEGORIES.filter((_, k) => k !== +b.dataset.cdel).map(x => ({ ...x })), 'Deleted category ' + c.name); });
    });
  }

  // ---------------- SETTINGS ----------------
  else if (tab === 'settings') {
    body = `<form id="ps" class="grid2 mt" style="align-items:start"><div class="card pad"><h3>Store status</h3>
      <div class="set-row"><span class="gi">${ic('store')}</span><div class="grow"><b>Store open for orders</b><div class="small muted">Turn off during holidays or stock-taking. Customers can still browse.</div></div><label class="sw"><input type="checkbox" name="storeOpen" ${settings.storeOpen !== false ? 'checked' : ''}><span></span></label></div>
      <label class="f">Message when closed</label><input class="in" name="closedMessage" maxlength="160" value="${esc(settings.closedMessage || '')}" placeholder="e.g. Closed for Eid — back on Monday">
      <h3 class="mt2">Announcement bar</h3><input class="in mt" name="announcement" maxlength="160" value="${esc(settings.announcement || '')}">
      <h3 class="mt2">Low-stock alert</h3><p class="small muted">Warn me when a product has this many or fewer left.</p><input class="in" name="lowStock" type="number" min="0" value="${esc(low)}" style="max-width:140px"></div>
    <div class="card pad"><h3>Delivery & payments</h3><p class="small muted">Fees for motorbike, car, truck and international courier; countries you ship to; EVC / ZAAD / Sahal / WAAFI numbers; cards.</p><a class="btn ghost" href="#/sell/${esc(sid)}">${ic('settings', 'sm')}Open delivery & payment settings</a>
      <h3 class="mt2">Store page</h3><a class="btn ghost" href="#/s/${esc(sid)}">${ic('eye', 'sm')}View store page</a>
      ${api.mode === 'demo' ? `<h3 class="mt2">Demo data</h3><button type="button" class="btn ghost" id="rst">${ic('refresh', 'sm')}Reset demo data</button>` : ''}
      <button class="btn block mt2">${ic('check', 'sm')}Save settings</button></div></form>`;
    after(() => {
      $('#ps').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); await api.saveSettings({ storeOpen: !!d.storeOpen, closedMessage: d.closedMessage, announcement: d.announcement, lowStock: +d.lowStock || 0 }); S.settings = await api.settings(); $('#ann').textContent = S.settings.announcement || ''; log(`Updated store settings (store ${d.storeOpen ? 'open' : 'closed'})`); toast('Settings saved', 'ok'); render(); };
      const r = $('#rst'); if (r) r.onclick = async () => { if (await confirmBox('Delete all demo data and start fresh?')) api.resetDemo(); };
    });
  }

  // ---------------- ACTIVITY ----------------
  else if (tab === 'feedback') {
    const fs = qs().get('s') || 'all', L = FB.filter(x => fs === 'all' || (x.status || 'new') === fs);
    const avg = FB.filter(x => x.rating).length ? (FB.filter(x => x.rating).reduce((t, x) => t + x.rating, 0) / FB.filter(x => x.rating).length).toFixed(1) : '–';
    body = `<div class="kpis mt"><div class="kpi"><div class="k">${ic('send', 'sm')}Feedback</div><div class="v">${FB.length}</div></div><div class="kpi"><div class="k">${ic('bell', 'sm')}New</div><div class="v">${FB.filter(x => (x.status || 'new') === 'new').length}</div></div><div class="kpi"><div class="k">${ic('star', 'sm')}Average stars</div><div class="v">${avg}</div></div></div>
      <div class="chips mt">${[['all', 'All'], ['new', 'New'], ['read', 'Seen'], ['resolved', 'Resolved']].map(([k, t]) => `<a class="chip ${fs === k ? 'on' : ''}" href="${link('feedback', { s: k })}">${t} (${k === 'all' ? FB.length : FB.filter(x => (x.status || 'new') === k).length})</a>`).join('')}</div>
      <div style="max-width:760px">${L.map(x => fbItem(x, true)).join('') || '<div class="card pad mt center muted">No feedback yet.</div>'}</div>`;
    after(() => {
      $$('.fbi').forEach(card => { const id = card.dataset.fb, x = FB.find(f => f.id === id);
        $$('[data-fbs]', card).forEach(b => b.onclick = async () => { await api.updateFeedback(id, { status: b.dataset.fbs }); log('Feedback marked ' + b.dataset.fbs); toast('Updated', 'ok'); render(); });
        card.querySelector('[data-fbr]').onclick = () => modal('Reply to ' + (x.name || 'customer'), `<form id="fbrf"><textarea class="in" name="reply" rows="4" maxlength="1000" required placeholder="Your reply…">${esc(x.reply || '')}</textarea><button class="btn block mt">${ic('send', 'sm')}Send reply</button></form>`, (m, close) => {
          m.querySelector('#fbrf').onsubmit = async (e) => { e.preventDefault(); await api.updateFeedback(id, { reply: e.target.reply.value.trim(), status: 'resolved' }); log('Replied to feedback from ' + (x.name || '')); toast('Reply sent — the customer sees it on their Feedback page', 'ok'); close(); render(); }; });
        card.querySelector('[data-fbd]').onclick = async () => { if (await confirmBox('Delete this feedback?')) { await api.deleteFeedback(id); log('Deleted feedback'); toast('Deleted'); render(); } };
      });
    });
  }
  else if (tab === 'activity') {
    const G = await api.logs();
    body = `<p class="muted mt">Every change made in the admin — who did it and when.</p><div class="card pad mt">${G.map(g => `<div class="li"><span class="gi" style="width:36px;height:36px;border-radius:11px">${ic('history', 'sm')}</span><div class="grow"><b class="small">${esc(g.text)}</b><div class="small muted">${esc(g.by || '')} · ${fmtDate(g.at)}</div></div></div>`).join('') || '<p class="muted center">No activity yet.</p>'}</div>`;
  }

  const closed = settings.storeOpen === false;
  return `<div class="row between wrapf"><div class="row"><span class="gi">${ic('shield')}</span><div><h1>Admin manager</h1><div class="muted">Everything about your store in one place</div></div></div>
    <span class="row" style="gap:8px"><a class="btn ghost sm" href="#/scan">${ic('scan', 'sm')}Scan QR</a>${closed ? `<a class="tag bad" href="#/admin/settings" style="font-size:14px;padding:8px 14px">${ic('lock', 'sm')} Store is closed</a>` : `<span class="tag ok" style="font-size:14px;padding:8px 14px">● Store open</span>`}</span></div>
    <nav class="tabs mt">${TABS.map(([k, i, t, n]) => `<a class="${tab === k ? 'on' : ''}" href="#/admin/${k}">${ic(i, 'sm')}${t}${n ? ` <span class="tag ${k === 'inventory' ? 'bad' : 'warn'}">${n}</span>` : ''}</a>`).join('')}</nav>${body}`;
}

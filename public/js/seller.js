import { api } from './data.js';
import { COUNTRIES, regionsOf, countryName, flag, money, CURRENCIES, dialCode } from './geo.js';
import { $, $$, esc, ic, CATEGORIES, cat, VEHICLES, PAY, STATUS, statusTag, payTag, imgOf, fmtNum, fmtDate, ago, toast, modal, confirmBox, formData, safeUrl } from './ui.js';
import { S, isAdmin } from './state.js';
import { APP } from './config.js';
import { render, routeTo, reqTag } from './app.js';

const after = (fn) => (window.__after ? window.__after(fn) : setTimeout(fn, 0));

// ================= OPEN / EDIT A SHOP =================
export async function viewSell(id) {
  let s = { country: S.user.country || S.country || 'SO', currency: 'USD', type: 'food', delivery: { pickup: { on: true }, motorbike: { on: true, fee: 2 } }, payments: { cod: true }, shipsTo: [] };
  if (id) { s = await api.shop(id); if (!s) throw new Error('Shop not found'); if (s.ownerId !== S.user.uid && !isAdmin()) throw new Error('Not your shop'); }
  after(() => {
    const f = $('#shopf');
    const rb = () => { const r = regionsOf(f.country.value); $('#srg').innerHTML = r.length ? `<select class="in" name="region" required><option value="">Choose…</option>${r.map(x => `<option ${x === s.region ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input class="in" name="region" value="${esc(s.region || '')}" placeholder="State / province">`; };
    f.country.onchange = () => { rb(); if (!f.phone.value) f.phone.value = dialCode(f.country.value) + ' '; }; rb();
    $('#sgeo').onclick = () => navigator.geolocation?.getCurrentPosition(p => { f.lat.value = p.coords.latitude.toFixed(5); f.lng.value = p.coords.longitude.toFixed(5); toast('Shop location saved', 'ok'); }, () => toast('Location not allowed — type it on Google Maps and copy the numbers', 'bad'));
    const allW = $('#allw'); const sync = () => { $('#shipsel').disabled = allW.checked; }; allW.onchange = sync; sync();
    for (const [k, inp] of [['logo', '#logoIn'], ['cover', '#coverIn']]) {
      $(inp).onchange = async (e) => { const file = e.target.files[0]; if (!file) return; toast('Uploading…'); try { const url = await api.uploadImage(file); f[k].value = url; $('#' + k + 'Pv').innerHTML = `<img src="${esc(url)}" style="width:64px;height:64px;object-fit:cover;border-radius:12px">`; toast('Uploaded', 'ok'); } catch (err) { toast(err.message, 'bad'); } };
    }
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f); const btn = $('#ssave'); btn.disabled = true;
      const delivery = {}; for (const k of Object.keys(VEHICLES)) delivery[k] = { on: !!d['d_' + k], fee: +(d['f_' + k] || 0) };
      const payments = {}; for (const k of Object.keys(PAY)) { if (PAY[k].manual) payments[k] = (d['p_' + k] || '').trim(); else payments[k] = !!d['p_' + k]; }
      const shipsTo = allW.checked ? ['*'] : $$('#shipsel option:checked').map(o => o.value);
      const shop = { id: s.id, name: d.name.trim(), type: d.type, description: d.description, phone: d.phone, whatsapp: d.whatsapp, email: d.email, country: d.country, region: d.region || '', city: d.city, address: d.address, lat: d.lat ? +d.lat : null, lng: d.lng ? +d.lng : null, hours: d.hours, currency: d.currency, color: d.color, logo: d.logo || '', cover: d.cover || '', delivery, payments, shipsTo: shipsTo.length ? shipsTo : [d.country] };
      try { const r = await api.saveShop(shop); toast(id ? 'Shop updated' : (r.status === 'active' ? 'Your shop is live!' : 'Shop created — waiting for admin approval'), 'ok'); routeTo('#/dashboard/' + r.id); }
      catch (err) { toast(err.message, 'bad'); btn.disabled = false; }
    };
  });
  const chk = (n, on) => `<input type="checkbox" name="${n}" ${on ? 'checked' : ''}>`;
  return `<h1>${id ? 'Store settings' : 'Set up your store'}</h1><p class="muted">Address, map location, delivery options, countries you ship to and how customers pay.</p>
  <form id="shopf" class="grid2 mt" style="align-items:start"><div>
    <div class="card pad"><h3>${ic('store', 'sm')} Business</h3>
      <label class="f">Business name</label><input class="in" name="name" required maxlength="70" value="${esc(s.name || '')}" placeholder="Hooyo Honey">
      <label class="f">What do you sell?</label><select class="in" name="type">${CATEGORIES.map(c => `<option value="${c.id}" ${s.type === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <label class="f">About your business</label><textarea class="in" name="description" maxlength="1500">${esc(s.description || '')}</textarea>
      <div class="grid2" style="gap:10px"><div><label class="f">Logo</label><div class="row"><span id="logoPv">${safeUrl(s.logo) ? `<img src="${esc(s.logo)}" style="width:64px;height:64px;object-fit:cover;border-radius:12px">` : ''}</span><label class="btn ghost sm">${ic('upload', 'sm')}Upload<input type="file" accept="image/*" id="logoIn" hidden></label></div><input type="hidden" name="logo" value="${esc(s.logo || '')}"></div>
      <div><label class="f">Brand colour</label><input class="in" type="color" name="color" value="${esc(s.color || '#2563eb')}" style="padding:4px"></div></div>
      <input type="hidden" name="cover" value="${esc(s.cover || '')}"><span id="coverPv" hidden></span><input type="file" id="coverIn" hidden>
      <div class="grid2" style="gap:10px"><div><label class="f">Phone</label><input class="in" name="phone" required value="${esc(s.phone || dialCode(s.country) + ' ')}"></div><div><label class="f">WhatsApp (optional)</label><input class="in" name="whatsapp" value="${esc(s.whatsapp || '')}"></div></div>
      <label class="f">Email (optional)</label><input class="in" name="email" type="email" value="${esc(s.email || '')}">
      <label class="f">Opening hours</label><input class="in" name="hours" value="${esc(s.hours || '')}" placeholder="Sat–Thu 8:00–22:00"></div>
    <div class="card pad mt"><h3>${ic('pin', 'sm')} Location</h3>
      <label class="f">Country</label><select class="in" name="country" required>${COUNTRIES.map(c => `<option value="${c.code}" ${s.country === c.code ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select>
      <div class="grid2" style="gap:10px"><div><label class="f">Region</label><div id="srg"></div></div><div><label class="f">City</label><input class="in" name="city" required value="${esc(s.city || '')}"></div></div>
      <label class="f">Street address / market / building</label><input class="in" name="address" required value="${esc(s.address || '')}">
      <div class="grid2" style="gap:10px"><div><label class="f">Latitude</label><input class="in" name="lat" value="${esc(s.lat ?? '')}" inputmode="decimal"></div><div><label class="f">Longitude</label><input class="in" name="lng" value="${esc(s.lng ?? '')}" inputmode="decimal"></div></div>
      <button type="button" class="btn ghost sm mt" id="sgeo">${ic('pin', 'sm')}I am at my shop — use my location</button></div>
  </div><div>
    <div class="card pad"><h3>${ic('truck', 'sm')} Delivery</h3><p class="small muted">Turn on what you offer and set the fee.</p>
      ${Object.entries(VEHICLES).map(([k, v]) => `<div class="row" style="margin:8px 0"><label class="chk grow">${chk('d_' + k, s.delivery?.[k]?.on)}${ic(v.icon, 'sm')}${esc(v.name)}</label>${k === 'pickup' ? '' : `<input class="in" name="f_${k}" type="number" step="0.01" min="0" style="width:110px" placeholder="Fee" value="${esc(s.delivery?.[k]?.fee ?? '')}">`}</div>`).join('')}
      <label class="f">Currency</label><select class="in" name="currency">${CURRENCIES.map(c => `<option ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <label class="f">Countries you deliver to</label><label class="chk">${chk('allw', (s.shipsTo || []).includes('*')).replace('name="allw"', 'id="allw"')}${ic('globe', 'sm')}Worldwide — all countries</label>
      <select class="in mt" id="shipsel" multiple style="height:140px">${COUNTRIES.map(c => `<option value="${c.code}" ${(s.shipsTo || []).includes(c.code) ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</select><p class="small muted">Hold Ctrl / long-press to choose several. Leave empty = your own country.</p></div>
    <div class="card pad mt"><h3>${ic('wallet', 'sm')} How customers pay you</h3>
      <p class="small muted">Mobile money: type your merchant number. Customers send money and enter the SMS reference; you confirm it.</p>
      ${Object.entries(PAY).map(([k, v]) => v.manual ? `<div class="row" style="margin:8px 0"><span class="chk grow" style="cursor:default">${ic(v.icon, 'sm')}${esc(v.name)}</span><input class="in" name="p_${k}" style="width:160px" placeholder="Merchant no." value="${esc(s.payments?.[k] || '')}"></div>` : `<label class="chk" style="margin:8px 0">${chk('p_' + k, s.payments?.[k])}${ic(v.icon, 'sm')}${esc(v.name)}</label>`).join('')}
      <p class="small muted">${ic('lock', 'sm')} Card payments go through Stripe, Flutterwave or Paystack once the platform owner connects them. Card numbers never touch this site.</p></div>
    <button class="btn block mt" id="ssave">${ic('check', 'sm')}${id ? 'Save changes' : 'Create my shop'}</button>
  </div></form>`;
}

// ================= SELLER DASHBOARD =================
export async function viewDashboard(shopId, tab = 'overview') {
  if (!shopId && isAdmin()) shopId = APP.storeId;
  const shops = isAdmin() && shopId ? [await api.shop(shopId)].filter(Boolean) : await api.myShops();
  if (!shops.length) return `<div class="card pad center mt"><div class="empty">${ic('store')}<h2>Set up your store</h2><p>Add the store details once: address, delivery and payments.</p>${isAdmin() ? `<a class="btn" href="#/sell">${ic('plus', 'sm')}Set up store</a>` : '<p class="muted">Ask the owner to give you access.</p>'}</div></div>`;
  const shop = shops.find(s => s.id === shopId) || shops[0];
  const [L, O, RQ] = await Promise.all([api.listings({ shopId: shop.id, includeHidden: true }), api.shopOrders(shop.id), api.shopRequests(shop.id)]);
  const tabs = [['overview', 'chart', 'Overview'], ['products', 'box', 'Products'], ['orders', 'receipt', 'Orders'], ['bookings', 'calendar', 'Bookings'], ['requests', 'truck', 'Wholesale'], ['settings', 'settings', 'Shop settings']];
  const base = '#/dashboard/' + shop.id;
  let body = '';
  const paid = O.filter(o => o.paymentStatus === 'paid' && o.status !== 'cancelled');
  if (tab === 'overview') {
    const sales = paid.reduce((s, o) => s + o.total, 0), views = L.reduce((s, l) => s + (l.views || 0), 0);
    const todo = O.filter(o => ['pending', 'confirmed', 'packed'].includes(o.status));
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
    const per = days.map(d => O.filter(o => o.status !== 'cancelled' && o.createdAt >= d.getTime() && o.createdAt < d.getTime() + 864e5).reduce((s, o) => s + o.total, 0));
    const mx = Math.max(1, ...per);
    body = `<div class="kpis mt">
      <div class="kpi"><div class="k">${ic('wallet', 'sm')}Paid sales</div><div class="v">${money(sales, shop.currency)}</div></div>
      <div class="kpi"><div class="k">${ic('receipt', 'sm')}Orders</div><div class="v">${O.length}</div></div>
      <div class="kpi"><div class="k">${ic('bell', 'sm')}To do</div><div class="v" style="color:var(--warn)">${todo.length}</div></div>
      <div class="kpi"><div class="k">${ic('eye', 'sm')}Product views</div><div class="v">${fmtNum(views)}</div></div>
      <div class="kpi"><div class="k">${ic('box', 'sm')}Listings</div><div class="v">${L.length}</div></div></div>
    <div class="card pad mt"><h3>Last 14 days</h3><div style="display:flex;align-items:end;gap:6px;height:140px;margin-top:14px">${per.map((v, i) => `<div title="${money(v, shop.currency)}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:100%;height:${Math.max(3, v / mx * 120)}px;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--brand),#7c3aed)"></div><span class="small muted" style="font-size:10px">${days[i].getDate()}</span></div>`).join('')}</div></div>
    <div class="grid2 mt"><div class="card pad"><h3>Needs your action</h3>${todo.slice(0, 6).map(orderRow).join('') || '<p class="muted">All done 🎉</p>'}</div>
      <div class="card pad"><h3>Top products</h3>${[...L].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 6).map(l => `<div class="li"><div class="thumb">${imgOf(l)}</div><div class="grow small"><b>${esc(l.title)}</b><div class="muted">${money(l.price, l.currency)} · stock ${l.stock ?? '—'}</div></div><span class="small">${ic('eye', 'sm')} ${fmtNum(l.views || 0)}</span></div>`).join('') || '<p class="muted">No products yet</p>'}</div></div>`;
  } else if (tab === 'products') {
    body = `<div class="row between mt"><span class="muted">${L.length} listing(s)</span><button class="btn" id="newp">${ic('plus', 'sm')}Add product or service</button></div>
    <div class="card mt scrollx"><table class="tbl"><thead><tr><th></th><th>Name</th><th>Price</th><th>Stock</th><th>Views</th><th>Status</th><th></th></tr></thead><tbody>
    ${L.map(l => `<tr><td><div class="thumb">${imgOf(l)}</div></td><td><b>${esc(l.title)}</b><div class="small muted">${esc(cat(l.category).name)}${l.kind === 'service' ? ' · service' : ''}</div></td><td>${money(l.price, l.currency)}</td><td>${l.kind === 'service' ? '—' : `<span class="${l.stock < 5 ? 'tag bad' : ''}">${l.stock}</span>`}</td><td>${fmtNum(l.views || 0)}</td><td>${l.status === 'active' ? '<span class="tag ok">Live</span>' : '<span class="tag">Hidden</span>'}</td>
    <td class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-edit="${esc(l.id)}">${ic('edit', 'sm')}</button><button class="btn ghost sm" data-del="${esc(l.id)}">${ic('trash', 'sm')}</button></td></tr>`).join('') || `<tr><td colspan="7" class="center muted" style="padding:30px">Add your first product — honey, honeycomb, gift boxes.</td></tr>`}</tbody></table></div>
    ${shop.status !== 'active' ? `<p class="tag warn mt">Your shop is ${esc(shop.status)}. Products show to customers after admin approval.</p>` : ''}`;
    after(() => {
      $('#newp').onclick = () => listingForm(shop);
      $$('[data-edit]').forEach(b => b.onclick = () => listingForm(shop, L.find(l => l.id === b.dataset.edit)));
      $$('[data-del]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this listing? This cannot be undone.')) { await api.deleteListing(b.dataset.del); toast('Deleted'); render(); } });
    });
  } else if (tab === 'orders' || tab === 'bookings') {
    const list = tab === 'bookings' ? O.filter(o => o.items.some(i => i.bookingAt)) : O;
    const f = new URLSearchParams(location.hash.split('?')[1] || '').get('f') || 'open';
    const shown = list.filter(o => f === 'all' ? true : f === 'open' ? !['delivered', 'cancelled'].includes(o.status) : o.status === f);
    body = `<div class="chips mt">${[['open', 'Open'], ['all', 'All'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']].map(([k, t]) => `<a class="chip ${f === k ? 'on' : ''}" href="${base}/${tab}?f=${k}">${t}</a>`).join('')}</div>
    <div class="card mt pad">${shown.map(orderRow).join('') || '<p class="muted center">No orders here.</p>'}</div>`;
  } else if (tab === 'requests') {
    body = `<p class="muted mt">Hotels, shops and families ask for wholesale or weekly delivery. Reply with a price and a delivery schedule.</p>` + (RQ.map(r => `<div class="card pad mt"><div class="row between wrapf"><div><b>${esc(r.service)}</b>${r.device ? ' · ' + esc(r.device) : ''}<div class="small muted">${esc(r.name)} · <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a> · ${ago(r.createdAt)} · Qty: ${esc(r.device || '')}</div></div>${reqTag(r.status)}</div>
      <p class="small" style="white-space:pre-wrap">${esc(r.details)}</p>${(r.photos || []).length ? `<div class="row wrapf">${r.photos.map(u => `<img src="${esc(safeUrl(u))}" style="width:70px;height:70px;object-fit:cover;border-radius:10px">`).join('')}</div>` : ''}
      ${r.quote ? `<div class="qcard"><b>Your quote: ${money(r.quote.price, r.quote.currency)}</b> · ${esc(r.quote.time || '')}</div>` : ''}
      <div class="row wrapf mt">${['new', 'quoted'].includes(r.status) ? `<button class="btn sm" data-quote="${esc(r.id)}">${ic('send', 'sm')}${r.quote ? 'Change quote' : 'Send quote'}</button><button class="btn ghost sm" data-rqs="${esc(r.id)}:declined">Decline</button>` : ''}${r.status === 'accepted' ? `<button class="btn sm" data-rqs="${esc(r.id)}:in_progress">Start work</button>` : ''}${r.status === 'in_progress' ? `<button class="btn ok sm" data-rqs="${esc(r.id)}:done">${ic('check', 'sm')}Mark done</button>` : ''}</div></div>`).join('') || `<div class="card pad mt center muted">No service requests yet.</div>`);
    after(() => {
      $$('[data-rqs]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.rqs.split(':'); await api.updateRequest(id, { status: st }); toast('Updated', 'ok'); render(); });
      $$('[data-quote]').forEach(b => b.onclick = () => { const r = RQ.find(x => x.id === b.dataset.quote);
        modal('Send a quote', `<form id="qf"><label class="f">Price (${esc(shop.currency)})</label><input class="in" name="price" type="number" min="0" step="0.01" required value="${esc(r.quote?.price ?? '')}">
          <label class="f">Time needed</label><input class="in" name="time" required placeholder="e.g. Ready in 2 hours" value="${esc(r.quote?.time || '')}">
          <label class="f">Message</label><textarea class="in" name="note" placeholder="Parts, warranty, what to bring…">${esc(r.quote?.note || '')}</textarea><button class="btn block mt">${ic('send', 'sm')}Send quote</button></form>`, (m, close) => {
          m.querySelector('#qf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); await api.updateRequest(r.id, { status: 'quoted', quote: { price: +d.price, currency: shop.currency, time: d.time, note: d.note } }); toast('Quote sent', 'ok'); close(); render(); };
        }); });
    });
  } else if (tab === 'settings') {
    body = `<div class="card pad mt"><div class="row wrapf between"><div><h3>${esc(shop.name)}</h3><p class="muted small">${flag(shop.country)} ${esc([shop.city, shop.region, countryName(shop.country)].filter(Boolean).join(', '))}</p></div>
      <div class="row"><a class="btn" href="#/sell/${esc(shop.id)}">${ic('edit', 'sm')}Edit shop details</a><a class="btn ghost" href="#/s/${esc(shop.id)}">${ic('eye', 'sm')}View shop</a></div></div></div>
      ${api.mode === 'firebase' && (isAdmin() || shop.type === 'electronics') ? `<div class="card pad mt"><h3>${ic('download', 'sm')} Bring in old Joofane products</h3><p class="muted small">Copies products from the old Joofane store database into this shop. Old data is kept — nothing is deleted. Safe to run more than once.</p><button class="btn ghost" id="imp">Import old products</button></div>` : ''}
      <div class="card pad mt"><h3>${ic('shield', 'sm')} Privacy & security</h3><p class="small muted">Only you (and the platform admins) can see or change this shop's products, orders and customer details. Other businesses cannot.</p></div>`;
    after(() => { const b = $('#imp'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = 'Importing…'; try { const n = await api.importLegacy(shop.id); toast(n + ' products imported', 'ok'); } catch (e) { toast(e.message, 'bad'); } b.disabled = false; b.textContent = 'Import old products'; }; });
  }
  after(() => {
    const sw = $('#shopsw'); if (sw) sw.onchange = () => routeTo('#/dashboard/' + sw.value + '/' + tab);
    $$('[data-order]').forEach(b => b.onclick = () => manageOrder(O.find(o => o.id === b.dataset.order), shop));
  });
  return `<div class="row between wrapf"><div class="row">${ic('store', 'lg')}<div><h1>Store dashboard</h1>
    ${shops.length > 1 ? `<select class="in" id="shopsw" style="height:36px;margin-top:4px">${shops.map(s => `<option value="${esc(s.id)}" ${s.id === shop.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : `<div class="muted">${esc(shop.name)}</div>`}</div></div>
    <div class="row">${shop.status === 'active' ? '<span class="tag ok">Live</span>' : `<span class="tag warn">${esc(shop.status)}</span>`}</div></div>
  <nav class="tabs mt">${tabs.map(([k, i, t]) => `<a class="${tab === k ? 'on' : ''}" href="${base}/${k}">${ic(i, 'sm')}${t}${k === 'orders' && O.filter(o => o.status === 'pending').length ? ` <span class="tag warn">${O.filter(o => o.status === 'pending').length}</span>` : ''}</a>`).join('')}</nav>${body}`;
}

function orderRow(o) {
  const b = o.items.find(i => i.bookingAt);
  return `<div class="li" style="flex-wrap:wrap"><div class="grow" style="flex-basis:220px"><b>#${esc(o.id.slice(-6).toUpperCase())}</b> · ${esc(o.buyerName || '')} <span class="small muted">${ago(o.createdAt)}</span>
    <div class="small muted">${o.items.map(i => esc(i.title) + ' ×' + i.qty).join(', ')}${b ? ` · ${ic('calendar', 'sm')} ${fmtDate(b.bookingAt)}` : ''}</div>
    <div class="small">${flag(o.address?.country)} ${esc([o.address?.city, o.address?.region].filter(Boolean).join(', '))} · ${esc(VEHICLES[o.delivery?.method]?.name || '')}</div></div>
    <div style="text-align:right;margin-left:auto">${statusTag(o.status)} ${payTag(o.paymentStatus)}<div><b>${money(o.total, o.currency)}</b></div><button class="btn sm mt" data-order="${esc(o.id)}">Manage</button></div></div>`;
}

export function manageOrder(o, shop) {
  const d = o.delivery || {}; const steps = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
  const manual = PAY[o.payment?.method]?.manual || o.payment?.method === 'cod';
  modal('Order #' + o.id.slice(-6).toUpperCase(), `
    <div class="row wrapf">${statusTag(o.status)}${payTag(o.paymentStatus)}<span class="muted small">${fmtDate(o.createdAt)}</span></div>
    <div class="card pad mt" style="box-shadow:none"><b>${esc(o.buyerName)}</b> · <a href="tel:${esc(o.buyerPhone)}">${esc(o.buyerPhone)}</a>
      <div class="small">${esc(o.address?.street || '')}, ${esc([o.address?.city, o.address?.region, countryName(o.address?.country)].filter(Boolean).join(', '))}</div>${o.address?.notes ? `<div class="small muted">“${esc(o.address.notes)}”</div>` : ''}
      ${o.address?.lat ? `<a class="small" style="color:var(--brand)" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${esc(o.address.lat)},${esc(o.address.lng)}">${ic('map', 'sm')} Open customer location</a>` : ''}</div>
    ${o.items.map(i => `<div class="row between small" style="margin:8px 0"><span>${esc(i.title)} × ${i.qty}${i.bookingAt ? ' · ' + fmtDate(i.bookingAt) : ''}</span><b>${money(i.price * i.qty, o.currency)}</b></div>`).join('')}
    <div class="row between"><span>Total</span><b>${money(o.total, o.currency)}</b></div>
    <div class="card pad mt" style="box-shadow:none;background:var(--brand-soft);border:0"><b>Payment:</b> ${esc(PAY[o.payment?.method]?.name || '')} ${o.payment?.reference ? `· Ref <b>${esc(o.payment.reference)}</b>` : ''}
      ${manual && o.paymentStatus !== 'paid' ? `<div class="row mt"><button class="btn ok sm" id="mpaid">${ic('check', 'sm')}I received the money</button></div>` : ''}</div>
    <form id="mo"><label class="f">Order status</label><select class="in" name="status">${[...steps, 'cancelled'].map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${esc(STATUS[s][0])}</option>`).join('')}</select>
      <label class="f">Delivery vehicle</label><select class="in" name="method">${Object.entries(VEHICLES).map(([k, v]) => `<option value="${k}" ${d.method === k ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
      <div class="grid2" style="gap:10px"><div><label class="f">Driver name</label><input class="in" name="driverName" value="${esc(d.driverName || '')}"></div><div><label class="f">Driver phone</label><input class="in" name="driverPhone" value="${esc(d.driverPhone || '')}"></div>
      <div><label class="f">Vehicle (model / colour)</label><input class="in" name="vehicle" value="${esc(d.vehicle || '')}" placeholder="White Toyota Probox"></div><div><label class="f">Plate number</label><input class="in" name="plate" value="${esc(d.plate || '')}"></div></div>
      <label class="f">Expected arrival</label><input class="in" name="eta" value="${esc(d.eta || '')}" placeholder="Today 4–6 PM">
      <label class="f">Note to customer (optional)</label><input class="in" name="note" placeholder="e.g. Driver is on the way">
      <button class="btn block mt">${ic('check', 'sm')}Save & notify customer</button></form>`, (m, close) => {
    const mp = m.querySelector('#mpaid'); if (mp) mp.onclick = async () => { await api.updateOrder(o.id, { paymentStatus: 'paid' }); toast('Payment confirmed', 'ok'); close(); render(); };
    m.querySelector('#mo').onsubmit = async (e) => {
      e.preventDefault(); const f = formData(e.target);
      try { await api.updateOrder(o.id, { status: f.status, delivery: { ...d, method: f.method, fee: d.fee || 0, driverName: f.driverName, driverPhone: f.driverPhone, vehicle: f.vehicle, plate: f.plate, eta: f.eta } }, f.note); toast('Order updated', 'ok'); close(); render(); }
      catch (err) { toast(err.message, 'bad'); }
    };
  });
}

export function listingForm(shop, l = {}) {
  const isNew = !l.id; l = { kind: 'product', category: shop.type, currency: shop.currency, stock: 10, unit: 'piece', status: 'active', images: [], ...l };
  modal(isNew ? 'Add product or service' : 'Edit listing', `<form id="lf">
    <div class="chips"><label class="chip ${l.kind === 'product' ? 'on' : ''}"><input type="radio" name="kind" value="product" ${l.kind === 'product' ? 'checked' : ''} hidden>${ic('box', 'sm')}Product</label><label class="chip ${l.kind === 'service' ? 'on' : ''}"><input type="radio" name="kind" value="service" ${l.kind === 'service' ? 'checked' : ''} hidden>${ic('calendar', 'sm')}Service (bookable)</label></div>
    <label class="f">Name</label><input class="in" name="title" required maxlength="140" value="${esc(l.title || '')}" placeholder="e.g. Sidr Honey 1 kg">
    <label class="f">Category</label><select class="in" name="category">${CATEGORIES.map(c => `<option value="${c.id}" ${l.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <div class="grid2" style="gap:10px"><div><label class="f">Price (${esc(shop.currency)})</label><input class="in" name="price" type="number" step="0.01" min="0" required value="${esc(l.price ?? '')}"></div><div><label class="f">Old price (for discount)</label><input class="in" name="oldPrice" type="number" step="0.01" min="0" value="${esc(l.oldPrice || '')}"></div>
    <div id="stockw"><label class="f">Stock</label><input class="in" name="stock" type="number" min="0" value="${esc(l.stock ?? 0)}"></div><div><label class="f">Sold per</label><select class="in" name="unit">${['piece', 'kg', 'g', 'litre', 'jar', 'tray', 'box', 'pack', 'dozen', 'bag', 'metre', 'pair', 'set', 'head', 'hour', 'service'].map(u => `<option ${l.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div>
    <div id="durw"><label class="f">Service duration (minutes)</label><input class="in" name="durationMin" type="number" min="5" step="5" value="${esc(l.durationMin || 60)}"></div>
    <label class="f">Brand (optional)</label><input class="in" name="brand" value="${esc(l.brand || '')}">
    <label class="f">Description</label><textarea class="in" name="description" maxlength="3000">${esc(l.description || '')}</textarea>
    <label class="f">Photos (up to 6)</label><div class="row wrapf" id="imgs"></div><label class="btn ghost sm mt">${ic('upload', 'sm')}Add photos<input type="file" accept="image/*" multiple hidden id="imgin"></label>
    <label class="chk mt"><input type="checkbox" name="live" ${l.status === 'active' ? 'checked' : ''}>Show to customers</label>
    <button class="btn block mt" id="lsave">${ic('check', 'sm')}${isNew ? 'Add listing' : 'Save'}</button></form>`, (m, close) => {
    const f = m.querySelector('#lf'); let imgs = [...(l.images || [])];
    const paintImgs = () => { m.querySelector('#imgs').innerHTML = imgs.map((u, i) => `<div style="position:relative"><img src="${esc(safeUrl(u))}" style="width:72px;height:72px;object-fit:cover;border-radius:10px"><button type="button" class="x" data-ri="${i}" style="position:absolute;top:-6px;right:-6px;width:24px;height:24px">${ic('x', 'sm')}</button></div>`).join(''); m.querySelectorAll('[data-ri]').forEach(b => b.onclick = () => { imgs.splice(+b.dataset.ri, 1); paintImgs(); }); };
    paintImgs();
    const kindUI = () => { const svc = f.kind.value === 'service'; m.querySelector('#durw').hidden = !svc; m.querySelector('#stockw').style.opacity = svc ? .4 : 1; m.querySelectorAll('.chips .chip').forEach(c => c.classList.toggle('on', c.querySelector('input').checked)); };
    f.querySelectorAll('[name=kind]').forEach(r => r.onchange = kindUI); kindUI();
    m.querySelector('#imgin').onchange = async (e) => { for (const file of [...e.target.files].slice(0, 6 - imgs.length)) { try { toast('Uploading photo…'); imgs.push(await api.uploadImage(file)); paintImgs(); } catch (err) { toast(err.message, 'bad'); } } };
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(f); const btn = m.querySelector('#lsave'); btn.disabled = true;
      const svc = d.kind === 'service';
      try {
        await api.saveListing({ id: l.id, shopId: shop.id, kind: d.kind, title: d.title.trim(), category: d.category, price: +d.price, oldPrice: d.oldPrice ? +d.oldPrice : null, stock: svc ? 999 : +(d.stock || 0), unit: svc ? 'service' : d.unit, durationMin: svc ? +d.durationMin : null, brand: d.brand, description: d.description, images: imgs, status: d.live ? 'active' : 'draft', currency: shop.currency, country: shop.country, region: shop.region || '' });
        toast(isNew ? 'Listing added' : 'Saved', 'ok'); close(); render();
      } catch (err) { toast(err.message, 'bad'); btn.disabled = false; }
    };
  });
}

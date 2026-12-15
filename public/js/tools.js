import { api } from './data.js';
import { $, $$, esc, ic, toast, modal, formData, fmtDate } from './ui.js';
import { S, zones, notified } from './state.js';
import { render, routeTo } from './app.js';

const after = (fn) => (window.__after ? window.__after(fn) : setTimeout(fn, 0));
const pad = (n) => String(n).padStart(2, '0');
const localInput = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

// ================= CALENDAR + REMINDERS =================
export async function viewCalendar() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const base = q.get('m') ? new Date(q.get('m') + '-01T00:00') : new Date(); base.setDate(1); base.setHours(0, 0, 0, 0);
  const ym = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const prev = new Date(base), next = new Date(base); prev.setMonth(prev.getMonth() - 1); next.setMonth(next.getMonth() + 1);
  let events = [];
  if (S.user) {
    const [rem, mine, shops] = await Promise.all([api.reminders(), api.myOrders(), api.myShops()]);
    events.push(...rem.map(r => ({ at: r.at, title: r.title, type: 'r', id: r.id, notes: r.notes })));
    for (const o of mine) { events.push({ at: o.createdAt, title: 'Order: ' + o.shopName, type: 'o', link: '#/order/' + o.id }); for (const i of o.items) if (i.bookingAt) events.push({ at: i.bookingAt, title: 'Booking: ' + i.title, type: 'b', link: '#/order/' + o.id }); }
    for (const s of shops) for (const o of await api.shopOrders(s.id)) for (const i of o.items) if (i.bookingAt && o.status !== 'cancelled') events.push({ at: i.bookingAt, title: `${i.title} — ${o.buyerName}`, type: 'b', link: '#/dashboard/' + s.id + '/bookings' });
  }
  const start = new Date(base); start.setDate(1 - ((base.getDay() + 6) % 7)); // weeks start Monday
  const cells = [...Array(42)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayEv = (d) => events.filter(e => e.at >= d.getTime() && e.at < d.getTime() + 864e5).sort((a, b) => a.at - b.at);
  const upcoming = events.filter(e => e.at >= Date.now() - 36e5).sort((a, b) => a.at - b.at).slice(0, 12);
  after(() => {
    $$('.cal .d').forEach(c => c.onclick = () => openDay(new Date(+c.dataset.t), dayEv(new Date(+c.dataset.t))));
    const n = $('#notif'); if (n) n.onclick = async () => { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notifications on' : 'Notifications blocked in browser settings', p === 'granted' ? 'ok' : 'bad'); render(); };
    $('#addr').onclick = () => reminderForm(new Date(Date.now() + 36e5));
    $$('[data-ev]').forEach(b => b.onclick = () => { const e = upcoming[+b.dataset.ev]; if (e.link) routeTo(e.link); else reminderForm(new Date(e.at), e); });
  });
  const canNotify = 'Notification' in window && Notification.permission !== 'granted';
  return `<div class="row between wrapf"><h1>${ic('calendar')} Calendar & reminders</h1><div class="row">${canNotify ? `<button class="btn ghost sm" id="notif">${ic('bell', 'sm')}Turn on alerts</button>` : ''}<button class="btn sm" id="addr">${ic('plus', 'sm')}New reminder</button></div></div>
  ${!S.user ? `<div class="card pad mt">${ic('lock', 'sm')} <a href="#/login?next=%23%2Fcalendar" style="color:var(--brand);font-weight:600">Sign in</a> to save reminders and see your orders and bookings here.</div>` : ''}
  <div class="grid2 cal-layout mt"><div class="card pad">
    <div class="row between"><a class="btn ghost sm" href="#/calendar?m=${ym(prev)}">${ic('left', 'sm')}</a><h2>${base.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}</h2><a class="btn ghost sm" href="#/calendar?m=${ym(next)}">${ic('right', 'sm')}</a></div>
    <div class="cal mt">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dh">${d}</div>`).join('')}
    ${cells.map(d => { const ev = dayEv(d); return `<div class="d ${d.getMonth() !== base.getMonth() ? 'out' : ''} ${d.getTime() === today.getTime() ? 'today' : ''}" data-t="${d.getTime()}"><span class="n">${d.getDate()}</span>${ev.slice(0, 3).map(e => `<span class="ev ${e.type}">${esc(e.title)}</span>`).join('')}${ev.length > 3 ? `<span class="small muted">+${ev.length - 3}</span>` : ''}</div>`; }).join('')}</div>
    <div class="row small mt wrapf"><span class="cal"><span class="ev" style="display:inline">Reminder</span></span><span class="cal"><span class="ev o" style="display:inline">Order</span></span><span class="cal"><span class="ev b" style="display:inline">Booking</span></span></div></div>
  <div class="card pad"><h3>Coming up</h3>${upcoming.map((e, i) => `<div class="li" style="cursor:pointer" data-ev="${i}"><span class="tag ${e.type === 'r' ? 'blue' : e.type === 'b' ? 'violet' : 'ok'}">${ic(e.type === 'r' ? 'bell' : e.type === 'b' ? 'calendar' : 'receipt', 'sm')}</span><div class="grow"><b class="small">${esc(e.title)}</b><div class="small muted">${fmtDate(e.at)}</div></div></div>`).join('') || '<p class="muted">Nothing planned.</p>'}</div></div>`;
}
function openDay(d, ev) {
  modal(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), `${ev.map(e => `<div class="li"><span class="tag ${e.type === 'r' ? 'blue' : e.type === 'b' ? 'violet' : 'ok'}">${new Date(e.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span><span class="grow">${esc(e.title)}${e.notes ? `<div class="small muted">${esc(e.notes)}</div>` : ''}</span>${e.type === 'r' ? `<button class="btn ghost sm" data-del="${esc(e.id)}">${ic('trash', 'sm')}</button>` : `<a class="btn ghost sm" href="${esc(e.link)}">Open</a>`}</div>`).join('') || '<p class="muted">No events.</p>'}
    <button class="btn block mt" id="dadd">${ic('plus', 'sm')}Add reminder this day</button>`, (m, close) => {
    m.querySelector('#dadd').onclick = () => { close(); const t = new Date(d); t.setHours(9, 0); reminderForm(t); };
    m.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await api.deleteReminder(b.dataset.del); toast('Reminder deleted'); close(); render(); });
    m.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  });
}
function reminderForm(when, r = {}) {
  if (!S.user) { toast('Please sign in first'); routeTo('#/login?next=' + encodeURIComponent('#/calendar')); return; }
  modal(r.id ? 'Edit reminder' : 'New reminder', `<form id="rf"><label class="f">What to remember</label><input class="in" name="title" required maxlength="200" value="${esc(r.title || '')}" placeholder="e.g. Restock honey, call supplier, pay rent">
    <label class="f">When</label><input class="in" type="datetime-local" name="at" required value="${localInput(r.at || when)}">
    <label class="f">Notes</label><textarea class="in" name="notes">${esc(r.notes || '')}</textarea><button class="btn block mt">${ic('bell', 'sm')}Save reminder</button></form>`, (m, close) => {
    m.querySelector('#rf').onsubmit = async (e) => { e.preventDefault(); const d = formData(e.target); try { await api.saveReminder({ id: r.id, title: d.title.trim(), at: new Date(d.at).getTime(), notes: d.notes }); toast('Reminder saved', 'ok'); close(); render(); } catch (err) { toast(err.message, 'bad'); } };
  });
}
// checks every 20 s while the app is open and alerts for due reminders
export function startReminderWatch() {
  const check = async () => {
    if (!S.user) return;
    try {
      const due = (await api.reminders()).filter(r => r.at <= Date.now() && r.at > Date.now() - 864e5 && !notified.has(r.id));
      for (const r of due) {
        notified.add(r.id); toast('⏰ ' + r.title);
        if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('Hooyo Honey reminder', { body: r.title, icon: 'icons/icon-192.png' }); } catch (e) {} }
      }
    } catch (e) {}
  };
  setInterval(check, 20000); setTimeout(check, 3000);
}

// ================= WORLD CLOCK =================
const CITY = { 'Africa/Mogadishu': 'Mogadishu', 'Africa/Nairobi': 'Nairobi', 'Africa/Addis_Ababa': 'Addis Ababa', 'Africa/Djibouti': 'Djibouti', 'Africa/Kampala': 'Kampala', 'Africa/Cairo': 'Cairo', 'Africa/Lagos': 'Lagos', 'Africa/Johannesburg': 'Johannesburg', 'Asia/Dubai': 'Dubai', 'Asia/Riyadh': 'Riyadh', 'Asia/Qatar': 'Doha', 'Europe/Istanbul': 'Istanbul', 'Europe/London': 'London', 'Europe/Stockholm': 'Stockholm', 'Europe/Oslo': 'Oslo', 'Europe/Amsterdam': 'Amsterdam', 'Europe/Berlin': 'Berlin', 'America/Chicago': 'Minneapolis', 'America/New_York': 'New York', 'America/Toronto': 'Toronto', 'America/Los_Angeles': 'Los Angeles', 'Asia/Kolkata': 'Mumbai', 'Asia/Shanghai': 'Guangzhou', 'Asia/Kuala_Lumpur': 'Kuala Lumpur', 'Australia/Melbourne': 'Melbourne' };
const fmt = (tz, o) => new Date().toLocaleString('en-GB', { timeZone: tz, ...o });
const analog = (tz, size = 70) => {
  const p = new Date(new Date().toLocaleString('en-US', { timeZone: tz })); const h = p.getHours() % 12, m = p.getMinutes(), s = p.getSeconds();
  const hand = (deg, len, w, c) => `<line x1="50" y1="50" x2="${50 + len * Math.sin(deg * Math.PI / 180)}" y2="${50 - len * Math.cos(deg * Math.PI / 180)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="var(--chip)" stroke="var(--line)" stroke-width="3"/>${[...Array(12)].map((_, i) => `<line x1="50" y1="9" x2="50" y2="${i % 3 ? 13 : 16}" stroke="var(--muted)" stroke-width="${i % 3 ? 2 : 3}" transform="rotate(${i * 30} 50 50)"/>`).join('')}${hand(h * 30 + m / 2, 24, 5, 'var(--text)')}${hand(m * 6, 34, 3.5, 'var(--text)')}${hand(s * 6, 37, 1.5, '#ef4444')}<circle cx="50" cy="50" r="3.5" fill="#ef4444"/></svg>`;
};
export function viewClock() {
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  after(() => {
    tickClocks();
    $('#zadd').onclick = () => { const z = $('#zsel').value; const a = zones.get(); if (!a.includes(z)) { a.push(z); zones.set(a); render(); } };
    $$('[data-zrm]').forEach(b => b.onclick = () => { zones.set(zones.get().filter(z => z !== b.dataset.zrm)); render(); });
  });
  return `<h1>${ic('clock')} World clock</h1><p class="muted">Know the time for your customers and suppliers everywhere.</p>
  <div class="bigclock mt"><div data-analog="${esc(here)}" data-size="140"></div><div><div class="t" data-clk="${esc(here)}"></div><div style="opacity:.85;font-size:18px" data-date="${esc(here)}"></div><div class="small" style="opacity:.7">Your time · ${esc(here.replace('_', ' '))}</div></div></div>
  <div class="row mt wrapf"><select class="in" id="zsel" style="max-width:260px">${Object.entries(CITY).map(([z, c]) => `<option value="${z}">${esc(c)}</option>`).join('')}</select><button class="btn" id="zadd">${ic('plus', 'sm')}Add city</button></div>
  <div class="clocks mt">${zones.get().map(z => `<div class="clk"><div data-analog="${esc(z)}"></div><div class="grow"><b>${esc(CITY[z] || z.split('/').pop().replace('_', ' '))}</b><div class="t" data-clk="${esc(z)}"></div><div class="small muted" data-date="${esc(z)}"></div></div><button class="x" data-zrm="${esc(z)}" aria-label="Remove">${ic('x', 'sm')}</button></div>`).join('')}</div>`;
}
export function tickClocks() {
  const hc = document.getElementById('hclock'); if (hc) hc.textContent = new Date().toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  document.querySelectorAll('[data-clk]').forEach(e => e.textContent = fmt(e.dataset.clk, { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  document.querySelectorAll('[data-date]').forEach(e => e.textContent = fmt(e.dataset.date, { weekday: 'long', day: 'numeric', month: 'short' }));
  document.querySelectorAll('[data-analog]').forEach(e => e.innerHTML = analog(e.dataset.analog, +(e.dataset.size || 70)));
}

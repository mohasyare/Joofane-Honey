// Hooyo Honey — real mobile-money payments through WaafiPay (EVC Plus, ZAAD, Sahal, WAAFI).
// © Joofane Systems. Runs on Vercel as a serverless function: POST /api/waafi
//
// Needed in Vercel → Project → Settings → Environment Variables:
//   WAAFI_MERCHANT_UID, WAAFI_API_USER_ID, WAAFI_API_KEY   (from your WaafiPay merchant account)
//   WAAFI_MODE = live | sandbox                             (default sandbox)
//   FIREBASE_SERVICE_ACCOUNT = the whole JSON key of the hooyo-honey Firebase project
//
// The amount always comes from the order saved in Firestore, never from the browser.
// Money goes straight from the customer's wallet to the store's WaafiPay merchant account.
const admin = require('firebase-admin');
const crypto = require('crypto');

const ENV = process.env;
const LIVE = (ENV.WAAFI_MODE || 'sandbox').toLowerCase() === 'live';
const URL = LIVE ? 'https://api.waafipay.net/asm' : 'https://sandbox.waafipay.com/asm';
const WALLETS = { evc: 'EVC Plus', zaad: 'ZAAD', sahal: 'Sahal', waafi: 'WAAFI' };
const ready = () => !!(ENV.WAAFI_MERCHANT_UID && ENV.WAAFI_API_USER_ID && ENV.WAAFI_API_KEY && ENV.FIREBASE_SERVICE_ACCOUNT);

function app() {
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(ENV.FIREBASE_SERVICE_ACCOUNT)) });
  return admin;
}
// Somali wallet number in international form: 2526xxxxxxx / 2529xxxxxxx / 2527xxxxxxx
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  if (!d.startsWith('252')) d = '252' + d;
  return /^252\d{8,9}$/.test(d) ? d : null;
}
const msgFor = (code, raw) => ({
  '5306': 'You cancelled the payment on your phone.',
  '5309': 'The PIN was not entered in time. Try again.',
  '5301': 'The store payment settings are wrong. Please tell the store.',
  '5308': 'This payment type is not enabled for the store yet.',
}[String(code)] || raw || 'The payment was not completed.');

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = []; for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch (e) { return {}; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ready: ready(), mode: LIVE ? 'live' : 'sandbox', wallets: Object.keys(WALLETS) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!ready()) return res.status(503).json({ error: 'Automatic mobile money is not switched on yet.' });

  const A = app(), db = A.firestore();
  let uid, isAdmin = false;
  try {
    const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    uid = (await A.auth().verifyIdToken(tok)).uid;
  } catch (e) { return res.status(401).json({ error: 'Please sign in again.' }); }

  const body = await readBody(req);
  const orderId = String(body.orderId || ''); const phone = normPhone(body.phone);
  if (!orderId) return res.status(400).json({ error: 'Missing order.' });
  if (!phone) return res.status(400).json({ error: 'Enter a Somali mobile-money number, e.g. 61 xxx xxxx.' });

  const oref = db.collection('orders').doc(orderId);
  const snap = await oref.get();
  if (!snap.exists) return res.status(404).json({ error: 'Order not found.' });
  const o = snap.data();
  const u = await db.collection('users').doc(uid).get(); isAdmin = u.exists && u.data().role === 'admin';
  if (o.buyerId !== uid && !isAdmin) return res.status(403).json({ error: 'This is not your order.' });
  if (o.paymentStatus === 'paid') return res.status(200).json({ ok: true, state: 'APPROVED', already: true });
  if (o.status === 'cancelled') return res.status(400).json({ error: 'This order was cancelled.' });
  const method = o.payment?.method; if (!WALLETS[method]) return res.status(400).json({ error: 'This order is not paid by mobile money.' });
  const currency = (o.currency || 'USD').toUpperCase();
  if (currency !== 'USD') return res.status(400).json({ error: 'Mobile money payments are in US dollars only.' });
  const amount = Math.floor((+o.total || 0) * 100) / 100;
  if (!(amount > 0)) return res.status(400).json({ error: 'The order total is not valid.' });
  // check the order against the real prices in the database, so a changed total can't be paid
  if (!o.adminEdited) try {
    const t = Date.now(); let sub = 0;
    for (const it of o.items || []) {
      const l = (await db.collection('listings').doc(String(it.id)).get()).data();
      if (!l) return res.status(400).json({ error: (it.title || 'An item') + ' is no longer sold. Please order again.' });
      const price = l.salePrice != null && l.saleEnds > t && l.salePrice < l.price ? +l.salePrice : +l.price;
      sub += price * Math.max(1, +it.qty || 1);
    }
    let disc = 0;
    if (+o.discount > 0 && o.coupon?.code) {
      const c = (await db.collection('coupons').doc(String(o.coupon.code).toUpperCase()).get()).data();
      if (c && c.active) disc = Math.min(sub, c.type === 'percent' ? sub * c.value / 100 : +c.value);
    }
    const shop = (await db.collection('shops').doc(String(o.shopId)).get()).data() || {};
    const dm = o.delivery?.method; let fee = +(shop.delivery?.[dm]?.fee || 0);
    const st = (await db.collection('settings').doc('platform').get()).data() || {};
    if (+st.freeOver && dm !== 'courier' && sub - disc >= +st.freeOver) fee = 0;
    const expected = Math.round((sub - disc + fee) * 100) / 100;
    if (amount + 0.01 < expected) return res.status(400).json({ error: `Prices have changed (correct total ${expected.toFixed(2)} USD). Please ask the store to fix the order, or order again.` });
  } catch (e) { return res.status(500).json({ error: 'Could not check the order. Try again.' }); }

  const requestId = crypto.randomUUID();
  const referenceId = ('HY-' + orderId.slice(-10) + '-' + Date.now().toString(36)).replace(/[^\w.-]/g, '');
  const pref = db.collection('payments').doc(requestId);
  const base = { orderId, buyerId: o.buyerId, buyerName: o.buyerName || '', provider: 'waafipay', mode: LIVE ? 'live' : 'sandbox', method, wallet: WALLETS[method], phone, amount, currency, referenceId, createdAt: Date.now() };
  await pref.set({ ...base, status: 'waiting' });
  await oref.update({ paymentStatus: 'pending_verification', 'payment.phone': phone, 'payment.reference': referenceId, 'payment.auto': true, updatedAt: Date.now() });

  const payload = {
    schemaVersion: '1.0', requestId, timestamp: new Date().toISOString(), channelName: 'WEB', serviceName: 'API_PURCHASE',
    serviceParams: {
      merchantUid: ENV.WAAFI_MERCHANT_UID, apiUserId: ENV.WAAFI_API_USER_ID, apiKey: ENV.WAAFI_API_KEY,
      paymentMethod: 'MWALLET_ACCOUNT', payerInfo: { accountNo: phone },
      transactionInfo: { referenceId, invoiceId: orderId.slice(-20), amount: amount.toFixed(2), currency, description: `Hooyo Honey order #${orderId.slice(-6).toUpperCase()}` },
    },
  };
  let r = null;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 80000);
    const resp = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl.signal });
    clearTimeout(t); r = await resp.json();
  } catch (e) {
    await pref.update({ status: 'unknown', error: String(e.message || e), updatedAt: Date.now() });
    return res.status(200).json({ ok: false, pending: true, error: 'No answer from WaafiPay yet. If money left your wallet, the store will confirm it.' });
  }
  const p = r.params || {}, code = String(r.responseCode || r.errorCode || '');
  const approved = code === '2001' && String(p.state || '').toUpperCase() === 'APPROVED';
  const rec = { responseCode: code, responseMsg: r.responseMsg || '', state: p.state || '', transactionId: p.transactionId || '', issuerTransactionId: p.issuerTransactionId || '', txAmount: p.txAmount != null ? +p.txAmount : null, merchantCharges: p.merchantCharges != null ? +p.merchantCharges : null, customerCharges: p.customerCharges != null ? +p.customerCharges : null, accountHolder: p.accountholder || '', updatedAt: Date.now() };

  if (approved) {
    const paidAmount = rec.txAmount ?? amount;
    await pref.update({ ...rec, status: 'paid', paidAt: Date.now() });
    await oref.update({ paymentStatus: 'paid', 'payment.provider': 'waafipay', 'payment.transactionId': rec.transactionId, 'payment.issuerTransactionId': rec.issuerTransactionId, 'payment.paidAmount': paidAmount, 'payment.paidAt': Date.now(), 'payment.accountHolder': rec.accountHolder, updatedAt: Date.now() });
    return res.status(200).json({ ok: true, state: 'APPROVED', transactionId: rec.transactionId, amount: paidAmount });
  }
  if (code === '2001') {
    await pref.update({ ...rec, status: 'waiting' });
    return res.status(200).json({ ok: false, pending: true, error: 'Waiting for approval. The store will confirm it.' });
  }
  await pref.update({ ...rec, status: 'failed' });
  await oref.update({ paymentStatus: 'unpaid', updatedAt: Date.now() });
  return res.status(200).json({ ok: false, error: msgFor(code, r.responseMsg), code });
};

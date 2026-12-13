// JOOFANE MARKETPLACE — Cloud Functions (server side)
// Payments: Stripe (worldwide cards), Flutterwave + Paystack (Africa).
// The server re-calculates every price from the database, so nobody can
// change prices in their browser. Only the server marks card payments "paid".
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();
const REGION = 'europe-west1'; // keep in sync with public/js/config.js

const STRIPE_SECRET = defineSecret('STRIPE_SECRET');                 // sk_live_…
const STRIPE_WEBHOOK_SECRET = defineSecret('STRIPE_WEBHOOK_SECRET'); // whsec_…
const FLW_SECRET = defineSecret('FLW_SECRET');                       // FLWSECK-…
const FLW_WEBHOOK_HASH = defineSecret('FLW_WEBHOOK_HASH');           // any long random text, same as in Flutterwave dashboard
const PAYSTACK_SECRET = defineSecret('PAYSTACK_SECRET');             // sk_live_…
const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');               // from Google AI Studio

const ZERO_DECIMAL = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);
const minor = (amount, cur) => Math.round(amount * (ZERO_DECIMAL.has(cur) ? 1 : 100));
const now = () => Date.now();

// ---------- price check: rebuild the total from the database ----------
async function serverTotal(order) {
  const shop = (await db.doc(`shops/${order.shopId}`).get()).data();
  if (!shop || shop.status !== 'active') throw new HttpsError('failed-precondition', 'Shop is not active');
  let subtotal = 0;
  for (const it of order.items) {
    const snap = await db.doc(`listings/${it.id}`).get();
    const l = snap.data();
    if (!l || l.shopId !== order.shopId || l.status !== 'active') throw new HttpsError('failed-precondition', `${it.title} is no longer available`);
    const qty = Math.max(1, Math.min(1000, parseInt(it.qty, 10) || 1));
    if (l.kind !== 'service' && (l.stock ?? 0) < qty) throw new HttpsError('failed-precondition', `Not enough stock for ${l.title}`);
    const price = (l.salePrice != null && l.saleEnds > Date.now() && l.salePrice < l.price) ? Number(l.salePrice) : Number(l.price); // flash sale
    subtotal += price * qty;
  }
  const method = order.delivery?.method || 'pickup';
  let fee = shop.delivery?.[method]?.on ? Number(shop.delivery[method].fee || 0) : 0;
  const settings = (await db.doc('settings/platform').get()).data() || {};
  // discount coupon: checked again on the server
  let discount = 0;
  if (order.coupon?.code) {
    const c = (await db.doc(`coupons/${String(order.coupon.code).toUpperCase()}`).get()).data();
    const ok = c && c.active && (!c.expires || c.expires > Date.now()) && subtotal >= (c.minOrder || 0) && (!c.maxUses || (c.used || 0) < c.maxUses);
    if (ok) discount = Math.min(subtotal, c.type === 'percent' ? subtotal * c.value / 100 : Number(c.value));
  }
  discount = Math.round(discount * 100) / 100;
  if (settings.freeOver && method !== 'courier' && subtotal - discount >= settings.freeOver) fee = 0; // free local delivery
  return { shop, subtotal, fee, discount, total: Math.round((subtotal - discount + fee) * 100) / 100, currency: shop.currency || 'USD' };
}

// ---------- start a card / online payment ----------
exports.createCheckout = onCall({ region: REGION, secrets: [STRIPE_SECRET, FLW_SECRET, PAYSTACK_SECRET] }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in');
  const { orderId, provider, returnUrl } = req.data || {};
  if (!['stripe', 'flutterwave', 'paystack'].includes(provider)) throw new HttpsError('invalid-argument', 'Unknown payment provider');
  const ref = db.doc(`orders/${orderId}`); const o = (await ref.get()).data();
  if (!o || o.buyerId !== req.auth.uid) throw new HttpsError('permission-denied', 'Not your order');
  if (o.paymentStatus === 'paid' || o.status === 'cancelled') throw new HttpsError('failed-precondition', 'This order cannot be paid');
  const methodKey = provider === 'stripe' ? 'card' : provider;
  const { shop, subtotal, fee, discount, total, currency } = await serverTotal(o);
  if (!shop.payments?.[methodKey]) throw new HttpsError('failed-precondition', 'This shop does not accept this payment method');
  const safeReturn = /^https:\/\//.test(returnUrl || '') ? returnUrl : 'https://joofane-store.web.app/#/order/' + orderId;
  const txRef = `JF-${orderId}-${now()}`;
  const email = req.auth.token.email || 'customer@joofane.app';
  await ref.update({ subtotal, deliveryFee: fee, discount, total, currency, updatedAt: now() }); // server-checked numbers
  let url;
  if (provider === 'stripe') {
    const body = new URLSearchParams({
      mode: 'payment', success_url: safeReturn, cancel_url: safeReturn, client_reference_id: orderId, customer_email: email,
      'metadata[orderId]': orderId, 'metadata[txRef]': txRef, 'payment_intent_data[metadata][orderId]': orderId,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(minor(total, currency)),
      'line_items[0][price_data][product_data][name]': `${shop.name} — order #${orderId.slice(-6).toUpperCase()}`,
    });
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${STRIPE_SECRET.value()}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    const j = await r.json(); if (!r.ok) { logger.error('stripe', j); throw new HttpsError('internal', j.error?.message || 'Stripe error'); }
    url = j.url;
  } else if (provider === 'flutterwave') {
    const r = await fetch('https://api.flutterwave.com/v3/payments', { method: 'POST', headers: { Authorization: `Bearer ${FLW_SECRET.value()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tx_ref: txRef, amount: total, currency, redirect_url: safeReturn, customer: { email, name: o.buyerName || '', phonenumber: o.buyerPhone || '' }, meta: { orderId }, customizations: { title: shop.name, description: `Order #${orderId.slice(-6).toUpperCase()}` } }) });
    const j = await r.json(); if (!r.ok || j.status !== 'success') { logger.error('flw', j); throw new HttpsError('internal', j.message || 'Flutterwave error'); }
    url = j.data.link;
  } else {
    const r = await fetch('https://api.paystack.co/transaction/initialize', { method: 'POST', headers: { Authorization: `Bearer ${PAYSTACK_SECRET.value()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, amount: minor(total, currency), currency, reference: txRef, callback_url: safeReturn, metadata: { orderId } }) });
    const j = await r.json(); if (!r.ok || !j.status) { logger.error('paystack', j); throw new HttpsError('internal', j.message || 'Paystack error'); }
    url = j.data.authorization_url;
  }
  await db.doc(`payments/${txRef}`).set({ orderId, provider, amount: total, currency, status: 'created', buyerId: req.auth.uid, createdAt: now() });
  return { url };
});

// ---------- mark an order paid (server only) ----------
async function markPaid(txRef, provider, paidAmount, paidCurrency, providerId) {
  const pref = db.doc(`payments/${txRef}`);
  await db.runTransaction(async (t) => {
    const p = (await t.get(pref)).data();
    if (!p) throw new Error('Unknown payment ' + txRef);
    if (p.status === 'paid') return; // already done (webhooks can arrive twice)
    if (Number(paidAmount) + 0.001 < Number(p.amount) || String(paidCurrency).toUpperCase() !== p.currency) throw new Error(`Amount mismatch for ${txRef}`);
    const oref = db.doc(`orders/${p.orderId}`); const o = (await t.get(oref)).data();
    const settings = (await t.get(db.doc('settings/platform'))).data() || {};
    const itemSnaps = await Promise.all(o.items.filter(i => i.kind !== 'service').map(i => t.get(db.doc(`listings/${i.id}`)).then(s => [i, s])));
    const platformFee = settings.earningModel === 'commission' ? Math.round(o.total * (settings.commissionPct || 0)) / 100 : 0;
    t.update(pref, { status: 'paid', providerId: String(providerId || ''), paidAt: now() });
    t.update(oref, {
      paymentStatus: 'paid', 'payment.provider': provider, 'payment.reference': String(providerId || txRef), platformFee,
      status: o.status === 'pending' ? 'confirmed' : o.status, updatedAt: now(),
      history: admin.firestore.FieldValue.arrayUnion({ status: o.status === 'pending' ? 'confirmed' : o.status, at: now(), note: `Paid online (${provider})` }),
    });
    for (const [i, s] of itemSnaps) if (s.exists) t.update(s.ref, { stock: admin.firestore.FieldValue.increment(-Math.max(1, i.qty)) });
    if (o.coupon?.code) t.set(db.doc(`coupons/${String(o.coupon.code).toUpperCase()}`), { used: admin.firestore.FieldValue.increment(1) }, { merge: true });
  });
}

// Stripe → set webhook URL to …/stripeWebhook, event: checkout.session.completed
exports.stripeWebhook = onRequest({ region: REGION, secrets: [STRIPE_WEBHOOK_SECRET] }, async (req, res) => {
  try {
    const sig = String(req.get('stripe-signature') || ''); const parts = Object.fromEntries(sig.split(',').map(kv => kv.split('=')));
    const expected = crypto.createHmac('sha256', STRIPE_WEBHOOK_SECRET.value()).update(`${parts.t}.${req.rawBody}`).digest('hex');
    const okSig = parts.v1 && parts.v1.length === expected.length && crypto.timingSafeEqual(Buffer.from(parts.v1), Buffer.from(expected));
    if (!okSig || Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return res.status(400).send('bad signature');
    const ev = req.body;
    if (ev.type === 'checkout.session.completed' && ev.data.object.payment_status === 'paid') {
      const s = ev.data.object; const cur = s.currency.toUpperCase();
      await markPaid(s.metadata.txRef, 'stripe', s.amount_total / (ZERO_DECIMAL.has(cur) ? 1 : 100), cur, s.payment_intent);
    }
    res.json({ received: true });
  } catch (e) { logger.error(e); res.status(500).send('error'); }
});

// Flutterwave → Settings › Webhooks: URL …/flutterwaveWebhook and the same secret hash as FLW_WEBHOOK_HASH
exports.flutterwaveWebhook = onRequest({ region: REGION, secrets: [FLW_SECRET, FLW_WEBHOOK_HASH] }, async (req, res) => {
  try {
    const h = String(req.get('verif-hash') || ''), want = FLW_WEBHOOK_HASH.value();
    if (h.length !== want.length || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(want))) return res.status(401).send('no');
    const d = req.body?.data || {};
    if (d.id && (d.status === 'successful' || req.body.event === 'charge.completed')) {
      // never trust the webhook body alone: ask Flutterwave directly
      const r = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(d.id)}/verify`, { headers: { Authorization: `Bearer ${FLW_SECRET.value()}` } });
      const j = await r.json();
      if (j.status === 'success' && j.data.status === 'successful') await markPaid(j.data.tx_ref, 'flutterwave', j.data.amount, j.data.currency, j.data.id);
    }
    res.status(200).send('ok');
  } catch (e) { logger.error(e); res.status(500).send('error'); }
});

// Paystack → Settings › API Keys & Webhooks: URL …/paystackWebhook
exports.paystackWebhook = onRequest({ region: REGION, secrets: [PAYSTACK_SECRET] }, async (req, res) => {
  try {
    const sig = String(req.get('x-paystack-signature') || '');
    const expected = crypto.createHmac('sha512', PAYSTACK_SECRET.value()).update(req.rawBody).digest('hex');
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.status(401).send('no');
    if (req.body.event === 'charge.success') {
      const ref = req.body.data.reference;
      const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`, { headers: { Authorization: `Bearer ${PAYSTACK_SECRET.value()}` } });
      const j = await r.json();
      if (j.status && j.data.status === 'success') { const cur = j.data.currency; await markPaid(ref, 'paystack', j.data.amount / (ZERO_DECIMAL.has(cur) ? 1 : 100), cur, j.data.id); }
    }
    res.sendStatus(200);
  } catch (e) { logger.error(e); res.status(500).send('error'); }
});

// ---------- AI helper (Google Gemini) ----------
const AI_MODEL = 'gemini-2.5-flash';
exports.assistant = onCall({ region: REGION, secrets: [GEMINI_API_KEY], memory: '256MiB' }, async (req) => {
  // fair-use limit: 60 questions per person (or per network address) per day
  const who = req.auth?.uid || 'ip_' + crypto.createHash('sha256').update(String(req.rawRequest.ip || '')).digest('hex').slice(0, 16);
  const day = new Date().toISOString().slice(0, 10);
  const uref = db.doc(`aiUsage/${who}_${day}`);
  const n = await db.runTransaction(async t => { const c = ((await t.get(uref)).data()?.n || 0) + 1; t.set(uref, { n: c, day }); return c; });
  if (n > 60) throw new HttpsError('resource-exhausted', 'Daily AI limit reached');
  const { messages = [], context = {} } = req.data || {};
  const system = `You are the Joofane Honey helper. Joofane Honey is a worldwide online store that sells only pure Somali honey (Sidr, Qasil, Black seed), honeycomb, honey gift boxes and wholesale honey.
Answer briefly and kindly in the language the user writes (Somali or English). Help people find products, compare prices, explain delivery (pickup, motorbike, car, truck; each shop sets fees and countries) and payment (EVC Plus, ZAAD, Sahal, WAAFI with SMS reference; cards via Stripe, Flutterwave, Paystack; cash on delivery), track orders (My orders page), open a shop (Open your shop page), and use the calendar reminders.
When you recommend a product from the list below, add its id like [[id]] after its name. Never invent products, prices or shops not in the list. User country: ${String(context.country || 'any').slice(0, 4)}.
PRODUCTS (id|title|price|shop|country):
${String(context.listings || '').slice(0, 12000)}`;
  const contents = messages.slice(-8).map(m => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 1500) }] }));
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY.value() },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { maxOutputTokens: 600, temperature: 0.4 } }),
  });
  const j = await r.json();
  if (!r.ok) { logger.error('gemini', j); throw new HttpsError('internal', 'AI unavailable'); }
  return { reply: j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '' };
});

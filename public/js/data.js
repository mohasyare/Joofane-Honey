// Data layer: one API, two backends.
//  - FirebaseBackend: real accounts, Firestore, Storage, Cloud Functions.
//  - DemoBackend: saves everything in this browser (localStorage) so the
//    app can be tried without any setup.
import { firebaseConfig, functionsRegion, appCheckSiteKey, APP } from './config.js';

const now = () => Date.now();
const uid8 = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const listeners = new Set();
export const onData = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });

// What a seller or buyer may change on an order (mirrors firestore.rules)
export const ORDER_STEPS = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
export const MANUAL_PAY = ['evc', 'zaad', 'sahal', 'waafi', 'cod'];

// ---------------------------------------------------------------
// DEMO BACKEND
// ---------------------------------------------------------------
class DemoBackend {
  constructor() {
    this.mode = 'demo';
    this.key = 'joofane_honey_v5';
    try { this.db = JSON.parse(localStorage.getItem(this.key)); } catch (e) { this.db = null; }
    if (!this.db || !this.db.shops) { this.db = seed(); this.save(); }
    if (!this.db.requests) { this.db.requests = seed().requests; this.save(); }
    if (!this.db.ads) { const s = seed(); this.db.ads = s.ads; this.db.reviews = s.reviews; this.save(); }
    if (!this.db.coupons) { const s = seed(); this.db.coupons = s.coupons; this.db.logs = s.logs; this.save(); }
    this.user = null;
    let s = null; try { s = localStorage.getItem('joofane_demo_user'); } catch (e) {}
    if (s && this.db.users[s]) this.user = this.db.users[s];
  }
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.db)); } catch (e) { console.warn('Storage full', e); } }
  async init() {}
  // auth
  currentUser() { return this.user; }
  onAuth(cb) { this._authCb = cb; setTimeout(() => cb(this.user), 0); }
  _setUser(u) { this.user = u; try { if (u) localStorage.setItem('joofane_demo_user', u.uid); else localStorage.removeItem('joofane_demo_user'); } catch (e) {} this._authCb && this._authCb(u); emit(); }
  async signUp(name, email, password, extra = {}) {
    email = email.trim().toLowerCase();
    if (Object.values(this.db.users).some(u => u.email === email)) throw new Error('This email already has an account.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    const u = { ...extra, uid: 'u_' + uid8(), name, email, role: 'customer', createdAt: now(), _pw: password, memberNo: 1000 + Object.keys(this.db.users).length };
    this.db.users[u.uid] = u; this.save(); this._setUser(u); return u;
  }
  async signIn(email, password) {
    const u = Object.values(this.db.users).find(x => x.email === email.trim().toLowerCase());
    if (!u || u._pw !== password) throw new Error('Wrong email or password.');
    this._setUser(u); return u;
  }
  async googleSignIn() { throw new Error('Google sign-in works after you connect Firebase. In demo mode, use email or the demo buttons.'); }
  async demoLogin(role) { const u = Object.values(this.db.users).find(x => x.role === role); this._setUser(u); return u; }
  async resetPassword() { return true; }
  async signOut() { this._setUser(null); }
  async updateProfile(p) { Object.assign(this.user, p, { role: this.user.role }); this.db.users[this.user.uid] = this.user; this.save(); emit(); }
  // generic
  _list(col) { return Object.values(this.db[col] || {}); }
  _put(col, obj) { this.db[col] = this.db[col] || {}; this.db[col][obj.id] = obj; this.save(); emit(); return obj; }
  // shops
  async shops(f = {}) { let a = this._list('shops'); if (!f.all) a = a.filter(s => s.status === 'active'); return a.sort((x, y) => y.createdAt - x.createdAt); }
  async shop(id) { return this.db.shops[id] || null; }
  async myShops() { return this.user ? this._list('shops').filter(s => s.ownerId === this.user.uid) : []; }
  async saveShop(s) {
    if (!this.user) throw new Error('Please sign in first.');
    if (s.id) { const old = this.db.shops[s.id]; if (!old) throw new Error('Not found'); if (old.ownerId !== this.user.uid && this.user.role !== 'admin') throw new Error('Not allowed'); return this._put('shops', { ...old, ...s, ownerId: old.ownerId, status: this.user.role === 'admin' ? (s.status || old.status) : old.status, updatedAt: now() }); }
    const shop = { ...s, id: 's_' + uid8(), ownerId: this.user.uid, status: this.db.settings.platform.autoApprove ? 'active' : 'pending', createdAt: now(), updatedAt: now() };
    if (this.user.role === 'customer') { this.user.role = 'seller'; this.db.users[this.user.uid] = this.user; }
    return this._put('shops', shop);
  }
  async setShopStatus(id, status) { this._admin(); this.db.shops[id].status = status; this.save(); emit(); }
  // listings
  async listings(f = {}) {
    let a = this._list('listings');
    if (f.shopId) a = a.filter(l => l.shopId === f.shopId);
    if (!f.includeHidden) { const act = new Set(this._list('shops').filter(s => s.status === 'active').map(s => s.id)); a = a.filter(l => l.status === 'active' && act.has(l.shopId)); }
    return a.sort((x, y) => y.createdAt - x.createdAt);
  }
  async listing(id) { return this.db.listings[id] || null; }
  async saveListing(l) {
    const shop = this.db.shops[l.shopId]; if (!shop) throw new Error('Shop not found');
    if (shop.ownerId !== this.user?.uid && this.user?.role !== 'admin') throw new Error('Not allowed');
    if (l.id) return this._put('listings', { ...this.db.listings[l.id], ...l, updatedAt: now() });
    return this._put('listings', { views: 0, ...l, id: 'l_' + uid8(), ownerId: shop.ownerId, shopName: shop.name, createdAt: now(), updatedAt: now() });
  }
  async deleteListing(id) { const l = this.db.listings[id]; const shop = this.db.shops[l.shopId]; if (shop.ownerId !== this.user?.uid && this.user?.role !== 'admin') throw new Error('Not allowed'); delete this.db.listings[id]; this.save(); emit(); }
  async addView(id) { const l = this.db.listings[id]; if (l) { l.views = (l.views || 0) + 1; this.save(); } }
  // orders
  async createOrder(o) {
    if (!this.user) throw new Error('Please sign in first.');
    const ord = { ...o, id: 'o_' + uid8(), buyerId: this.user.uid, status: 'pending', createdAt: now(), history: [{ status: 'pending', at: now() }] };
    if (o.coupon?.code && this.db.coupons?.[o.coupon.code]) this.db.coupons[o.coupon.code].used = (this.db.coupons[o.coupon.code].used || 0) + 1;
    return this._put('orders', ord);
  }
  async myOrders() { return this.user ? this._list('orders').filter(o => o.buyerId === this.user.uid).sort((a, b) => b.createdAt - a.createdAt) : []; }
  async shopOrders(shopId) { return this._list('orders').filter(o => o.shopId === shopId).sort((a, b) => b.createdAt - a.createdAt); }
  async allOrders() { this._admin(); return this._list('orders').sort((a, b) => b.createdAt - a.createdAt); }
  async order(id) { return this.db.orders[id] || null; }
  async getUser(uid) { const u = this.db.users[uid]; if (!u) return null; if (!this.user || (this.user.uid !== uid && this.user.role !== 'admin')) throw new Error('Store staff only'); const { _pw, ...x } = u; return x; }
  async ordersOf(uid) { this._admin(); return this._list('orders').filter(o => o.buyerId === uid).sort((a, b) => b.createdAt - a.createdAt); }
  async updateOrder(id, patch, note) {
    const o = this.db.orders[id]; if (!o) throw new Error('Order not found');
    const n = { ...o, ...patch, updatedAt: now() };
    if (patch.status && patch.status !== o.status) n.history = [...(o.history || []), { status: patch.status, at: now(), note: note || '' }];
    return this._put('orders', n);
  }
  // ---- real mobile money (WaafiPay). Demo: approves after a short wait so the flow can be tried.
  async payReady() { return { ready: true, mode: 'demo' }; }
  async waafiPay(orderId, phone) {
    const o = this.db.orders[orderId]; if (!o) throw new Error('Order not found');
    await new Promise(r => setTimeout(r, 2600));
    const id = 'pay_' + uid8(), tx = 'DEMO' + Math.floor(Math.random() * 1e9);
    this.db.payments = this.db.payments || {};
    this.db.payments[id] = { id, orderId, buyerId: o.buyerId, buyerName: o.buyerName, provider: 'waafipay', mode: 'demo', method: o.payment?.method, wallet: o.payment?.method, phone: String(phone).replace(/\D/g, ''), amount: o.total, currency: o.currency, referenceId: 'HY-' + orderId, transactionId: tx, status: 'paid', createdAt: now(), paidAt: now() };
    await this.updateOrder(orderId, { paymentStatus: 'paid', payment: { ...o.payment, provider: 'waafipay', phone, transactionId: tx, paidAmount: o.total, paidAt: now(), auto: true } });
    return { ok: true, state: 'APPROVED', transactionId: tx, amount: o.total };
  }
  async allPayments() { this._admin(); return this._list('payments').sort((a, b) => b.createdAt - a.createdAt); }
  async startCardPayment(orderId, provider) { // demo: simulate success
    await new Promise(r => setTimeout(r, 900));
    await this.updateOrder(orderId, { paymentStatus: 'paid', payment: { ...this.db.orders[orderId].payment, provider, reference: 'DEMO-' + uid8().toUpperCase() } });
    return { demo: true };
  }
  // service requests (customer describes a problem → shop sends a quote)
  async createRequest(r) {
    if (!this.user) throw new Error('Please sign in first.');
    const shop = this.db.shops[r.shopId]; if (!shop || shop.status !== 'active') throw new Error('Shop not available');
    return this._put('requests', { ...r, id: 'q_' + uid8(), buyerId: this.user.uid, sellerId: shop.ownerId, shopName: shop.name, status: 'new', createdAt: now() });
  }
  async myRequests() { return this.user ? this._list('requests').filter(r => r.buyerId === this.user.uid).sort((a, b) => b.createdAt - a.createdAt) : []; }
  async shopRequests(shopId) { return this._list('requests').filter(r => r.shopId === shopId).sort((a, b) => b.createdAt - a.createdAt); }
  async updateRequest(id, patch) { const r = this.db.requests[id]; if (!r) throw new Error('Not found'); return this._put('requests', { ...r, ...patch, updatedAt: now() }); }
  // ads
  async ads(all) { const a = this._list('ads'); return all ? a.sort((x, y) => y.createdAt - x.createdAt) : a.filter(x => x.active && (!x.start || x.start <= now()) && (!x.end || x.end > now())); }
  async saveAd(a) { this._admin(); return this._put('ads', { views: 0, clicks: 0, createdAt: now(), ...(a.id ? this.db.ads[a.id] : {}), ...a, id: a.id || 'ad_' + uid8() }); }
  async deleteAd(id) { this._admin(); delete this.db.ads[id]; this.save(); emit(); }
  async adHit(id, kind) { const a = this.db.ads?.[id]; if (a) { a[kind] = (a[kind] || 0) + 1; this.save(); } }
  // reviews
  async reviews(listingId) { return this._list('reviews').filter(r => !listingId || r.listingId === listingId).sort((a, b) => b.at - a.at); }
  async addReview(r) { if (!this.user) throw new Error('Please sign in first.'); return this._put('reviews', { ...r, id: 'rv_' + uid8(), uid: this.user.uid, name: this.user.name, at: now() }); }
  async myReviews() { if (!this.user) return []; return this._list('reviews').filter(r => r.uid === this.user.uid); }
  // customer feedback
  async sendFeedback(f) { if (!this.user) throw new Error('Please sign in first.'); this.db.feedback = this.db.feedback || {}; return this._put('feedback', { ...f, id: 'fb_' + uid8(), userId: this.user.uid, name: this.user.name, email: this.user.email || '', status: 'new', createdAt: now() }); }
  async myFeedback() { if (!this.user) return []; this.db.feedback = this.db.feedback || {}; return this._list('feedback').filter(x => x.userId === this.user.uid).sort((a, b) => b.createdAt - a.createdAt); }
  async allFeedback() { this._admin(); this.db.feedback = this.db.feedback || {}; return this._list('feedback').sort((a, b) => b.createdAt - a.createdAt); }
  async updateFeedback(id, p) { this._admin(); const x = this.db.feedback?.[id]; if (!x) throw new Error('Not found'); return this._put('feedback', { ...x, ...p, updatedAt: now() }); }
  async deleteFeedback(id) { this._admin(); delete this.db.feedback[id]; this.save(); emit(); }
  async deleteReview(id) { this._admin(); delete this.db.reviews[id]; this.save(); emit(); }
  // coupons (code = document id, uppercase)
  async coupons() { return this._list('coupons').sort((a, b) => b.createdAt - a.createdAt); }
  async coupon(code) { return (this.db.coupons || {})[String(code || '').trim().toUpperCase()] || null; }
  async saveCoupon(c) { this._admin(); const id = c.code.trim().toUpperCase(); return this._put('coupons', { used: 0, createdAt: now(), ...(this.db.coupons || {})[id], ...c, code: id, id }); }
  async deleteCoupon(code) { this._admin(); delete this.db.coupons[code]; this.save(); emit(); }
  // activity log (admin)
  async logs() { return this._list('logs').sort((a, b) => b.at - a.at).slice(0, 300); }
  async addLog(text) { if (!this.user) return; this.db.logs = this.db.logs || {}; const id = 'g_' + uid8(); this.db.logs[id] = { id, text, by: this.user.name, uid: this.user.uid, at: now() }; this.save(); }
  // reminders
  async reminders() { return this.user ? this._list('reminders').filter(r => r.uid === this.user.uid).sort((a, b) => a.at - b.at) : []; }
  async saveReminder(r) { if (!this.user) throw new Error('Please sign in first.'); return this._put('reminders', { ...r, id: r.id || 'r_' + uid8(), uid: this.user.uid }); }
  async deleteReminder(id) { delete this.db.reminders[id]; this.save(); emit(); }
  // stats
  async hit() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let seen = false; try { seen = !!sessionStorage.getItem('jf_hit'); sessionStorage.setItem('jf_hit', 1); } catch (e) {}
    if (!seen) { this.db.stats.visitors = (this.db.stats.visitors || 0) + 1; this.db.stats['d' + day] = (this.db.stats['d' + day] || 0) + 1; this.save(); }
    return { total: this.db.stats.visitors, today: this.db.stats['d' + day] || 0 };
  }
  // settings & users
  async settings() { return this.db.settings.platform; }
  async saveSettings(s) { this._admin(); this.db.settings.platform = { ...this.db.settings.platform, ...s }; this.save(); emit(); }
  async users() { this._admin(); return this._list('users').map(({ _pw, ...u }) => u); }
  async setRole(uid, role) { this._admin(); this.db.users[uid].role = role; this.save(); emit(); }
  async updateUser(uid, p) { this._admin(); const { _pw, uid: x, ...rest } = p; this.db.users[uid] = { ...this.db.users[uid], ...rest }; if (this.user?.uid === uid) Object.assign(this.user, rest); this.save(); emit(); }
  async deleteUser(uid) { this._admin(); if (uid === this.user.uid) throw new Error('You cannot delete yourself'); delete this.db.users[uid]; this.save(); emit(); }
  async deleteOrder(id) { this._admin(); delete this.db.orders[id]; this.save(); emit(); }
  async uploadImage(file, max = 900) { return await shrinkImage(file, max); }
  async askAI() { return null; } // local helper answers in demo mode
  _admin() { if (this.user?.role !== 'admin') throw new Error('Admins only'); }
  async importLegacy() { return 0; }
  resetDemo() { try { localStorage.removeItem(this.key); } catch (e) {} this.db = seed(); this.save(); this._setUser(null); location.hash = '#/'; }
}

// ---------------------------------------------------------------
// FIREBASE BACKEND
// ---------------------------------------------------------------
let _seedC; const seedOnce = () => _seedC || (_seedC = seed());
const V = '10.12.2', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
class FirebaseBackend {
  constructor() { this.mode = 'firebase'; this.user = null; }
  async init() {
    const [app, auth, fs] = await Promise.all(['firebase-app', 'firebase-auth', 'firebase-firestore'].map(m => import(CDN + m + '.js')));
    this.A = auth; this.F = fs;
    this.app = app.initializeApp(firebaseConfig);
    if (appCheckSiteKey) { const ac = await import(CDN + 'firebase-app-check.js'); ac.initializeAppCheck(this.app, { provider: new ac.ReCaptchaV3Provider(appCheckSiteKey), isTokenAutoRefreshEnabled: true }); }
    this.auth = auth.getAuth(this.app);
    try { this.db = fs.initializeFirestore(this.app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } // works offline on weak connections
    catch (e) { console.warn('offline cache unavailable', e); this.db = fs.getFirestore(this.app); }
  }
  // storage + cloud functions load only when first needed (faster start)
  async _stor() { if (!this.storage) { this.S = await import(CDN + 'firebase-storage.js'); this.storage = this.S.getStorage(this.app); } }
  async _fns() { if (!this.fns) { this.Fn = await import(CDN + 'firebase-functions.js'); this.fns = this.Fn.getFunctions(this.app, functionsRegion); } }
  // fast reads: show the saved copy (or the built-in catalog) at once, refresh from the database in the background
  _lg(k) { try { return JSON.parse(localStorage.getItem('jf_c_' + k)); } catch (e) { return null; } }
  _ls(k, v) { try { localStorage.setItem('jf_c_' + k, JSON.stringify(v)); } catch (e) {} }
  async _swr(key, fetcher, fallback, ms = 1200) {
    const cached = this._lg(key); let usedFb = false; if (this.slow && !this.dbOk) ms = 0;
    const sig = (x) => JSON.stringify(x, (k, val) => (k === 'views' || k === 'updatedAt' || k === 'clicks') ? undefined : val);
    const p = fetcher().then(v => { const changed = sig(v) !== sig(cached); this._ls(key, v); if ((cached != null || usedFb) && changed) { this.dbOk = true; dispatchEvent(new CustomEvent('jf:fresh', { detail: { key, value: v } })); } this.dbOk = true; return v; });
    if (cached != null) { p.catch(e => console.warn(key, e.message)); return cached; }
    try { return await Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('slow')), ms))]); }
    catch (e) { this.slow = true; p.catch(err => console.warn(key, err.message)); const fb = fallback ? fallback() : null; if (fb != null) { usedFb = true; return fb; } throw e; }
  }
  _catalog() { const sid = APP.storeId || 's_store'; return Object.values(seedOnce().listings).map(l => ({ ...l, shopId: sid, views: 0 })).filter(l => l.status !== 'hidden'); }
  // helpers
  _c(n) { return this.F.collection(this.db, n); }
  _d(n, id) { return this.F.doc(this.db, n, id); }
  _t(p) { return Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('The database did not answer. In Firebase: Firestore Database must be created (the (default) database) and the rules published.')), 12000))]); }
  async _docs(q) { const s = await this._t(this.F.getDocs(q)); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
  async _get(n, id) { const s = await this._t(this.F.getDoc(this._d(n, id))); return s.exists() ? { id: s.id, ...s.data() } : null; }
  _clean(o) { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined && k !== 'id') r[k] = v; return r; }
  // auth
  currentUser() { return this.user; }
  onAuth(cb) {
    this.A.onAuthStateChanged(this.auth, async (fu) => {
      if (!fu) { this.user = null; cb(null); emit(); return; }
      const base = { name: fu.displayName || (fu.email || '').split('@')[0], email: fu.email || '', role: 'customer', createdAt: now() };
      const saved = this._lg('me_' + fu.uid);
      this.user = { uid: fu.uid, ...(saved || base) }; cb(this.user); emit(); // show the screen at once
      let prof = null, failed = false;
      try { prof = await this._get('users', fu.uid); } catch (e) { console.warn(e.message); failed = true; }
      if (!prof && !failed) { await new Promise(r => setTimeout(r, 2500)); prof = await this._get('users', fu.uid).catch(() => null); if (!prof) { prof = base; await this.F.setDoc(this._d('users', fu.uid), base).catch(e => console.error(e)); } }
      if (prof) { this._ls('me_' + fu.uid, prof); if (JSON.stringify(prof) !== JSON.stringify(saved)) { this.user = { uid: fu.uid, ...prof }; cb(this.user); emit(); } }
    });
  }
  async signUp(name, email, password, extra = {}) {
    const c = await this.A.createUserWithEmailAndPassword(this.auth, email.trim(), password);
    await this.A.updateProfile(c.user, { displayName: name });
    await this.F.setDoc(this._d('users', c.user.uid), this._clean({ ...extra, name, email: email.trim().toLowerCase(), role: 'customer', createdAt: now() }));
    try { await this.A.sendEmailVerification(c.user); } catch (e) {}
  }
  async signIn(email, password) { await this.A.signInWithEmailAndPassword(this.auth, email.trim(), password); }
  async googleSignIn() { await this.A.signInWithPopup(this.auth, new this.A.GoogleAuthProvider()); }
  async resetPassword(email) { await this.A.sendPasswordResetEmail(this.auth, email.trim()); }
  async signOut() { await this.A.signOut(this.auth); }
  async updateProfile(p) { const { role, ...rest } = p; await this.F.updateDoc(this._d('users', this.user.uid), this._clean(rest)); Object.assign(this.user, rest); emit(); }
  // shops
  async shops(f = {}) {
    const q = f.all ? this._c('shops') : this.F.query(this._c('shops'), this.F.where('status', '==', 'active'));
    return (await this._docs(q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  async shop(id) { return this._swr('shop_' + id, () => this._get('shops', id), () => { const s = seedOnce().shops.s_store; return { ...s, id }; }); }
  async myShops() { if (!this.user) return []; return this._docs(this.F.query(this._c('shops'), this.F.where('ownerId', '==', this.user.uid))); }
  async saveShop(s) {
    if (s.id) {
      const { id, ownerId, status, createdAt, ...rest } = s;
      const patch = this._clean({ ...rest, updatedAt: now() }); if (this.user.role === 'admin' && status) patch.status = status;
      await this.F.updateDoc(this._d('shops', id), patch); return { ...s };
    }
    const set = await this.settings();
    const data = this._clean({ ...s, ownerId: this.user.uid, status: set.autoApprove ? 'active' : 'pending', createdAt: now(), updatedAt: now() });
    const ref = await this.F.addDoc(this._c('shops'), data);
    if (this.user.role === 'customer') { await this.F.updateDoc(this._d('users', this.user.uid), { role: 'seller' }); this.user.role = 'seller'; }
    emit(); return { id: ref.id, ...data };
  }
  async setShopStatus(id, status) { await this.F.updateDoc(this._d('shops', id), { status, updatedAt: now() }); emit(); }
  // listings
  async listings(f = {}) {
    let q;
    if (f.shopId && f.includeHidden) q = this.user?.role === 'admin' ? this.F.query(this._c('listings'), this.F.where('shopId', '==', f.shopId)) : this.F.query(this._c('listings'), this.F.where('shopId', '==', f.shopId), this.F.where('ownerId', '==', this.user.uid));
    else if (f.shopId) q = this.F.query(this._c('listings'), this.F.where('shopId', '==', f.shopId), this.F.where('status', '==', 'active'));
    else if (f.includeHidden) q = this._c('listings');
    else { const pub = this.F.query(this._c('listings'), this.F.where('status', '==', 'active'), this.F.limit(500));
      const srt = (a) => a.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
      return srt(await this._swr('listings', () => this._docs(pub), () => this._catalog())); }
    return (await this._docs(q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  async listing(id) {
    const hit = (this._lg('listings') || []).find(l => l.id === id);
    if (hit) { this._get('listings', id).catch(() => {}); return hit; }
    const g = this._get('listings', id); g.then(() => { this.dbOk = true; }).catch(() => {});
    try { return await Promise.race([g, new Promise((_, j) => setTimeout(() => j(new Error('slow')), this.slow && !this.dbOk ? 0 : 1200))]); }
    catch (e) { this.slow = true; const c = this._catalog().find(l => l.id === id); if (c) return c; throw e; }
  }
  async saveListing(l) {
    if (l.id) { const { id, ownerId, views, createdAt, ...rest } = l; await this.F.updateDoc(this._d('listings', id), this._clean({ ...rest, updatedAt: now() })); emit(); return l; }
    const shop = await this.shop(l.shopId);
    const data = this._clean({ ...l, ownerId: shop.ownerId, shopName: shop.name, views: 0, createdAt: now(), updatedAt: now() });
    const ref = await this.F.addDoc(this._c('listings'), data); emit(); return { id: ref.id, ...data };
  }
  async deleteListing(id) { await this.F.deleteDoc(this._d('listings', id)); emit(); }
  // one-time store setup for a brand-new Firebase project (admin only):
  // copies the starter honey shop, products, ads, coupons and settings. No fake orders or reviews.
  async seedStore() {
    const s = seed(), me = this.user.uid, t = now(), sid = APP.storeId || 's_store';
    const shop = { ...s.shops.s_store, ownerId: me, status: 'pending', createdAt: t, updatedAt: t, rating: null };
    await this.F.setDoc(this._d('shops', sid), this._clean(shop));
    await this.F.updateDoc(this._d('shops', sid), { status: 'active' });
    const cur = await this.settings().catch(() => ({}));
    await this.F.setDoc(this._d('settings', 'platform'), this._clean({ ...s.settings.platform, ...cur, autoApprove: false }), { merge: true });
    let n = 0;
    for (const l of Object.values(s.listings)) {
      const { id, ...rest } = l;
      await this.F.setDoc(this._d('listings', id), this._clean({ ...rest, shopId: sid, ownerId: me, shopName: shop.name, views: 0, createdAt: t - n * 60000, updatedAt: t })); n++;
    }
    for (const a of Object.values(s.ads || {})) { const { id, ...r } = a; await this.F.setDoc(this._d('ads', id), this._clean({ ...r, views: 0, clicks: 0, createdAt: t })); }
    for (const c of Object.values(s.coupons || {})) { const code = c.code || c.id; const { id, ...r } = c; await this.F.setDoc(this._d('coupons', code), this._clean({ ...r, used: 0 })); }
    emit(); return n;
  }
  async addView(id) { try { await this.F.updateDoc(this._d('listings', id), { views: this.F.increment(1) }); } catch (e) {} }
  // orders
  async createOrder(o) {
    const data = this._clean({ ...o, buyerId: this.user.uid, status: 'pending', createdAt: now(), history: [{ status: 'pending', at: now() }] });
    const ref = await this.F.addDoc(this._c('orders'), data); emit(); return { id: ref.id, ...data };
  }
  async myOrders() { if (!this.user) return []; return (await this._docs(this.F.query(this._c('orders'), this.F.where('buyerId', '==', this.user.uid)))).sort((a, b) => b.createdAt - a.createdAt); }
  async shopOrders(shopId) { const q = this.user?.role === 'admin' ? this.F.query(this._c('orders'), this.F.where('shopId', '==', shopId)) : this.F.query(this._c('orders'), this.F.where('sellerId', '==', this.user.uid), this.F.where('shopId', '==', shopId)); return (await this._docs(q)).sort((a, b) => b.createdAt - a.createdAt); }
  async allOrders() { return (await this._docs(this.F.query(this._c('orders'), this.F.limit(500)))).sort((a, b) => b.createdAt - a.createdAt); }
  async order(id) { return this._get('orders', id); }
  async getUser(uid) { const u = await this._get('users', uid); return u ? { uid, ...u } : null; }
  async ordersOf(uid) { return (await this._docs(this.F.query(this._c('orders'), this.F.where('buyerId', '==', uid)))).sort((a, b) => b.createdAt - a.createdAt); }
  async updateOrder(id, patch, note) {
    const o = await this.order(id); const p = this._clean({ ...patch, updatedAt: now() });
    if (patch.status && patch.status !== o.status) p.history = this.F.arrayUnion({ status: patch.status, at: now(), note: note || '' });
    await this.F.updateDoc(this._d('orders', id), p); emit();
  }
  // ---- real mobile money (WaafiPay) through the store's server at /api/waafi
  async payReady() {
    if (this._pr && Date.now() - this._pr.at < 60000) return this._pr.v;
    let v = { ready: false };
    try { const r = await fetch('/api/waafi', { cache: 'no-store' }); if (r.ok && /json/.test(r.headers.get('content-type') || '')) v = await r.json(); } catch (e) {}
    this._pr = { at: Date.now(), v }; return v;
  }
  async waafiPay(orderId, phone) {
    const u = this.auth.currentUser; if (!u) throw new Error('Please sign in again.');
    const tok = await u.getIdToken();
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 95000);
    try {
      const r = await fetch('/api/waafi', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ orderId, phone }), signal: ctl.signal });
      const j = await r.json().catch(() => ({ error: 'The payment server did not answer.' }));
      emit(); if (!r.ok && !j.error) j.error = 'Payment failed (' + r.status + ')'; return j;
    } catch (e) { return { ok: false, pending: true, error: 'No answer yet. If money left your wallet, the store will confirm it.' }; }
    finally { clearTimeout(t); }
  }
  async allPayments() { return (await this._docs(this.F.query(this._c('payments'), this.F.limit(500)))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); }
  async startCardPayment(orderId, provider) {
    await this._fns(); const call = this.Fn.httpsCallable(this.fns, 'createCheckout');
    const r = await call({ orderId, provider, returnUrl: location.origin + location.pathname + '#/order/' + orderId });
    if (r.data && r.data.url) location.href = r.data.url; return r.data;
  }
  // ads & reviews
  async ads(all) { const a = all ? await this._docs(this._c('ads')) : await this._swr('ads', () => this._docs(this._c('ads')), () => Object.values(seedOnce().ads || {})).catch(() => []); const t = now(); return all ? a.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0)) : a.filter(x => x.active && (!x.start || x.start <= t) && (!x.end || x.end > t)); }
  async saveAd(a) { const { id, views, clicks, ...rest } = a; if (id) await this.F.updateDoc(this._d('ads', id), this._clean(rest)); else await this.F.addDoc(this._c('ads'), this._clean({ ...rest, views: 0, clicks: 0, createdAt: now() })); emit(); }
  async deleteAd(id) { await this.F.deleteDoc(this._d('ads', id)); emit(); }
  async adHit(id, kind) { try { await this.F.updateDoc(this._d('ads', id), { [kind]: this.F.increment(1) }); } catch (e) {} }
  async reviews(listingId) { const q = listingId ? this.F.query(this._c('reviews'), this.F.where('listingId', '==', listingId)) : this.F.query(this._c('reviews'), this.F.limit(300)); return (await this._swr('rev_' + (listingId || 'all'), () => this._docs(q), () => [])).sort((a, b) => b.at - a.at); }
  async addReview(r) { await this.F.addDoc(this._c('reviews'), this._clean({ ...r, uid: this.user.uid, name: this.user.name, at: now() })); emit(); }
  async myReviews() { if (!this.user) return []; return this._docs(this.F.query(this._c('reviews'), this.F.where('uid', '==', this.user.uid))); }
  async sendFeedback(f) { const d = this._clean({ ...f, userId: this.user.uid, name: this.user.name || '', email: this.user.email || '', status: 'new', createdAt: now() }); const r = await this.F.addDoc(this._c('feedback'), d); emit(); return { id: r.id, ...d }; }
  async myFeedback() { if (!this.user) return []; return (await this._docs(this.F.query(this._c('feedback'), this.F.where('userId', '==', this.user.uid)))).sort((a, b) => b.createdAt - a.createdAt); }
  async allFeedback() { return (await this._docs(this.F.query(this._c('feedback'), this.F.limit(500)))).sort((a, b) => b.createdAt - a.createdAt); }
  async updateFeedback(id, p) { await this.F.updateDoc(this._d('feedback', id), this._clean({ ...p, updatedAt: now() })); emit(); }
  async deleteFeedback(id) { await this.F.deleteDoc(this._d('feedback', id)); emit(); }
  async deleteReview(id) { await this.F.deleteDoc(this._d('reviews', id)); emit(); }
  // coupons & activity log
  async coupons() { return (await this._docs(this._c('coupons'))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); }
  async coupon(code) { return this._get('coupons', String(code || '').trim().toUpperCase()).catch(() => null); }
  async saveCoupon(c) { const id = c.code.trim().toUpperCase(); await this.F.setDoc(this._d('coupons', id), this._clean({ used: 0, createdAt: now(), ...c, code: id }), { merge: true }); emit(); }
  async deleteCoupon(code) { await this.F.deleteDoc(this._d('coupons', code)); emit(); }
  async logs() { return (await this._docs(this.F.query(this._c('logs'), this.F.orderBy('at', 'desc'), this.F.limit(300)))); }
  async addLog(text) { try { await this.F.addDoc(this._c('logs'), { text, by: this.user?.name || '', uid: this.user?.uid, at: now() }); } catch (e) {} }
  // service requests
  async createRequest(r) {
    const shop = await this.shop(r.shopId);
    const data = this._clean({ ...r, buyerId: this.user.uid, sellerId: shop.ownerId, shopName: shop.name, status: 'new', createdAt: now() });
    const ref = await this.F.addDoc(this._c('requests'), data); emit(); return { id: ref.id, ...data };
  }
  async myRequests() { if (!this.user) return []; return (await this._docs(this.F.query(this._c('requests'), this.F.where('buyerId', '==', this.user.uid)))).sort((a, b) => b.createdAt - a.createdAt); }
  async shopRequests(shopId) { const q = this.user?.role === 'admin' ? this.F.query(this._c('requests'), this.F.where('shopId', '==', shopId)) : this.F.query(this._c('requests'), this.F.where('sellerId', '==', this.user.uid), this.F.where('shopId', '==', shopId)); return (await this._docs(q)).sort((a, b) => b.createdAt - a.createdAt); }
  async updateRequest(id, patch) { await this.F.updateDoc(this._d('requests', id), this._clean({ ...patch, updatedAt: now() })); emit(); }
  // reminders
  async reminders() { if (!this.user) return []; return (await this._docs(this.F.query(this._c('reminders'), this.F.where('uid', '==', this.user.uid)))).sort((a, b) => a.at - b.at); }
  async saveReminder(r) {
    const data = this._clean({ ...r, uid: this.user.uid });
    if (r.id) await this.F.setDoc(this._d('reminders', r.id), data); else await this.F.addDoc(this._c('reminders'), data); emit();
  }
  async deleteReminder(id) { await this.F.deleteDoc(this._d('reminders', id)); emit(); }
  // stats
  async hit() {
    const day = 'd' + new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const ref = this._d('stats', 'visitors'), dref = this._d('stats', day);
    if (!sessionStorage.getItem('jf_hit')) {
      sessionStorage.setItem('jf_hit', 1);
      for (const r of [ref, dref]) { try { await this.F.updateDoc(r, { count: this.F.increment(1) }); } catch (e) { try { await this.F.setDoc(r, { count: 1 }); } catch (e2) {} } }
    }
    const [a, b] = await Promise.all([this.F.getDoc(ref), this.F.getDoc(dref)]).catch(() => [null, null]);
    return { total: a?.data()?.count || 0, today: b?.data()?.count || 0 };
  }
  // settings & users
  async settings() { const def = () => ({ ...seedOnce().settings.platform }); try { return (await this._swr('settings', () => this._get('settings', 'platform'), def)) || def(); } catch (e) { return def(); } }
  async saveSettings(s) { await this.F.setDoc(this._d('settings', 'platform'), this._clean(s), { merge: true }); this._ls('settings', { ...(this._lg('settings') || {}), ...this._clean(s) }); emit(); }
  async users() { return this._docs(this.F.query(this._c('users'), this.F.limit(1000))).then(a => a.map(u => ({ uid: u.id, ...u }))); }
  async setRole(uid, role) { await this.F.updateDoc(this._d('users', uid), { role }); emit(); }
  async updateUser(uid, p) { const { uid: x, ...rest } = p; await this.F.updateDoc(this._d('users', uid), this._clean(rest)); emit(); }
  async deleteUser(uid) { await this.F.deleteDoc(this._d('users', uid)); emit(); } // removes the profile; the sign-in account is removed in Firebase console › Authentication
  async deleteOrder(id) { await this.F.deleteDoc(this._d('orders', id)); emit(); }
  async uploadImage(file, max = 1200) {
    if (!this.noStorage) {
      try {
        const blob = await shrinkImage(file, max, true);
        await this._stor(); const r = this.S.ref(this.storage, `uploads/${this.user.uid}/${now()}_${uid8()}.jpg`);
        await Promise.race([this.S.uploadBytes(r, blob, { contentType: 'image/jpeg' }), new Promise((_, j) => setTimeout(() => j(new Error('storage timeout')), 9000))]);
        return await this.S.getDownloadURL(r);
      } catch (e) { console.warn('Cloud Storage not available, saving picture in the database', e.code || e.message); this.noStorage = true; }
    }
    return shrinkImage(file, Math.min(max, 720)); // small JPEG data link (free Spark plan)
  }
  async askAI(messages, context) { try { await this._fns(); const r = await this.Fn.httpsCallable(this.fns, 'assistant')({ messages, context }); return r.data?.reply || null; } catch (e) { console.warn('AI', e); return null; } }
  // Copies your OLD Joofane "products" into the new marketplace under one shop. Nothing is deleted.
  async importLegacy(shopId) {
    const shop = await this.shop(shopId); const old = await this._docs(this._c('products')); let n = 0;
    const have = new Set((await this.listings({ shopId, includeHidden: true })).map(l => l.legacyId));
    for (const p of old) {
      if (have.has(p.id)) continue;
      const imgs = [].concat(p.images || p.image || p.imageUrl || p.img || []).filter(x => typeof x === 'string');
      await this.F.addDoc(this._c('listings'), this._clean({
        legacyId: p.id, shopId, ownerId: shop.ownerId, shopName: shop.name, kind: 'product',
        title: p.name || p.title || 'Product', description: p.description || p.desc || '', category: 'electronics',
        price: Number(p.price || p.salePrice || 0), oldPrice: Number(p.oldPrice || p.originalPrice || 0) || undefined,
        currency: shop.currency || 'USD', stock: Number(p.stock ?? p.quantity ?? 10), unit: 'piece', images: imgs.slice(0, 6),
        brand: p.brand || '', status: 'active', country: shop.country, region: shop.region, views: 0, createdAt: now(), updatedAt: now(),
      })); n++;
    }
    emit(); return n;
  }
}

// Resize photos in the browser before upload (fast on slow connections)
export async function shrinkImage(file, max = 1000, asBlob = false) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  if (asBlob) return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  return c.toDataURL('image/jpeg', 0.8);
}

export const api = Object.keys(firebaseConfig).length ? new FirebaseBackend() : new DemoBackend();

// ---------------------------------------------------------------
// DEMO SEED DATA
// ---------------------------------------------------------------
function seed() {
  const t = now(), d = (n) => t - n * 3600e3;
  const users = {
    u_admin: { uid: 'u_admin', name: 'Store Owner', email: 'owner@demo.app', role: 'admin', createdAt: d(900), _pw: 'demo123' },
    u_seller: { uid: 'u_seller', name: 'Hodan Ali (manager)', email: 'manager@demo.app', role: 'seller', createdAt: d(800), _pw: 'demo123' },
    u_cust: { uid: 'u_cust', name: 'Abdi Warsame Hassan', email: 'customer@demo.app', role: 'customer', createdAt: d(700), _pw: 'demo123', phone: '+252 61 5555555', country: 'SO', region: 'Banadir', city: 'Mogadishu', street: 'Hodan district, near KM4 junction', mapLink: 'https://www.google.com/maps?q=2.0371,45.3438', lat: 2.0371, lng: 45.3438, lang: 'so', memberNo: 1002 },
  };
  const shop = { id: 's_store', ownerId: 'u_seller', name: 'Hooyo Honey', type: 'honey', status: 'active', description: 'Pure Somali Sidr and Qasil honey from the hills of Sanaag — delivered in Mogadishu within hours and shipped worldwide.', phone: '', country: 'SO', region: 'Banadir', city: 'Mogadishu', address: 'KM4, Maka Al-Mukarama Road', lat: 2.0371, lng: 45.3438, currency: 'USD', hours: 'Sat–Thu 7:00–22:00', color: '#b45309', createdAt: d(500), updatedAt: d(5), rating: 4.9,
    delivery: { pickup: { on: true, fee: 0 }, motorbike: { on: true, fee: 1.5 }, car: { on: true, fee: 3 }, truck: { on: true, fee: 15 }, courier: { on: true, fee: 25 } },
    shipsTo: ['*'], payments: { cod: true, evc: '', zaad: '', sahal: '', waafi: '', card: true, flutterwave: true, paystack: false } };
  let i = 0;
  const L = (img, o) => { i++; return ['l_' + i, { id: 'l_' + i, shopId: 's_store', ownerId: shop.ownerId, shopName: shop.name, kind: 'product', status: 'active', currency: 'USD', country: 'SO', region: 'Banadir', stock: 40, unit: 'jar', images: ['img/products/' + img + '.jpg'], views: Math.floor(80 + Math.random() * 900), createdAt: d(400 - i * 9), ...o }]; };
  const listings = Object.fromEntries([
    L('h_sidr1kg', { title: 'Sidr Honey — 1 kg', category: 'honey', price: 38, oldPrice: 45, unit: 'kg', description: 'Raw Sidr (Gob) honey from Sanaag, harvested this season. Thick, dark and pure — never heated or mixed. Lab tested.', stock: 60 }),
    L('h_sidr500', { title: 'Sidr Honey — 500 g', category: 'honey', price: 21, description: 'The same pure Sidr honey in a handy 500 g jar.', stock: 90 }),
    L('h_qasil', { title: 'Qasil Mountain Honey — 500 g', category: 'honey', price: 22, description: 'Light, floral honey from mountain wildflowers. Mild taste, great for tea and children.', stock: 80 }),
    L('h_black', { title: 'Black Seed Honey — 500 g', category: 'honey', price: 26, description: 'Honey blended with Habbatu sawda (black seed). A traditional favourite.', stock: 45 }),
    L('h_comb', { title: 'Raw Honeycomb Frame', category: 'comb', price: 48, unit: 'frame', description: 'A whole frame of capped honeycomb straight from the hive. Eat the comb with the honey.', stock: 12 }),
    L('h_gift', { title: 'Honey Gift Box — 3 jars', category: 'gifts', price: 59, oldPrice: 65, unit: 'box', description: 'Sidr, Qasil and Black seed honey in a wooden gift box. Perfect for Eid, weddings and family abroad.', stock: 25 }),
    L('h_sidr1kg', { title: 'Honey Wholesale — 10 kg tin', category: 'wholesale', price: 340, unit: 'tin', description: 'Pure Sidr honey in a sealed 10 kg tin for shops, hotels and restaurants. Truck delivery and monthly schedules available.', stock: 30 }),
    L('h_gift', { kind: 'service', title: 'Gift Wrapping & Message Card', category: 'services', price: 3, unit: 'service', durationMin: 0, description: 'We wrap your honey or gift box beautifully and add a hand-written card with your message — for Eid, weddings and birthdays.', stock: 999 }),
    L('h_sidr500', { kind: 'service', title: 'Monthly Honey Subscription', category: 'services', price: 20, unit: 'month', durationMin: 0, description: 'Every month: a 500 g jar of pure Sidr honey delivered to your door on the day you choose. Pause any time.', stock: 999 }),
    L('h_comb', { kind: 'service', title: 'Apiary Visit', category: 'services', price: 10, unit: 'person', durationMin: 90, description: 'Visit our beehives, taste fresh honey from the comb and learn how it is made. Great for families and schools.', stock: 999 }),
    L('h_gift', { kind: 'service', title: 'Corporate & Wedding Gift Orders', category: 'services', price: 0, unit: 'quote', durationMin: 0, description: 'Branded honey jars and gift boxes for companies, weddings and events. Book a call and we send a quote.', stock: 999 }),
  ]);
  const o1 = { id: 'o_demo1', sellerId: 'u_seller', buyerId: 'u_cust', buyerName: 'Abdi Warsame', buyerPhone: '+252 61 5555555', shopId: 's_store', shopName: shop.name, items: [{ id: 'l_1', title: 'Sidr Honey — 1 kg', price: 38, qty: 2, kind: 'product' }, { id: 'l_2', title: 'Sidr Honey — 500 g', price: 21, qty: 1, kind: 'product' }], subtotal: 97, deliveryFee: 3, total: 100, currency: 'USD', address: { country: 'SO', region: 'Banadir', city: 'Mogadishu', street: 'Hodan, near KM4' }, delivery: { method: 'car', fee: 3, driverName: 'Ahmed', driverPhone: '+252 61 7777777', vehicle: 'White Toyota Probox', plate: 'BN 4521', eta: 'Today 4–5 PM' }, payment: { method: 'evc', reference: 'EV82731' }, paymentStatus: 'paid', status: 'out_for_delivery', createdAt: d(20), history: [{ status: 'pending', at: d(20) }, { status: 'confirmed', at: d(19) }, { status: 'packed', at: d(6) }, { status: 'out_for_delivery', at: d(1), note: 'Driver on the way' }] };
  const o2 = { id: 'o_demo2', sellerId: 'u_seller', buyerId: 'u_cust', buyerName: 'Abdi Warsame', buyerPhone: '+46 70 000 0000', shopId: 's_store', shopName: shop.name, items: [{ id: 'l_6', title: 'Honey Gift Box — 3 jars', price: 59, qty: 1, kind: 'product' }], subtotal: 59, deliveryFee: 25, total: 84, currency: 'USD', address: { country: 'SE', region: 'Stockholm', city: 'Stockholm', street: 'Rinkeby allé 12' }, delivery: { method: 'courier', fee: 25 }, payment: { method: 'card', reference: '' }, paymentStatus: 'paid', status: 'packed', createdAt: d(30), history: [{ status: 'pending', at: d(30) }, { status: 'confirmed', at: d(29) }, { status: 'packed', at: d(8), note: 'Packed for international courier' }] };
  // flash sale: 10% off honey jars for 2 days
  const saleEnds = t + 2 * 864e5 - 3 * 3600e3;
  for (const l of Object.values(listings)) if (l.category === 'honey' && !l.oldPrice) { l.salePrice = Math.round(l.price * 0.9 * 100) / 100; l.saleEnds = saleEnds; }
  const rv = [['l_1', 'Amina Farah', 5, 'Real Sidr honey, thick and dark — tastes like home. Arrived in Minneapolis well packed.'], ['l_1', 'Mohamed Nur', 5, 'Best honey I have bought in London. Will order again for Eid.'], ['l_1', 'Hodan Yusuf', 4, 'Very good honey. Delivery took 2 hours in Mogadishu.'], ['l_7', 'Sahara Hotel', 5, 'Pure honey for our guests every month. Reliable truck delivery.'], ['l_2', 'Abdi Warsame', 5, 'Pure honey and very fast delivery!'], ['l_3', 'Faadumo Ali', 5, 'My children love the Qasil honey in their tea.'], ['l_6', 'Ilhan Abdi', 5, 'Beautiful gift box, my family in Oslo was so happy.'], ['l_4', 'Khadija Omar', 4, 'Black seed honey is great, good price.'], ['l_5', 'Yusuf Aden', 5, 'Honeycomb frame is amazing — straight from the hive.'], ['l_9', 'Ahmed Hassan', 4, 'The monthly honey subscription arrives on time.']];
  const reviews = Object.fromEntries(rv.map(([lid, n, r, tx], k) => ['rv' + k, { id: 'rv' + k, listingId: lid, uid: 'u_c' + k, name: n, rating: r, text: tx, at: d(10 + k * 30) }]));
  const ads = {
    ad1: { id: 'ad1', title: 'Eid Gift Boxes', text: 'Send pure Sidr honey to your family anywhere in the world. Use code EID5 for $5 off.', cta: 'Shop gift boxes', link: '#/browse?cat=gifts', image: 'img/products/h_gift.jpg', placement: 'top', active: true, start: d(100), end: t + 20 * 864e5, views: 1840, clicks: 212, createdAt: d(100) },
    ad2: { id: 'ad2', title: 'Honey week — 10% off', text: 'Flash sale on Qasil and Black seed honey. Delivered in 2 hours in Mogadishu.', cta: 'Shop honey', link: '#/browse?cat=honey', image: 'img/products/h_qasil.jpg', placement: 'top', active: true, start: d(10), end: saleEnds, views: 960, clicks: 141, createdAt: d(10) },
    ad3: { id: 'ad3', title: 'Hotels & restaurants', text: 'Monthly honey supply at wholesale prices. Get a quote in minutes.', cta: 'Request a quote', link: '#/wholesale', image: 'img/products/h_sidr1kg.jpg', placement: 'feed', active: true, start: d(60), end: null, views: 610, clicks: 48, createdAt: d(60) },
  };
  // 30 days of demo sales for reports
  const orders = { o_demo1: o1, o_demo2: o2 }; let rs = 42; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const names = [['Abdi Warsame', 'SO', 'Banadir', 'Mogadishu'], ['Hodan Yusuf', 'SO', 'Banadir', 'Mogadishu'], ['Faadumo Ali', 'SE', 'Stockholm', 'Stockholm'], ['Mohamed Nur', 'GB', 'England', 'London'], ['Sahara Hotel', 'SO', 'Banadir', 'Mogadishu'], ['Amina Farah', 'US', 'Minnesota', 'Minneapolis'], ['Khadija Omar', 'KE', 'Nairobi', 'Eastleigh'], ['Ahmed Hassan', 'AE', 'Dubai', 'Deira'], ['Ilhan Abdi', 'NO', 'Oslo', 'Oslo'], ['Yusuf Aden', 'SO', 'Woqooyi Galbeed', 'Hargeisa']];
  const L2 = Object.values(listings), pays = ['evc', 'evc', 'zaad', 'sahal', 'waafi', 'card', 'cod', 'flutterwave'];
  for (let k = 0; k < 46; k++) {
    const [nm, cc, rg, city] = names[Math.floor(rr() * names.length)], local = cc === 'SO';
    const items = [...Array(1 + Math.floor(rr() * 3))].map(() => { const l = L2[Math.floor(rr() * L2.length)]; return { id: l.id, title: l.title, price: l.price, qty: 1 + Math.floor(rr() * 3), kind: 'product' }; });
    const sub = Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100, method = local ? ['motorbike', 'car', 'pickup', 'truck'][Math.floor(rr() * 4)] : 'courier';
    const fee = shop.delivery[method].fee || 0, at = t - rr() * 30 * 864e5, st = rr() < .75 ? 'delivered' : rr() < .5 ? 'out_for_delivery' : rr() < .6 ? 'pending' : 'cancelled';
    const pm = local ? pays[Math.floor(rr() * pays.length)] : 'card';
    orders['o_h' + k] = { id: 'o_h' + k, sellerId: 'u_seller', buyerId: 'u_c' + (k % 10), buyerName: nm, buyerPhone: '', shopId: 's_store', shopName: shop.name, items, subtotal: sub, deliveryFee: fee, total: Math.round((sub + fee) * 100) / 100, currency: 'USD', address: { country: cc, region: rg, city, street: '' }, delivery: { method, fee }, payment: { method: pm, reference: '' }, paymentStatus: st === 'cancelled' ? 'unpaid' : st === 'pending' && pm !== 'cod' ? 'pending_verification' : 'paid', status: st, createdAt: at, history: [{ status: 'pending', at }] };
  }
  return {
    users, shops: { s_store: shop }, listings, orders, ads, reviews,
    coupons: { WELCOME10: { id: 'WELCOME10', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 0, maxUses: 0, used: 14, active: true, expires: t + 60 * 864e5, note: 'New customers', createdAt: d(300) }, EID5: { id: 'EID5', code: 'EID5', type: 'fixed', value: 5, minOrder: 40, maxUses: 200, used: 37, active: true, expires: t + 20 * 864e5, note: 'Eid gift boxes', createdAt: d(100) } },
    logs: { g1: { id: 'g1', text: 'Changed price of Sidr Honey — 1 kg to $38.00', by: 'Store Owner', at: d(30) }, g2: { id: 'g2', text: 'Created coupon EID5', by: 'Store Owner', at: d(100) } },
    requests: { q_demo1: { id: 'q_demo1', buyerId: 'u_cust', sellerId: 'u_seller', shopId: 's_store', shopName: shop.name, service: 'Sidr honey · Monthly', device: '10 kg every month', details: 'Hotel in Hodan. Need 10 kg of Sidr honey every month for breakfast.', photos: [], handover: 'pickup', name: 'Sahara Hotel', phone: '+252 61 4444444', status: 'quoted', quote: { price: 330, currency: 'USD', time: '1st of every month, 7–9 AM', note: '10 kg tin — wholesale price with free truck delivery.' }, createdAt: d(5) } },
    reminders: {},
    stats: { visitors: 5320 },
    settings: { platform: { earningModel: 'free', commissionPct: 0, subscriptionFee: 0, autoApprove: false, storeOpen: true, lowStock: 10, closedMessage: '',
      cards: { welcome: { title: 'Welcome to the family, {name}!', message: 'Thank you for joining {store}. Enjoy pure Somali honey, delivered to your door anywhere in the world.', color: '#d97706', offer: 'Use code WELCOME10 for 10% off your first order.' }, thanks: { title: 'Thank you, {name}!', message: 'Your order is confirmed. We are preparing it with care — you can follow every step of the delivery in My orders.', color: '#16a34a' } },
      pages: { about: 'Hooyo Honey brings pure Sidr and Qasil honey from the mountains of Somalia to families and businesses — in Mogadishu within hours, and worldwide by courier.', faq: 'How fast is delivery? In Mogadishu, about 2 hours by motorbike. Worldwide, 3–10 days by courier.\nIs the honey pure? Yes — raw, unheated and lab-tested every harvest.\nHow do I pay? EVC Plus, ZAAD, Sahal, WAAFI, card or cash on delivery.', terms: 'Orders are confirmed once payment is verified (or on delivery for cash). Damaged items are replaced within 7 days.', privacy: 'We use your name, phone and address only to deliver your orders. We never sell your data. You can ask us to delete your account at any time.' }, freeOver: 50, flash: { name: 'Honey Week', pct: 10, cat: 'honey', ends: saleEnds }, announcement: 'Pure honey delivered today in Mogadishu · Shipped worldwide' } },
  };
}

// Hooyo Honey — pages for Google and other search engines. © Joofane Systems.
// /sitemap.xml  → live list of every product
// /shop         → all products as a real HTML page
// /p/<id>       → one product as a real HTML page (title, description, photo, price, Product data)
// Products are read live from Firestore (only active ones, which are public anyway), so prices stay current.
// People who open these pages get the normal app, opened on the same product.
const fs = require('fs');
const path = require('path');

const SITE = 'https://hooyo-honey.com';
const PROJECT = 'hooyo-honey';
const KEY = 'AIzaSyDjPSLXFOK2eGtg9JbsX_8O48YG619Q50Q'; // public web key (same as in the app)
const NAME = 'Hooyo Honey';
const DESC = 'Pure Somali Sidr and Qasil honey, honeycomb and gift boxes. Fast delivery in Mogadishu, shipped worldwide, wholesale for hotels and shops. Pay with EVC Plus, ZAAD, Sahal, WAAFI or cash.';
const CAT = { honey: 'Honey', comb: 'Honeycomb & Raw', gifts: 'Gift Boxes & Bundles', wholesale: 'Wholesale', services: 'Services' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function val(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return obj(v.mapValue.fields || {});
  return null;
}
const obj = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, val(v)]));

let cache = { at: 0, list: [] };
async function products() {
  if (Date.now() - cache.at < 5 * 60e3 && cache.list.length) return cache.list;
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery?key=${KEY}`;
  const body = { structuredQuery: { from: [{ collectionId: 'listings' }], where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'active' } } }, limit: 500 } };
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const rows = await r.json();
  const list = (Array.isArray(rows) ? rows : []).filter((x) => x.document).map((x) => ({ id: x.document.name.split('/').pop(), ...obj(x.document.fields || {}), updated: x.document.updateTime }));
  cache = { at: Date.now(), list };
  return list;
}
const priceOf = (l) => (l.salePrice != null && l.saleEnds > Date.now() && l.salePrice < l.price ? l.salePrice : l.price);
const imgOf = (l) => { const i = (l.images || [])[0]; if (!i || /^data:/.test(i)) return SITE + '/img/hero-bees.jpg'; return /^https?:/.test(i) ? i : SITE + '/' + i.replace(/^\//, ''); };
const plain = (s, n = 160) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

let TPL = null;
function template() {
  if (!TPL) TPL = fs.readFileSync(path.join(process.cwd(), 'public', 'index.html'), 'utf8');
  return TPL;
}
// Build a full page: the app's own index.html with the right head and readable content for search engines.
function page({ title, desc, canonical, image, ld, body, hash }) {
  let h = template();
  h = h.replace('<head>', '<head>\n<base href="/">');
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}">`);
  h = h.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(canonical)}">`);
  h = h.replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}">`);
  h = h.replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}">`);
  h = h.replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(canonical)}">`);
  h = h.replace(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(image)}">`);
  h = h.replace(/<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(image)}">`);
  h = h.replace('</head>', `${ld.map(jsonld).join('\n')}\n</head>`);
  h = h.replace(/<div id="seo">[\s\S]*?<\/div><!--\/seo-->/, `<div id="seo">${body}</div><!--/seo-->`);
  // people land on the right screen of the app
  h = h.replace('<script type="module" src="js/app.js"></script>', `<script>if(!location.hash)history.replaceState(null,'','/#${hash}');</script>\n<script type="module" src="js/app.js"></script>`);
  return h;
}
const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) });

module.exports = async (req, res) => {
  const q = req.query || {};
  const type = q.type || 'sitemap';
  try {
    const list = await products();
    if (type === 'sitemap') {
      const urls = [[SITE + '/', 'daily', '1.0'], [SITE + '/shop', 'daily', '0.9'], ...list.map((l) => [`${SITE}/p/${encodeURIComponent(l.id)}`, 'weekly', '0.8', l.updated])];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, f, p, m]) => `  <url><loc>${esc(u)}</loc>${m ? `<lastmod>${new Date(m).toISOString().slice(0, 10)}</lastmod>` : ''}<changefreq>${f}</changefreq><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      return res.status(200).send(xml);
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
    if (type === 'shop') {
      const groups = {};
      for (const l of list) (groups[l.category || 'honey'] = groups[l.category || 'honey'] || []).push(l);
      const body = `<h1>${NAME} — all honey, gift boxes and wholesale</h1><p>${esc(DESC)}</p>` + Object.entries(groups).map(([c, ls]) => `<h2>${esc(CAT[c] || c)}</h2><ul>${ls.map((l) => `<li><a href="/p/${esc(encodeURIComponent(l.id))}">${esc(l.title)}</a> — ${esc(l.currency || 'USD')} ${esc(priceOf(l))}</li>`).join('')}</ul>`).join('');
      const ld = [crumbs([[NAME, SITE + '/'], ['Shop', SITE + '/shop']]), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/p/${encodeURIComponent(l.id)}`, name: l.title })) }];
      return res.status(200).send(page({ title: `Shop pure Somali honey | ${NAME}`, desc: DESC, canonical: SITE + '/shop', image: SITE + '/img/hero-bees.jpg', ld, body, hash: '/browse' }));
    }
    if (type === 'product') {
      const l = list.find((x) => x.id === String(q.id || ''));
      if (!l) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).send(page({ title: `Not found | ${NAME}`, desc: DESC, canonical: SITE + '/shop', image: SITE + '/img/hero-bees.jpg', ld: [], body: `<h1>This product is no longer available</h1><p><a href="/shop">See all honey</a></p>`, hash: '/browse' })); }
      const price = priceOf(l), cur = l.currency || 'USD', img = imgOf(l), url = `${SITE}/p/${encodeURIComponent(l.id)}`;
      const desc = plain(`${l.title}. ${l.description || ''} ${cur} ${price}. Delivered in Mogadishu and shipped worldwide.`);
      const ld = [crumbs([[NAME, SITE + '/'], [CAT[l.category] || 'Shop', SITE + '/shop'], [l.title, url]])];
      if (l.kind !== 'service' && +price > 0) ld.push({
        '@context': 'https://schema.org', '@type': 'Product', name: l.title, description: plain(l.description, 5000), image: [img], sku: l.id, category: CAT[l.category] || l.category,
        brand: { '@type': 'Brand', name: NAME },
        offers: { '@type': 'Offer', url, priceCurrency: cur, price: (+price).toFixed(2), availability: (+l.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: NAME } },
      });
      const body = `<nav><a href="/">${NAME}</a> › <a href="/shop">${esc(CAT[l.category] || 'Shop')}</a></nav><h1>${esc(l.title)}</h1><img src="${esc(img)}" alt="${esc(l.title)}" width="600" height="600"><p><b>${esc(cur)} ${esc(price)}</b>${(+l.stock || 0) > 0 ? ' · In stock' : ' · Out of stock'}</p><p>${esc(l.description || '')}</p><p>Fast delivery in Mogadishu · shipped worldwide · pay with EVC Plus, ZAAD, Sahal, WAAFI or cash.</p><p><a href="/#/p/${esc(encodeURIComponent(l.id))}">Order ${esc(l.title)}</a> · <a href="/shop">All products</a></p>`;
      return res.status(200).send(page({ title: `${l.title} | ${NAME}`, desc, canonical: url, image: img, ld, body, hash: '/p/' + l.id }));
    }
    return res.status(404).send('Not found');
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).send('Please try again.');
  }
};

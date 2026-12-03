'use strict';
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { db, UPLOAD_DIR, getSetting, setSetting, DEFAULT_SETTINGS } = require('./src/db');
const { str, int, bool, uploadPath, uniqueSlug, releaseUpload } = require('./src/util');
const catalog = require('./src/catalog');
const orders = require('./src/orders');
const auth = require('./src/auth');
const { upload, savePhoto, saveOriginal } = require('./src/uploads');

auth.bootstrapAdmin();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// ---------- Static files ----------
const PUBLIC = path.join(__dirname, 'public');
app.use('/assets', express.static(path.join(PUBLIC, 'assets'), { maxAge: '30d', immutable: true }));
app.use('/uploads', (req, res, next) => {
  // Uploaded files are data, never pages: no scripts, even inside an SVG.
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  res.set('X-Content-Type-Options', 'nosniff');
  next();
}, express.static(UPLOAD_DIR, { maxAge: '365d', immutable: true, fallthrough: false }));
app.use('/js', express.static(path.join(PUBLIC, 'js'), { maxAge: '1h' }));
app.use('/css', express.static(path.join(PUBLIC, 'css'), { maxAge: '1h' }));

const wrap = fn => (req, res, next) => { try { const r = fn(req, res, next); if (r && r.catch) r.catch(next); } catch (e) { next(e); } };

// ---------- Public API ----------
const api = express.Router();
api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

function publicBrand() {
  const b = getSetting('brand');
  return {
    name_ar: b.name_ar, name_en: b.name_en, tagline: b.tagline, logo: b.logo, logo_zoom: Number(b.logo_zoom) || 1, currency: b.currency,
    shipping_fee: int(b.shipping_fee), free_shipping_over: int(b.free_shipping_over),
    whatsapp: b.whatsapp, instagram: b.instagram, tiktok: b.tiktok, email: b.email,
    footer_note: b.footer_note, payment_note: b.payment_note
  };
}

api.get('/site', wrap((req, res) => {
  const home = normalizeHome(getSetting('home'));
  const categories = catalog.publicCategories();
  const featured = catalog.publicProducts({ featured: true, limit: 12 });
  const reviews = db.prepare('SELECT id, image, name, caption FROM reviews WHERE show_on_home = 1 ORDER BY sort_order, id DESC').all();
  const collections = categories.filter(c => c.product_count > 0).map(c => ({
    slug: c.slug, name: c.name, name_en: c.name_en, description: c.description,
    products: catalog.publicProducts({ category: c.slug, limit: 4 })
  }));
  res.json({ brand: publicBrand(), home, categories, featured, reviews, collections });
}));

api.get('/brand', (req, res) => res.json({ brand: publicBrand(), categories: catalog.publicCategories() }));
api.get('/categories', (req, res) => res.json(catalog.publicCategories()));
api.get('/products', wrap((req, res) => {
  res.json(catalog.publicProducts({ category: str(req.query.category, 80) || null, q: str(req.query.q, 80) || null }));
}));
api.get('/products/:slug', wrap((req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE slug = ? AND status IN ('active','soon')").get(req.params.slug);
  if (!p) return res.status(404).json({ error: 'المنتج غير موجود' });
  const product = catalog.fullProduct(p);
  if (p.status !== 'active') product.variants.forEach(v => { v.stock = 0; });
  const catIds = catalog.categoryIdsFor(p.id);
  let related = [];
  if (catIds.length) {
    related = db.prepare(`SELECT DISTINCT p.* FROM products p JOIN product_categories pc ON pc.product_id = p.id
      WHERE pc.category_id IN (${catIds.map(() => '?').join(',')}) AND p.id != ? AND p.status IN ('active','soon')
      ORDER BY p.sort_order, p.id DESC LIMIT 4`).all(...catIds, p.id).map(catalog.card);
  }
  res.json({ product, related });
}));
api.post('/cart/validate', wrap((req, res) => res.json(orders.validateCart(req.body && req.body.items))));

const orderLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: int(process.env.ORDER_RATE_LIMIT, 15), standardHeaders: true, legacyHeaders: false,
  message: { error: 'محاولات كثيرة، برجاء المحاولة بعد قليل' } });
api.post('/orders', orderLimiter, wrap((req, res) => {
  try {
    const result = orders.placeOrder(req.body);
    res.status(201).json({ number: result.number, token: result.token });
  } catch (e) {
    if (e instanceof orders.OrderError) return res.status(e.code === 'STOCK' ? 409 : 400).json({ error: e.message, code: e.code, details: e.details });
    throw e;
  }
}));
api.get('/orders/public/:token', wrap((req, res) => {
  if (!/^[a-f0-9]{32}$/.test(req.params.token)) return res.status(404).json({ error: 'غير موجود' });
  const o = db.prepare('SELECT * FROM orders WHERE public_token = ?').get(req.params.token);
  if (!o) return res.status(404).json({ error: 'غير موجود' });
  const full = orders.orderWithItems(o);
  res.json({
    number: full.number, customer_name: full.customer_name, city: full.city, address: full.address, phone: full.phone,
    subtotal: full.subtotal, shipping: full.shipping, total: full.total, created_at: full.created_at,
    items: full.items.map(i => ({ product_name: i.product_name, size_label: i.size_label, unit_price: i.unit_price, qty: i.qty, line_total: i.line_total, image: i.image }))
  });
}));

app.use('/api', api);

// ---------- Admin API ----------
const admin = express.Router();
admin.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  skipSuccessfulRequests: true, message: { error: 'محاولات دخول كثيرة. حاولي بعد ١٥ دقيقة.' } });

admin.post('/login', loginLimiter, wrap((req, res) => {
  const result = auth.login(req.body && req.body.email, req.body && req.body.password);
  if (!result) return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
  res.cookie(auth.COOKIE, result.token, auth.cookieOptions());
  res.json({ admin: result.admin });
}));
admin.post('/logout', (req, res) => {
  auth.logout(req.cookies[auth.COOKIE]);
  res.clearCookie(auth.COOKIE, { path: '/' });
  res.json({ ok: true });
});

admin.use(auth.requireAdmin);

admin.get('/me', (req, res) => res.json({ admin: req.admin }));
admin.post('/password', wrap((req, res) => {
  const err = auth.changePassword(req.admin.id, req.body.current, req.body.next);
  if (err) return res.status(400).json({ error: err });
  res.json({ ok: true });
}));

admin.get('/overview', wrap((req, res) => {
  const q = sql => db.prepare(sql).get();
  res.json({
    pending: q("SELECT COUNT(*) n FROM orders WHERE status = 'pending'").n,
    today: q("SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM orders WHERE date(created_at) = date('now')"),
    month: q("SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM orders WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m','now')"),
    products: q('SELECT COUNT(*) n FROM products').n,
    categories: q('SELECT COUNT(*) n FROM categories').n,
    low_stock: db.prepare(`SELECT p.id, p.name, v.size_label, v.stock FROM variants v JOIN products p ON p.id = v.product_id
      WHERE p.status = 'active' AND v.stock <= 3 ORDER BY v.stock, p.name LIMIT 12`).all(),
    recent: db.prepare('SELECT id, number, customer_name, total, status, created_at FROM orders ORDER BY id DESC LIMIT 6').all()
  });
}));

// Upload — returns a path the client stores in whatever it is editing.
admin.post('/upload', upload.array('files', 12), wrap(async (req, res) => {
  if (!req.files || !req.files.length) return res.status(400).json({ error: 'لم يتم اختيار صور' });
  const original = req.query.kind === 'logo';
  const out = [];
  for (const f of req.files) out.push(original ? await saveOriginal(f) : await savePhoto(f.buffer));
  res.json({ files: out });
}));

// Settings
function normalizeHome(home) {
  const keys = DEFAULT_SETTINGS.home.sections.map(s => s.key);
  const seen = new Set();
  const sections = (Array.isArray(home.sections) ? home.sections : [])
    .filter(s => s && keys.includes(s.key) && !seen.has(s.key) && seen.add(s.key))
    .map(s => ({ key: s.key, visible: s.visible !== false }));
  for (const k of keys) if (!seen.has(k)) sections.push({ key: k, visible: true });
  home.sections = sections;
  home.hero.images = (home.hero.images || []).map(uploadPath).filter(Boolean).slice(0, 5);
  home.editorial.image = uploadPath(home.editorial.image);
  home.marquee = (Array.isArray(home.marquee) ? home.marquee : []).map(s => str(s, 40)).filter(Boolean).slice(0, 12);
  return home;
}
admin.get('/settings', (req, res) => res.json({ brand: getSetting('brand'), home: normalizeHome(getSetting('home')) }));
admin.put('/settings/brand', wrap((req, res) => {
  const b = req.body || {};
  const prev = getSetting('brand');
  const next = {
    name_ar: str(b.name_ar, 60) || 'نقش', name_en: str(b.name_en, 60) || 'NAQSH', tagline: str(b.tagline, 160),
    logo: b.logo === null ? null : (uploadPath(b.logo) || prev.logo),
    logo_zoom: Math.min(3, Math.max(1, Number(b.logo_zoom) || 1)),
    currency: str(b.currency, 12) || 'ج.م',
    shipping_fee: Math.max(0, int(b.shipping_fee)), free_shipping_over: Math.max(0, int(b.free_shipping_over)),
    whatsapp: str(b.whatsapp, 30), instagram: str(b.instagram, 200), tiktok: str(b.tiktok, 200), email: str(b.email, 120),
    footer_note: str(b.footer_note, 300), payment_note: str(b.payment_note, 160)
  };
  setSetting('brand', next);
  if (prev.logo && prev.logo !== next.logo) releaseUpload(prev.logo);
  res.json(next);
}));
admin.put('/settings/home', wrap((req, res) => {
  const h = req.body || {};
  const prev = getSetting('home');
  const next = normalizeHome({
    hero: {
      eyebrow: str(h.hero?.eyebrow, 120), title: str(h.hero?.title, 120), subtitle: str(h.hero?.subtitle, 400),
      cta_text: str(h.hero?.cta_text, 60), cta_link: /^\/[\w\-\/؀-ۿ%]*$/.test(h.hero?.cta_link || '') ? h.hero.cta_link : '/shop',
      images: h.hero?.images || []
    },
    editorial: { title: str(h.editorial?.title, 120), text: str(h.editorial?.text, 1500), image: h.editorial?.image || null, signature: str(h.editorial?.signature, 80) },
    featured: { title: str(h.featured?.title, 120), subtitle: str(h.featured?.subtitle, 200) },
    categories: { title: str(h.categories?.title, 120), subtitle: str(h.categories?.subtitle, 200) },
    reviews: { title: str(h.reviews?.title, 120), subtitle: str(h.reviews?.subtitle, 200) },
    sections: h.sections, marquee: h.marquee
  });
  setSetting('home', next);
  const before = [...(prev.hero.images || []), prev.editorial.image].filter(Boolean);
  const after = new Set([...next.hero.images, next.editorial.image]);
  before.filter(p => !after.has(p)).forEach(releaseUpload);
  res.json(next);
}));

// Categories
admin.get('/categories', (req, res) => {
  res.json(db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM product_categories pc WHERE pc.category_id = c.id) AS product_count
    FROM categories c ORDER BY c.sort_order, c.id`).all());
});
function categoryInput(b) {
  return { name: str(b.name, 80), name_en: str(b.name_en, 80), description: str(b.description, 600), image: uploadPath(b.image), visible: bool(b.visible ?? true) ? 1 : 0 };
}
admin.post('/categories', wrap((req, res) => {
  const c = categoryInput(req.body || {});
  if (!c.name) return res.status(400).json({ error: 'اسم المجموعة مطلوب' });
  const sort = db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM categories').get().n;
  const slug = uniqueSlug('categories', c.name_en || c.name);
  const { lastInsertRowid } = db.prepare('INSERT INTO categories (slug, name, name_en, description, image, sort_order, visible) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(slug, c.name, c.name_en, c.description, c.image, sort, c.visible);
  res.status(201).json(db.prepare('SELECT * FROM categories WHERE id = ?').get(lastInsertRowid));
}));
admin.put('/categories/order', wrap((req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  const stmt = db.prepare('UPDATE categories SET sort_order = ? WHERE id = ?');
  db.transaction(() => ids.forEach((id, i) => stmt.run(i + 1, id)))();
  res.json({ ok: true });
}));
admin.put('/categories/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجودة' });
  const c = categoryInput(req.body || {});
  if (!c.name) return res.status(400).json({ error: 'اسم المجموعة مطلوب' });
  db.prepare('UPDATE categories SET name = ?, name_en = ?, description = ?, image = ?, visible = ? WHERE id = ?')
    .run(c.name, c.name_en, c.description, c.image, c.visible, prev.id);
  if (prev.image && prev.image !== c.image) releaseUpload(prev.image);
  res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(prev.id));
}));
admin.delete('/categories/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجودة' });
  db.prepare('DELETE FROM categories WHERE id = ?').run(prev.id);
  if (prev.image) releaseUpload(prev.image);
  res.json({ ok: true });
}));

// Products
admin.get('/products', wrap((req, res) => {
  const rows = db.prepare('SELECT * FROM products ORDER BY sort_order, id DESC').all();
  res.json(rows.map(p => {
    const v = catalog.variantsFor(p.id);
    return { ...catalog.card(p), sort_order: p.sort_order, categories: catalog.categoryIdsFor(p.id),
      stock_total: v.reduce((a, x) => a + x.stock, 0), variants: v.map(x => ({ size_label: x.size_label, stock: x.stock, price: x.price })) };
  }));
}));
admin.get('/products/:id', wrap((req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'غير موجود' });
  res.json(catalog.fullProduct(p, { admin: true }));
}));

function productInput(b) {
  const out = {
    name: str(b.name, 140), description: str(b.description, 4000), details: str(b.details, 4000),
    status: ['active', 'hidden', 'soon'].includes(b.status) ? b.status : 'active',
    featured: bool(b.featured) ? 1 : 0,
    images: (Array.isArray(b.images) ? b.images : []).map(uploadPath).filter(Boolean).slice(0, 20),
    categories: (Array.isArray(b.categories) ? b.categories : []).map(Number).filter(n => n > 0),
    variants: (Array.isArray(b.variants) ? b.variants : []).slice(0, 30).map((v, i) => ({
      id: int(v.id, 0) || null, size_label: str(v.size_label, 40), price: Math.max(0, int(v.price)), stock: Math.max(0, int(v.stock)), sort_order: i
    })).filter(v => v.size_label)
  };
  const errors = [];
  if (!out.name) errors.push('اسم المنتج مطلوب');
  if (!out.variants.length) errors.push('أضيفي مقاساً واحداً على الأقل بسعره وكميته');
  const labels = out.variants.map(v => v.size_label);
  if (new Set(labels).size !== labels.length) errors.push('لا يمكن تكرار نفس المقاس');
  return { out, errors };
}

const saveProduct = db.transaction((id, p) => {
  const prevImages = id ? catalog.imagesFor(id) : [];
  if (id) {
    db.prepare('UPDATE products SET name = ?, description = ?, details = ?, status = ?, featured = ? WHERE id = ?')
      .run(p.name, p.description, p.details, p.status, p.featured, id);
  } else {
    const sort = db.prepare('SELECT COALESCE(MIN(sort_order), 0) - 1 AS n FROM products').get().n;
    id = db.prepare('INSERT INTO products (slug, name, description, details, status, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uniqueSlug('products', p.name), p.name, p.description, p.details, p.status, p.featured, sort).lastInsertRowid;
  }
  db.prepare('DELETE FROM product_images WHERE product_id = ?').run(id);
  const addImg = db.prepare('INSERT INTO product_images (product_id, path, sort_order) VALUES (?, ?, ?)');
  p.images.forEach((img, i) => addImg.run(id, img, i));

  db.prepare('DELETE FROM product_categories WHERE product_id = ?').run(id);
  const addCat = db.prepare('INSERT OR IGNORE INTO product_categories (product_id, category_id) SELECT ?, id FROM categories WHERE id = ?');
  p.categories.forEach(c => addCat.run(id, c));

  // Keep variant ids stable so customers' carts stay valid after an edit.
  const existing = new Set(catalog.variantsFor(id).map(v => v.id));
  const keep = new Set();
  for (const v of p.variants) {
    if (v.id && existing.has(v.id)) {
      db.prepare('UPDATE variants SET size_label = ?, price = ?, stock = ?, sort_order = ? WHERE id = ?').run(v.size_label, v.price, v.stock, v.sort_order, v.id);
      keep.add(v.id);
    } else {
      db.prepare('INSERT INTO variants (product_id, size_label, price, stock, sort_order) VALUES (?, ?, ?, ?, ?)').run(id, v.size_label, v.price, v.stock, v.sort_order);
    }
  }
  for (const vid of existing) if (!keep.has(vid)) db.prepare('DELETE FROM variants WHERE id = ?').run(vid);
  return { id, removedImages: prevImages.filter(x => !p.images.includes(x)) };
});

admin.post('/products', wrap((req, res) => {
  const { out, errors } = productInput(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join(' · ') });
  const { id } = saveProduct(null, out);
  res.status(201).json(catalog.fullProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id), { admin: true }));
}));
admin.put('/products/order', wrap((req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  const stmt = db.prepare('UPDATE products SET sort_order = ? WHERE id = ?');
  db.transaction(() => ids.forEach((id, i) => stmt.run(i + 1, id)))();
  res.json({ ok: true });
}));
admin.put('/products/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجود' });
  const { out, errors } = productInput(req.body || {});
  if (errors.length) return res.status(400).json({ error: errors.join(' · ') });
  const { removedImages } = saveProduct(prev.id, out);
  removedImages.forEach(releaseUpload);
  res.json(catalog.fullProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(prev.id), { admin: true }));
}));
admin.patch('/products/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجود' });
  if ('featured' in req.body) db.prepare('UPDATE products SET featured = ? WHERE id = ?').run(bool(req.body.featured) ? 1 : 0, prev.id);
  if (['active', 'hidden', 'soon'].includes(req.body.status)) db.prepare('UPDATE products SET status = ? WHERE id = ?').run(req.body.status, prev.id);
  res.json({ ok: true });
}));
admin.delete('/products/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجود' });
  const imgs = catalog.imagesFor(prev.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(prev.id);
  imgs.forEach(releaseUpload);
  res.json({ ok: true });
}));

// Reviews
admin.get('/reviews', (req, res) => res.json(db.prepare('SELECT * FROM reviews ORDER BY sort_order, id DESC').all()));
function reviewInput(b) { return { image: uploadPath(b.image), name: str(b.name, 80), caption: str(b.caption, 400), show_on_home: bool(b.show_on_home ?? true) ? 1 : 0 }; }
admin.post('/reviews', wrap((req, res) => {
  const r = reviewInput(req.body || {});
  if (!r.image) return res.status(400).json({ error: 'ارفعي صورة الرأي' });
  const sort = db.prepare('SELECT COALESCE(MIN(sort_order), 0) - 1 AS n FROM reviews').get().n;
  const { lastInsertRowid } = db.prepare('INSERT INTO reviews (image, name, caption, show_on_home, sort_order) VALUES (?, ?, ?, ?, ?)').run(r.image, r.name, r.caption, r.show_on_home, sort);
  res.status(201).json(db.prepare('SELECT * FROM reviews WHERE id = ?').get(lastInsertRowid));
}));
admin.put('/reviews/order', wrap((req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
  const stmt = db.prepare('UPDATE reviews SET sort_order = ? WHERE id = ?');
  db.transaction(() => ids.forEach((id, i) => stmt.run(i + 1, id)))();
  res.json({ ok: true });
}));
admin.put('/reviews/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجود' });
  const r = reviewInput({ ...prev, ...req.body });
  if (!r.image) return res.status(400).json({ error: 'ارفعي صورة الرأي' });
  db.prepare('UPDATE reviews SET image = ?, name = ?, caption = ?, show_on_home = ? WHERE id = ?').run(r.image, r.name, r.caption, r.show_on_home, prev.id);
  if (prev.image !== r.image) releaseUpload(prev.image);
  res.json(db.prepare('SELECT * FROM reviews WHERE id = ?').get(prev.id));
}));
admin.delete('/reviews/:id', wrap((req, res) => {
  const prev = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'غير موجود' });
  db.prepare('DELETE FROM reviews WHERE id = ?').run(prev.id);
  releaseUpload(prev.image);
  res.json({ ok: true });
}));

// Orders
admin.get('/orders', wrap((req, res) => {
  const where = [];
  const args = [];
  const q = str(req.query.q, 80);
  if (q) {
    where.push('(o.customer_name LIKE ? OR o.phone LIKE ? OR o.number LIKE ?)');
    args.push(`%${q}%`, `%${q.replace(/\s/g, '')}%`, `%${q}%`);
  }
  if (['pending', 'prepared'].includes(req.query.status)) { where.push('o.status = ?'); args.push(req.query.status); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.from || '')) { where.push('date(o.created_at) >= ?'); args.push(req.query.from); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.to || '')) { where.push('date(o.created_at) <= ?'); args.push(req.query.to); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1));
  const per = 30;
  const total = db.prepare(`SELECT COUNT(*) n FROM orders o ${w}`).get(...args).n;
  const rows = db.prepare(`SELECT o.*, (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS pieces
    FROM orders o ${w} ORDER BY o.id DESC LIMIT ? OFFSET ?`).all(...args, per, (page - 1) * per);
  res.json({ total, page, pages: Math.max(1, Math.ceil(total / per)), orders: rows.map(orders.orderWithItems) });
}));
admin.get('/orders/:id', wrap((req, res) => {
  const o = orders.orderWithItems(db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id));
  if (!o) return res.status(404).json({ error: 'غير موجود' });
  res.json(o);
}));
admin.patch('/orders/:id', wrap((req, res) => {
  if (!['pending', 'prepared'].includes(req.body.status)) return res.status(400).json({ error: 'حالة غير صحيحة' });
  const r = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'غير موجود' });
  res.json({ ok: true, status: req.body.status });
}));

app.use('/api/admin', admin);

// ---------- Pages ----------
const sendPage = file => (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, file)); };
app.get(['/admin', '/admin/{*rest}'], (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); }, sendPage('admin.html'));
app.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /admin\nDisallow: /api\n'));
app.get(['/', '/shop', '/collections/:slug', '/product/:slug', '/cart', '/checkout', '/order/:token', '/about'], sendPage('index.html'));
app.use('/api', (req, res) => res.status(404).json({ error: 'غير موجود' }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC, 'index.html')));

// Errors
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : (err instanceof Error && /صورة|ملف|الشعار/.test(err.message) ? 400 : 500));
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'حدث خطأ غير متوقع' : (err.code === 'LIMIT_FILE_SIZE' ? 'حجم الصورة أكبر من ٢٠ ميجا' : err.message) });
});

const PORT = int(process.env.PORT, 3000);
if (require.main === module) {
  app.listen(PORT, () => console.log(`[naqsh] running on http://localhost:${PORT}`));
}
module.exports = app;

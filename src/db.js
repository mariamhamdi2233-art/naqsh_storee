'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'naqsh.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','hidden','soon')),
  featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS product_categories (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, category_id)
);
CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size_label TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  image TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  show_on_home INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  public_token TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL,
  shipping INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','prepared')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  variant_id INTEGER,
  product_name TEXT NOT NULL,
  size_label TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  line_total INTEGER NOT NULL,
  image TEXT
);
CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_pc_category ON product_categories(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
`);

const DEFAULT_SETTINGS = {
  brand: {
    name_ar: 'نقش',
    name_en: 'NAQSH',
    tagline: 'حجابٌ يُروى كقصيدة',
    logo: null,
    logo_zoom: 1,
    currency: 'ج.م',
    shipping_fee: 60,
    free_shipping_over: 0,
    whatsapp: '',
    instagram: '',
    tiktok: '',
    email: '',
    footer_note: 'دار نقش للحجاب الفاخر — تُصنع كل قطعة بعناية لتبقى.',
    payment_note: 'الدفع نقداً عند الاستلام'
  },
  home: {
    hero: {
      eyebrow: 'العدد الأول · مجموعة الشتاء',
      title: 'نقشٌ على الروح',
      subtitle: 'أقمشة مختارة بعناية، وقصّات تحترم الحضور الهادئ. حجابٌ يُرتدى كذكرى جميلة.',
      cta_text: 'اكتشفي المجموعة',
      cta_link: '/shop',
      images: []
    },
    editorial: {
      title: 'عن الدار',
      text: 'في نقش، نؤمن أن الأناقة لا تصرخ. نختار الشيفون والقطن والصوف من أنقى المصادر، ونخيطها بأيدٍ تعرف قيمة التفاصيل — لتبقى القطعة معكِ سنواتٍ، لا موسماً.',
      image: null,
      signature: 'دار نقش'
    },
    featured: { title: 'مختارات الدار', subtitle: 'قطعٌ اخترناها لكِ هذا الموسم' },
    categories: { title: 'المجموعات', subtitle: 'لكل قماشٍ حكاية' },
    reviews: { title: 'رسائل من عميلاتنا', subtitle: 'كلماتهن أجمل ما نرتديه' },
    sections: [
      { key: 'hero', visible: true },
      { key: 'marquee', visible: true },
      { key: 'categories', visible: true },
      { key: 'featured', visible: true },
      { key: 'editorial', visible: true },
      { key: 'collections', visible: true },
      { key: 'reviews', visible: true }
    ],
    marquee: ['شيفون', 'قطن', 'دفء الشتاء', 'تفاصيل صغيرة', 'صُنع بعناية']
  }
};

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  const def = DEFAULT_SETTINGS[key];
  if (!row) return structuredClone(def);
  try {
    const val = JSON.parse(row.value);
    return def && typeof def === 'object' ? deepMerge(structuredClone(def), val) : val;
  } catch { return structuredClone(def); }
}
function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}
function deepMerge(base, over) {
  if (Array.isArray(over) || typeof over !== 'object' || over === null) return over;
  for (const k of Object.keys(over)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && over[k] && typeof over[k] === 'object' && !Array.isArray(over[k])) {
      base[k] = deepMerge(base[k], over[k]);
    } else base[k] = over[k];
  }
  return base;
}

module.exports = { db, DATA_DIR, UPLOAD_DIR, getSetting, setSetting, DEFAULT_SETTINGS };

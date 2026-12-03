'use strict';
const { db } = require('./db');
const { thumb } = require('./util');

function variantsFor(productId) {
  return db.prepare('SELECT id, size_label, price, stock, sort_order FROM variants WHERE product_id = ? ORDER BY sort_order, id').all(productId);
}
function imagesFor(productId) {
  return db.prepare('SELECT path FROM product_images WHERE product_id = ? ORDER BY sort_order, id').all(productId).map(r => r.path);
}
function categoryIdsFor(productId) {
  return db.prepare('SELECT category_id FROM product_categories WHERE product_id = ?').all(productId).map(r => r.category_id);
}

// Compact card used in lists.
function card(p) {
  const variants = variantsFor(p.id);
  const images = imagesFor(p.id);
  const prices = variants.map(v => v.price);
  const totalStock = variants.reduce((a, v) => a + v.stock, 0);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    status: p.status,
    featured: !!p.featured,
    image: images[0] || null,
    image_sm: thumb(images[0] || null),
    image_alt: images[1] || null,
    image_alt_sm: thumb(images[1] || null),
    price_min: prices.length ? Math.min(...prices) : 0,
    price_max: prices.length ? Math.max(...prices) : 0,
    in_stock: p.status === 'active' && totalStock > 0,
    sizes: variants.map(v => v.size_label)
  };
}

function fullProduct(p, { admin = false } = {}) {
  const variants = variantsFor(p.id);
  const cats = db.prepare(`SELECT c.id, c.slug, c.name FROM categories c
    JOIN product_categories pc ON pc.category_id = c.id WHERE pc.product_id = ? ORDER BY c.sort_order, c.id`).all(p.id);
  const out = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    details: p.details,
    status: p.status,
    featured: !!p.featured,
    sort_order: p.sort_order,
    images: imagesFor(p.id),
    categories: admin ? cats.map(c => c.id) : cats,
    variants: variants.map(v => ({ id: v.id, size_label: v.size_label, price: v.price, stock: v.stock }))
  };
  if (admin) out.created_at = p.created_at;
  return out;
}

function publicProducts({ category, q, featured, limit } = {}) {
  const where = ["p.status IN ('active','soon')"];
  const args = [];
  let join = '';
  if (category) {
    join = 'JOIN product_categories pc ON pc.product_id = p.id JOIN categories c ON c.id = pc.category_id';
    where.push('c.slug = ? AND c.visible = 1');
    args.push(category);
  }
  if (q) { where.push('(p.name LIKE ? OR p.description LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
  if (featured) where.push('p.featured = 1');
  const sql = `SELECT p.* FROM products p ${join} WHERE ${where.join(' AND ')} ORDER BY p.sort_order, p.id DESC ${limit ? 'LIMIT ' + Number(limit) : ''}`;
  return db.prepare(sql).all(...args).map(card);
}

function publicCategories() {
  return db.prepare(`SELECT c.id, c.slug, c.name, c.name_en, c.description, c.image,
      (SELECT COUNT(*) FROM product_categories pc JOIN products p ON p.id = pc.product_id
        WHERE pc.category_id = c.id AND p.status IN ('active','soon')) AS product_count
    FROM categories c WHERE c.visible = 1 ORDER BY c.sort_order, c.id`).all()
    .map(c => ({ ...c, image_sm: thumb(c.image) }));
}

module.exports = { card, fullProduct, publicProducts, publicCategories, variantsFor, imagesFor, categoryIdsFor };

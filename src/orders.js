'use strict';
const crypto = require('crypto');
const { db, getSetting } = require('./db');
const { str, int } = require('./util');

class OrderError extends Error {
  constructor(message, code, details) { super(message); this.code = code; this.details = details; }
}

const PHONE_RE = /^\+?[0-9٠-٩\s-]{8,20}$/;

function normalizeDigits(s) {
  return String(s).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new OrderError('السلة فارغة', 'EMPTY');
  if (items.length > 50) throw new OrderError('عدد كبير جداً من المنتجات', 'TOO_MANY');
  const merged = new Map();
  for (const it of items) {
    const vid = int(it && it.variant_id, 0);
    const qty = int(it && it.qty, 0);
    if (vid <= 0 || qty <= 0 || qty > 99) throw new OrderError('بيانات السلة غير صحيحة', 'BAD_ITEM');
    merged.set(vid, (merged.get(vid) || 0) + qty);
  }
  return [...merged.entries()].map(([variant_id, qty]) => ({ variant_id, qty }));
}

const variantInfo = db.prepare(`SELECT v.id, v.product_id, v.size_label, v.price, v.stock, p.name, p.slug, p.status,
    (SELECT path FROM product_images WHERE product_id = p.id ORDER BY sort_order, id LIMIT 1) AS image
  FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`);

// Read-only check used by the cart page: current price & stock for every line.
function validateCart(items) {
  let lines;
  try { lines = normalizeItems(items); } catch { return { lines: [] }; }
  return {
    lines: lines.map(({ variant_id, qty }) => {
      const v = variantInfo.get(variant_id);
      if (!v) return { variant_id, qty, missing: true };
      const available = v.status === 'active' ? v.stock : 0;
      return {
        variant_id, qty,
        product_id: v.product_id, slug: v.slug, name: v.name, size_label: v.size_label,
        price: v.price, stock: available, image: v.image,
        ok: available >= qty
      };
    })
  };
}

// Atomic decrement: the UPDATE only succeeds while enough stock remains, so two
// simultaneous checkouts can never sell the same piece twice. SQLite serialises
// write transactions, and any failure rolls the whole order back.
const decrement = db.prepare('UPDATE variants SET stock = stock - ? WHERE id = ? AND stock >= ?');
const insertOrder = db.prepare(`INSERT INTO orders (number, public_token, customer_name, phone, city, address, notes, subtotal, shipping, total)
  VALUES (@number, @public_token, @customer_name, @phone, @city, @address, @notes, @subtotal, @shipping, @total)`);
const insertItem = db.prepare(`INSERT INTO order_items (order_id, product_id, variant_id, product_name, size_label, unit_price, qty, line_total, image)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);

const placeOrderTx = db.transaction((customer, lines) => {
  const problems = [];
  const resolved = [];
  for (const { variant_id, qty } of lines) {
    const v = variantInfo.get(variant_id);
    if (!v || v.status !== 'active') { problems.push({ variant_id, available: 0, reason: 'unavailable' }); continue; }
    const res = decrement.run(qty, variant_id, qty);
    if (res.changes !== 1) { problems.push({ variant_id, available: v.stock, name: v.name, size_label: v.size_label }); continue; }
    resolved.push({ ...v, qty });
  }
  if (problems.length) throw new OrderError('بعض المقاسات لم تعد متوفرة بالكمية المطلوبة', 'STOCK', problems);

  const brand = getSetting('brand');
  const subtotal = resolved.reduce((a, v) => a + v.price * v.qty, 0);
  const fee = Math.max(0, int(brand.shipping_fee, 0));
  const freeOver = Math.max(0, int(brand.free_shipping_over, 0));
  const shipping = freeOver > 0 && subtotal >= freeOver ? 0 : fee;
  const nextId = (db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS n FROM orders').get().n);
  const order = {
    number: 'NQ-' + String(1000 + nextId),
    public_token: crypto.randomBytes(16).toString('hex'),
    ...customer,
    subtotal, shipping, total: subtotal + shipping
  };
  const { lastInsertRowid } = insertOrder.run(order);
  for (const v of resolved) {
    insertItem.run(lastInsertRowid, v.product_id, v.id, v.name, v.size_label, v.price, v.qty, v.price * v.qty, v.image);
  }
  return { id: lastInsertRowid, number: order.number, token: order.public_token, total: order.total };
});

function placeOrder(body) {
  const c = body && body.customer || {};
  const customer = {
    customer_name: str(c.name, 120),
    phone: normalizeDigits(str(c.phone, 30)),
    city: str(c.city, 80),
    address: str(c.address, 500),
    notes: str(c.notes, 500)
  };
  const errors = {};
  if (customer.customer_name.length < 2) errors.name = 'الاسم مطلوب';
  if (!PHONE_RE.test(customer.phone)) errors.phone = 'رقم الهاتف غير صحيح';
  if (customer.city.length < 2) errors.city = 'المدينة مطلوبة';
  if (customer.address.length < 6) errors.address = 'العنوان التفصيلي مطلوب';
  if (Object.keys(errors).length) throw new OrderError('برجاء استكمال البيانات', 'FIELDS', errors);
  const lines = normalizeItems(body.items);
  return placeOrderTx.immediate(customer, lines);
}

function orderWithItems(order) {
  if (!order) return null;
  const items = db.prepare('SELECT product_id, variant_id, product_name, size_label, unit_price, qty, line_total, image FROM order_items WHERE order_id = ? ORDER BY id').all(order.id);
  return { ...order, items };
}

module.exports = { placeOrder, validateCart, orderWithItems, OrderError };

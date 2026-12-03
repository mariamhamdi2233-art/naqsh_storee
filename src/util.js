'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { db, UPLOAD_DIR, getSetting } = require('./db');

function slugify(input) {
  const s = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // tashkeel & tatweel
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return s || crypto.randomBytes(3).toString('hex');
}

function uniqueSlug(table, base, excludeId) {
  let slug = slugify(base);
  let n = 1;
  const stmt = db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id IS NOT ?`);
  let candidate = slug;
  while (stmt.get(candidate, excludeId ?? null)) { n += 1; candidate = `${slug}-${n}`; }
  return candidate;
}

function str(v, max = 2000) {
  if (v === undefined || v === null) return '';
  return String(v).trim().slice(0, max);
}
function int(v, def = 0) {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : def;
}
function bool(v) { return v === true || v === 1 || v === '1' || v === 'true'; }

// Only accept paths that point at our own uploads folder.
function uploadPath(v) {
  if (typeof v !== 'string') return null;
  return /^\/uploads\/[a-f0-9]{24}(?:-sm)?\.(?:webp|png|jpg|jpeg|svg|gif)$/.test(v) ? v : null;
}

function isReferenced(p) {
  const checks = [
    ['SELECT 1 FROM product_images WHERE path = ? LIMIT 1', p],
    ['SELECT 1 FROM categories WHERE image = ? LIMIT 1', p],
    ['SELECT 1 FROM reviews WHERE image = ? LIMIT 1', p],
    ['SELECT 1 FROM order_items WHERE image = ? LIMIT 1', p]
  ];
  for (const [sql, arg] of checks) if (db.prepare(sql).get(arg)) return true;
  const settings = db.prepare('SELECT value FROM settings').all().map(r => r.value).join(' ');
  return settings.includes(p);
}

// Remove an uploaded file (and its thumbnail) once nothing points at it any more.
function releaseUpload(p) {
  const clean = uploadPath(p);
  if (!clean || isReferenced(clean)) return;
  const base = path.basename(clean);
  const files = [base];
  if (base.endsWith('.webp') && !base.includes('-sm')) files.push(base.replace('.webp', '-sm.webp'));
  for (const f of files) {
    const full = path.join(UPLOAD_DIR, f);
    if (full.startsWith(UPLOAD_DIR)) fs.rm(full, { force: true }, () => {});
  }
}

function thumb(p) {
  if (!p) return p;
  return /^\/uploads\/[a-f0-9]{24}\.webp$/.test(p) ? p.replace('.webp', '-sm.webp') : p;
}

function currency() { return getSetting('brand').currency || 'ج.م'; }

module.exports = { slugify, uniqueSlug, str, int, bool, uploadPath, releaseUpload, thumb, currency };

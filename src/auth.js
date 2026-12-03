'use strict';
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { db } = require('./db');

const COOKIE = 'naqsh_admin';
const TTL_MS = 14 * 24 * 3600 * 1000;
const hash = t => crypto.createHash('sha256').update(t).digest('hex');

function createAdmin(email, password) {
  if (!email || !password || password.length < 8) throw new Error('Email and a password of at least 8 characters are required');
  const ph = bcrypt.hashSync(password, 12);
  db.prepare(`INSERT INTO admins (email, password_hash) VALUES (?, ?)
    ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash`).run(email.trim(), ph);
}

function bootstrapAdmin() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (count === 0 && ADMIN_EMAIL && ADMIN_PASSWORD) {
    createAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log(`[naqsh] Admin account created for ${ADMIN_EMAIL}`);
  } else if (count === 0) {
    console.warn('[naqsh] No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD, or run: npm run create-admin -- you@email.com "password"');
  }
}

// Constant-time-ish failure path: always run bcrypt so response time doesn't reveal which emails exist.
const DUMMY = bcrypt.hashSync('naqsh-dummy-password', 12);
function login(email, password) {
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(String(email || '').trim());
  const ok = bcrypt.compareSync(String(password || ''), admin ? admin.password_hash : DUMMY);
  if (!admin || !ok) return null;
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)').run(hash(token), admin.id, Date.now() + TTL_MS);
  return { token, admin: { id: admin.id, email: admin.email } };
}

function logout(token) { if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash(token)); }

function sessionAdmin(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT a.id, a.email, s.expires_at FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ?`).get(hash(token));
  if (!row || row.expires_at < Date.now()) return null;
  return { id: row.id, email: row.email };
}

function changePassword(adminId, current, next) {
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
  if (!admin || !bcrypt.compareSync(String(current || ''), admin.password_hash)) return 'كلمة المرور الحالية غير صحيحة';
  if (!next || String(next).length < 8) return 'كلمة المرور الجديدة يجب ألا تقل عن ٨ أحرف';
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(String(next), 12), adminId);
  return null;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TTL_MS,
    path: '/'
  };
}

// Mutating admin requests must carry this header; browsers can't add it cross-site
// without a CORS preflight we never approve, which blocks CSRF on top of SameSite.
function requireAdmin(req, res, next) {
  const admin = sessionAdmin(req.cookies[COOKIE]);
  if (!admin) return res.status(401).json({ error: 'غير مصرح' });
  if (req.method !== 'GET' && req.get('X-Naqsh-Admin') !== '1') return res.status(403).json({ error: 'طلب مرفوض' });
  req.admin = admin;
  next();
}

module.exports = { COOKIE, createAdmin, bootstrapAdmin, login, logout, sessionAdmin, changePassword, cookieOptions, requireAdmin };

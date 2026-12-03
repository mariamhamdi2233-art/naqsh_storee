#!/usr/bin/env node
// Create the admin account, or reset its password:  npm run create-admin -- you@email.com "new password"
'use strict';
const [email, password] = process.argv.slice(2);
if (!email || !password) { console.error('Usage: npm run create-admin -- you@email.com "password (8+ chars)"'); process.exit(1); }
const { createAdmin } = require('../src/auth');
const { db } = require('../src/db');
try {
  createAdmin(email, password);
  db.prepare('DELETE FROM sessions').run();
  console.log(`Admin ready: ${email}`);
} catch (e) { console.error(e.message); process.exit(1); }

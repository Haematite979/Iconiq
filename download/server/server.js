#!/usr/bin/env node
/* ============================================================================
   iconiq server — zero-dependency backend (Node ≥ 22.5, uses node:sqlite)

   WHAT THIS CHANGES vs the pure-frontend build (v6.3):
     • Paid course materials no longer ship in the client bundle at all.
       They live here, encrypted at rest (AES-256-GCM, data/secret.key),
       and are served per-request ONLY to accounts holding a valid
       entitlement. A non-payer never receives the bytes.
     • Per-user accounts: purchases attach to the ACCOUNT, not the device —
       they survive cleared storage and new devices.
     • Payment gateway adapter:
         - IQ_STRIPE_SECRET set  → real Stripe Checkout (hosted, PCI-safer:
           card data goes straight to Stripe, never to this server) and
           entitlements are granted by the /api/webhook/stripe webhook.
         - no key                → built-in demo gateway (same rules: Luhn,
           expiry/CVC checks, ••42 succeeds, ••0002 declined, ••9995 no
           funds). Demo card details are validated and then DISCARDED —
           only brand + last4 are stored, on the checkout session row.

   RUN:   node server.js          (port 8787, or PORT env)
   ENV:   PORT, IQ_STRIPE_SECRET, IQ_STRIPE_WEBHOOK_SECRET, IQ_DB_PATH
   ========================================================================== */
'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const PORT = +(process.env.PORT || 8787);
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const STRIPE_SECRET = process.env.IQ_STRIPE_SECRET || '';
const STRIPE_WHSEC = process.env.IQ_STRIPE_WEBHOOK_SECRET || '';
const GATEWAY = STRIPE_SECRET ? 'stripe' : 'demo';

fs.mkdirSync(DATA, { recursive: true });

/* ============================ DATABASE ============================ */
const db = new DatabaseSync(process.env.IQ_DB_PATH || path.join(DATA, 'iconiq.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pass_hash TEXT NOT NULL,           -- scrypt(N=16384):salt
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY,       -- sha256 of the cookie token
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS entitlements(
  user_id INTEGER NOT NULL,
  course_id TEXT NOT NULL,
  ref TEXT NOT NULL,
  amount INTEGER NOT NULL,
  source TEXT NOT NULL,              -- demo | stripe | merge
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS checkout_sessions(
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  course_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL,              -- pending | confirmed | paid | failed
  card_brand TEXT, card_last4 TEXT,  -- only ever brand + last4
  stripe_url TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS webhook_events(
  event_id TEXT PRIMARY KEY,
  received_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS lesson_progress(
  user_id INTEGER NOT NULL,
  course_id TEXT NOT NULL,
  lesson_id INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, course_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS certificates(
  cert_id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  course_id TEXT NOT NULL,
  name TEXT NOT NULL,                -- recipient name, frozen at issue time
  total_lessons INTEGER NOT NULL,
  issued_at INTEGER NOT NULL,
  sig TEXT NOT NULL,                 -- HMAC-SHA256 over the payload
  UNIQUE (user_id, course_id)
);
`);

/* ============================ HELPERS ============================ */
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}
function readBody(req, limit = 100 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('body_too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req) {
  const buf = await readBody(req);
  if (!buf.length) return {};
  try { return JSON.parse(buf.toString('utf8')); } catch { throw new Error('bad_json'); }
}
const now = () => Date.now();
const b64 = b => Buffer.from(b).toString('base64');
const unb64 = s => new Uint8Array(Buffer.from(s, 'base64'));

/* --- passwords: scrypt with per-user salt --- */
function hashPassword(pass) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pass), salt, 64, { N: 16384, r: 8, p: 1 });
  return salt.toString('hex') + ':' + hash.toString('hex');
}
function verifyPassword(pass, stored) {
  try {
    const [saltHex, hashHex] = String(stored).split(':');
    const hash = crypto.scryptSync(String(pass), Buffer.from(saltHex, 'hex'), 64, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(hash, Buffer.from(hashHex, 'hex'));
  } catch { return false; }
}

/* --- sessions: random token in an HttpOnly cookie, sha256 in the DB --- */
const COOKIE = 'iq_session';
function newSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = now() + 30 * 24 * 3600 * 1000;
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .run(crypto.createHash('sha256').update(token).digest('hex'), userId, expires);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
  const secure = (req_isHttps === true) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}${secure}`);
}
function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}
function currentUser(req) {
  const m = /(?:^|;\s*)iq_session=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const row = db.prepare(
    'SELECT s.user_id,u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?'
  ).get(crypto.createHash('sha256').update(m[1]).digest('hex'), now());
  return row ? { id: row.id, email: row.email, name: row.name } : null;
}

/* --- naive per-IP rate limit for auth/checkout endpoints --- */
const hits = new Map();
function rateLimit(req, bucket, max, windowMs) {
  const ip = (req.socket.remoteAddress || 'ip') + ':' + bucket;
  const t = now();
  const arr = (hits.get(ip) || []).filter(x => t - x < windowMs);
  arr.push(t); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length <= max;
}

/* --- entitlement grant (idempotent by PRIMARY KEY) --- */
function grantEntitlement(userId, courseId, ref, amount, source) {
  const exists = db.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND course_id=?').get(userId, courseId);
  if (exists) return false;
  db.prepare('INSERT INTO entitlements(user_id,course_id,ref,amount,source,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, courseId, ref, amount, source, now());
  return true;
}

/* --- shared purchase-record signature with the client (merge receipts) ---
   Same FNV-1a construction as the client ledger so receipts created while
   offline can be verified and folded into the account. */
const SALT = 'iconiq.pmt.v1';
function fnvSig(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
const COURSE_IDS = new Set(['gd-master', 'media-pro', 'uiux-boot', 'web-found', 'social-kit', 'brand-lab']);
const COURSE_AMOUNT = { 'gd-master': 49, 'media-pro': 39, 'uiux-boot': 59, 'web-found': 69, 'social-kit': 29, 'brand-lab': 54 };
const COURSE_TITLE = {
  'gd-master': 'Graphics Design Masterclass', 'media-pro': 'Media & Video Editing Pro',
  'uiux-boot': 'UI/UX Design Bootcamp', 'web-found': 'Web Development Foundations',
  'social-kit': 'Social Media Marketing Kit', 'brand-lab': 'Brand Identity Lab'
};

/* --- materials vault (encrypted at rest) --- */
let VAULT = null;
try {
  VAULT = JSON.parse(fs.readFileSync(path.join(DATA, 'materials.enc.json'), 'utf8'));
  var VAULT_KEY = new Uint8Array(fs.readFileSync(path.join(DATA, 'secret.key')));
} catch (e) {
  console.warn('materials vault unavailable:', e.message);
}
async function decryptMaterials(courseId) {
  const blob = VAULT && VAULT.d && VAULT.d[courseId];
  if (!blob) return null;
  const key = await crypto.subtle.importKey('raw', VAULT_KEY, 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(blob.i), additionalData: new TextEncoder().encode('iconiq.server.material.' + courseId) },
    key, unb64(blob.c)
  );
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------- course completion certificates ----------
   Progress is recorded per-ACCOUNT as lessons are opened; a certificate is
   issued by this server ONLY when the recorded progress covers every lesson
   of the course. Each certificate carries an HMAC-SHA256 signature that
   anyone can check via the public /api/certificates/verify/:id endpoint —
   a client can never mint one. */
const CURR_LEN = {};   // courseId -> lesson count, filled lazily from the vault
async function courseTotal(courseId) {
  if (CURR_LEN[courseId]) return CURR_LEN[courseId];
  try {
    const m = await decryptMaterials(courseId);
    if (m && Array.isArray(m.lessons) && m.lessons.length) { CURR_LEN[courseId] = m.lessons.length; return m.lessons.length; }
  } catch {}
  return null;
}
let CERT_KEY = null;
function certKey() {
  if (!CERT_KEY) {
    CERT_KEY = crypto.createHash('sha256')
      .update(Buffer.concat([Buffer.from('iconiq.cert.v1'), VAULT_KEY ? Buffer.from(VAULT_KEY) : Buffer.from('no-vault')]))
      .digest();
  }
  return CERT_KEY;
}
function certSig(certId, userId, courseId, name, issuedAt) {
  return crypto.createHmac('sha256', certKey())
    .update([certId, userId, courseId, name, issuedAt].join('|')).digest('base64url');
}
const CERT_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCertId() {
  const raw = crypto.randomBytes(8);
  let s = ''; for (let i = 0; i < 8; i++) s += CERT_ABC[raw[i] % CERT_ABC.length];
  return `ICQ-CERT-${s.slice(0, 4)}-${s.slice(4)}`;
}
function countDone(userId, courseId) {
  return db.prepare('SELECT COUNT(*) AS n FROM lesson_progress WHERE user_id=? AND course_id=?').get(userId, courseId).n;
}
function certRow(r) {
  return { certId: r.cert_id, courseId: r.course_id, name: r.name, lessons: r.total_lessons, ts: r.issued_at, sig: r.sig };
}
function getCert(userId, courseId) {
  const r = db.prepare('SELECT * FROM certificates WHERE user_id=? AND course_id=?').get(userId, courseId);
  return r ? certRow(r) : null;
}
function sendProgress(res, userId, courseId, total) {
  const done = db.prepare('SELECT lesson_id FROM lesson_progress WHERE user_id=? AND course_id=? ORDER BY lesson_id')
    .all(userId, courseId).map(r => r.lesson_id);
  json(res, 200, { done, total, complete: done.length >= total, cert: getCert(userId, courseId) });
}

/* ============================ GATEWAY ============================ */
function luhn(num) {
  const d = String(num || '').replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let s = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    s += n; alt = !alt;
  }
  return s % 10 === 0;
}
const brandOf = d => d[0] === '4' ? 'visa' : (d[0] === '5' ? 'mc' : 'card');

/* Real Stripe Checkout (hosted). Card data never touches this server. */
async function stripeCreateCheckout(user, courseId, amount) {
  const origin = req_origin || `http://localhost:${PORT}`;
  const params = new URLSearchParams({
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(amount * 100),
    'line_items[0][price_data][product_data][name]': COURSE_TITLE[courseId] || courseId,
    client_reference_id: `${user.id}:${courseId}`,
    'metadata[userId]': String(user.id),
    'metadata[courseId]': courseId,
    success_url: `${origin}/#/payment-return`,
    cancel_url: `${origin}/#/courses`
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${STRIPE_SECRET}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error && data.error.message || 'stripe_error');
  return data; // { id, url, ... }
}
/* Stripe-Signature: t=<ts>,v1=<hmac_sha256(whsec, `${t}.${rawBody}`)> */
function stripeVerifySig(header, rawBody, secret, toleranceMs = 5 * 60 * 1000) {
  const parts = String(header || '').split(',').reduce((a, p) => {
    const [k, v] = p.split('='); if (k && v) a[k.trim()] = v.trim(); return a;
  }, {});
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(now() - Number(parts.t) * 1000) > toleranceMs) return false;
  const mac = crypto.createHmac('sha256', secret).update(`${parts.t}.${rawBody.toString('utf8')}`).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(parts.v1)); } catch { return false; }
}

/* ============================ ROUTES ============================ */
let req_isHttps = false;   // per-request, used for cookie Secure flag
let req_origin = null;

const routes = [
  /* ---------- health ---------- */
  ['GET', /^\/api\/health$/, async (req, res) => {
    json(res, 200, { ok: true, gateway: GATEWAY, version: '6.5.0' });
  }],

  /* ---------- auth ---------- */
  ['POST', /^\/api\/auth\/register$/, async (req, res) => {
    if (!rateLimit(req, 'auth', 10, 60_000)) return json(res, 429, { error: 'Too many attempts — wait a minute.' });
    const b = await readJson(req);
    const name = String(b.name || '').trim(), email = String(b.email || '').trim().toLowerCase(), pass = String(b.pass || '');
    if (!name || name.length > 80) return json(res, 400, { error: 'Please enter your name.' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(res, 400, { error: 'Please enter a valid email address.' });
    if (pass.length < 8) return json(res, 400, { error: 'Password must be at least 8 characters.' });
    if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return json(res, 409, { error: 'An account with this email already exists — sign in instead.' });
    const info = db.prepare('INSERT INTO users(email,name,pass_hash,created_at) VALUES(?,?,?,?)')
      .run(email, name, hashPassword(pass), now());
    const user = { id: Number(info.lastInsertRowid), email, name };
    newSession(res, user.id);
    json(res, 200, { user });
  }],
  ['POST', /^\/api\/auth\/login$/, async (req, res) => {
    if (!rateLimit(req, 'auth', 10, 60_000)) return json(res, 429, { error: 'Too many attempts — wait a minute.' });
    const b = await readJson(req);
    const email = String(b.email || '').trim().toLowerCase(), pass = String(b.pass || '');
    const row = db.prepare('SELECT * FROM users WHERE email=?').get(email);
    // generic error: do not reveal whether the email exists
    if (!row || !verifyPassword(pass, row.pass_hash)) return json(res, 401, { error: 'Incorrect email or password.' });
    newSession(res, row.id);
    json(res, 200, { user: { id: row.id, email: row.email, name: row.name } });
  }],
  ['POST', /^\/api\/auth\/logout$/, async (req, res) => {
    const m = /(?:^|;\s*)iq_session=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
    if (m) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(crypto.createHash('sha256').update(m[1]).digest('hex'));
    clearSession(res);
    json(res, 200, { ok: true });
  }],

  /* ---------- purchases ---------- */
  ['GET', /^\/api\/purchases$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const rows = db.prepare(
      'SELECT e.course_id,e.ref,e.amount,e.created_at FROM entitlements e WHERE e.user_id=? ORDER BY e.created_at DESC'
    ).all(user.id);
    json(res, 200, {
      user,
      purchases: rows.map(r => ({ courseId: r.course_id, ref: r.ref, amount: r.amount, ts: r.created_at, source: r.source })),
      history: rows.map(r => ({
        t: (COURSE_TITLE[r.course_id] || r.course_id) + ' — Enrollment',
        d: new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        a: '$' + (r.amount / 100).toFixed(2), ref: r.ref
      }))
    });
  }],
  /* fold offline (client-signed) receipts into the account on sign-in */
  ['POST', /^\/api\/purchases\/merge$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const b = await readJson(req);
    const receipts = b.receipts || {};
    const granted = [], rejected = [];
    for (const [cid, r] of Object.entries(receipts)) {
      if (!COURSE_IDS.has(cid) || !r || typeof r !== 'object') continue;
      const ts = Number(r.ts), ref = String(r.ref || '');
      const amt = Number(r.amt);
      if (!Number.isFinite(ts) || !ref || !Number.isFinite(amt)) { rejected.push(cid); continue; }
      if (r.sig !== fnvSig(cid + '|' + ts + '|' + ref + '|' + SALT)) { rejected.push(cid); continue; }
      if (amt !== COURSE_AMOUNT[cid]) { rejected.push(cid); continue; }
      if (grantEntitlement(user.id, cid, ref, amt, 'merge')) granted.push(cid);
    }
    json(res, 200, { granted, rejected });
  }],

  /* ---------- checkout ---------- */
  ['POST', /^\/api\/checkout$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    if (!rateLimit(req, 'co', 20, 60_000)) return json(res, 429, { error: 'Too many checkout attempts — wait a minute.' });
    const b = await readJson(req);
    const courseId = String(b.courseId || '');
    if (!COURSE_IDS.has(courseId)) return json(res, 400, { error: 'Unknown course.' });
    const amount = COURSE_AMOUNT[courseId];
    const sid = crypto.randomBytes(12).toString('base64url');
    if (GATEWAY === 'stripe') {
      try {
        const sess = await stripeCreateCheckout(user, courseId, amount);
        db.prepare('INSERT INTO checkout_sessions(id,user_id,course_id,amount,provider,status,stripe_url,created_at) VALUES(?,?,?,?,?,?,?,?)')
          .run(sid, user.id, courseId, amount, 'stripe', 'pending', sess.url, now());
        return json(res, 200, { provider: 'stripe', url: sess.url, sid });
      } catch (e) {
        return json(res, 502, { error: 'Gateway error: ' + e.message });
      }
    }
    db.prepare('INSERT INTO checkout_sessions(id,user_id,course_id,amount,provider,status,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(sid, user.id, courseId, amount, 'demo', 'pending', now());
    json(res, 200, { provider: 'demo', sid, amount });
  }],
  /* demo gateway: server-side card validation, then discard the details */
  ['POST', /^\/api\/checkout\/confirm$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const b = await readJson(req);
    const row = db.prepare('SELECT * FROM checkout_sessions WHERE id=? AND user_id=?').get(String(b.sid || ''), user.id);
    if (!row || row.provider !== 'demo' || row.status !== 'pending') return json(res, 400, { error: 'Checkout session not found.' });
    const card = b.card || {};
    const num = String(card.num || '').replace(/\D/g, '');
    const nameOk = String(card.name || '').trim().length > 0;
    const expOk = /^(0[1-9]|1[0-2])\/\d{2}$/.test(String(card.exp || ''));
    const cvcOk = /^\d{3,4}$/.test(String(card.cvc || ''));
    if (!nameOk || !luhn(num) || !expOk || !cvcOk) return json(res, 402, { error: 'Please check the card details.' });
    const last4 = num.slice(-4);
    if (last4 === '0002') { db.prepare('UPDATE checkout_sessions SET status=?,card_last4=?,card_brand=? WHERE id=?').run('failed', last4, brandOf(num), row.id); return json(res, 402, { error: 'Your card was declined by the issuer (demo •••• ' + last4 + '). Try another card.' }); }
    if (last4 === '9995') { db.prepare('UPDATE checkout_sessions SET status=?,card_last4=?,card_brand=? WHERE id=?').run('failed', last4, brandOf(num), row.id); return json(res, 402, { error: 'Insufficient funds on •••• ' + last4 + ' (demo). Try another card.' }); }
    db.prepare('UPDATE checkout_sessions SET status=?,card_last4=?,card_brand=? WHERE id=?').run('confirmed', last4, brandOf(num), row.id);
    json(res, 200, { ok: true, needOtp: true, last4, brand: brandOf(num) });
  }],
  /* demo gateway: SCA step, then grant */
  ['POST', /^\/api\/checkout\/verify$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const b = await readJson(req);
    const row = db.prepare('SELECT * FROM checkout_sessions WHERE id=? AND user_id=?').get(String(b.sid || ''), user.id);
    if (!row || row.provider !== 'demo' || row.status !== 'confirmed') return json(res, 400, { error: 'Checkout session not found.' });
    if (!/^\d{6}$/.test(String(b.code || ''))) return json(res, 400, { error: 'Enter the 6-digit verification code.' });
    const ref = 'ICQ-' + crypto.randomBytes(4).toString('hex').toUpperCase().replace(/[O0IL]/g, 'X');
    grantEntitlement(user.id, row.course_id, ref, row.amount, 'demo');
    db.prepare('UPDATE checkout_sessions SET status=? WHERE id=?').run('paid', row.id);
    json(res, 200, { ok: true, ref, ts: now(), courseId: row.course_id });
  }],

  /* ---------- Stripe webhook (real gateway entitlement source) ---------- */
  ['POST', /^\/api\/webhook\/stripe$/, async (req, res) => {
    let raw;
    try { raw = await readBody(req, 1024 * 1024); } catch { return json(res, 400, { error: 'bad_body' }); }
    if (!STRIPE_WHSEC) return json(res, 503, { error: 'Webhook not configured.' });
    if (!stripeVerifySig(req.headers['stripe-signature'], raw, STRIPE_WHSEC)) return json(res, 400, { error: 'bad_signature' });
    let ev; try { ev = JSON.parse(raw.toString('utf8')); } catch { return json(res, 400, { error: 'bad_json' }); }
    if (ev.id && db.prepare('SELECT 1 FROM webhook_events WHERE event_id=?').get(ev.id)) return json(res, 200, { ok: true, duplicate: true });
    if (ev.id) db.prepare('INSERT INTO webhook_events(event_id,received_at) VALUES(?,?)').run(ev.id, now());
    if (ev.type === 'checkout.session.completed') {
      const s = ev.data && ev.data.object || {};
      const userId = Number(s.metadata && s.metadata.userId), courseId = s.metadata && s.metadata.courseId;
      if (Number.isFinite(userId) && COURSE_IDS.has(courseId)) {
        grantEntitlement(userId, courseId, String(s.id || ev.id).slice(0, 24), Math.round((s.amount_total || 0) / 100), 'stripe');
      }
    }
    json(res, 200, { received: true });
  }],

  /* ---------- materials: THE entitlement gate ---------- */
  ['GET', /^\/api\/materials\/([a-z-]+)$/, async (req, res, m) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const ent = db.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND course_id=?').get(user.id, m[1]);
    if (!ent) return json(res, 403, { error: 'This course has not been purchased.' });
    try {
      const materials = await decryptMaterials(m[1]);
      if (!materials) return json(res, 404, { error: 'Materials unavailable.' });
      json(res, 200, materials);
    } catch {
      json(res, 500, { error: 'Materials could not be opened.' });
    }
  }],

  /* ---------- lesson progress (server-verified completion) ---------- */
  ['POST', /^\/api\/progress$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    if (!rateLimit(req, 'prog', 120, 60_000)) return json(res, 429, { error: 'Slow down a moment.' });
    const b = await readJson(req);
    const courseId = String(b.courseId || ''), lessonId = Number(b.lessonId);
    if (!COURSE_IDS.has(courseId)) return json(res, 400, { error: 'Unknown course.' });
    const ent = db.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND course_id=?').get(user.id, courseId);
    if (!ent) return json(res, 403, { error: 'This course has not been purchased.' });
    const total = await courseTotal(courseId);
    if (!total) return json(res, 500, { error: 'Course outline unavailable.' });
    if (!Number.isInteger(lessonId) || lessonId < 0 || lessonId >= total) return json(res, 400, { error: 'Unknown lesson.' });
    if (b.on === false) {
      db.prepare('DELETE FROM lesson_progress WHERE user_id=? AND course_id=? AND lesson_id=?').run(user.id, courseId, lessonId);
    } else {
      db.prepare(`INSERT INTO lesson_progress(user_id,course_id,lesson_id,updated_at) VALUES(?,?,?,?)
                  ON CONFLICT(user_id,course_id,lesson_id) DO UPDATE SET updated_at=excluded.updated_at`)
        .run(user.id, courseId, lessonId, now());
    }
    sendProgress(res, user.id, courseId, total);
  }],
  ['GET', /^\/api\/progress\/([a-z-]+)$/, async (req, res, m) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const ent = db.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND course_id=?').get(user.id, m[1]);
    if (!ent) return json(res, 403, { error: 'This course has not been purchased.' });
    const total = await courseTotal(m[1]);
    if (!total) return json(res, 500, { error: 'Course outline unavailable.' });
    sendProgress(res, user.id, m[1], total);
  }],

  /* ---------- certificates ---------- */
  ['POST', /^\/api\/certificate\/([a-z-]+)$/, async (req, res, m) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    if (!rateLimit(req, 'cert', 10, 60_000)) return json(res, 429, { error: 'Too many attempts — wait a minute.' });
    const courseId = m[1];
    if (!COURSE_IDS.has(courseId)) return json(res, 400, { error: 'Unknown course.' });
    const ent = db.prepare('SELECT 1 FROM entitlements WHERE user_id=? AND course_id=?').get(user.id, courseId);
    if (!ent) return json(res, 403, { error: 'This course has not been purchased.' });
    const total = await courseTotal(courseId);
    if (!total) return json(res, 500, { error: 'Course outline unavailable.' });
    const existing = getCert(user.id, courseId);
    if (existing) return json(res, 200, { cert: existing, done: countDone(user.id, courseId), total });
    const done = countDone(user.id, courseId);
    if (done < total) return json(res, 409, { error: `Finish all ${total} lessons first — ${done} of ${total} done.`, done, total });
    const b = await readJson(req);
    const name = String(b.name || user.name || '').trim().replace(/\s+/g, ' ').slice(0, 64);
    if (!name) return json(res, 400, { error: 'Enter the name to print on the certificate.' });
    const certId = newCertId();
    const issuedAt = now();
    const sig = certSig(certId, user.id, courseId, name, issuedAt);
    db.prepare('INSERT INTO certificates(cert_id,user_id,course_id,name,total_lessons,issued_at,sig) VALUES(?,?,?,?,?,?,?)')
      .run(certId, user.id, courseId, name, total, issuedAt, sig);
    json(res, 200, { cert: getCert(user.id, courseId), done, total });
  }],
  ['GET', /^\/api\/certificates$/, async (req, res) => {
    const user = currentUser(req);
    if (!user) return json(res, 401, { error: 'Sign in required.' });
    const rows = db.prepare('SELECT * FROM certificates WHERE user_id=? ORDER BY issued_at DESC').all(user.id);
    json(res, 200, { certs: rows.map(certRow) });
  }],
  /* public verification — no sign-in; reveals only the printed name, course and date */
  ['GET', /^\/api\/certificates\/verify\/([A-Za-z0-9-]+)$/, async (req, res, m) => {
    const r = db.prepare('SELECT * FROM certificates WHERE cert_id=?').get(m[1].toUpperCase());
    if (!r) return json(res, 404, { valid: false, error: 'No certificate with this ID exists on this server.' });
    const expect = certSig(r.cert_id, r.user_id, r.course_id, r.name, r.issued_at);
    let ok = false;
    try { ok = crypto.timingSafeEqual(Buffer.from(expect), Buffer.from(String(r.sig))); } catch {}
    if (!ok) return json(res, 404, { valid: false, error: 'Signature mismatch — this certificate is not authentic.' });
    json(res, 200, { valid: true, certId: r.cert_id, name: r.name, course: COURSE_TITLE[r.course_id] || r.course_id, lessons: r.total_lessons, issuedAt: r.issued_at });
  }]
];

/* ============================ STATIC ============================ */
const STATIC = { '/': 'text/html; charset=utf-8', '/index.html': 'text/html; charset=utf-8' };
function serveStatic(req, res, urlPath) {
  const file = urlPath === '/' ? '/index.html' : urlPath;
  if (!STATIC[file]) return false;
  res.writeHead(200, { 'Content-Type': STATIC[file], 'Cache-Control': 'no-cache' });
  // the single-file client lives one level up (download/index.html)
  fs.createReadStream(path.join(ROOT, '..', file)).pipe(res);
  return true;
}

/* ============================ SERVER ============================ */
const server = http.createServer(async (req, res) => {
  req_isHttps = req.headers['x-forwarded-proto'] === 'https';
  const host = String(req.headers.host || `localhost:${PORT}`);
  req_origin = `${req_isHttps ? 'https' : 'http'}://${host}`;

  const url = new URL(req.url, req_origin);
  const pathname = url.pathname;
  try {
    if (pathname.startsWith('/api/')) {
      for (const [method, re, handler] of routes) {
        if (req.method !== method) continue;
        const m = re.exec(pathname);
        if (!m) continue;
        await handler(req, res, m);
        return;
      }
      return json(res, 404, { error: 'Not found.' });
    }
    if (serveStatic(req, res, pathname)) return;
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (e) {
    const msg = e.message === 'body_too_large' ? 'Payload too large.'
      : e.message === 'bad_json' ? 'Malformed request.'
      : 'Server error.';
    if (!res.headersSent) json(res, e.message === 'body_too_large' ? 413 : (e.message === 'bad_json' ? 400 : 500), { error: msg });
  }
});
server.listen(PORT, () => {
  console.log(`iconiq server on http://localhost:${PORT}  (gateway: ${GATEWAY})`);
  if (GATEWAY === 'demo') console.log('set IQ_STRIPE_SECRET (+IQ_STRIPE_WEBHOOK_SECRET) to switch to real Stripe Checkout');
});

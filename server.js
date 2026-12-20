'use strict';
const express  = require('express');
const session  = require('express-session');
const { Pool } = require('pg');
const bcrypt   = require('bcryptjs');
const agents   = require('./agents');
const agentsR  = require('./agents-r');
const { agentRPublicHTML, agentRLoginHTML } = require('./agentr-pages');
const { agentRWelcomeHTML, agentRGuideHTML } = require('./agentr-help');
const { TERMS_VERSION, agentRTermsHTML } = require('./agentr-terms');
const { renderAdmin } = require('./admin-page');
// nodemailer removed — using Resend HTTP API instead (SMTP blocked on Render)
const path     = require('path');
const fs       = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── DATABASE ───────────────────────────────────────────────────────────────

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cohorts (
      id         SERIAL PRIMARY KEY,
      name       VARCHAR(255) NOT NULL UNIQUE,
      api_key    TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      username      VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      cohort_id     INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
      expires_at    TIMESTAMPTZ NOT NULL,
      last_login    TIMESTAMPTZ,
      created_at    TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS submissions (
      id             SERIAL PRIMARY KEY,
      user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
      username       TEXT NOT NULL,
      cohort_name    TEXT DEFAULT '',
      group_name     TEXT DEFAULT '',
      industry       TEXT DEFAULT '',
      challenge_name TEXT DEFAULT '',
      challenge_desc TEXT DEFAULT '',
      lever          TEXT DEFAULT '',
      stakeholders   JSONB DEFAULT '[]',
      benefit_lines  JSONB DEFAULT '[]',
      npv5           NUMERIC DEFAULT 0,
      npv10          NUMERIC DEFAULT 0,
      rate           NUMERIC DEFAULT 0,
      currency       TEXT DEFAULT 'EUR',
      report_html    TEXT DEFAULT '',
      submitted_at   TIMESTAMPTZ DEFAULT NOW()
    )`);
  // Add columns introduced after initial deploy (safe to run repeatedly)
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS members        TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS lever_detail   TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS market_segment TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS pitch          TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS capex          NUMERIC DEFAULT 0`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS consultant_html TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS version        TEXT DEFAULT 'basic'`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS extended_data  JSONB DEFAULT NULL`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS product TEXT DEFAULT 'sustcomp'`);
  // Admin-set passwords are also kept readable so the admin can look them up (admin page only).
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_plain TEXT`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS licensee TEXT DEFAULT ''`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo BOOLEAN DEFAULT FALSE`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS terms_acceptances (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      username      TEXT,
      licensee      TEXT,
      terms_version TEXT,
      ip            TEXT,
      user_agent    TEXT,
      accepted_at   TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS email_status   TEXT DEFAULT 'pending'`);
  await pool.query(`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS email_error    TEXT DEFAULT ''`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drafts (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state      JSONB,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drafts_ext (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state      JSONB,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drafts_voice (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state      JSONB,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drafts_agentic (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state      JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drafts_agentr (
      user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state      JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agent_usage (
      id            SERIAL PRIMARY KEY,
      user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      username      TEXT,
      version       TEXT,
      agent         TEXT,
      kind          TEXT,
      input_tokens  INTEGER DEFAULT 0,
      output_tokens INTEGER DEFAULT 0,
      cache_read    INTEGER DEFAULT 0,
      cache_write   INTEGER DEFAULT 0,
      web_searches  INTEGER DEFAULT 0,
      cost_usd      NUMERIC(10,4) DEFAULT 0,
      ok            BOOLEAN DEFAULT TRUE,
      created_at    TIMESTAMPTZ DEFAULT NOW()
    )`);
  console.log('Database ready');
}

// ── EXPRESS SETUP ──────────────────────────────────────────────────────────

app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '10mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 12 * 60 * 60 * 1000   // 12 hours
  }
}));

// ── MIDDLEWARE ─────────────────────────────────────────────────────────────

const isAgentZero = u => u && u.product === 'agentzero';
const isAgentR = u => u && u.product === 'agentr';
const PRODUCT_HOME = { sustcomp: '/', agentzero: '/agentzero', agentr: '/agentr/welcome' };
const homeOf = u => PRODUCT_HOME[(u && u.product) || 'sustcomp'] || '/';

// SustComp pages: AgentZero accounts are sent to their own product.
function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  if (new Date() > new Date(req.session.user.expiresAt))
    return req.session.destroy(() => res.redirect('/login?msg=expired'));
  if (isAgentZero(req.session.user)) return res.redirect('/agentzero');
  if (isAgentR(req.session.user)) return res.redirect('/agentr/welcome');
  next();
}

// Any signed-in account (shared endpoints such as /api/submit).
function requireAnyUser(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  if (new Date() > new Date(req.session.user.expiresAt)) return res.status(401).json({ error: 'Your access has expired.' });
  next();
}

function requireAgentZero(req, res, next) {
  const u = req.session.user;
  if (!u || !isAgentZero(u)) return res.redirect('/agentzero/login');
  if (new Date() > new Date(u.expiresAt))
    return req.session.destroy(() => res.redirect('/agentzero/login?msg=expired'));
  next();
}

function requireAgentZeroApi(req, res, next) {
  const u = req.session.user;
  if (!u || !isAgentZero(u)) return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  if (new Date() > new Date(u.expiresAt)) return res.status(401).json({ error: 'Your access has expired.' });
  next();
}

function requireAgentRAccount(req, res, next) {
  const u = req.session.user;
  if (!u || !isAgentR(u)) return res.redirect('/agentr/login');
  if (new Date() > new Date(u.expiresAt))
    return req.session.destroy(() => res.redirect('/agentr/login?msg=expired'));
  next();
}

// Demo accounts must accept the current evaluation terms before anything else.
function requireAgentR(req, res, next) {
  requireAgentRAccount(req, res, () => {
    if (req.session.user.isDemo && !req.session.user.termsOk) return res.redirect('/agentr/terms');
    next();
  });
}

function requireAgentRApi(req, res, next) {
  const u = req.session.user;
  if (!u || !isAgentR(u)) return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  if (new Date() > new Date(u.expiresAt)) return res.status(401).json({ error: 'Your access has expired.' });
  if (u.isDemo && !u.termsOk) return res.status(403).json({ error: 'Please accept the evaluation terms first.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.redirect('/admin/login');
  next();
}

// ── USER LOGIN / LOGOUT ────────────────────────────────────────────────────

app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect(homeOf(req.session.user));
  const msg = req.query.msg === 'expired'
    ? 'Your access has expired. Please contact the administrator.'
    : '';
  res.send(loginHTML(msg));
});

async function signIn(req, res, product, page) {
  const { username, password } = req.body;
  try {
    const r = await pool.query(
      `SELECT u.*, c.name AS cohort_name, c.api_key
       FROM users u
       LEFT JOIN cohorts c ON u.cohort_id = c.id
       WHERE u.username = $1`, [username]);
    const user = r.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.send(page('Invalid username or password.'));
    if (new Date() > new Date(user.expires_at))
      return res.send(page('Your access has expired. Please contact the administrator.'));
    const userProduct = user.product || 'sustcomp';
    if (userProduct !== product)
      return res.send(page(userProduct === 'agentzero'
        ? 'This is an AgentZero account. Please sign in at /agentzero/login.'
        : userProduct === 'agentr'
        ? 'This is an AgentR account. Please sign in at /agentr/login.'
        : 'This is a Sustainability Strategy Compass account. Please sign in at /login.'));

    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    req.session.user = {
      id:         user.id,
      username:   user.username,
      cohortId:   user.cohort_id,
      cohortName: user.cohort_name || '',
      expiresAt:  user.expires_at,
      apiKey:     user.api_key || '',
      product:    userProduct,
      licensee:   user.licensee || '',
      isDemo:     !!user.is_demo,
      termsOk:    !user.is_demo || (await pool.query('SELECT 1 FROM terms_acceptances WHERE user_id=$1 AND terms_version=$2 LIMIT 1', [user.id, TERMS_VERSION])).rowCount > 0
    };
    res.redirect(PRODUCT_HOME[product] || '/');
  } catch (e) {
    console.error(e);
    res.send(page('An error occurred. Please try again.'));
  }
}

app.post('/login', (req, res) => signIn(req, res, 'sustcomp', loginHTML));

app.get('/agentzero/login', (req, res) => {
  if (isAgentZero(req.session.user)) return res.redirect('/agentzero');
  res.send(agentZeroLoginHTML(req.query.msg === 'expired' ? 'Your access has expired. Please contact the administrator.' : ''));
});
app.post('/agentzero/login', (req, res) => signIn(req, res, 'agentzero', agentZeroLoginHTML));
app.get('/agentzero/logout', (req, res) => req.session.destroy(() => res.redirect('/agentzero/login')));

// AgentR: public landing and route pages, its own sign-in, then the app.
app.get('/agentr', (req, res) => res.send(agentRPublicHTML('landing', isAgentR(req.session.user))));
app.get('/agentr/route', (req, res) => res.send(agentRPublicHTML('route', isAgentR(req.session.user))));
app.get('/agentr/login', (req, res) => {
  if (isAgentR(req.session.user)) return res.redirect('/agentr/welcome');
  res.send(agentRLoginHTML(req.query.msg === 'expired' ? 'Your access has expired. Please contact the administrator.' : ''));
});
app.post('/agentr/login', (req, res) => signIn(req, res, 'agentr', agentRLoginHTML));
// Evaluation terms for demo accounts: shown once per version; each acceptance is logged.
app.get('/agentr/terms', requireAgentRAccount, (req, res) => {
  if (!req.session.user.isDemo || req.session.user.termsOk) return res.redirect('/agentr/welcome');
  res.send(agentRTermsHTML(req.session.user));
});
app.post('/agentr/terms', requireAgentRAccount, async (req, res) => {
  const u = req.session.user;
  if (req.body.agree !== '1') return res.send(agentRTermsHTML(u, 'Please tick the box to accept the terms, or decline and sign out.'));
  try {
    await pool.query(
      `INSERT INTO terms_acceptances (user_id, username, licensee, terms_version, ip, user_agent) VALUES ($1,$2,$3,$4,$5,$6)`,
      [u.id, u.username, u.licensee || u.cohortName || '', TERMS_VERSION, String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim(), String(req.headers['user-agent'] || '').slice(0, 400)]);
    u.termsOk = true;
    res.redirect('/agentr/welcome');
  } catch (e) {
    console.error('terms acceptance failed', e.message);
    res.send(agentRTermsHTML(u, 'Your acceptance could not be recorded. Please try again.'));
  }
});

// Resource centre (signed-in only): introduction with videos, the written guide, and their media.
app.get('/agentr/welcome', requireAgentR, (req, res) => res.send(agentRWelcomeHTML(req.session.user)));
app.get('/agentr/guide', requireAgentR, (req, res) => res.send(agentRGuideHTML()));
app.use('/agentr/media', requireAgentR, express.static(path.join(__dirname, 'media', 'agentr'), { maxAge: '1d' }));
app.get('/agentr/logout', (req, res) => req.session.destroy(() => res.redirect('/agentr')));

app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/login')));

// ── ADMIN LOGIN / LOGOUT ───────────────────────────────────────────────────

app.get('/admin/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.send(adminLoginHTML());
});

app.post('/admin/login', (req, res) => {
  if (req.body.password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.send(adminLoginHTML('Incorrect password.'));
});

app.get('/admin/logout', (req, res) => {
  req.session.isAdmin = false;
  res.redirect('/admin/login');
});

// ── ADMIN PANEL ────────────────────────────────────────────────────────────

// Test email route — visit /admin/test-email to check credentials work
app.get('/admin/test-email', requireAdmin, async (req, res) => {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from:    'SustComp <onboarding@resend.dev>',
        to:      ['atalay.atasu@googlemail.com'],
        subject: '[SustComp] Test email — Resend configured OK',
        html:    '<p>If you received this, Resend is working correctly for SustComp.</p>'
      })
    });
    if (!r.ok) { const e = await r.json(); throw new Error(e.message || `Resend error ${r.status}`); }
    res.send('<p style="font-family:sans-serif;padding:2rem">✅ Test email sent to atalay.atasu@googlemail.com — check your inbox (and spam).<br><br><a href="/admin">← Back to admin</a></p>');
  } catch (e) {
    res.status(500).send(`<p style="font-family:sans-serif;padding:2rem;color:red">❌ Email failed:<br><br><code>${e.message}</code><br><br><a href="/admin">← Back to admin</a></p>`);
  }
});

app.get('/admin', requireAdmin, async (req, res) => {
  try {
    const [cohortsR, usersR, subsR, spendR] = await Promise.all([
      pool.query(`
        SELECT c.*, COUNT(u.id)::int AS user_count
        FROM cohorts c
        LEFT JOIN users u ON u.cohort_id = c.id
        GROUP BY c.id ORDER BY c.created_at DESC`),
      pool.query(`
        SELECT u.*, c.name AS cohort_name,
          (SELECT COALESCE(SUM(a.cost_usd),0) FROM agent_usage a WHERE a.user_id = u.id) AS ai_cost,
          (SELECT COUNT(*) FROM agent_usage a WHERE a.user_id = u.id)::int AS ai_calls,
          (SELECT MAX(t.accepted_at) FROM terms_acceptances t WHERE t.user_id = u.id AND t.terms_version = '${TERMS_VERSION}') AS terms_at
        FROM users u
        LEFT JOIN cohorts c ON u.cohort_id = c.id
        ORDER BY u.created_at DESC`),
      pool.query(`
        SELECT id, username, cohort_name, group_name, challenge_name, submitted_at, version, email_status, email_error
        FROM submissions ORDER BY submitted_at DESC LIMIT 100`),
      pool.query(`SELECT COALESCE(SUM(cost_usd),0) AS usd FROM agent_usage WHERE created_at >= date_trunc('month', NOW())`)
    ]);
    res.send(renderAdmin({
      cohorts: cohortsR.rows, users: usersR.rows, submissions: subsR.rows, msg: req.query.msg,
      monthSpendUsd: Number(spendR.rows[0].usd), PRODUCTS, htmlEsc, fmtDt, DEMO_LIMIT_EUR, USD_PER_EUR, TERMS_VERSION,
    }));
  } catch (e) {
    console.error(e);
    res.status(500).send('Error: ' + e.message);
  }
});

// Cohorts — create
app.post('/admin/cohorts', requireAdmin, async (req, res) => {
  const { name, api_key } = req.body;
  if (!name.trim()) return res.redirect('/admin?msg=Name+is+required');
  try {
    await pool.query('INSERT INTO cohorts (name, api_key) VALUES ($1, $2)',
      [name.trim(), (api_key || '').trim()]);
    res.redirect('/admin?msg=Cohort+created+successfully');
  } catch (e) {
    res.redirect('/admin?msg=' + encodeURIComponent('Error: ' + e.message));
  }
});

// Cohorts — delete
app.post('/admin/cohorts/:id/delete', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM cohorts WHERE id = $1', [req.params.id]);
  res.redirect('/admin?msg=Cohort+deleted');
});

// Users — create
app.post('/admin/users', requireAdmin, async (req, res) => {
  const { username, password, cohort_id, expires_at, product, licensee, is_demo } = req.body;
  if (!username.trim() || !password || !expires_at)
    return res.redirect('/admin?msg=Username,+password+and+expiry+are+required');
  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (username, password_hash, cohort_id, expires_at, product, password_plain, licensee, is_demo)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [username.trim(), hash, cohort_id || null, expires_at, PRODUCTS[product] ? product : 'sustcomp', password, String(licensee || '').trim().slice(0, 120), is_demo === '1']);
    res.redirect('/admin?msg=User+created+successfully');
  } catch (e) {
    res.redirect('/admin?msg=' + encodeURIComponent('Error: ' + e.message));
  }
});

// Users — delete
app.post('/admin/users/:id/delete', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  res.redirect('/admin?msg=User+deleted');
});

// Users — set a new password (stored hashed for sign-in, and readable for the admin)
app.post('/admin/users/:id/password', requireAdmin, async (req, res) => {
  const password = (req.body.password || '').trim();
  if (!password) return res.redirect('/admin?msg=' + encodeURIComponent('Enter a new password first'));
  const hash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE users SET password_hash=$1, password_plain=$2 WHERE id=$3', [hash, password, req.params.id]);
  res.redirect('/admin?msg=' + encodeURIComponent('Password updated'));
});

// Users — change the expiry date (a new date, or extend by N days from the later of now and the current expiry)
app.post('/admin/users/:id/expiry', requireAdmin, async (req, res) => {
  const days = parseInt(req.body.add_days, 10);
  if (days > 0) {
    await pool.query(`UPDATE users SET expires_at = GREATEST(expires_at, NOW()) + make_interval(days => $1::int) WHERE id=$2`, [days, req.params.id]);
    return res.redirect('/admin?msg=' + encodeURIComponent(`Access extended by ${days} days`));
  }
  if (!req.body.expires_at) return res.redirect('/admin?msg=' + encodeURIComponent('Pick a new expiry date first'));
  await pool.query('UPDATE users SET expires_at=$1 WHERE id=$2', [req.body.expires_at, req.params.id]);
  res.redirect('/admin?msg=' + encodeURIComponent('Expiry date updated'));
});

// Users — licensee name (shown in confidentiality marks) and demo flag (demo accounts must accept the evaluation terms)
app.post('/admin/users/:id/licence', requireAdmin, async (req, res) => {
  await pool.query('UPDATE users SET licensee=$1, is_demo=$2 WHERE id=$3', [String(req.body.licensee || '').trim().slice(0, 120), req.body.is_demo === '1', req.params.id]);
  res.redirect('/admin?msg=' + encodeURIComponent('Licence details updated. They apply at the user’s next sign-in.'));
});

// Users — switch which product the account signs in to
app.post('/admin/users/:id/product', requireAdmin, async (req, res) => {
  const product = PRODUCTS[req.body.product] ? req.body.product : 'sustcomp';
  await pool.query('UPDATE users SET product=$1 WHERE id=$2', [product, req.params.id]);
  res.redirect('/admin?msg=' + encodeURIComponent(`Account switched to ${PRODUCTS[product].label}`));
});

// Users — reset progress (clears draft, leaves account + submissions intact)
app.post('/admin/users/:id/reset', requireAdmin, async (req, res) => {
  const tables = { basic: ['drafts'], extended: ['drafts_ext'], voice: ['drafts_voice'], agentic: ['drafts_agentic'], agentr: ['drafts_agentr'], all: ['drafts', 'drafts_ext', 'drafts_voice', 'drafts_agentic', 'drafts_agentr'] };
  const which = tables[req.body.version] ? req.body.version : 'basic';
  for (const t of tables[which]) await pool.query(`DELETE FROM ${t} WHERE user_id=$1`, [req.params.id]);
  res.redirect('/admin?msg=' + encodeURIComponent(`User progress reset (${which === 'all' ? 'all versions' : which})`));
});

// Admin — inspect draft state for a user (by username, case-insensitive)
app.get('/admin/draft/:username', requireAdmin, async (req, res) => {
  const u = await pool.query('SELECT id FROM users WHERE lower(username)=lower($1)', [req.params.username]);
  if (!u.rows[0]) {
    const all = await pool.query('SELECT username FROM users ORDER BY username');
    return res.status(404).json({ error: 'User not found', available_usernames: all.rows.map(r=>r.username) });
  }
  const uid = u.rows[0].id;
  const [basic, ext, voice, agentic, agentr] = await Promise.all([
    pool.query('SELECT state, updated_at FROM drafts WHERE user_id=$1', [uid]),
    pool.query('SELECT state, updated_at FROM drafts_ext WHERE user_id=$1', [uid]),
    pool.query('SELECT state, updated_at FROM drafts_voice WHERE user_id=$1', [uid]),
    pool.query('SELECT state, updated_at FROM drafts_agentic WHERE user_id=$1', [uid]),
    pool.query('SELECT state, updated_at FROM drafts_agentr WHERE user_id=$1', [uid]),
  ]);
  res.json({
    username: req.params.username,
    basic:  basic.rows[0]  ? { updated_at: basic.rows[0].updated_at,  step: basic.rows[0].state?.step,  keys: Object.keys(basic.rows[0].state?.st  || {}) } : null,
    ext:    ext.rows[0]    ? { updated_at: ext.rows[0].updated_at,    step: ext.rows[0].state?.step,    keys: Object.keys(ext.rows[0].state?.st    || {}) } : null,
    voice:  voice.rows[0]  ? { updated_at: voice.rows[0].updated_at,  step: voice.rows[0].state?.step,  keys: Object.keys(voice.rows[0].state?.st  || {}) } : null,
    agentic: agentic.rows[0] ? { updated_at: agentic.rows[0].updated_at, act: agentic.rows[0].state?.act, keys: Object.keys(agentic.rows[0].state || {}) } : null,
    agentr: agentr.rows[0] ? { updated_at: agentr.rows[0].updated_at, act: agentr.rows[0].state?.act, keys: Object.keys(agentr.rows[0].state || {}) } : null,
  });
});

// Submissions — view CFO report only
app.get('/admin/submissions/:id/report', requireAdmin, async (req, res) => {
  const r = await pool.query(
    'SELECT report_html, username, challenge_name, group_name, industry, cohort_name FROM submissions WHERE id = $1',
    [req.params.id]);
  if (!r.rows[0]) return res.status(404).send('Not found');
  const row = r.rows[0];
  res.type('html').send(buildReportDoc({
    reportHtml:    row.report_html,
    username:      row.username,
    challengeName: row.challenge_name,
    groupName:     row.group_name,
    industry:      row.industry,
    cohortName:    row.cohort_name
  }));
});

// Submissions — AgentZero presentation deck
app.get('/admin/submissions/:id/presentation', requireAdmin, async (req, res) => {
  const r = await pool.query(`SELECT extended_data->>'presentationHtml' AS html FROM submissions WHERE id = $1`, [req.params.id]);
  if (!r.rows[0] || !r.rows[0].html) return res.status(404).send('No presentation for this submission.');
  res.type('html').send(r.rows[0].html);
});

// Submissions — view complete submission
app.get('/admin/submissions/:id/complete', requireAdmin, async (req, res) => {
  const r = await pool.query('SELECT * FROM submissions WHERE id = $1', [req.params.id]);
  if (!r.rows[0]) return res.status(404).send('Not found');
  const row = r.rows[0];
  res.type('html').send(buildCompleteDoc({
    reportHtml:      row.report_html,
    consultantHtml:  row.consultant_html,
    username:        row.username,
    challengeName:   row.challenge_name,
    challengeDesc:   row.challenge_desc,
    groupName:       row.group_name,
    members:         row.members,
    industry:        row.industry,
    cohortName:      row.cohort_name,
    lever:           row.lever,
    leverDetail:     row.lever_detail,
    marketSegment:   row.market_segment,
    stakeholders:    row.stakeholders,
    benefitLines:    row.benefit_lines,
    npv5:            row.npv5,
    npv10:           row.npv10,
    capex:           row.capex,
    rate:            row.rate,
    currency:        row.currency,
    pitch:           row.pitch
  }));
});

// Submissions — view complete (extended version)
app.get('/admin/submissions/:id/complete-ext', requireAdmin, async (req, res) => {
  const r = await pool.query('SELECT * FROM submissions WHERE id = $1', [req.params.id]);
  if (!r.rows[0]) return res.status(404).send('Not found');
  const row = r.rows[0];
  const d = row.extended_data || {};
  res.type('html').send(buildCompleteDoc({
    reportHtml:     row.report_html,
    consultantHtml: row.consultant_html,
    username:       row.username,
    challengeName:  row.challenge_name,
    challengeDesc:  row.challenge_desc,
    groupName:      row.group_name,
    members:        row.members,
    industry:       row.industry,
    cohortName:     row.cohort_name,
    lever:          d.lever || '',
    leverDetail:    d.vision || '',
    marketSegment:  d.wtpData?.segment || d.mktExData?.segment || '',
    stakeholders:   row.stakeholders,
    benefitLines:   row.benefit_lines,
    npv5:           row.npv5,
    npv10:          row.npv10,
    capex:          row.capex,
    rate:           row.rate,
    currency:       row.currency,
    pitch:          row.pitch
  }));
});

app.post('/admin/submissions/:id/delete', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM submissions WHERE id=$1', [req.params.id]);
    res.redirect('/admin?msg=Submission+deleted');
  } catch (e) {
    res.redirect('/admin?msg=Delete+failed:+' + encodeURIComponent(e.message));
  }
});

// ── MAIN APP ───────────────────────────────────────────────────────────────

function serveApp(file, req, res, opts = {}) {
  const html = fs.readFileSync(path.join(__dirname, file), 'utf8');
  const script = `<script>
    window.__API_KEY__   = ${opts.noKey ? '""' : JSON.stringify(req.session.user.apiKey)};
    window.__USERNAME__  = ${JSON.stringify(req.session.user.username)};
    window.__COHORT__    = ${JSON.stringify(req.session.user.cohortName)};
    window.__EXPIRES__   = ${JSON.stringify(req.session.user.expiresAt)};
    window.__LICENSE__   = ${JSON.stringify({ licensee: req.session.user.licensee || req.session.user.cohortName || '', demo: !!req.session.user.isDemo }).replace(/</g, '\\u003c')};
  </script>`;
  res.send(html.replace('</head>', script + '</head>'));
}

app.get('/',        requireLogin, (req, res) => res.send(landingHTML(req.session.user.username)));
app.get('/basic',   requireLogin, (req, res) => serveApp('app.html',          req, res));
app.get('/extended',requireLogin, (req, res) => serveApp('app-extended.html', req, res));
app.get('/voice',   requireLogin, (req, res) => serveApp('app-voice.html',    req, res));
app.get('/agentzero', requireAgentZero, (req, res) => serveApp('app-agentzero.html', req, res, { noKey: true }));
app.get('/agentic', (req, res) => res.redirect('/agentzero'));
app.get('/agentr/app', requireAgentR, (req, res) => serveApp('app-agentr.html', req, res, { noKey: true }));

// ── SUBMIT API ─────────────────────────────────────────────────────────────

// ── DRAFT (auto-save) ──────────────────────────────────────────────────────

app.get('/api/draft', requireLogin, async (req, res) => {
  try {
    const r = await pool.query('SELECT state FROM drafts WHERE user_id=$1', [req.session.user.id]);
    res.json(r.rows[0] ? { state: r.rows[0].state } : {});
  } catch (e) { res.json({}); }
});

app.put('/api/draft', requireLogin, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO drafts(user_id, state, updated_at) VALUES($1,$2,NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, updated_at=NOW()`,
      [req.session.user.id, JSON.stringify(req.body)]
    );
    res.json({ ok: true });
  } catch (e) { res.json({ ok: false }); }
});

// Extended version — separate draft slot
app.get('/api/draft/ext', requireLogin, async (req, res) => {
  try {
    const r = await pool.query('SELECT state FROM drafts_ext WHERE user_id=$1', [req.session.user.id]);
    res.json(r.rows[0] ? { state: r.rows[0].state } : {});
  } catch (e) { res.json({}); }
});

app.put('/api/draft/ext', requireLogin, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO drafts_ext(user_id, state, updated_at) VALUES($1,$2,NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, updated_at=NOW()`,
      [req.session.user.id, JSON.stringify(req.body)]
    );
    res.json({ ok: true });
  } catch (e) { res.json({ ok: false }); }
});

// Voice version — separate draft slot
app.get('/api/draft/voice', requireLogin, async (req, res) => {
  try {
    const r = await pool.query('SELECT state FROM drafts_voice WHERE user_id=$1', [req.session.user.id]);
    res.json(r.rows[0] ? { state: r.rows[0].state } : {});
  } catch (e) { res.json({}); }
});

app.put('/api/draft/voice', requireLogin, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO drafts_voice(user_id, state, updated_at) VALUES($1,$2,NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, updated_at=NOW()`,
      [req.session.user.id, JSON.stringify(req.body)]
    );
    res.json({ ok: true });
  } catch (e) { res.json({ ok: false }); }
});

// ── AGENTZERO ─────────────────────────────────────────────────────────────
// Agents run server-side with the cohort key; the browser never sees the key or the prompts.

app.get('/api/agentzero/draft', requireAgentZeroApi, async (req, res) => {
  try {
    const r = await pool.query('SELECT state FROM drafts_agentic WHERE user_id=$1', [req.session.user.id]);
    res.json(r.rows[0] ? { state: r.rows[0].state } : {});
  } catch (e) { res.json({}); }
});

app.put('/api/agentzero/draft', requireAgentZeroApi, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO drafts_agentic(user_id, state, updated_at) VALUES($1,$2,NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, updated_at=NOW()`,
      [req.session.user.id, JSON.stringify(req.body)]
    );
    res.json({ ok: true });
  } catch (e) { res.json({ ok: false }); }
});

const CHAT_BUDGET = 30;

// Side-chat questions used since this team's current draft was started (per product).
async function chatsUsed(userId, table = 'drafts_agentic', version = 'agentzero') {
  const r = await pool.query(
    `SELECT COUNT(*)::int AS n FROM agent_usage
     WHERE user_id=$1 AND kind='chat' AND version=$2
       AND created_at >= COALESCE((SELECT created_at FROM ${table} WHERE user_id=$1), NOW())`,
    [userId, version]);
  return r.rows[0].n;
}

async function logUsage(user, agent, kind, usage, ok, version = 'agentzero') {
  const u = usage || {};
  try {
    await pool.query(
      `INSERT INTO agent_usage(user_id, username, version, agent, kind, input_tokens, output_tokens, cache_read, cache_write, web_searches, cost_usd, ok)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [user.id, user.username, version, agent, kind, u.input || 0, u.output || 0, u.cacheRead || 0, u.cacheWrite || 0, u.searches || 0, u.cost || 0, ok]);
  } catch (e) { console.error('usage log failed:', e.message); }
}

app.get('/api/agentzero/budget', requireAgentZeroApi, async (req, res) => {
  try { res.json({ used: await chatsUsed(req.session.user.id), budget: CHAT_BUDGET }); }
  catch (e) { res.json({ used: 0, budget: CHAT_BUDGET }); }
});

app.post('/api/agentzero/run', requireAgentZeroApi, async (req, res) => {
  const u = req.session.user;
  const { task, input, pdf } = req.body || {};
  if (!agents.TASKS[task]) return res.status(400).json({ error: 'Unknown task' });
  if (!u.apiKey) return res.status(400).json({ error: 'No API key is set for your cohort. Please ask your instructor.' });
  try {
    const { data, usage } = await agents.runAgent({ apiKey: u.apiKey, task, input: input || {}, pdfBase64: task === 'profiler' ? pdf : undefined });
    await logUsage(u, task, 'run', usage, true);
    res.json({ data });
  } catch (e) {
    await logUsage(u, task, 'run', e.usage, false);
    console.error('agent run failed', task, e.message);
    res.status(502).json({ error: e.message || 'The agent could not respond.' });
  }
});

app.post('/api/agentzero/chat', requireAgentZeroApi, async (req, res) => {
  const u = req.session.user;
  const { agent, question, history, context, witness } = req.body || {};
  if (!agents.PANEL[agent]) return res.status(400).json({ error: 'Unknown agent' });
  if (!question || !String(question).trim()) return res.status(400).json({ error: 'Empty question' });
  if (!u.apiKey) return res.status(400).json({ error: 'No API key is set for your cohort. Please ask your instructor.' });
  try {
    // Witness answers during the CEO pitch don't count against the team's question budget.
    const used = await chatsUsed(u.id);
    if (!witness && used >= CHAT_BUDGET) {
      return res.status(429).json({ error: `Your team has used all ${CHAT_BUDGET} questions for this session.`, used, budget: CHAT_BUDGET });
    }
    const { text, usage } = await agents.chatAgent({ apiKey: u.apiKey, agentId: agent, question: String(question).slice(0, 4000), history, context });
    await logUsage(u, agent, witness ? 'witness' : 'chat', usage, true);
    res.json({ text, used: witness ? used : used + 1, budget: CHAT_BUDGET });
  } catch (e) {
    await logUsage(u, agent, witness ? 'witness' : 'chat', e.usage, false);
    console.error('agent chat failed', agent, e.message);
    res.status(502).json({ error: e.message || 'The agent could not respond.' });
  }
});

// ── AGENTR ────────────────────────────────────────────────────────────────
// Same engine as AgentZero with the AgentR prompt set; its own drafts, budget and cost log.

app.get('/api/agentr/draft', requireAgentRApi, async (req, res) => {
  try {
    const r = await pool.query('SELECT state FROM drafts_agentr WHERE user_id=$1', [req.session.user.id]);
    res.json(r.rows[0] ? { state: r.rows[0].state } : {});
  } catch (e) { res.json({}); }
});

app.put('/api/agentr/draft', requireAgentRApi, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO drafts_agentr(user_id, state, updated_at) VALUES($1,$2,NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, updated_at=NOW()`,
      [req.session.user.id, JSON.stringify(req.body)]
    );
    res.json({ ok: true });
  } catch (e) { res.json({ ok: false }); }
});

// Demo accounts have an AI spending limit (default EUR 10; set DEMO_LIMIT_EUR and USD_PER_EUR on Render to change).
// Costs are logged in USD at list prices, so the limit is converted at a fixed rate.
const DEMO_LIMIT_EUR = parseFloat(process.env.DEMO_LIMIT_EUR || '10');
const USD_PER_EUR = parseFloat(process.env.USD_PER_EUR || '1.08');
async function demoSpendEur(userId) {
  const r = await pool.query('SELECT COALESCE(SUM(cost_usd),0) AS usd FROM agent_usage WHERE user_id=$1', [userId]);
  return Number(r.rows[0].usd) / USD_PER_EUR;
}
async function demoLimitReached(u, res) {
  if (!u.isDemo) return false;
  const spent = await demoSpendEur(u.id);
  if (spent < DEMO_LIMIT_EUR) return false;
  res.status(402).json({ error: `This demo has used its AI budget of €${DEMO_LIMIT_EUR.toFixed(0)}. Please contact Acpit Consulting to continue.`, demo: { spentEur: spent, limitEur: DEMO_LIMIT_EUR } });
  return true;
}

app.get('/api/agentr/budget', requireAgentRApi, async (req, res) => {
  const u = req.session.user;
  try {
    const out = { used: await chatsUsed(u.id, 'drafts_agentr', 'agentr'), budget: CHAT_BUDGET };
    if (u.isDemo) out.demo = { spentEur: await demoSpendEur(u.id), limitEur: DEMO_LIMIT_EUR };
    res.json(out);
  }
  catch (e) { res.json({ used: 0, budget: CHAT_BUDGET }); }
});

app.post('/api/agentr/run', requireAgentRApi, async (req, res) => {
  const u = req.session.user;
  const { task, input, pdf } = req.body || {};
  if (!agentsR.TASKS[task]) return res.status(400).json({ error: 'Unknown task' });
  if (!u.apiKey) return res.status(400).json({ error: 'No AI key is set for this account. Please contact your AgentR administrator.' });
  if (await demoLimitReached(u, res)) return;
  try {
    const { data, usage } = await agentsR.runAgent({ apiKey: u.apiKey, task, input: input || {}, pdfBase64: task === 'profiler' ? pdf : undefined });
    await logUsage(u, task, 'run', usage, true, 'agentr');
    const sc = agentRGuard.scoreData(data);
    if (sc >= 3) { guardLog(u, task, sc); return res.status(502).json({ error: 'The agent’s reply was withheld because it repeated confidential method text. Please try again.' }); }
    res.json({ data });
  } catch (e) {
    await logUsage(u, task, 'run', e.usage, false, 'agentr');
    console.error('agentr run failed', task, e.message);
    res.status(502).json({ error: e.message || 'The agent could not respond.' });
  }
});

// Replies that reproduce AgentR's proprietary prompt text are blocked before they reach the browser.
const { makeGuard, REFUSAL } = require('./prompt-guard');
const agentRGuard = makeGuard(agentsR.PROMPT_TEXTS);
function guardLog(u, where, score) { console.warn(`prompt-guard: blocked ${where} reply for user ${u.username} (${score} prompt fingerprints)`); }

// NPV+ calculations run here, not in the browser, so the method stays private.
const npvEngine = require('./npv-engine');
app.post('/api/agentr/compute', requireAgentRApi, (req, res) => {
  try {
    const m = req.body && req.body.model;
    if (!m || typeof m !== 'object' || JSON.stringify(m).length > 200000) return res.status(400).json({ error: 'Invalid model' });
    res.json({ result: npvEngine.computeModel(m) });
  } catch (e) { res.status(400).json({ error: 'Could not compute the model' }); }
});

app.post('/api/agentr/chat', requireAgentRApi, async (req, res) => {
  const u = req.session.user;
  const { agent, question, history, context, witness } = req.body || {};
  if (!agentsR.PANEL[agent]) return res.status(400).json({ error: 'Unknown agent' });
  if (!question || !String(question).trim()) return res.status(400).json({ error: 'Empty question' });
  if (!u.apiKey) return res.status(400).json({ error: 'No AI key is set for this account. Please contact your AgentR administrator.' });
  if (await demoLimitReached(u, res)) return;
  try {
    const used = await chatsUsed(u.id, 'drafts_agentr', 'agentr');
    if (!witness && used >= CHAT_BUDGET) {
      return res.status(429).json({ error: `You have used all ${CHAT_BUDGET} questions for this session.`, used, budget: CHAT_BUDGET });
    }
    let { text, usage } = await agentsR.chatAgent({ apiKey: u.apiKey, agentId: agent, question: String(question).slice(0, 4000), history, context });
    await logUsage(u, agent, witness ? 'witness' : 'chat', usage, true, 'agentr');
    const sc = agentRGuard.score(text);
    if (sc >= 3) { guardLog(u, 'chat:' + agent, sc); text = REFUSAL; }
    res.json({ text, used: witness ? used : used + 1, budget: CHAT_BUDGET });
  } catch (e) {
    await logUsage(u, agent, witness ? 'witness' : 'chat', e.usage, false, 'agentr');
    console.error('agentr chat failed', agent, e.message);
    res.status(502).json({ error: e.message || 'The agent could not respond.' });
  }
});

// Submissions — load a finished AgentZero/AgentR case into an account as a demo (replaces that account's draft)
app.post('/admin/submissions/:id/load-demo', requireAdmin, async (req, res) => {
  try {
    const sub = (await pool.query('SELECT extended_data FROM submissions WHERE id=$1', [req.params.id])).rows[0];
    const d = sub && sub.extended_data;
    const cf = d && (d.agentzero || d.agentr);
    if (!cf) return res.redirect('/admin?msg=' + encodeURIComponent('This submission has no saved case to load.'));
    const target = (await pool.query('SELECT id, username, product FROM users WHERE id=$1', [req.body.user_id])).rows[0];
    if (!target || (target.product !== 'agentzero' && target.product !== 'agentr'))
      return res.redirect('/admin?msg=' + encodeURIComponent('Choose an AgentZero or AgentR account.'));
    const table = target.product === 'agentr' ? 'drafts_agentr' : 'drafts_agentic';
    const state = { ...cf, submitted: false, act: Math.min(cf.act ?? 4, cf.maxAct ?? 4) };
    await pool.query(
      `INSERT INTO ${table}(user_id, state, created_at, updated_at) VALUES($1,$2,NOW(),NOW())
       ON CONFLICT(user_id) DO UPDATE SET state=$2, created_at=NOW(), updated_at=NOW()`,
      [target.id, JSON.stringify(state)]);
    res.redirect('/admin?msg=' + encodeURIComponent(`Case loaded into ${target.username} (${PRODUCTS[target.product].label}). Sign in as ${target.username} to present it.`));
  } catch (e) {
    res.redirect('/admin?msg=' + encodeURIComponent('Load failed: ' + e.message));
  }
});

// Submissions — resend email
app.post('/admin/submissions/:id/resend-email', requireAdmin, async (req, res) => {
  const r = await pool.query('SELECT * FROM submissions WHERE id=$1', [req.params.id]);
  if (!r.rows[0]) return res.redirect('/admin?msg=Submission+not+found');
  const sub = r.rows[0];
  await pool.query(`UPDATE submissions SET email_status='pending', email_error='' WHERE id=$1`, [sub.id]);
  try {
    const parseJ = v => { try { return typeof v === 'string' ? JSON.parse(v) : (v || []); } catch { return []; } };
    await sendEmail({
      ...sub,
      groupName:      sub.group_name,
      challengeName:  sub.challenge_name,
      challengeDesc:  sub.challenge_desc,
      consultantHtml: sub.consultant_html,
      reportHtml:     sub.report_html,
      stakeholders:   parseJ(sub.stakeholders),
      benefitLines:   parseJ(sub.benefit_lines),
      cohortName:     sub.cohort_name,
    });
    await pool.query(`UPDATE submissions SET email_status='sent', email_error='' WHERE id=$1`, [sub.id]);
    res.redirect('/admin?msg=Email+resent+successfully');
  } catch (e) {
    await pool.query(`UPDATE submissions SET email_status='failed', email_error=$1 WHERE id=$2`, [e.message, sub.id]);
    res.redirect('/admin?msg=' + encodeURIComponent('Email failed: ' + e.message));
  }
});

// ── SUBMIT ─────────────────────────────────────────────────────────────────

app.post('/api/submit', requireAnyUser, async (req, res) => {
  const u = req.session.user;
  const d = req.body;
  try {
    let subId;
    if (d.version === 'extended' || d.version === 'agentzero' || d.version === 'agentr') {
      // Extended submission — store common fields + full payload in extended_data
      const ins = await pool.query(`
        INSERT INTO submissions
          (user_id, username, cohort_name, group_name, members, industry,
           challenge_name, challenge_desc, npv5, npv10, capex, rate, currency,
           pitch, consultant_html, report_html, version, extended_data)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
        RETURNING id`,
        [u.id, u.username, u.cohortName,
         d.groupName||'', d.members||'', d.industry||'',
         d.challengeName||'', d.challengeDesc||'',
         d.npv5||0, d.npv10||0, d.capex||0, d.rate||0,
         d.currency||'EUR', d.pitch||'',
         d.consultantHtml||'', d.reportHtml||'',
         d.version, JSON.stringify(d)]);
      subId = ins.rows[0].id;
      await pool.query(`DELETE FROM ${d.version === 'agentzero' ? 'drafts_agentic' : d.version === 'agentr' ? 'drafts_agentr' : 'drafts_ext'} WHERE user_id=$1`, [u.id]);
    } else {
      // Basic submission
      const ins = await pool.query(`
        INSERT INTO submissions
          (user_id, username, cohort_name, group_name, members, industry,
           challenge_name, challenge_desc, lever, lever_detail, market_segment,
           stakeholders, benefit_lines, npv5, npv10, capex, rate, currency,
           pitch, consultant_html, report_html, version)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
        RETURNING id`,
        [u.id, u.username, u.cohortName,
         d.groupName||'', d.members||'', d.industry||'',
         d.challengeName||'', d.challengeDesc||'',
         d.lever||'', d.leverDetail||'', d.marketSegment||'',
         JSON.stringify(d.stakeholders||[]),
         JSON.stringify(d.benefitLines||[]),
         d.npv5||0, d.npv10||0, d.capex||0, d.rate||0,
         d.currency||'EUR', d.pitch||'',
         d.consultantHtml||'', d.reportHtml||'', d.version === 'voice' ? 'voice' : 'basic']);
      subId = ins.rows[0].id;
      await pool.query(`DELETE FROM ${d.version === 'voice' ? 'drafts_voice' : 'drafts'} WHERE user_id=$1`, [u.id]);
    }

    let emailError = null;
    try {
      await sendEmail({ ...d, username: u.username, cohortName: u.cohortName });
      console.log(`Email sent for ${u.username}`);
      await pool.query(`UPDATE submissions SET email_status='sent', email_error='' WHERE id=$1`, [subId]);
    } catch (emailErr) {
      emailError = emailErr.message;
      console.error('Email failed for', u.username, ':', emailErr.message);
      await pool.query(`UPDATE submissions SET email_status='failed', email_error=$1 WHERE id=$2`, [emailErr.message, subId]);
    }

    res.json({ success: true, emailSent: !emailError, emailError });

  } catch (e) {
    console.error('Submit error:', e);
    res.status(500).json({ error: e.message });
  }
});

// ── EMAIL ──────────────────────────────────────────────────────────────────

if (!process.env.RESEND_API_KEY) {
  console.warn('WARNING: RESEND_API_KEY not set — submission emails will fail');
} else {
  console.log('Email configured via Resend');
}

const LEVER_LABELS = {
  cost:  'Cost Reduction',
  wtp:   'WTP Creation',
  mkt:   'Market Creation',
  combo: 'Combination'
};

const STH_LABELS = {
  soc: 'Nature & Society',
  eco: 'Business Ecosystem',
  reg: 'Regulators',
  inv: 'Financial Institutions & Investors'
};

function fmtMoney(n, cur) {
  const sym = { USD:'$', GBP:'£', CHF:'CHF ', SGD:'S$', JPY:'¥', CNY:'¥', BRL:'R$', INR:'₹' }[cur] || '€';
  return sym + Number(n || 0).toLocaleString('en', { maximumFractionDigits: 0 });
}

// Wraps raw CFO report inner HTML in a full styled standalone document
function buildReportDoc(d) {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const esc = s => (s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>CFO Report — ${esc(d.challengeName)}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',system-ui,sans-serif;font-size:10.5pt;line-height:1.75;color:#1A1A1A;background:#F0F4F8}
.page{max-width:820px;margin:2rem auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,42,92,0.12)}
.cover{background:#002A5C;color:white;padding:2.5rem 3rem 2.2rem}
.cover-eyebrow{font-size:8pt;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.4);margin-bottom:0.5rem}
.cover-title{font-family:'Playfair Display',Georgia,serif;font-size:20pt;font-weight:700;line-height:1.2;color:#fff;margin-bottom:0.2rem}
.cover-subtitle{font-family:'Playfair Display',Georgia,serif;font-size:11pt;color:rgba(255,255,255,0.5);font-weight:600;margin-bottom:1rem}
.cover-rule{height:3px;background:#C9A84C;width:56px;margin:1rem 0 1.1rem;border-radius:2px}
.cover-meta{font-size:8.5pt;color:rgba(255,255,255,0.55);line-height:2}
.cover-meta strong{color:rgba(255,255,255,0.85);font-weight:600}
.body-wrap{padding:2.5rem 3rem}
h3{font-family:'Playfair Display',Georgia,serif;font-size:11.5pt;color:#002A5C;margin:2rem 0 0.6rem;padding-bottom:0.35rem;border-bottom:2px solid #4AABE8;font-weight:700}
h3:first-child{margin-top:0}
p{margin-bottom:0.8rem}
ul,ol{padding-left:1.5rem;margin-bottom:0.8rem}
li{margin-bottom:0.3rem}
strong{color:#002A5C;font-weight:600}
.highlight-box{background:#EEF6FB;border-left:4px solid #4AABE8;padding:1rem 1.25rem;margin:0.5rem 0 1.25rem;border-radius:0 6px 6px 0}
table{width:100%;border-collapse:collapse;margin:0.75rem 0;font-size:9.5pt}
th{background:#002A5C;color:white;padding:0.5rem 0.75rem;text-align:left;font-weight:600;font-size:8.5pt}
td{padding:0.45rem 0.75rem;border-bottom:1px solid #D5E6F5}
tr:nth-child(even) td{background:#F3F8FC}
.doc-footer{margin-top:2.5rem;padding:1rem 3rem;background:#F8FAFC;border-top:1px solid #D5E6F5;display:flex;justify-content:space-between;align-items:center;font-size:8pt;color:#aaa}
.doc-footer-brand{color:#002A5C;font-weight:600}
@media print{body{background:white}.page{box-shadow:none;border-radius:0;margin:0}}
</style></head><body>
<div class="page">
  <div class="cover">
    <div class="cover-eyebrow">Sustainability Strategy Compass · Executive Report</div>
    <div class="cover-title">${esc(d.challengeName) || 'Sustainability Strategy Opportunity'}</div>
    <div class="cover-subtitle">CFO-Ready Investment Memo</div>
    <div class="cover-rule"></div>
    <div class="cover-meta">
      <strong>Group:</strong> ${esc(d.groupName)}<br>
      ${d.industry ? `<strong>Industry:</strong> ${esc(d.industry)}<br>` : ''}
      <strong>Cohort:</strong> ${esc(d.cohortName)}&nbsp;·&nbsp;<strong>Submitted by:</strong> ${esc(d.username)}<br>
      <strong>Date:</strong> ${date}
    </div>
  </div>
  <div class="body-wrap">
    ${d.reportHtml || '<p style="color:#aaa;font-style:italic">CFO report was not generated before submission.</p>'}
    <div class="doc-footer">
      <span class="doc-footer-brand">© AcpitConsulting · Sustainability Strategy Compass</span>
      <span>${date}</span>
    </div>
  </div>
</div>
</body></html>`;
}

// Builds the complete summary document matching the S4 Summary & Report page
function buildCompleteDoc(d) {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const esc = s => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const cur = d.currency || 'EUR';
  const af = (r, n) => r > 0 ? (1 - Math.pow(1 + r/100, -n)) / (r/100) : n;
  const capex = parseFloat(d.capex) || 0;
  const lines = (d.benefitLines || []).map(l => ({ ...l, ann: parseFloat(l.ann) || 0 }));
  const npv5  = d.npv5  || (-capex + lines.reduce((a,l) => a + l.ann * af(d.rate,5),  0));
  const npv10 = d.npv10 || (-capex + lines.reduce((a,l) => a + l.ann * af(d.rate,10), 0));
  const totAnn = lines.reduce((a,l) => a + l.ann, 0);

  const LEVER_LABELS_LOCAL = { cost:'Cost Reduction', wtp:'WTP Creation', mkt:'Market Creation', combo:'Combination' };

  const activeSth = (d.stakeholders || []).filter(s => s.on);
  const sthRows = activeSth.length
    ? activeSth.map(s => `
      <tr>
        <td>${esc(STH_LABELS[s.id] || s.id)}</td>
        <td>${esc(s.who)}</td><td>${esc(s.pressure)}</td>
        <td>${esc(s.impact)}</td><td>${esc(s.opp)}</td>
      </tr>`).join('')
    : `<tr><td colspan="5" style="color:#aaa;font-style:italic">No stakeholders entered</td></tr>`;

  const benRows = lines.length
    ? lines.map(l => `
      <tr>
        <td>${esc(l.blabel || l.opp)}</td>
        <td style="text-align:right;font-weight:600">${fmtMoney(l.ann, cur)}/yr</td>
        <td style="text-align:right;color:#1B6B3A">${fmtMoney(l.ann * af(d.rate, 5), cur)}</td>
        <td style="text-align:right;color:#1B6B3A">${fmtMoney(l.ann * af(d.rate, 10), cur)}</td>
      </tr>`).join('')
    : `<tr><td colspan="4" style="color:#aaa;font-style:italic">No benefit lines entered</td></tr>`;

  const css = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',system-ui,sans-serif;font-size:10.5pt;line-height:1.75;color:#1A1A1A;background:#F0F4F8}
.page{max-width:900px;margin:2rem auto;background:white;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,42,92,0.12)}
.cover{background:#002A5C;color:white;padding:2.5rem 3rem 2.2rem}
.cover-eyebrow{font-size:8pt;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.4);margin-bottom:0.5rem}
.cover-title{font-family:'Playfair Display',Georgia,serif;font-size:20pt;font-weight:700;line-height:1.2;color:#fff;margin-bottom:0.2rem}
.cover-subtitle{font-family:'Playfair Display',Georgia,serif;font-size:11pt;color:rgba(255,255,255,0.5);font-weight:600;margin-bottom:1rem}
.cover-rule{height:3px;background:#C9A84C;width:56px;margin:1rem 0 1.1rem;border-radius:2px}
.cover-meta{font-size:8.5pt;color:rgba(255,255,255,0.55);line-height:2}
.cover-meta strong{color:rgba(255,255,255,0.85);font-weight:600}
.body-wrap{padding:0}
.sec{padding:2rem 3rem;border-bottom:1px solid #E8EFF8}
.sec:last-child{border-bottom:none}
.sec-eyebrow{font-size:7.5pt;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#4AABE8;margin-bottom:0.35rem}
.sec-title{font-family:'Playfair Display',Georgia,serif;font-size:13pt;font-weight:700;color:#002A5C;margin-bottom:1rem}
.meta-grid{display:grid;grid-template-columns:140px 1fr;gap:0.3rem 1rem;font-size:9.5pt;margin-bottom:1rem}
.meta-label{color:#999;padding:0.2rem 0}
.meta-val{color:#1A1A1A;padding:0.2rem 0;font-weight:500}
.kpi-row{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:1rem 0}
.kpi{background:#F0F4F8;border-radius:8px;padding:1rem;text-align:center}
.kpi-label{font-size:7.5pt;color:#999;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:0.3rem}
.kpi-val{font-family:'Playfair Display',Georgia,serif;font-size:14pt;font-weight:700}
.kpi-val.pos{color:#1B6B3A}.kpi-val.neg{color:#C0392B}
table{width:100%;border-collapse:collapse;font-size:9pt;margin:0.5rem 0}
th{background:#002A5C;color:white;padding:0.5rem 0.75rem;text-align:left;font-weight:600;font-size:8pt}
td{padding:0.45rem 0.75rem;border-bottom:1px solid #E8EFF8}
tr:nth-child(even) td{background:#F8FAFC}
.ai-sec{background:#F8FAFC;border-top:2px solid #4AABE8}
.ai-inner{padding:2rem 3rem}
.ai-inner h3{font-family:'Playfair Display',Georgia,serif;font-size:11pt;color:#002A5C;margin:1.5rem 0 0.5rem;padding-bottom:0.3rem;border-bottom:1px solid #D5E6F5;font-weight:700}
.ai-inner h3:first-child{margin-top:0}
.ai-inner p{margin-bottom:0.75rem;font-size:10pt}
.ai-inner ul,.ai-inner ol{padding-left:1.4rem;margin-bottom:0.75rem}
.ai-inner li{margin-bottom:0.28rem}
.ai-inner strong{color:#002A5C;font-weight:600}
.ai-inner .highlight-box{background:#EEF6FB;border-left:4px solid #4AABE8;padding:0.9rem 1.1rem;margin:0.5rem 0 1.2rem;border-radius:0 6px 6px 0}
.doc-footer{padding:1rem 3rem;background:#F8FAFC;border-top:1px solid #D5E6F5;display:flex;justify-content:space-between;align-items:center;font-size:8pt;color:#aaa}
.doc-footer-brand{color:#002A5C;font-weight:600}
@media print{body{background:white}.page{box-shadow:none;border-radius:0;margin:0}}`;

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>Complete Submission — ${esc(d.challengeName)}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<div class="page">

  <div class="cover">
    <div class="cover-eyebrow">Sustainability Strategy Compass · Complete Submission</div>
    <div class="cover-title">${esc(d.challengeName) || 'Sustainability Strategy'}</div>
    <div class="cover-subtitle">Full Analysis &amp; AI-Generated Reports</div>
    <div class="cover-rule"></div>
    <div class="cover-meta">
      <strong>Group:</strong> ${esc(d.groupName)}${d.members ? ' &nbsp;·&nbsp; ' + esc(d.members) : ''}<br>
      ${d.industry ? `<strong>Industry:</strong> ${esc(d.industry)}<br>` : ''}
      <strong>Cohort:</strong> ${esc(d.cohortName)} &nbsp;·&nbsp; <strong>Submitted by:</strong> ${esc(d.username)}<br>
      <strong>Date:</strong> ${date}
    </div>
  </div>

  <div class="sec">
    <div class="sec-eyebrow">Setup</div>
    <div class="sec-title">Challenge Definition</div>
    <div class="meta-grid">
      <span class="meta-label">Industry</span><span class="meta-val">${esc(d.industry) || '—'}</span>
      <span class="meta-label">Challenge</span><span class="meta-val" style="font-weight:700;color:#002A5C">${esc(d.challengeName) || '—'}</span>
      <span class="meta-label">Description</span><span class="meta-val" style="line-height:1.6">${esc(d.challengeDesc) || '—'}</span>
    </div>
  </div>

  <div class="sec">
    <div class="sec-eyebrow">Question 1</div>
    <div class="sec-title">Stakeholder Analysis</div>
    <table>
      <thead><tr><th>Category</th><th>Who</th><th>Pressure</th><th>Business Impact</th><th>Opportunity</th></tr></thead>
      <tbody>${sthRows}</tbody>
    </table>
  </div>

  <div class="sec">
    <div class="sec-eyebrow">Question 2</div>
    <div class="sec-title">Strategic Lever</div>
    <div class="meta-grid">
      <span class="meta-label">Lever</span><span class="meta-val" style="font-weight:700;color:#002A5C">${esc(LEVER_LABELS_LOCAL[d.lever] || d.lever) || '—'}</span>
      ${d.marketSegment ? `<span class="meta-label">Target segment</span><span class="meta-val">${esc(d.marketSegment)}</span>` : ''}
      <span class="meta-label">Strategic path</span><span class="meta-val" style="line-height:1.6">${esc(d.leverDetail) || '—'}</span>
    </div>
  </div>

  <div class="sec">
    <div class="sec-eyebrow">Question 3</div>
    <div class="sec-title">NPV+ Valuation</div>
    <div class="kpi-row">
      <div class="kpi"><div class="kpi-label">Annual net benefit</div><div class="kpi-val ${totAnn>=0?'pos':'neg'}">${fmtMoney(totAnn,cur)}</div></div>
      <div class="kpi"><div class="kpi-label">NPV+ at 5 years</div><div class="kpi-val ${npv5>=0?'pos':'neg'}">${fmtMoney(npv5,cur)}</div></div>
      <div class="kpi"><div class="kpi-label">NPV+ at 10 years</div><div class="kpi-val ${npv10>=0?'pos':'neg'}">${fmtMoney(npv10,cur)}</div></div>
    </div>
    <table>
      <thead><tr><th>Benefit line</th><th style="text-align:right">Annual</th><th style="text-align:right">NPV 5yr</th><th style="text-align:right">NPV 10yr</th></tr></thead>
      <tbody>
        ${capex > 0 ? `<tr><td style="color:#C0392B">CAPEX</td><td style="text-align:right;color:#C0392B;font-weight:600">−${fmtMoney(capex,cur)}</td><td style="text-align:right;color:#C0392B">−${fmtMoney(capex,cur)}</td><td style="text-align:right;color:#C0392B">−${fmtMoney(capex,cur)}</td></tr>` : ''}
        ${benRows}
      </tbody>
    </table>
    <div style="margin-top:1rem;padding:0.9rem 1.1rem;background:#EEF6FB;border-left:4px solid #C9A84C;border-radius:0 6px 6px 0"><div style="font-size:7.5pt;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#8B6914;margin-bottom:0.4rem">CFO Pitch</div><div style="font-size:10pt;line-height:1.65">${esc(d.pitch) || '<em style="color:#aaa">—</em>'}</div></div>
  </div>

  ${d.consultantHtml ? `
  <div class="ai-sec">
    <div class="ai-inner">
      <div class="sec-eyebrow" style="padding-top:0.25rem">Strategic Advisor Brief</div>
      <div class="sec-title">Business Model &amp; Implementation Plan</div>
      ${d.consultantHtml}
    </div>
  </div>` : ''}

  ${d.reportHtml ? `
  <div class="ai-sec" style="border-top:2px solid #C9A84C">
    <div class="ai-inner">
      <div class="sec-eyebrow" style="padding-top:0.25rem;color:#8B6914">AI CFO Report</div>
      <div class="sec-title">Investment-Grade Executive Memo</div>
      ${d.reportHtml}
    </div>
  </div>` : ''}

  <div class="doc-footer">
    <span class="doc-footer-brand">© AcpitConsulting · Sustainability Strategy Compass</span>
    <span>${date}</span>
  </div>
</div>
</body></html>`;
}

async function sendEmail(d) {
  const isAZ = d.version === 'agentzero' || d.version === 'agentr';
  const productName = d.version === 'agentr' ? 'AgentR' : d.version === 'agentzero' ? 'AgentZero' : 'SustComp';
  const activeSth = (d.stakeholders || []).filter(s => s.on);
  const esc = s => (s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const sthRows = activeSth.length
    ? activeSth.map(s => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem;color:#555">${STH_LABELS[s.id] || s.id}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem">${esc(s.who) || '—'}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem">${esc(s.pressure) || '—'}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem">${esc(s.opp) || '—'}</td>
        </tr>`).join('')
    : `<tr><td colspan="4" style="padding:10px 12px;color:#bbb;font-style:italic;font-size:0.83rem">No stakeholders entered</td></tr>`;

  const benRows = (d.benefitLines || []).length
    ? (d.benefitLines || []).map(l => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem">${esc(l.blabel || l.opp) || '—'}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #EEF2F8;font-size:0.83rem;font-weight:600;color:#002A5C">${fmtMoney(l.ann, d.currency)}/yr</td>
        </tr>`).join('')
    : `<tr><td colspan="2" style="padding:10px 12px;color:#bbb;font-style:italic;font-size:0.83rem">No benefit lines entered</td></tr>`;

  const hd = (label) => `<h3 style="font-family:Georgia,serif;color:#002A5C;font-size:0.95rem;font-weight:700;border-bottom:2px solid #4AABE8;padding-bottom:6px;margin:24px 0 14px">${label}</h3>`;
  const metaRow = (label, val, bold) => `<tr>
    <td style="padding:5px 0;color:#888;font-size:0.82rem;width:140px;vertical-align:top">${label}</td>
    <td style="padding:5px 0;font-size:0.88rem;${bold?'font-weight:600;color:#002A5C':''}">${val || '—'}</td></tr>`;
  const thStyle = 'padding:9px 12px;text-align:left;font-weight:600;font-size:0.78rem;background:#002A5C;color:white';

  const body = `<div style="font-family:'DM Sans',system-ui,sans-serif;max-width:700px;margin:0 auto;background:#F0F4F8;padding:1.5rem">
<div style="background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,42,92,0.1)">

  <!-- HEADER -->
  <div style="background:#002A5C;padding:24px 32px 20px">
    <div style="font-size:8pt;font-weight:600;letter-spacing:0.15em;text-transform:uppercase;color:rgba(255,255,255,0.4);margin-bottom:6px">Sustainability Strategy Compass</div>
    <div style="font-family:Georgia,serif;font-size:17pt;font-weight:700;color:white;line-height:1.2;margin-bottom:4px">${esc(d.challengeName) || 'Submission Report'}</div>
    <div style="height:3px;background:#C9A84C;width:48px;margin:12px 0 10px;border-radius:2px"></div>
    <div style="font-size:8.5pt;color:rgba(255,255,255,0.5);line-height:1.9">
      <strong style="color:rgba(255,255,255,0.8)">${esc(d.groupName) || 'Group'}</strong> &nbsp;·&nbsp;
      ${esc(d.cohortName) || 'No cohort'} &nbsp;·&nbsp;
      ${new Date().toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}
    </div>
  </div>

  <!-- BODY -->
  <div style="padding:24px 32px">

    ${hd('Submission Details')}
    <table style="width:100%;border-collapse:collapse;margin-bottom:4px">
      ${metaRow('Username', `<code style="background:#F0F4F8;padding:2px 6px;border-radius:4px;font-size:0.82rem">${esc(d.username)}</code>`)}
      ${metaRow('Industry', esc(d.industry))}
      ${metaRow('Challenge', esc(d.challengeName), true)}
      ${metaRow('Description', `<span style="line-height:1.55">${esc(d.challengeDesc)}</span>`)}
    </table>

    ${hd('Financial Summary')}
    <table style="width:100%;border-collapse:collapse;margin-bottom:4px">
      ${metaRow('Strategic Lever', LEVER_LABELS[d.lever] || d.lever, true)}
      ${metaRow('Discount Rate', `${d.rate || '—'}%`)}
      ${metaRow('NPV+ at 5 years', `<span style="color:#1B6B3A;font-weight:700">${fmtMoney(d.npv5, d.currency)}</span>`)}
      ${metaRow('NPV+ at 10 years', `<span style="color:#1B6B3A;font-weight:700">${fmtMoney(d.npv10, d.currency)}</span>`)}
    </table>

    ${hd('Q1 — Stakeholder Analysis')}
    <table style="width:100%;border-collapse:collapse;margin-bottom:4px">
      <thead><tr>
        <th style="${thStyle}">Category</th>
        <th style="${thStyle}">Who</th>
        <th style="${thStyle}">Pressure</th>
        <th style="${thStyle}">Opportunity</th>
      </tr></thead>
      <tbody>${sthRows}</tbody>
    </table>

    ${hd('Q3 — Benefit Lines')}
    <table style="width:100%;border-collapse:collapse;margin-bottom:4px">
      <thead><tr>
        <th style="${thStyle}">Benefit</th>
        <th style="${thStyle}">Annual Value</th>
      </tr></thead>
      <tbody>${benRows}</tbody>
    </table>

    <div style="margin-top:20px;padding:12px 16px;background:#EEF6FB;border-left:4px solid #4AABE8;border-radius:0 6px 6px 0;font-size:0.8rem;color:#334">
      ${isAZ
        ? 'The board memo and the team\'s interactive presentation are attached as HTML files. Open them in any browser; use the arrow keys to move through the presentation.'
        : 'The full AI-generated CFO Report is attached as an HTML file. Open in any browser, then File → Print → Save as PDF for a formatted copy.'}
    </div>
  </div>

  <!-- FOOTER -->
  <div style="background:#F8FAFC;border-top:1px solid #D5E6F5;padding:12px 32px;display:flex;justify-content:space-between;font-size:7.5pt;color:#bbb">
    <span style="color:#002A5C;font-weight:600">© AcpitConsulting · Sustainability Strategy Compass</span>
    <span>${new Date().toLocaleDateString('en-GB', { dateStyle: 'long' })}</span>
  </div>

</div></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from:    `${productName} <onboarding@resend.dev>`,
      to:      ['atalay.atasu@googlemail.com'],
      subject: `[${productName}] ${d.cohortName || 'No cohort'} — ${d.groupName || d.username} — ${d.challengeName || 'Submission'}`,
      html:    body,
      attachments: [
        {
          filename: `${isAZ ? 'board-memo' : 'cfo-report'}-${d.username}-${Date.now()}.html`,
          content:  Buffer.from(buildReportDoc(d)).toString('base64')
        },
        ...(isAZ && d.presentationHtml ? [{
          filename: `presentation-${d.username}-${Date.now()}.html`,
          content:  Buffer.from(d.presentationHtml).toString('base64')
        }] : []),
        ...(isAZ ? [] : [{
          filename: `complete-submission-${d.username}-${Date.now()}.html`,
          content:  Buffer.from(buildCompleteDoc(d)).toString('base64')
        }])
      ]
    })
  });
  if (!res.ok) {
    const err = await res.json();
    console.error('Resend rejected email:', res.status, JSON.stringify(err));
    throw new Error(err.message || `Resend ${res.status}: ${JSON.stringify(err)}`);
  }
}

// ── HTML TEMPLATES ─────────────────────────────────────────────────────────

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500&display=swap" rel="stylesheet">`;

const SHARED_CSS = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'DM Sans',system-ui,sans-serif;background:#004080;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:1.5rem}
  .card{background:white;border-radius:16px;padding:2.5rem;width:100%;max-width:420px;box-shadow:0 24px 64px rgba(0,0,0,0.35)}
  .brand{text-align:center;margin-bottom:2rem}
  .brand-title{font-family:Georgia,serif;font-weight:700;font-size:1.3rem;color:#002A5C;line-height:1.35}
  .divider{height:1px;background:#eee;margin:0 0 1.75rem}
  label{display:block;font-size:0.78rem;font-weight:500;color:#444;margin-bottom:0.35rem}
  input[type=text],input[type=password],input[type=datetime-local],select,textarea{width:100%;padding:0.62rem 0.9rem;border:1px solid #D0D8E8;border-radius:8px;font-family:inherit;font-size:0.88rem;outline:none;transition:border 0.15s,box-shadow 0.15s;color:#1A1A1A;background:white}
  input:focus,select:focus,textarea:focus{border-color:#004080;box-shadow:0 0 0 3px rgba(0,64,128,0.1)}
  .field{margin-bottom:1rem}
  .btn{width:100%;padding:0.72rem;background:#4AABE8;color:white;border:none;border-radius:8px;font-family:inherit;font-size:0.92rem;font-weight:500;cursor:pointer;margin-top:0.25rem;transition:filter 0.15s}
  .btn:hover{filter:brightness(1.08)}
  .error{background:#FEF2F2;border:1px solid #FCA5A5;color:#B91C1C;border-radius:8px;padding:0.65rem 0.9rem;font-size:0.82rem;margin-bottom:1rem}
  .success{background:#F0F9FF;border:1px solid #BAE6FD;color:#0369A1;border-radius:8px;padding:0.65rem 0.9rem;font-size:0.82rem;margin-bottom:1rem}
  .footer{text-align:center;margin-top:1.5rem;font-size:0.72rem;color:#bbb}
  .footer a{color:#bbb}`;

function loginHTML(error = '') {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Sign In — Sustainability Strategy Compass</title>${FONTS}
<style>${SHARED_CSS}</style></head><body>
<div class="card">
  <div class="brand">
    <div class="brand-title">Sustainability Strategy Compass</div>
  </div>
  <div class="divider"></div>
  ${error ? `<div class="error">${error}</div>` : ''}
  <form method="POST" action="/login">
    <div class="field"><label for="u">Username</label>
      <input id="u" type="text" name="username" autocomplete="username" required autofocus></div>
    <div class="field"><label for="p">Password</label>
      <input id="p" type="password" name="password" autocomplete="current-password" required></div>
    <button class="btn" type="submit">Sign in →</button>
  </form>
  <div class="footer">© 2026 AcpitConsulting<br>
    <a href="mailto:atalay.atasu@googlemail.com">atalay.atasu@googlemail.com</a></div>
</div></body></html>`;
}

function agentZeroLoginHTML(error = '') {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>AgentZero — Sign in</title>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,system-ui,sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;
  background:radial-gradient(1200px 600px at 15% -10%,#14394A 0%,transparent 60%),radial-gradient(900px 500px at 110% 110%,#3B2A12 0%,transparent 55%),#0B1420;color:#E6EDF5}
.card{width:100%;max-width:400px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:18px;padding:2.2rem 2rem;backdrop-filter:blur(6px)}
.mark{width:52px;height:52px;border-radius:14px;background:linear-gradient(140deg,#22D3EE,#0E7490);display:flex;align-items:center;justify-content:center;font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:1.5rem;color:#06202B;margin-bottom:1.1rem}
h1{font-family:'Space Grotesk',sans-serif;font-size:1.7rem;letter-spacing:-0.01em}
.sub{color:#93A4B8;font-size:0.88rem;margin:0.35rem 0 1.6rem;line-height:1.5}
label{display:block;font-size:0.78rem;color:#B6C3D2;margin-bottom:0.35rem}
input{width:100%;padding:0.7rem 0.85rem;border-radius:10px;border:1px solid rgba(255,255,255,0.14);background:rgba(0,0,0,0.25);color:#E6EDF5;font-size:0.92rem;font-family:inherit;margin-bottom:1rem;outline:none}
input:focus{border-color:#22D3EE;box-shadow:0 0 0 3px rgba(34,211,238,0.18)}
button{width:100%;padding:0.75rem;border:none;border-radius:10px;background:#F5A524;color:#1B1405;font-weight:600;font-size:0.95rem;cursor:pointer;font-family:inherit}
button:hover{filter:brightness(1.06)}
.error{background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);color:#FECACA;border-radius:10px;padding:0.6rem 0.8rem;font-size:0.84rem;margin-bottom:1rem}
.foot{margin-top:1.4rem;font-size:0.74rem;color:#6B7C90;line-height:1.6}
</style></head><body>
<div class="card">
  <div class="mark">0</div>
  <h1>AgentZero</h1>
  <p class="sub">A panel of AI agents researches, challenges and stress-tests your sustainability business case. Your team makes the calls.</p>
  ${error ? `<div class="error">${error}</div>` : ''}
  <form method="POST" action="/agentzero/login">
    <label for="u">Username</label><input id="u" type="text" name="username" autocomplete="username" required autofocus>
    <label for="p">Password</label><input id="p" type="password" name="password" autocomplete="current-password" required>
    <button type="submit">Enter the boardroom →</button>
  </form>
  <div class="foot">© 2026 AcpitConsulting · Sustainability Strategy Compass</div>
</div></body></html>`;
}

function adminLoginHTML(error = '') {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Admin — SustComp</title>${FONTS}
<style>${SHARED_CSS}</style></head><body>
<div class="card">
  <div class="brand"><div class="brand-title">Admin Panel</div></div>
  <div class="divider"></div>
  ${error ? `<div class="error">${error}</div>` : ''}
  <form method="POST" action="/admin/login">
    <div class="field"><label for="p">Admin Password</label>
      <input id="p" type="password" name="password" required autofocus></div>
    <button class="btn" type="submit">Enter →</button>
  </form>
</div></body></html>`;
}

function statusBadge(expiresAt, lastLogin) {
  const now   = new Date();
  const expDt = new Date(expiresAt);
  if (expDt < now)
    return `<span style="background:#FEE2E2;color:#B91C1C;padding:2px 8px;border-radius:20px;font-size:0.7rem;font-weight:600">Expired</span>`;
  if (!lastLogin)
    return `<span style="background:#FEF9C3;color:#854D0E;padding:2px 8px;border-radius:20px;font-size:0.7rem;font-weight:600">Never logged in</span>`;
  return `<span style="background:#DCFCE7;color:#166534;padding:2px 8px;border-radius:20px;font-size:0.7rem;font-weight:600">Active</span>`;
}

const PRODUCTS = {
  sustcomp:  { label: 'SustComp',  bg: '#E0ECF8', fg: '#004080' },
  agentzero: { label: 'AgentZero', bg: '#0E7490', fg: 'white' },
  agentr:    { label: 'AgentR',    bg: '#0D3B40', fg: 'white' },
};
function productBadge(product) {
  const p = PRODUCTS[product] || PRODUCTS.sustcomp;
  return `<span style="background:${p.bg};color:${p.fg};border-radius:10px;font-size:0.62rem;padding:1px 7px;font-weight:600">${p.label}</span>`;
}

function htmlEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtDt(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

function adminHTML(cohorts, users, submissions, msg) {
  const msgBox = msg
    ? `<div class="${msg.startsWith('Error') ? 'msg-error' : 'msg-ok'}">${decodeURIComponent(msg)}</div>`
    : '';

  const defaultExpiry = (() => {
    const d = new Date(); d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 16);
  })();

  const cohortOptions = cohorts.map(c =>
    `<option value="${c.id}">${c.name}</option>`).join('');

  const cohortRows = cohorts.map(c => `
    <tr>
      <td>${c.name}</td>
      <td style="font-family:monospace;font-size:0.78rem;color:#888">${c.api_key ? '••••••••' + c.api_key.slice(-4) : '—'}</td>
      <td>${c.user_count} user${c.user_count !== 1 ? 's' : ''}</td>
      <td>${fmtDt(c.created_at)}</td>
      <td>
        <form method="POST" action="/admin/cohorts/${c.id}/delete" style="display:inline"
              onsubmit="return confirm('Delete cohort ${c.name}? Users will lose their cohort assignment.')">
          <button type="submit" class="del-btn">Delete</button>
        </form>
      </td>
    </tr>`).join('') || `<tr><td colspan="5" class="empty">No cohorts yet</td></tr>`;

  const userRows = users.map(u => `
    <tr>
      <td><strong>${u.username}</strong> ${productBadge(u.product)}
        <form method="POST" action="/admin/users/${u.id}/product" style="display:flex;gap:3px;margin-top:3px" title="Switch which product this account signs in to">
          <select name="product" style="font-size:0.68rem;padding:1px 3px;border:1px solid #ddd;border-radius:4px;font-family:inherit">
            ${Object.entries(PRODUCTS).map(([k, p]) => `<option value="${k}"${(u.product || 'sustcomp') === k ? ' selected' : ''}>${p.label}</option>`).join('')}
          </select>
          <button type="submit" style="background:none;border:none;color:#0070CC;cursor:pointer;font-size:0.68rem;text-decoration:underline;padding:0;font-family:inherit">switch</button>
        </form>
        ${u.product === 'agentr' ? `<form method="POST" action="/admin/users/${u.id}/licence" style="display:flex;gap:4px;margin-top:4px;align-items:center;flex-wrap:wrap" title="Licensee is shown in the confidentiality marks. Demo accounts must accept the evaluation terms.">
          <input type="text" name="licensee" value="${htmlEsc(u.licensee || '')}" placeholder="Licensed to (organisation)" style="width:150px;font-size:0.68rem;padding:1px 4px;border:1px solid #ddd;border-radius:4px">
          <label style="font-size:0.68rem;display:flex;gap:3px;align-items:center"><input type="checkbox" name="is_demo" value="1"${u.is_demo ? ' checked' : ''}>demo</label>
          <button type="submit" style="background:none;border:none;color:#0070CC;cursor:pointer;font-size:0.68rem;text-decoration:underline;padding:0;font-family:inherit">save</button>
        </form>
        ${u.is_demo ? `<div style="font-size:0.66rem;margin-top:2px;color:${u.terms_at ? '#2E7D32' : '#B45309'}">${u.terms_at ? 'Terms accepted ' + fmtDt(u.terms_at) : 'Terms not yet accepted'}</div>
        <div style="font-size:0.66rem;color:${Number(u.ai_cost) / USD_PER_EUR >= DEMO_LIMIT_EUR ? '#B42318' : '#555'}">AI spend €${(Number(u.ai_cost || 0) / USD_PER_EUR).toFixed(2)} of €${DEMO_LIMIT_EUR.toFixed(0)} demo limit</div>` : ''}` : ''}</td>
      <td>${u.cohort_name || '<span style="color:#ccc">—</span>'}</td>
      <td style="white-space:nowrap">${u.password_plain
          ? `<code style="font-size:0.75rem;background:#F3F6FA;padding:1px 5px;border-radius:4px">${htmlEsc(u.password_plain)}</code>`
          : '<span style="color:#aaa;font-size:0.72rem" title="Set before passwords were stored readably. Set a new one to see it.">not stored</span>'}
        <form method="POST" action="/admin/users/${u.id}/password" style="display:flex;gap:4px;margin-top:3px"
              onsubmit="return confirm('Set a new password for ${u.username}? Their old password stops working.')">
          <input type="text" name="password" placeholder="New password" required style="width:110px;font-size:0.72rem;padding:2px 5px;border:1px solid #ddd;border-radius:4px">
          <button type="submit" style="font-size:0.68rem;padding:2px 7px;border:1px solid #0070CC;background:white;color:#0070CC;border-radius:4px;cursor:pointer">Set</button>
        </form></td>
      <td style="white-space:nowrap">${fmtDt(u.expires_at)}
        <form method="POST" action="/admin/users/${u.id}/expiry" style="display:flex;gap:3px;margin-top:3px">
          <button type="submit" name="add_days" value="7" title="Extend 7 days from the later of now and the current expiry" style="font-size:0.68rem;padding:2px 6px;border:1px solid #2E7D32;background:white;color:#2E7D32;border-radius:4px;cursor:pointer">+7d</button>
          <button type="submit" name="add_days" value="30" title="Extend 30 days from the later of now and the current expiry" style="font-size:0.68rem;padding:2px 6px;border:1px solid #2E7D32;background:white;color:#2E7D32;border-radius:4px;cursor:pointer">+30d</button>
        </form>
        <form method="POST" action="/admin/users/${u.id}/expiry" style="display:flex;gap:3px;margin-top:3px">
          <input type="datetime-local" name="expires_at" value="${new Date(u.expires_at).toISOString().slice(0, 16)}" style="font-size:0.68rem;padding:1px 3px;border:1px solid #ddd;border-radius:4px;width:150px">
          <button type="submit" style="font-size:0.68rem;padding:2px 6px;border:1px solid #2E7D32;background:white;color:#2E7D32;border-radius:4px;cursor:pointer">Set</button>
        </form></td>
      <td>${fmtDt(u.last_login)}</td>
      <td>${statusBadge(u.expires_at, u.last_login)}</td>
      <td style="font-variant-numeric:tabular-nums;white-space:nowrap" title="AgentZero and AgentR: ${u.ai_calls || 0} AI calls">${Number(u.ai_cost) > 0 ? '$' + Number(u.ai_cost).toFixed(2) : '<span style="color:#ccc">—</span>'}</td>
      <td style="display:flex;gap:6px;flex-wrap:wrap">
        <form method="POST" action="/admin/users/${u.id}/reset" style="display:inline-flex;gap:4px;align-items:center"
              onsubmit="return confirm('Reset progress for ${u.username} (' + this.version.options[this.version.selectedIndex].text + ')? This clears their draft so they start from scratch. Their submitted reports are kept.')">
          <select name="version" style="font-size:0.72rem;padding:2px 4px;border-radius:4px;border:1px solid #ddd;font-family:inherit">
            <option value="basic">Standard</option>
            <option value="extended">Extended</option>
            <option value="voice">AI Coach</option>
            <option value="agentic">AgentZero</option>
            <option value="agentr">AgentR</option>
            <option value="all">All versions</option>
          </select>
          <button type="submit" class="del-btn" style="background:#E67E22;border-color:#E67E22">↺ Reset</button>
        </form>
        <form method="POST" action="/admin/users/${u.id}/delete" style="display:inline"
              onsubmit="return confirm('Delete user ${u.username}? Their submitted reports will be kept but the account will be removed.')">
          <button type="submit" class="del-btn">Delete</button>
        </form>
      </td>
    </tr>`).join('') || `<tr><td colspan="8" class="empty">No users yet</td></tr>`;

  const subRows = submissions.map(s => {
    const isExt = s.version === 'extended';
    const isAgentic = s.version === 'agentzero' || s.version === 'agentr';
    const vBadge = s.version === 'agentr'
      ? `<span style="background:#0D3B40;color:white;border-radius:10px;font-size:0.65rem;padding:1px 7px;font-weight:600;margin-left:5px">AgentR</span>`
      : isAgentic
      ? `<span style="background:#B45309;color:white;border-radius:10px;font-size:0.65rem;padding:1px 7px;font-weight:600;margin-left:5px">AgentZero</span>`
      : isExt
      ? `<span style="background:#7C3AED;color:white;border-radius:10px;font-size:0.65rem;padding:1px 7px;font-weight:600;margin-left:5px">Extended</span>`
      : `<span style="background:#0070CC;color:white;border-radius:10px;font-size:0.65rem;padding:1px 7px;font-weight:600;margin-left:5px">Basic</span>`;
    const completeLink = isAgentic
      ? `<a href="/admin/submissions/${s.id}/report" target="_blank" class="view-link" style="background:#FEF3C7;color:#92400E;border:1px solid #FCD34D;border-radius:4px;padding:2px 8px;text-decoration:none;font-size:0.75rem">Memo →</a>
         <a href="/admin/submissions/${s.id}/presentation" target="_blank" class="view-link" style="background:#E1F3F7;color:#0E7490;border:1px solid #A5DCE8;border-radius:4px;padding:2px 8px;text-decoration:none;font-size:0.75rem">Deck →</a>`
      : isExt
      ? `<a href="/admin/submissions/${s.id}/complete-ext" target="_blank" class="view-link" style="background:#F3E8FF;color:#7C3AED;border:1px solid #C4B5FD;border-radius:4px;padding:2px 8px;text-decoration:none;font-size:0.75rem">Complete →</a>`
      : `<a href="/admin/submissions/${s.id}/complete" target="_blank" class="view-link" style="background:#E8F5E9;color:#2E7D32;border:1px solid #A5D6A7;border-radius:4px;padding:2px 8px;text-decoration:none;font-size:0.75rem">Complete →</a>`;
    const emailStatus = s.email_status || 'pending';
    const emailBadge = emailStatus === 'sent'
      ? `<span title="Email delivered" style="color:#16a34a;font-size:0.85rem">✓ sent</span>`
      : emailStatus === 'failed'
      ? `<span title="${(s.email_error||'').replace(/"/g,'&quot;')}" style="color:#dc2626;font-size:0.85rem;cursor:help">✗ failed</span>`
      : `<span style="color:#9ca3af;font-size:0.85rem">⏳ pending</span>`;
    const retryBtn = emailStatus !== 'sent'
      ? `<form method="POST" action="/admin/submissions/${s.id}/resend-email" style="margin:0">
           <button type="submit" style="background:none;border:1px solid #93c5fd;color:#1d4ed8;border-radius:4px;padding:2px 8px;cursor:pointer;font-size:0.7rem;font-family:inherit">Retry</button>
         </form>`
      : '';
    return `
    <tr>
      <td><strong>${s.username}</strong>${vBadge}</td>
      <td>${s.cohort_name || '—'}</td>
      <td>${s.group_name || '—'}</td>
      <td>${s.challenge_name || '—'}</td>
      <td>${fmtDt(s.submitted_at)}</td>
      <td style="white-space:nowrap">${emailBadge}${retryBtn}</td>
      <td style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <a href="/admin/submissions/${s.id}/report" target="_blank" class="view-link" style="background:#EBF5FF;color:#004080;border:1px solid #BAD4F0;border-radius:4px;padding:2px 8px;text-decoration:none;font-size:0.75rem">CFO Report →</a>
        ${completeLink}
        ${isAgentic ? `<form method="POST" action="/admin/submissions/${s.id}/load-demo" style="margin:0;display:inline-flex;gap:3px;align-items:center"
              onsubmit="return confirm('Load this case into the chosen account? That account\'s current ' + this.querySelector('select').selectedOptions[0].dataset.p + ' draft is replaced.')"
              title="Copy this finished case into an account so it opens with every act filled in, for demos">
          <select name="user_id" required style="font-size:0.7rem;padding:1px 3px;border:1px solid #ddd;border-radius:4px;font-family:inherit;max-width:130px">
            <option value="">Load as demo into…</option>
            ${users.filter(x => x.product === 'agentzero' || x.product === 'agentr').map(x => `<option value="${x.id}" data-p="${PRODUCTS[x.product].label}">${htmlEsc(x.username)} (${PRODUCTS[x.product].label})</option>`).join('')}
          </select>
          <button type="submit" style="background:none;border:1px solid #0D3B40;color:#0D3B40;border-radius:4px;padding:2px 8px;cursor:pointer;font-size:0.7rem;font-family:inherit">Load</button>
        </form>` : ''}
        <form method="POST" action="/admin/submissions/${s.id}/delete" style="margin:0" onsubmit="return confirm('Delete this submission? This cannot be undone.')">
          <button type="submit" style="background:none;border:1px solid #e88;color:#c33;border-radius:4px;padding:2px 8px;cursor:pointer;font-size:0.75rem;font-family:inherit">Delete</button>
        </form>
      </td>
    </tr>`;
  }).join('') || `<tr><td colspan="7" class="empty">No submissions yet</td></tr>`;

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Admin Panel — SustComp</title>${FONTS}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'DM Sans',system-ui,sans-serif;background:#EAF2FA;min-height:100vh;padding:0 0 3rem}
  .hdr{background:#004080;color:white;padding:0 2rem;height:60px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10}
  .hdr-title{font-family:Georgia,serif;font-size:1.05rem;font-weight:700}
  .hdr-sub{font-size:0.72rem;opacity:0.55;margin-top:2px}
  .logout{color:rgba(255,255,255,0.5);font-size:0.78rem;text-decoration:none}
  .logout:hover{color:white}
  .wrap{max-width:1000px;margin:2rem auto;padding:0 1.5rem}
  .msg-ok{background:#F0F9FF;border:1px solid #BAE6FD;color:#0369A1;border-radius:8px;padding:0.7rem 1rem;font-size:0.85rem;margin-bottom:1.5rem}
  .msg-error{background:#FEF2F2;border:1px solid #FCA5A5;color:#B91C1C;border-radius:8px;padding:0.7rem 1rem;font-size:0.85rem;margin-bottom:1.5rem}
  .panel{background:white;border-radius:12px;padding:1.75rem;margin-bottom:1.5rem;border:1px solid rgba(0,0,0,0.07)}
  .panel-title{font-family:Georgia,serif;font-size:1rem;font-weight:700;color:#002A5C;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid #eee;display:flex;align-items:center;gap:0.5rem}
  .badge{background:#004080;color:white;border-radius:20px;font-size:0.68rem;font-family:'DM Sans',sans-serif;font-weight:500;padding:2px 8px}
  .form-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:0.75rem;align-items:end}
  .form-grid .full{grid-column:1/-1}
  label{display:block;font-size:0.76rem;font-weight:500;color:#555;margin-bottom:0.3rem}
  input,select{width:100%;padding:0.55rem 0.8rem;border:1px solid #D0D8E8;border-radius:7px;font-family:inherit;font-size:0.85rem;outline:none;color:#1A1A1A;background:white}
  input:focus,select:focus{border-color:#004080;box-shadow:0 0 0 3px rgba(0,64,128,0.08)}
  .sub-btn{padding:0.55rem 1.25rem;background:#4AABE8;color:white;border:none;border-radius:7px;font-family:inherit;font-size:0.85rem;font-weight:500;cursor:pointer;white-space:nowrap;height:fit-content}
  .sub-btn:hover{filter:brightness(1.08)}
  table{width:100%;border-collapse:collapse;font-size:0.85rem}
  th{text-align:left;padding:0.5rem 0.75rem;font-size:0.72rem;color:#888;font-weight:500;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #eee}
  td{padding:0.6rem 0.75rem;border-bottom:1px solid #f5f5f5;vertical-align:middle}
  tr:last-child td{border-bottom:none}
  .empty{text-align:center;color:#ccc;padding:1.5rem;font-style:italic}
  .del-btn{background:none;border:1px solid #FCA5A5;color:#EF4444;border-radius:5px;padding:2px 8px;font-size:0.75rem;cursor:pointer;font-family:inherit}
  .del-btn:hover{background:#FEF2F2}
  .view-link{color:#004080;font-size:0.82rem;font-weight:500}
  .section-title{font-size:0.72rem;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:0.75rem}
</style>
</head><body>

<div class="hdr">
  <div>
    <div class="hdr-title">Admin Panel</div>
    <div class="hdr-sub">SustComp · AcpitConsulting</div>
  </div>
  <div style="display:flex;align-items:center;gap:1.5rem">
    <a href="/admin/test-email" style="color:rgba(255,255,255,0.55);font-size:0.78rem;text-decoration:none" title="Send a test email to verify Resend is working">Test email</a>
    <a class="logout" href="/admin/logout">Sign out</a>
  </div>
</div>

<div class="wrap">
  ${msgBox}

  <!-- COHORTS -->
  <div class="panel">
    <div class="panel-title">Cohorts <span class="badge">${cohorts.length}</span></div>
    <div class="section-title">Create new cohort</div>
    <form method="POST" action="/admin/cohorts" style="margin-bottom:1.5rem">
      <div class="form-grid">
        <div>
          <label>Cohort name *</label>
          <input type="text" name="name" placeholder="e.g. MBA May 2026" required>
        </div>
        <div>
          <label>Anthropic API key *</label>
          <input type="text" name="api_key" placeholder="sk-ant-api03-…" required>
        </div>
        <div style="display:flex;align-items:flex-end">
          <button type="submit" class="sub-btn">Create cohort</button>
        </div>
      </div>
    </form>
    <div class="section-title">Existing cohorts</div>
    <table>
      <thead><tr>
        <th>Name</th><th>API Key</th><th>Users</th><th>Created</th><th></th>
      </tr></thead>
      <tbody>${cohortRows}</tbody>
    </table>
  </div>

  <!-- USERS -->
  <div class="panel">
    <div class="panel-title">Users <span class="badge">${users.length}</span></div>
    <div class="section-title">Create new user</div>
    <form method="POST" action="/admin/users" style="margin-bottom:1.5rem">
      <div class="form-grid">
        <div>
          <label>Username *</label>
          <input type="text" name="username" placeholder="e.g. team_alpha" required>
        </div>
        <div>
          <label>Password *</label>
          <input type="text" name="password" placeholder="Set a password" required>
        </div>
        <div>
          <label>Cohort</label>
          <select name="cohort_id">
            <option value="">— no cohort —</option>
            ${cohortOptions}
          </select>
        </div>
        <div>
          <label>Access expires *</label>
          <input type="datetime-local" name="expires_at" value="${defaultExpiry}" required>
        </div>
        <div>
          <label>Product *</label>
          <select name="product">
            <option value="sustcomp">SustComp (standard login)</option>
            <option value="agentzero">AgentZero</option>
            <option value="agentr">AgentR</option>
          </select>
        </div>
        <div>
          <label>Licensed to (AgentR)</label>
          <input type="text" name="licensee" placeholder="Organisation name">
        </div>
        <div style="display:flex;align-items:flex-end;gap:6px">
          <label style="display:flex;gap:5px;align-items:center;margin:0 0 10px"><input type="checkbox" name="is_demo" value="1" style="width:auto">Demo account (must accept evaluation terms)</label>
        </div>
        <div style="display:flex;align-items:flex-end">
          <button type="submit" class="sub-btn">Create user</button>
        </div>
      </div>
    </form>
    <div class="section-title">All users</div>
    <table>
      <thead><tr>
        <th>Username</th><th>Cohort</th><th>Password</th><th>Expires</th><th>Last login</th><th>Status</th><th title="AI cost logged by AgentZero and AgentR">AI cost</th><th></th>
      </tr></thead>
      <tbody>${userRows}</tbody>
    </table>
  </div>

  <!-- SUBMISSIONS -->
  <div class="panel">
    <div class="panel-title">Submissions <span class="badge">${submissions.length}</span></div>
    <table>
      <thead><tr>
        <th>Username</th><th>Cohort</th><th>Group</th><th>Challenge</th><th>Submitted</th><th>Email</th><th>Actions</th>
      </tr></thead>
      <tbody>${subRows}</tbody>
    </table>
  </div>

</div></body></html>`;
}

// ── LANDING PAGE ───────────────────────────────────────────────────────────

function landingHTML(username) {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Sustainability Strategy Compass</title>${FONTS}
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',system-ui,sans-serif;background:#EAF2FA;min-height:100vh;display:flex;flex-direction:column}
.hdr{background:#004080;padding:0 2rem;height:60px;display:flex;align-items:center;justify-content:space-between}
.hdr-brand{display:flex;align-items:center;gap:10px}
.hdr-title{font-family:'Playfair Display',Georgia,serif;font-size:1rem;color:white;font-weight:700}
.hdr-right{font-size:0.78rem;color:rgba(255,255,255,0.5)}
.hdr-right a{color:rgba(255,255,255,0.5);text-decoration:none} .hdr-right a:hover{color:white}
.main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3rem 1.5rem}
.eyebrow{font-size:0.72rem;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#0070CC;margin-bottom:0.5rem}
h1{font-family:'Playfair Display',Georgia,serif;font-size:1.75rem;font-weight:700;color:#002A5C;text-align:center;margin-bottom:0.4rem}
.sub{font-size:0.9rem;color:#888;margin-bottom:2.5rem;text-align:center}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1.5rem;max-width:1040px;width:100%}
.card{background:white;border-radius:14px;padding:2rem 1.75rem;border:2px solid #E0EAF4;text-decoration:none;color:inherit;transition:all 0.18s;display:flex;flex-direction:column;gap:0.75rem}
.card:hover{border-color:#004080;box-shadow:0 8px 32px rgba(0,64,128,0.12);transform:translateY(-2px)}
.card-tag{font-size:0.65rem;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;padding:3px 10px;border-radius:20px;align-self:flex-start}
.tag-basic{background:#DBEAFE;color:#1565C0}
.tag-ext{background:#EDE9FE;color:#6D28D9}
.card-title{font-family:'Playfair Display',Georgia,serif;font-size:1.15rem;font-weight:700;color:#002A5C}
.card-desc{font-size:0.85rem;color:#666;line-height:1.6}
.card-steps{margin-top:0.25rem}
.card-step{font-size:0.78rem;color:#888;padding:0.18rem 0;display:flex;align-items:center;gap:0.4rem}
.card-step::before{content:'›';color:#0070CC;font-weight:600}
.card-arrow{margin-top:0.75rem;font-size:0.82rem;font-weight:600;color:#004080;align-self:flex-end}
.card.ext{border-color:#E9D5FF} .card.ext:hover{border-color:#7C3AED;box-shadow:0 8px 32px rgba(124,58,237,0.12)}
.card.ext .card-arrow{color:#6D28D9}
.tag-voice{background:#D1FAE5;color:#047857}
.card.voice{border-color:#A7F3D0} .card.voice:hover{border-color:#059669;box-shadow:0 8px 32px rgba(5,150,105,0.12)}
.card.voice .card-arrow{color:#047857}
.tag-agentic{background:#FEF3C7;color:#92400E}
.card.agentic{border-color:#FCD34D} .card.agentic:hover{border-color:#B45309;box-shadow:0 8px 32px rgba(180,83,9,0.12)}
.card.agentic .card-arrow{color:#92400E}
</style></head><body>
<div class="hdr">
  <div class="hdr-brand">
    <svg width="32" height="32" viewBox="0 0 44 44" fill="none"><circle cx="22" cy="22" r="19.5" stroke="white" stroke-width="2"/><ellipse cx="22" cy="22" rx="19.5" ry="8" stroke="white" stroke-width="1.3"/><ellipse cx="22" cy="22" rx="10.5" ry="19.5" stroke="white" stroke-width="1.3"/><line x1="2.5" y1="22" x2="41.5" y2="22" stroke="white" stroke-width="1.3"/><line x1="22" y1="2.5" x2="22" y2="41.5" stroke="white" stroke-width="1.3"/></svg>
    <div class="hdr-title">Sustainability Strategy Compass</div>
  </div>
  <div class="hdr-right">Welcome, ${username} &nbsp;·&nbsp; <a href="/logout">Sign out</a></div>
</div>
<div class="main">
  <div class="eyebrow">AcpitConsulting · Executive Education</div>
  <h1>Choose your programme version</h1>
  <p class="sub">Select the version assigned by your instructor.</p>
  <div class="cards">
    <a class="card" href="/basic">
      <span class="card-tag tag-basic">Standard</span>
      <div class="card-title">Sustainability Strategy Compass</div>
      <div class="card-desc">A focused four-stage analysis from stakeholder mapping through NPV+ valuation to AI-generated executive reports.</div>
      <div class="card-steps">
        <div class="card-step">Q1 · Stakeholder analysis</div>
        <div class="card-step">Q2 · Strategic lever selection</div>
        <div class="card-step">Q3 · NPV+ financial model</div>
        <div class="card-step">AI Strategic Advisor &amp; CFO Report</div>
      </div>
      <div class="card-arrow">Start Standard →</div>
    </a>
    <a class="card ext" href="/extended">
      <span class="card-tag tag-ext">Extended</span>
      <div class="card-title">Deep Strategy Analysis</div>
      <div class="card-desc">An extended deep-dive adding market context, industry sustainability track record, and a detailed triple-win strategic opportunity analysis.</div>
      <div class="card-steps">
        <div class="card-step">Market context &amp; industry track record</div>
        <div class="card-step">Q1 · Stakeholder analysis</div>
        <div class="card-step">Q2 · Triple-win strategic opportunity</div>
        <div class="card-step">Q3 · NPV+ financial model</div>
        <div class="card-step">AI Strategic Advisor &amp; CFO Report</div>
      </div>
      <div class="card-arrow">Start Extended →</div>
    </a>
    <a class="card voice" href="/voice">
      <span class="card-tag tag-voice">Voice · Beta</span>
      <div class="card-title">Compass with AI Coach</div>
      <div class="card-desc">The standard four-stage analysis, guided by a voice-enabled AI coach that interviews your team, drafts your answers for you to approve, and challenges weak reasoning.</div>
      <div class="card-steps">
        <div class="card-step">Speak your answers or type them</div>
        <div class="card-step">Coach asks follow-up questions</div>
        <div class="card-step">Drafted answers you accept or edit</div>
        <div class="card-step">AI Strategic Advisor &amp; CFO Report</div>
      </div>
      <div class="card-arrow">Start with Coach →</div>
    </a>
  </div>
</div>
</body></html>`;
}

// ── START ──────────────────────────────────────────────────────────────────

initDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch(e => {
  console.error('DB init failed:', e);
  process.exit(1);
});

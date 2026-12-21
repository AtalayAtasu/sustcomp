// Admin console: compact tables, with each account's controls in a side drawer.
// Every action posts to the same /admin routes as before; this file only renders the page.

function renderAdmin({ cohorts, users, submissions, msg, monthSpendUsd, PRODUCTS, htmlEsc, fmtDt, DEMO_LIMIT_EUR, USD_PER_EUR, TERMS_VERSION, TERMS_SHA256 }) {
  const e = htmlEsc;
  const now = Date.now(), DAY = 864e5;
  const eur = (usd) => Number(usd || 0) / USD_PER_EUR;
  const money = (v) => '€' + v.toFixed(2);
  const ago = (ts) => {
    if (!ts) return '—';
    const d = (now - new Date(ts)) / DAY;
    if (d < 1 / 24) return 'just now';
    if (d < 1) return Math.round(d * 24) + ' h ago';
    if (d < 30) return Math.round(d) + ' d ago';
    return fmtDt(ts).split(',')[0];
  };
  const productChip = (p) => { const x = PRODUCTS[p] || PRODUCTS.sustcomp; return `<span class="chip" style="background:${x.bg};color:${x.fg}">${x.label}</span>`; };

  // Status of each account, used for the badge, the filter and the overview
  const status = (u) => {
    const left = (new Date(u.expires_at) - now) / DAY;
    if (left < 0) return { key: 'expired', label: 'Expired', cls: 'st-bad' };
    if (!u.last_login) return { key: 'never', label: 'Never signed in', cls: 'st-warn', left };
    if (left <= 7) return { key: 'expiring', label: `Expires in ${Math.max(1, Math.ceil(left))} d`, cls: 'st-warn', left };
    return { key: 'active', label: `Active · ${Math.round(left)} d left`, cls: 'st-ok', left };
  };
  const demoCost = (u) => (u.demo_cost !== undefined && u.demo_cost !== null ? u.demo_cost : u.ai_cost); // spend since the last reset
  const demoPct = (u) => Math.min(1, eur(demoCost(u)) / DEMO_LIMIT_EUR);

  // ── Overview numbers and attention list
  const active = users.filter((u) => new Date(u.expires_at) > now);
  const demos = active.filter((u) => u.is_demo);
  const expiring = active.filter((u) => (new Date(u.expires_at) - now) / DAY <= 7);
  const subsWeek = submissions.filter((s) => now - new Date(s.submitted_at) < 7 * DAY).length;
  const attention = [];
  for (const u of demos) {
    if (!u.terms_at) attention.push({ id: u.id, text: `${e(u.username)}: demo terms not yet accepted`, kind: 'warn' });
    if (demoPct(u) >= 0.8) attention.push({ id: u.id, text: `${e(u.username)}: demo AI budget ${Math.round(demoPct(u) * 100)}% used`, kind: demoPct(u) >= 1 ? 'bad' : 'warn' });
  }
  for (const u of expiring) attention.push({ id: u.id, text: `${e(u.username)}: access ends ${fmtDt(u.expires_at)}`, kind: 'warn' });
  const failedMail = submissions.filter((s) => s.email_status === 'failed');
  if (failedMail.length) attention.push({ tab: 'submissions', text: `${failedMail.length} submission email${failedMail.length > 1 ? 's' : ''} failed to send`, kind: 'bad' });

  // ── Accounts table rows
  const userRows = users.map((u) => {
    const st = status(u);
    const org = u.licensee || u.cohort_name || '';
    const spend = eur(u.ai_cost);
    const spendCell = u.is_demo
      ? `<div class="spend"><span>${money(eur(demoCost(u)))} / €${DEMO_LIMIT_EUR.toFixed(0)}</span><i><b style="width:${Math.round(demoPct(u) * 100)}%" class="${demoPct(u) >= 0.8 ? 'hot' : ''}"></b></i></div>`
      : (spend > 0 ? money(spend) : '<span class="muted">—</span>');
    const search = [u.username, org, u.product, u.cohort_name].join(' ').toLowerCase();
    return `<tr class="row" data-id="${u.id}" data-product="${e(u.product || 'sustcomp')}" data-status="${st.key}" data-search="${e(search)}">
      <td><b>${e(u.username)}</b> ${productChip(u.product)}${u.is_demo ? ' <span class="chip demo">Demo</span>' : ''}</td>
      <td>${org ? e(org) : '<span class="muted">—</span>'}</td>
      <td><span class="st ${st.cls}">${st.label}</span></td>
      <td title="${fmtDt(u.last_login)}">${ago(u.last_login)}</td>
      <td class="num">${spendCell}</td>
      <td class="r"><button class="btn sm" type="button" data-open="${u.id}">Manage</button></td>
    </tr>`;
  }).join('') || `<tr><td colspan="6" class="empty">No accounts yet</td></tr>`;

  // ── One drawer per account (hidden until opened)
  const drawers = users.map((u) => {
    const st = status(u);
    const isR = u.product === 'agentr';
    return `<section class="drawer-body" data-for="${u.id}" hidden>
      <header><div><h2>${e(u.username)}</h2><div class="chips">${productChip(u.product)}${u.is_demo ? ' <span class="chip demo">Demo</span>' : ''} <span class="st ${st.cls}">${st.label}</span></div></div><button class="x" type="button" data-close aria-label="Close">×</button></header>

      <h3>Access</h3>
      <p class="kv"><span>Expires</span><b>${fmtDt(u.expires_at)}</b></p>
      <form method="POST" action="/admin/users/${u.id}/expiry" class="inline"><button class="btn sm" name="add_days" value="7">+7 days</button><button class="btn sm" name="add_days" value="30">+30 days</button></form>
      <form method="POST" action="/admin/users/${u.id}/expiry" class="inline"><input type="datetime-local" name="expires_at" value="${new Date(u.expires_at).toISOString().slice(0, 16)}"><button class="btn sm">Set date</button></form>

      <h3>Sign-in</h3>
      <p class="kv"><span>Password</span>${u.password_plain ? `<code>${e(u.password_plain)}</code> <button class="link" type="button" data-copy="${e(u.password_plain)}">copy</button>` : '<span class="muted" title="Set before passwords were stored readably">not stored</span>'}</p>
      <form method="POST" action="/admin/users/${u.id}/password" class="inline" data-confirm="Set a new password for ${e(u.username)}? Their old password stops working."><input type="text" name="password" placeholder="New password" required><button class="btn sm">Set</button></form>

      ${isR ? `<h3>Licence</h3>
      <form method="POST" action="/admin/users/${u.id}/licence" class="stack">
        <label>Licensed to<input type="text" name="licensee" value="${e(u.licensee || '')}" placeholder="Organisation name"></label>
        <label class="check"><input type="checkbox" name="is_demo" value="1"${u.is_demo ? ' checked' : ''}> Demo account (accepts evaluation terms, €${DEMO_LIMIT_EUR.toFixed(0)} AI budget)</label>
        <div><button class="btn sm">Save licence</button></div>
      </form>
      ${u.is_demo ? `<p class="kv"><span>Terms</span>${u.terms_at ? `<b class="ok">Accepted ${fmtDt(u.terms_at)}</b>` : '<b class="warn">Not yet accepted</b>'}</p>
      <p class="kv"><span>AI budget</span><span class="spend wide"><span>${money(eur(demoCost(u)))} of €${DEMO_LIMIT_EUR.toFixed(0)}</span><i><b style="width:${Math.round(demoPct(u) * 100)}%" class="${demoPct(u) >= 0.8 ? 'hot' : ''}"></b></i></span></p>` : ''}` : ''}

      <h3>Activity</h3>
      <p class="kv"><span>Cohort</span>${u.cohort_name ? e(u.cohort_name) : '<span class="muted">none</span>'}</p>
      <p class="kv"><span>Last sign-in</span>${fmtDt(u.last_login)}</p>
      <p class="kv"><span>AI use</span>${u.ai_calls || 0} calls · ${money(eur(u.ai_cost))} ($${Number(u.ai_cost || 0).toFixed(2)})</p>
      <p class="kv"><span>Work in progress</span><a href="/admin/draft/${encodeURIComponent(u.username)}" target="_blank" class="link">view saved draft ↗</a></p>

      <h3>Product</h3>
      <form method="POST" action="/admin/users/${u.id}/product" class="inline"><select name="product">${Object.entries(PRODUCTS).map(([k, p]) => `<option value="${k}"${(u.product || 'sustcomp') === k ? ' selected' : ''}>${p.label}</option>`).join('')}</select><button class="btn sm">Switch</button></form>

      <h3 class="danger-h">Danger zone</h3>
      <form method="POST" action="/admin/users/${u.id}/reset" class="inline" data-confirm="Fresh start for ${e(u.username)}? This deletes the selected saved case and signs the account out. For AgentR it also resets the demo budget, deletes the account's AgentR submissions and asks for the terms to be accepted again (earlier acceptances stay in the legal log). This cannot be undone.">
        <select name="version"><option value="agentr"${isR ? ' selected' : ''}>AgentR</option><option value="agentic"${u.product === 'agentzero' ? ' selected' : ''}>AgentZero</option><option value="basic"${u.product === 'sustcomp' ? ' selected' : ''}>Standard</option><option value="extended">Extended</option><option value="voice">AI Coach</option><option value="all">All versions</option></select>
        <button class="btn sm warn">Reset progress</button></form>
      <form method="POST" action="/admin/users/${u.id}/delete" class="inline" data-confirm="Delete ${e(u.username)}? The account is removed; submitted reports are kept."><button class="btn sm bad">Delete account</button></form>
    </section>`;
  }).join('');

  // ── New account drawer
  const defaultExpiry = (days) => { const d = new Date(now + days * DAY); return d.toISOString().slice(0, 16); };
  const cohortOptions = cohorts.map((c) => `<option value="${c.id}">${e(c.name)}</option>`).join('');
  const newAccount = `<section class="drawer-body" data-for="new" hidden>
    <header><div><h2>New account</h2><div class="chips muted">Start from a preset, then adjust.</div></div><button class="x" type="button" data-close aria-label="Close">×</button></header>
    <div class="presets"><button type="button" class="btn sm" data-preset="demo">AgentR demo</button><button type="button" class="btn sm" data-preset="client">AgentR client</button><button type="button" class="btn sm" data-preset="class">Classroom account</button></div>
    <form method="POST" action="/admin/users" class="stack" id="newform">
      <label>Product<select name="product" id="np"><option value="agentr">AgentR</option><option value="agentzero">AgentZero</option><option value="sustcomp">SustComp (standard)</option></select></label>
      <label>Username<input type="text" name="username" required placeholder="e.g. acme-demo"></label>
      <label>Password<input type="text" name="password" required placeholder="Set a password"></label>
      <label>Access expires<input type="datetime-local" name="expires_at" id="nx" value="${defaultExpiry(14)}" required></label>
      <label>Cohort (AI key)<select name="cohort_id"><option value="">— none —</option>${cohortOptions}</select></label>
      <div class="ronly"><label>Licensed to<input type="text" name="licensee" placeholder="Organisation name"></label>
      <label class="check"><input type="checkbox" name="is_demo" value="1" id="nd" checked> Demo account (accepts evaluation terms, €${DEMO_LIMIT_EUR.toFixed(0)} AI budget)</label></div>
      <div><button class="btn primary">Create account</button></div>
    </form>
  </section>`;

  // ── Submissions
  const subRows = submissions.map((s) => {
    const agentic = s.version === 'agentzero' || s.version === 'agentr';
    const vp = s.version === 'agentr' ? 'agentr' : s.version === 'agentzero' ? 'agentzero' : 'sustcomp';
    const vlabel = s.version === 'agentr' ? 'AgentR' : s.version === 'agentzero' ? 'AgentZero' : s.version === 'extended' ? 'Extended' : 'Standard';
    const open = agentic ? `/admin/submissions/${s.id}/report` : s.version === 'extended' ? `/admin/submissions/${s.id}/complete-ext` : `/admin/submissions/${s.id}/complete`;
    const search = [s.username, s.group_name, s.challenge_name, s.cohort_name, vlabel].join(' ').toLowerCase();
    return `<tr class="srow" data-product="${vp}" data-search="${e(search)}">
      <td><b>${e(s.username)}</b> <span class="chip" style="background:${PRODUCTS[vp].bg};color:${PRODUCTS[vp].fg}">${vlabel}</span></td>
      <td>${e([s.group_name, s.challenge_name].filter(Boolean).join(' · ') || '—')}</td>
      <td title="${fmtDt(s.submitted_at)}">${ago(s.submitted_at)}</td>
      <td>${s.email_status === 'failed' ? `<form method="POST" action="/admin/submissions/${s.id}/resend-email" class="inline"><span class="bad" title="${e(s.email_error || '')}">Email failed</span><button class="link">retry</button></form>` : s.email_status === 'sent' ? '<span class="muted">sent</span>' : '<span class="muted">pending</span>'}</td>
      <td class="r"><a class="btn sm primary" href="${open}" target="_blank">Open</a>
        <details class="menu"><summary class="btn sm" aria-label="More actions">⋯</summary><div class="pop">
          <a href="/admin/submissions/${s.id}/report" target="_blank">${agentic ? 'Board memo' : 'CFO report'}</a>
          ${agentic ? `<a href="/admin/submissions/${s.id}/presentation" target="_blank">Presentation deck</a>` : ''}
          ${s.email_status !== 'failed' ? `<form method="POST" action="/admin/submissions/${s.id}/resend-email"><button>Resend email</button></form>` : ''}
          ${agentic ? `<form method="POST" action="/admin/submissions/${s.id}/load-demo" class="loaddemo" data-confirm="Load this case into the chosen account? Its current draft is replaced."><span>Load as demo into</span><select name="user_id" required><option value="">choose account…</option>${users.filter((x) => x.product === 'agentzero' || x.product === 'agentr').map((x) => `<option value="${x.id}">${e(x.username)} (${PRODUCTS[x.product].label})</option>`).join('')}</select><button>Load</button></form>` : ''}
          <form method="POST" action="/admin/submissions/${s.id}/delete" data-confirm="Delete this submission? This cannot be undone."><button class="bad">Delete submission</button></form>
        </div></details></td>
    </tr>`;
  }).join('') || `<tr><td colspan="5" class="empty">No submissions yet</td></tr>`;

  // ── Cohorts
  const cohortRows = cohorts.map((c) => `<tr>
      <td><b>${e(c.name)}</b></td><td class="mono">${c.api_key ? '••••' + e(c.api_key.slice(-4)) : '—'}</td><td>${c.user_count}</td><td>${fmtDt(c.created_at).split(',')[0]}</td>
      <td class="r"><form method="POST" action="/admin/cohorts/${c.id}/delete" class="inline" data-confirm="Delete cohort ${e(c.name)}? Its accounts lose their AI key until moved to another cohort."><button class="btn sm bad">Delete</button></form></td></tr>`).join('')
    || `<tr><td colspan="5" class="empty">No cohorts yet</td></tr>`;

  const msgText = msg ? decodeURIComponent(msg) : '';
  const kpi = (label, value, sub, tab) => `<button class="kpi" type="button" ${tab ? `data-tab="${tab}"` : ''}><span>${label}</span><b>${value}</b><em>${sub || ''}</em></button>`;

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Admin · Sustainability and Resilience Compass</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
:root{--ink:#10191b;--muted:#5b6b6e;--line:#e3eaea;--bg:#f4f7f7;--teal:#0d3b40;--or:#ff6a3d;--ord:#c2410c;--ok:#15803d;--bad:#b42318}
body{font:14px/1.45 Inter,system-ui,sans-serif;color:var(--ink);background:var(--bg)}
a{color:inherit}
.top{display:flex;align-items:center;gap:14px;padding:0 24px;height:56px;background:var(--teal);color:#eaf6f5;position:sticky;top:0;z-index:20}
.brand{display:flex;align-items:center;gap:9px;font:700 14px 'Space Grotesk',sans-serif}
.brand i{display:grid;place-items:center;width:28px;height:28px;border-radius:7px;background:var(--or);color:#fff;font-style:normal}
.tabs{display:flex;gap:2px;margin-left:18px;height:100%}
.tabs button{background:none;border:0;color:#bfe0dd;font:500 14px Inter,sans-serif;padding:0 14px;cursor:pointer;border-bottom:3px solid transparent}
.tabs button.on{color:#fff;border-bottom-color:var(--or)}
.tabs button small{opacity:.7;margin-left:4px}
.top .right{margin-left:auto;display:flex;gap:16px;font-size:13px}
.top .right a{color:#bfe0dd;text-decoration:none}.top .right a:hover{color:#fff}
main{max-width:1180px;margin:0 auto;padding:22px 24px 60px}
.toast{background:#ecfdf3;border:1px solid #abefc6;color:#085d3a;border-radius:10px;padding:10px 14px;margin-bottom:16px;display:flex;justify-content:space-between;gap:10px}
.toast.err{background:#fef3f2;border-color:#fecdca;color:var(--bad)}
.toast button{background:none;border:0;cursor:pointer;color:inherit;font-size:16px}
.panel{background:#fff;border:1px solid var(--line);border-radius:14px}
.bar{display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.bar input[type=search]{flex:1;min-width:180px;max-width:300px}
.seg{display:flex;border:1px solid var(--line);border-radius:9px;overflow:hidden}
.seg button{background:#fff;border:0;padding:6px 11px;font:500 13px Inter,sans-serif;color:var(--muted);cursor:pointer;border-right:1px solid var(--line)}
.seg button:last-child{border-right:0}.seg button.on{background:var(--teal);color:#fff}
input,select{font:inherit;border:1px solid #cfdada;border-radius:8px;padding:6px 9px;background:#fff;color:var(--ink)}
table{width:100%;border-collapse:collapse}
th{font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);text-align:left;padding:9px 14px;border-bottom:1px solid var(--line);background:#fafcfc}
td{padding:10px 14px;border-bottom:1px solid #eef3f3;vertical-align:middle}
tr:last-child td{border-bottom:0}
tr.row{cursor:pointer}tr.row:hover,tr.srow:hover{background:#f7fbfb}
.r{text-align:right;white-space:nowrap}.num{font-variant-numeric:tabular-nums}.mono{font-family:ui-monospace,monospace;color:var(--muted)}
.empty{text-align:center;color:var(--muted);padding:26px}.muted{color:var(--muted)}
.chip{display:inline-block;font-size:11px;font-weight:600;border-radius:99px;padding:1px 8px;vertical-align:1px}
.chip.demo{background:#fff1eb;color:var(--ord);border:1px solid #ffd3c2}
.st{font-size:12px;font-weight:600;border-radius:99px;padding:2px 9px;white-space:nowrap}
.st-ok{background:#ecfdf3;color:var(--ok)}.st-warn{background:#fff6ed;color:var(--ord)}.st-bad{background:#fef3f2;color:var(--bad)}
.spend{display:inline-flex;flex-direction:column;gap:3px;min-width:110px}.spend span{font-size:12.5px}
.spend i{display:block;height:5px;background:#e6eeee;border-radius:9px;overflow:hidden}.spend i b{display:block;height:100%;background:var(--teal)}.spend i b.hot{background:var(--or)}
.spend.wide{min-width:200px}
.btn{display:inline-flex;align-items:center;gap:6px;font:500 13px Inter,sans-serif;border:1px solid #cfdada;background:#fff;color:var(--ink);border-radius:8px;padding:6px 12px;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover{border-color:var(--teal)}.btn.sm{padding:4px 10px;font-size:12.5px}
.btn.primary{background:var(--teal);border-color:var(--teal);color:#fff}
.btn.warn{color:var(--ord);border-color:#fbc4a6}.btn.bad{color:var(--bad);border-color:#fecdca}
.link{background:none;border:0;color:var(--teal);text-decoration:underline;cursor:pointer;font:inherit}
.kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}
@media(max-width:900px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
.kpi{text-align:left;background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;cursor:pointer;font:inherit;color:inherit}
.kpi:hover{border-color:#9ccfca}.kpi span{display:block;font-size:12px;color:var(--muted)}.kpi b{display:block;font:700 26px 'Space Grotesk',sans-serif;margin-top:2px}.kpi em{font-style:normal;font-size:12px;color:var(--muted)}
.att h2{font:600 15px 'Space Grotesk',sans-serif;padding:14px 16px;border-bottom:1px solid var(--line)}
.att li{list-style:none;display:flex;gap:10px;align-items:center;padding:10px 16px;border-bottom:1px solid #eef3f3}
.att li:last-child{border-bottom:0}.att li i{width:8px;height:8px;border-radius:50%;background:var(--or);flex:none}.att li.bad i{background:var(--bad)}
.att li button{margin-left:auto}
.inline{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 6px 4px 0}
.stack{display:grid;gap:10px}.stack label{display:grid;gap:4px;font-size:12.5px;color:var(--muted)}
.stack label.check{display:flex;gap:8px;align-items:center;color:var(--ink);font-size:13px}
.menu{display:inline-block;position:relative}.menu summary{list-style:none}.menu summary::-webkit-details-marker{display:none}
.pop{position:absolute;right:0;top:calc(100% + 4px);background:#fff;border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 30px rgba(16,25,27,.14);padding:6px;min-width:250px;z-index:15;display:grid;text-align:left}
.pop a,.pop button{display:block;width:100%;text-align:left;background:none;border:0;padding:8px 10px;border-radius:7px;font:inherit;color:var(--ink);text-decoration:none;cursor:pointer}
.pop a:hover,.pop button:hover{background:#f2f7f7}.pop .bad{color:var(--bad)}
.pop form{margin:0}.loaddemo{display:grid;gap:5px;padding:8px 10px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:4px 0}
.loaddemo span{font-size:12px;color:var(--muted)}.loaddemo button{border:1px solid #cfdada!important;text-align:center!important}
.bad{color:var(--bad)}.ok{color:var(--ok)}.warn{color:var(--ord)}
.scrim{position:fixed;inset:0;background:rgba(10,30,33,.35);z-index:30}
.drawer{position:fixed;top:0;right:0;bottom:0;width:min(440px,100vw);background:#fff;z-index:31;box-shadow:-12px 0 40px rgba(0,0,0,.18);overflow:auto;padding:0 22px 30px}
.drawer header{position:sticky;top:0;background:#fff;display:flex;justify-content:space-between;align-items:flex-start;padding:18px 0 12px;border-bottom:1px solid var(--line);margin-bottom:4px;z-index:2}
.drawer h2{font:700 20px 'Space Grotesk',sans-serif}.drawer .chips{margin-top:5px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.drawer h3{font:600 12px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:18px 0 8px}
.drawer h3.danger-h{color:var(--bad);border-top:1px solid var(--line);padding-top:16px}
.kv{display:flex;gap:10px;align-items:center;margin:4px 0;flex-wrap:wrap}.kv>span:first-child{width:118px;color:var(--muted);font-size:13px}
.kv code{background:#f2f6f6;border-radius:6px;padding:2px 7px}
.x{background:none;border:0;font-size:26px;line-height:1;cursor:pointer;color:var(--muted)}
.presets{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}
.view[hidden],.drawer[hidden],.scrim[hidden]{display:none}
</style></head><body>
<div class="top">
  <div class="brand"><i>R</i>Sustainability and Resilience Compass · Admin</div>
  <nav class="tabs" role="tablist">
    <button data-tab="overview">Overview</button>
    <button data-tab="accounts">Accounts<small>${users.length}</small></button>
    <button data-tab="submissions">Submissions<small>${submissions.length}</small></button>
    <button data-tab="cohorts">Cohorts<small>${cohorts.length}</small></button>
  </nav>
  <div class="right"><a href="/admin/terms-log.csv" title="Download every evaluation-terms acceptance (kept even after resets and account deletion)">Terms log ↓</a><a href="/admin/test-email" title="Send a test email to check delivery">Test email</a><a href="/admin/logout">Sign out</a></div>
</div>
<main>
  ${msgText ? `<div class="toast${/^error/i.test(msgText) ? ' err' : ''}" id="toast"><span>${e(msgText)}</span><button type="button" onclick="this.parentNode.remove()" aria-label="Dismiss">×</button></div>` : ''}

  <section class="view" data-view="overview">
    <div class="kpis">
      ${kpi('Active accounts', active.length, `${users.length - active.length} expired`, 'accounts')}
      ${kpi('Demos in progress', demos.length, `${demos.filter((u) => !u.terms_at).length} awaiting terms`, 'accounts')}
      ${kpi('Expiring within 7 days', expiring.length, 'extend from the account', 'accounts')}
      ${kpi('Submissions this week', subsWeek, `${submissions.length} in total`, 'submissions')}
      ${kpi('AI spend this month', money(eur(monthSpendUsd)), 'all accounts, at list prices')}
    </div>
    <div class="panel att"><h2>Needs attention</h2>
      ${attention.length ? `<ul>${attention.map((a) => `<li class="${a.kind}"><i></i><span>${a.text}</span>${a.id ? `<button class="btn sm" type="button" data-open="${a.id}">Manage</button>` : `<button class="btn sm" type="button" data-tab="${a.tab}">View</button>`}</li>`).join('')}</ul>` : '<p class="empty">Nothing needs your attention.</p>'}
    </div>
    <div class="panel"><h2>Evaluation terms record</h2>
      <p class="kv"><span>Current version</span><code>${e(TERMS_VERSION)}</code></p>
      <p class="kv"><span>Fingerprint</span><a class="link" href="/admin/terms-text/${e(TERMS_SHA256 || '')}" target="_blank" title="Open the exact archived wording">${e(String(TERMS_SHA256 || '').slice(0, 16))}… ↗</a></p>
      <p class="kv"><span>Acceptance log</span><a class="link" href="/admin/terms-log.csv">Download CSV ↓</a><span class="muted">every acceptance with date, IP and browser; never deleted by resets</span></p>
    </div>
  </section>

  <section class="view" data-view="accounts" hidden>
    <div class="panel">
      <div class="bar">
        <input type="search" id="q" placeholder="Search accounts or organisations">
        <div class="seg" id="fp"><button class="on" data-v="">All</button><button data-v="agentr">AgentR</button><button data-v="agentzero">AgentZero</button><button data-v="sustcomp">SustComp</button></div>
        <select id="fs"><option value="">Any status</option><option value="active">Active</option><option value="expiring">Expiring ≤ 7 d</option><option value="never">Never signed in</option><option value="expired">Expired</option></select>
        <button class="btn primary" type="button" data-open="new" style="margin-left:auto">+ New account</button>
      </div>
      <table><thead><tr><th>Account</th><th>Organisation</th><th>Status</th><th>Last active</th><th>AI spend</th><th></th></tr></thead><tbody id="ut">${userRows}</tbody></table>
    </div>
  </section>

  <section class="view" data-view="submissions" hidden>
    <div class="panel">
      <div class="bar">
        <input type="search" id="sq" placeholder="Search submissions">
        <div class="seg" id="sp"><button class="on" data-v="">All</button><button data-v="agentr">AgentR</button><button data-v="agentzero">AgentZero</button><button data-v="sustcomp">SustComp</button></div>
      </div>
      <table><thead><tr><th>Account</th><th>Case</th><th>Submitted</th><th>Email</th><th></th></tr></thead><tbody id="stb">${subRows}</tbody></table>
    </div>
  </section>

  <section class="view" data-view="cohorts" hidden>
    <div class="panel">
      <form method="POST" action="/admin/cohorts" class="bar"><input type="text" name="name" placeholder="New cohort name" required><input type="text" name="api_key" placeholder="Anthropic API key (sk-ant-…)" required style="flex:1"><button class="btn primary">Create cohort</button></form>
      <table><thead><tr><th>Cohort</th><th>AI key</th><th>Accounts</th><th>Created</th><th></th></tr></thead><tbody>${cohortRows}</tbody></table>
    </div>
  </section>
</main>

<div class="scrim" hidden></div>
<aside class="drawer" hidden aria-label="Account details">${drawers}${newAccount}</aside>

<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  // Tabs (remembered in the address)
  function show(tab){$$('.view').forEach(function(v){v.hidden=v.dataset.view!==tab});$$('.tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===tab)});history.replaceState(null,'','#'+tab);sessionStorage.setItem('adm_tab',tab);}
  document.addEventListener('click',function(ev){var t=ev.target.closest('[data-tab]');if(t){show(t.dataset.tab);}});
  function fromHash(){var h=(location.hash||'').slice(1);if($('.view[data-view="'+h+'"]'))show(h);}
  window.addEventListener('hashchange',fromHash);
  var start=(location.hash||'').slice(1)||sessionStorage.getItem('adm_tab')||'overview';
  show($('.view[data-view="'+start+'"]')?start:'overview');
  // Drawer
  var scrim=$('.scrim'),drawer=$('.drawer');
  function open(id){$$('.drawer-body').forEach(function(d){d.hidden=d.dataset.for!==String(id)});drawer.hidden=false;scrim.hidden=false;sessionStorage.setItem('adm_open',id);}
  function close(){drawer.hidden=true;scrim.hidden=true;sessionStorage.removeItem('adm_open');}
  document.addEventListener('click',function(ev){
    var o=ev.target.closest('[data-open]');if(o){ev.stopPropagation();open(o.dataset.open);return;}
    if(ev.target.closest('[data-close]')||ev.target===scrim){close();return;}
    var row=ev.target.closest('tr.row');if(row&&!ev.target.closest('button,a,form')){open(row.dataset.id);}
    var c=ev.target.closest('[data-copy]');if(c){navigator.clipboard&&navigator.clipboard.writeText(c.dataset.copy);c.textContent='copied';setTimeout(function(){c.textContent='copy'},1200);}
    $$('details.menu[open]').forEach(function(d){if(!d.contains(ev.target))d.removeAttribute('open')});
  });
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape')close();});
  // After an action the page reloads: reopen the account you were working on
  var last=sessionStorage.getItem('adm_open');if(last&&${msgText ? 'true' : 'false'}&&$('.drawer-body[data-for="'+last+'"]')&&last!=='new')open(last);else sessionStorage.removeItem('adm_open');
  // Confirmations
  document.addEventListener('submit',function(ev){var m=ev.target.dataset.confirm;if(m&&!confirm(m))ev.preventDefault();},true);
  // Filters
  function filt(rows,q,prod,st){rows.forEach(function(r){var ok=(!q||r.dataset.search.indexOf(q)>=0)&&(!prod||r.dataset.product===prod)&&(!st||r.dataset.status===st);r.hidden=!ok;});}
  function seg(id,cb){$$('#'+id+' button').forEach(function(b){b.addEventListener('click',function(){$$('#'+id+' button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');cb();});});}
  function segv(id){var b=$('#'+id+' button.on');return b?b.dataset.v:'';}
  function fu(){filt($$('#ut tr.row'),$('#q').value.trim().toLowerCase(),segv('fp'),$('#fs').value);}
  function fsub(){filt($$('#stb tr.srow'),$('#sq').value.trim().toLowerCase(),segv('sp'),'');}
  $('#q').addEventListener('input',fu);$('#fs').addEventListener('change',fu);seg('fp',fu);
  $('#sq').addEventListener('input',fsub);seg('sp',fsub);
  // New account presets
  var np=$('#np'),nx=$('#nx'),nd=$('#nd');
  function days(n){var d=new Date(Date.now()+n*864e5);return d.toISOString().slice(0,16);}
  function sync(){$('.ronly').hidden=np.value!=='agentr';}
  np.addEventListener('change',sync);
  $$('[data-preset]').forEach(function(b){b.addEventListener('click',function(){var p=b.dataset.preset;
    if(p==='demo'){np.value='agentr';nd.checked=true;nx.value=days(14);}
    if(p==='client'){np.value='agentr';nd.checked=false;nx.value=days(365);}
    if(p==='class'){np.value='agentzero';nd.checked=false;nx.value=days(7);}
    sync();});});
  sync();
})();
</script>
</body></html>`;
}

module.exports = { renderAdmin };

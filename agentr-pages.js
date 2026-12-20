// Public pages for AgentR: landing, route ("table of contents") and sign-in.
// AgentR is the resilience edition of the Strategy Compass; AgentZero has its own pages in server.js.

const FRAMEWORK_LINE = 'A structured framework built on decades of partnerships with industry and exchanges with thousands of executives, now run by a panel of AI agents.';

const STEPS = [
  ['0', 'Brief', 'Who you are and what your sustainability and resilience challenge is. The Profile Agent researches your organisation and you confirm the facts.'],
  ['1', 'Why it matters', 'Four stakeholder agents bring the pressures that can move your financials, including physical climate risk. You keep what matters and choose the focal challenge.'],
  ['2', "What we'll do", 'Strategy options, each with <span class="r">a proof-of-concept segment and a climate resilience check</span>. Lever agents test cost, willingness to pay and new markets; a Resilience Agent and a Challenger look for the weak spots.'],
  ['3', 'Why it pays', 'The NPV+ model with stakeholder value, then <span class="r">the same case under climate stress</span>. A CFO Agent pushes back on any number an auditor would question.'],
  ['4', 'Boardroom', 'Pitch to the CEO Agent, answer its questions, get a verdict. Leave with a board memo and a presentation.'],
];

const HEAD = (title) => `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
body{font-family:Inter,system-ui,sans-serif;color:#10191b;background:#fff;overflow-x:clip}
a{color:inherit}
h1,h2,h3{font-family:'Space Grotesk',Inter,sans-serif;line-height:1.06}
.top{display:flex;align-items:center;gap:10px;padding:16px max(5vw,16px);background:#0a2c30;color:#eaf6f5}
.brand{display:flex;align-items:center;gap:9px;font:700 14px 'Space Grotesk',sans-serif;letter-spacing:.02em;text-decoration:none}
.brand b{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#ff6a3d;color:#fff;font-size:16px}
.top nav{margin-left:auto;display:flex;gap:16px;font-size:14px}
.top nav a{text-decoration:none;color:#bfe0dd}.top nav a:hover{color:#fff}
.hero{position:relative;overflow:hidden;padding:clamp(40px,7vw,96px) max(5vw,16px) clamp(48px,7vw,90px);
  background:radial-gradient(120% 90% at 100% 0%,#14575c 0%,#0d3b40 55%,#0a2c30 100%);color:#f2fbfa}
.hero svg{position:absolute;right:0;bottom:0;width:min(60vw,720px);height:auto;opacity:.95;pointer-events:none}
.hero .in{position:relative;max-width:1180px;margin:0 auto}
.kick{font-size:14px;font-weight:600;color:#ffb59c;margin-bottom:14px}
.hero h1{font-size:clamp(34px,5.4vw,60px);letter-spacing:-.02em;max-width:15ch}
.hero p{font-size:clamp(16px,1.6vw,19px);line-height:1.55;color:#cfe8e6;max-width:52ch;margin-top:18px}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:28px}
.btn{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:10px;font-weight:600;font-size:15px;text-decoration:none}
.btn.p{background:#ff6a3d;color:#fff}.btn.p:hover{filter:brightness(1.05)}
.btn.s{border:1px solid #6fb3ad;color:#e8f6f5}.btn.s:hover{background:rgba(255,255,255,.06)}
.pillars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:40px;max-width:900px}
@media(max-width:720px){.pillars{grid-template-columns:minmax(0,1fr)}}
.pillars div{background:#124a4f;border:1px solid #2a676b;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.45;color:#d7efed}
.pillars b{display:block;color:#fff;font:600 16px 'Space Grotesk',sans-serif;margin-bottom:3px}
.uniq{display:flex;gap:18px;align-items:center;max-width:1180px;margin:0 auto;padding:28px max(5vw,16px)}
.uniq p{font-size:clamp(16px,1.6vw,19px);line-height:1.5;max-width:70ch}
.uniq strong{font-family:'Space Grotesk',sans-serif}
.band{border-top:3px solid #ff6a3d}
.route{max-width:860px;margin:0 auto;padding:clamp(32px,5vw,64px) max(5vw,16px)}
.route h1{font-size:clamp(30px,4.4vw,46px);letter-spacing:-.01em}
.route .sub{font-size:17px;color:#4b5b5e;margin:12px 0 26px;line-height:1.5}
.step{display:grid;grid-template-columns:48px minmax(0,1fr);gap:16px;padding:18px 0;border-top:1px solid #e3eaea}
.step .n{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font:700 18px 'Space Grotesk',sans-serif;background:#0d3b40;color:#fff}
.step h3{font-size:20px;margin-bottom:4px}
.step p{font-size:16px;line-height:1.5;color:#3f4f52}
.step .r{color:#c2410c;font-weight:600}
.route .cta .btn.s{border-color:#0d3b40;color:#0d3b40}
.route .cta .btn.s:hover{background:#f2f6f6}
footer{padding:22px max(5vw,16px);font-size:13px;color:#6b7b7e;border-top:1px solid #e3eaea}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body>`;

const TOPBAR = (signedIn) => `<header class="top"><a class="brand" href="/agentr"><b>R</b>STRATEGY COMPASS · AgentR</a>
<nav><a href="/agentr/route">The route</a>${signedIn ? '<a href="/agentr/welcome?stay=1">Resources</a><a href="/agentr/app">Continue</a><a href="/agentr/logout">Sign out</a>' : '<a href="/agentr/login">Sign in</a>'}</nav></header>`;

const WAVES = `<svg viewBox="0 0 720 360" aria-hidden="true">
 <circle cx="560" cy="110" r="58" fill="#ff6a3d" opacity=".92"/>
 <path d="M420 230 l70-120 70 120z" fill="#1d6e72"/><path d="M490 110 l70 120 h-70z" fill="#155b60"/>
 <path d="M530 240 l50-84 50 84z" fill="#237a7d"/><path d="M580 156 l50 84 h-50z" fill="#1b6669"/>
 <path d="M0 268 C110 222 200 300 310 262 S510 210 620 252 S700 262 720 246 L720 360 L0 360Z" fill="#11555a"/>
 <path d="M0 308 C130 262 220 340 350 300 S560 258 660 296 S705 300 720 292 L720 360 L0 360Z" fill="#0b4146"/>
</svg>`;

const FOOT = `<footer>© 2026 AcpitConsulting · Sustainability Strategy Compass · AgentR</footer></body></html>`;

function landing(signedIn) {
  return `${HEAD('AgentR · Strategy Compass')}${TOPBAR(signedIn)}
<section class="hero">${WAVES}<div class="in">
  <div class="kick">Sustainability and resilience strategy</div>
  <h1>Turn sustainability and resilience challenges into business opportunity</h1>
  <p>Your AI tool to get insight into your sustainability and resilience challenges, to formulate strategies to turn these into business opportunities, and to evaluate the profitability and resilience of the strategies.</p>
  <div class="cta"><a class="btn p" href="/agentr/route">Start</a><a class="btn s" href="${signedIn ? '/agentr/app' : '/agentr/login'}">${signedIn ? 'Continue your case' : 'Sign in'}</a></div>
  <div class="pillars">
    <div><b>Insight</b>The stakeholder and climate pressures that can move your financials</div>
    <div><b>Strategy</b>Options with a proof-of-concept segment and a route to market</div>
    <div><b>Profit and resilience</b>NPV+, tested against a climate stress case</div>
  </div>
</div></section>
<div class="band"><div class="uniq">
  <svg width="46" height="46" viewBox="0 0 34 34" aria-hidden="true" style="flex:none"><circle cx="17" cy="17" r="15" fill="none" stroke="#0d3b40" stroke-width="2"/><path d="M17 5 L20 17 L17 29 L14 17Z" fill="#ff6a3d"/><circle cx="17" cy="17" r="2.4" fill="#0d3b40"/></svg>
  <p><strong>Not a blank chat.</strong> ${FRAMEWORK_LINE}</p>
</div></div>
${FOOT}`;
}

function route(signedIn) {
  return `${HEAD('AgentR · Your route')}${TOPBAR(signedIn)}
<section class="route">
  <h1>Your route through the Compass</h1>
  <p class="sub">Five steps, about 90 minutes. The agents research and argue; your organisation makes every call.</p>
  ${STEPS.map(([n, t, d]) => `<div class="step"><span class="n">${n}</span><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}
  <div class="cta"><a class="btn p" href="/agentr/app">Start the brief</a><a class="btn s" href="/agentr">Back</a></div>
</section>
${FOOT}`;
}

function agentRPublicHTML(view, signedIn) {
  return view === 'route' ? route(signedIn) : landing(signedIn);
}

function agentRLoginHTML(error = '') {
  return `${HEAD('AgentR · Sign in')}${TOPBAR(false)}
<section class="hero" style="min-height:calc(100vh - 62px)">${WAVES}<div class="in" style="max-width:420px;margin:0">
  <h1 style="font-size:clamp(30px,4vw,42px)">Sign in to AgentR</h1>
  <p style="margin-top:10px">Use the username and password provided for your organisation.</p>
  ${error ? `<p style="margin-top:14px;background:rgba(239,68,68,.18);border:1px solid rgba(239,68,68,.45);color:#fecaca;border-radius:10px;padding:10px 12px;font-size:14px">${error}</p>` : ''}
  <form method="POST" action="/agentr/login" style="margin-top:22px;display:grid;gap:12px">
    <label style="font-size:14px;color:#cfe8e6">Username<input name="username" autocomplete="username" required autofocus style="display:block;width:100%;margin-top:5px;min-height:46px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-size:16px"></label>
    <label style="font-size:14px;color:#cfe8e6">Password<input type="password" name="password" autocomplete="current-password" required style="display:block;width:100%;margin-top:5px;min-height:46px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-size:16px"></label>
    <button type="submit" class="btn p" style="border:0;cursor:pointer;justify-content:center;font-family:inherit">Sign in</button>
  </form>
</div></section>
${FOOT}`;
}

module.exports = { agentRPublicHTML, agentRLoginHTML, FRAMEWORK_LINE };

// Public pages for AgentR: landing, route ("table of contents") and sign-in.
// AgentR is the resilience edition of the Sustainability and Resilience Compass; AgentZero has its own pages in server.js.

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
.brand b{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#ff6a3d;color:#fff;font-size:16px}
.top nav{white-space:nowrap;margin-left:auto;display:flex;gap:16px;font-size:14px}
.top nav a{text-decoration:none;color:#bfe0dd}.top nav a:hover{color:#fff}
.hero{position:relative;overflow:hidden;padding:clamp(40px,7vw,96px) max(5vw,16px) clamp(48px,7vw,90px);
  background:radial-gradient(120% 90% at 100% 0%,#14575c 0%,#0d3b40 55%,#0a2c30 100%);color:#f2fbfa}
.hero .compass{position:absolute;right:max(3vw,16px);top:44%;transform:translateY(-50%);width:min(38vw,490px);height:auto;pointer-events:none}
@media(max-width:900px){.hero .compass{position:static;transform:none;display:block;width:min(86vw,420px);margin:0 auto 28px}}
.hero .in{z-index:1}
.needle{transform-box:view-box;transform-origin:280px 280px;transform:rotate(36deg);animation:settle 4.2s cubic-bezier(.35,0,.25,1) both,waver 7s 4.2s ease-in-out infinite}
@keyframes settle{0%{transform:rotate(-150deg)}30%{transform:rotate(82deg)}50%{transform:rotate(12deg)}67%{transform:rotate(48deg)}82%{transform:rotate(31deg)}92%{transform:rotate(38deg)}100%{transform:rotate(36deg)}}
@keyframes waver{0%,100%{transform:rotate(36deg)}30%{transform:rotate(38deg)}70%{transform:rotate(34.5deg)}}
@media(prefers-reduced-motion:reduce){.needle{animation:none}}
.book{background:#f4f8f8;border-top:1px solid #e3eaea}
.bin{max-width:1180px;margin:0 auto;padding:clamp(28px,4vw,44px) max(5vw,16px);display:grid;grid-template-columns:140px minmax(0,1fr);gap:clamp(24px,4vw,48px);align-items:center}
@media(max-width:640px){.bin{grid-template-columns:minmax(0,1fr)}.bin .cover{max-width:180px}}
.bin .cover img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 14px 34px rgba(10,44,48,.28)}
.kick2{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#c2410c}
.book h2{font-size:clamp(28px,3.2vw,38px);margin-top:6px}
.book .subt{font-style:italic;color:#4b5b5e;font-size:18px;margin-top:4px}
.book p{font-size:clamp(17px,1.7vw,20px);line-height:1.5;color:#26383b;max-width:52ch}
.book p a{color:#0d3b40}
.bookmini{display:flex;gap:12px;align-items:center;margin-top:26px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);text-decoration:none;color:#d7efed;font-size:13px;line-height:1.4;max-width:420px}
.bookmini img{border-radius:3px;flex:none}
.bookmini b{color:#fff;font-weight:600}
.bookmini em{font-style:normal;color:#ffb59c;font-weight:600;white-space:nowrap}
.bookmini:hover{background:rgba(255,255,255,.11)}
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
@media(max-width:700px){.top{flex-wrap:wrap}.top .brand{width:100%}.top nav{margin-left:0;width:100%;flex-wrap:wrap;align-items:center;white-space:nowrap}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body>`;

const TOPBAR = (signedIn) => `<header class="top"><a class="brand" href="/agentr"><b>R</b>SUSTAINABILITY AND RESILIENCE COMPASS · AgentR</a>
<nav><a href="/agentr/route">The route</a>${signedIn ? '<a href="/agentr/welcome?stay=1">Resources</a><a href="/agentr/app">Continue</a><a href="/agentr/logout">Sign out</a>' : '<a href="/agentr/login">Sign in</a>'}</nav></header>`;

// The Compass, drawn as a pocket compass: a brass bezel with degree marks, the framework as the dial
// (stakeholder pressures, then costs, value and markets), and a needle that swings and settles on load.
// The needle rests at 36 degrees so that neither end covers a label.
function compassSVG() {
  const cx = 280, cy = 280, rad = (d) => (d - 90) * Math.PI / 180;
  const pt = (r, d) => [cx + r * Math.cos(rad(d)), cy + r * Math.sin(rad(d))].map((v) => v.toFixed(1)).join(' ');
  const seg = (r1, r2, a0, a1, fill) => `<path d="M${pt(r2, a0)} A${r2} ${r2} 0 0 1 ${pt(r2, a1)} L${pt(r1, a1)} A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z" fill="${fill}"/>`;
  const ring = (r, w, stroke, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
  let defs = '', body = '', n = 0;
  const label = (r, a0, a1, text, size, color) => {
    const mid = (a0 + a1) / 2, id = 'cp' + (n++);
    const up = ((mid % 360) + 360) % 360, bottom = up > 100 && up < 260;
    defs += bottom
      ? `<path id="${id}" d="M${pt(r, a1)} A${r} ${r} 0 0 0 ${pt(r, a0)}"/>`
      : `<path id="${id}" d="M${pt(r, a0)} A${r} ${r} 0 0 1 ${pt(r, a1)}"/>`;
    body += `<text font-family="Inter,sans-serif" font-size="${size}" font-weight="600" fill="${color}" letter-spacing=".04em"${bottom ? ' dy="5"' : ''}><textPath href="#${id}" startOffset="50%" text-anchor="middle">${text}</textPath></text>`;
  };
  // Crown and bow
  body += `<circle cx="${cx}" cy="-24" r="25" fill="none" stroke="url(#brass)" stroke-width="8"/>`;
  body += `<rect x="${cx - 17}" y="-4" width="34" height="18" rx="5" fill="url(#brass)"/>`;
  // Bezel with degree marks and cardinal points
  body += `<circle cx="${cx}" cy="${cy}" r="276" fill="url(#brass)"/><circle cx="${cx}" cy="${cy}" r="267" fill="#08262a"/>`;
  for (let d = 0; d < 360; d += 5) {
    if (d % 90 === 0) continue;
    const major = d % 30 === 0;
    body += `<path d="M${pt(263, d)} L${pt(major ? 249 : 256, d)}" stroke="${major ? '#f6c98f' : '#7fb8b3'}" stroke-width="${major ? 2.4 : 1.2}"/>`;
  }
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, d]) => {
    const [x, y] = pt(255, d).split(' ');
    body += `<text x="${x}" y="${(+y + 6).toFixed(1)}" text-anchor="middle" font-family="'Space Grotesk',sans-serif" font-size="17" font-weight="700" fill="${t === 'N' ? '#ff8a5f' : '#f2fbfa'}">${t}</text>`;
  });
  // Dial: the framework
  body += ring(214, 58, '#1b6a71');
  label(209, -70, 70, 'STAKEHOLDER PRESSURES', 15, '#e6f5f3');
  label(209, 110, 250, 'STAKEHOLDER PRESSURES', 15, '#e6f5f3');
  [['COSTS', -60, 60], ['VALUE', 60, 180], ['MARKETS', 180, 300]].forEach(([t, a0, a1]) => {
    body += seg(122, 181, a0 + 1.4, a1 - 1.4, '#f3a35f'); label(147, a0, a1, t, 15, '#3a1c0b');
  });
  // Needle: passes under the hub, so the words in the centre stay clear
  body += `<g class="needle" transform="rotate(36 ${cx} ${cy})">
<path d="M${cx} 40 L${cx + 24} ${cy} L${cx - 24} ${cy}Z" fill="#061c1f" fill-opacity=".3" transform="translate(4 4)"/><path d="M${cx} 520 L${cx + 24} ${cy} L${cx - 24} ${cy}Z" fill="#061c1f" fill-opacity=".3" transform="translate(4 4)"/>
<path d="M${cx} 40 L${cx} ${cy} L${cx - 24} ${cy}Z" fill="#e5321b"/><path d="M${cx} 40 L${cx + 24} ${cy} L${cx} ${cy}Z" fill="#b41f0d"/>
<path d="M${cx} 520 L${cx} ${cy} L${cx - 24} ${cy}Z" fill="#ffffff"/><path d="M${cx} 520 L${cx + 24} ${cy} L${cx} ${cy}Z" fill="#c9dcdb"/></g>`;
  // Hub
  body += `<circle cx="${cx}" cy="${cy}" r="114" fill="url(#brass)"/><circle cx="${cx}" cy="${cy}" r="109" fill="#e8552a"/><circle cx="${cx}" cy="${cy}" r="109" fill="url(#glow)"/>`;
  body += ['Rethinking', 'the value', 'proposition'].map((w, i) => `<text x="${cx}" y="${cy - 30 + i * 29}" text-anchor="middle" font-family="'Space Grotesk',sans-serif" font-size="26" font-weight="700" fill="#fff">${w}</text>`).join('');
  body += `<text x="${cx}" y="${cy + 51}" text-anchor="middle" font-family="Inter,sans-serif" font-size="12.5" font-weight="600" fill="#fff">for climate change</text>`;
  body += `<text x="${cx}" y="${cy + 67}" text-anchor="middle" font-family="Inter,sans-serif" font-size="12.5" font-weight="600" fill="#fff">and resilience</text>`;
  return `<svg class="compass" viewBox="0 -56 560 616" role="img" aria-label="A compass. Its dial shows stakeholder pressures, then costs, value and markets, around rethinking the value proposition for climate change and resilience">
<defs><linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe0b0"/><stop offset=".45" stop-color="#d08a45"/><stop offset=".7" stop-color="#f6c98f"/><stop offset="1" stop-color="#9a5a24"/></linearGradient><radialGradient id="glow" cx="40%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${defs}</defs>${body}</svg>`;
}
const COMPASS = compassSVG();

// The book behind the thinking (public; cover served from /agentr/book-cover.jpg).
const BOOK_URL = 'https://mybook.to/theultimatedisruption';
const BOOK = `<section class="book"><div class="bin">
  <a href="${BOOK_URL}" target="_blank" rel="noopener" class="cover"><img src="/agentr/book-cover.jpg" alt="The Ultimate Disruption book cover" width="160" height="241" loading="lazy"></a>
  <div>
    <p>Based on decades of research and work with industry, set out in <a href="${BOOK_URL}" target="_blank" rel="noopener"><b><i>The Ultimate Disruption</i></b></a> (Harvard Business Review Press, 2027).</p>
    <div class="cta"><a class="btn p" href="${BOOK_URL}" target="_blank" rel="noopener">Buy the book</a></div>
  </div>
</div></section>`;
const BOOK_MINI = `<a class="bookmini" href="${BOOK_URL}" target="_blank" rel="noopener"><img src="/agentr/book-cover.jpg" alt="" width="46" height="69"><span>Based on decades of research, set out in <b>The Ultimate Disruption</b> <em>Buy the book →</em></span></a>`;

const FOOT = `<footer>© 2026 AcpitConsulting · Sustainability and Resilience Compass · AgentR</footer></body></html>`;

function landing(signedIn) {
  return `${HEAD('AgentR · Sustainability and Resilience Compass')}${TOPBAR(signedIn)}
<section class="hero">${COMPASS}<div class="in">
  <div class="kick">Sustainability and resilience strategy</div>
  <h1>Turn sustainability and resilience challenges into business opportunity</h1>
  <p>Your AI tool to get insight into your sustainability and resilience challenges, to formulate strategies to turn these into business opportunities, and to evaluate the profitability and resilience of the strategies.</p>
  <div class="cta"><a class="btn p" href="/agentr/route">Start</a><a class="btn s" href="${signedIn ? '/agentr/app' : '/agentr/login'}">${signedIn ? 'Continue your case' : 'Sign in'}</a></div>
  <div class="pillars">
    <div><b>Insight</b>The pressures that can move your business</div>
    <div><b>Strategy</b>Options to turn them into opportunity</div>
    <div><b>Profit and resilience</b>Whether it pays, and holds up under climate stress</div>
  </div>
</div></section>
<div class="band"><div class="uniq">
  <svg width="46" height="46" viewBox="0 0 34 34" aria-hidden="true" style="flex:none"><circle cx="17" cy="17" r="15" fill="none" stroke="#0d3b40" stroke-width="2"/><path d="M17 5 L20 17 L17 29 L14 17Z" fill="#ff6a3d"/><circle cx="17" cy="17" r="2.4" fill="#0d3b40"/></svg>
  <p><strong>Not a blank chat.</strong> ${FRAMEWORK_LINE}</p>
</div></div>
${BOOK}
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
<section class="hero" style="min-height:calc(100vh - 62px)">${COMPASS}<div class="in" style="max-width:420px;margin:0">
  <h1 style="font-size:clamp(30px,4vw,42px)">Sign in to AgentR</h1>
  <p style="margin-top:10px">Use the username and password provided for your organisation.</p>
  ${error ? `<p style="margin-top:14px;background:rgba(239,68,68,.18);border:1px solid rgba(239,68,68,.45);color:#fecaca;border-radius:10px;padding:10px 12px;font-size:14px">${error}</p>` : ''}
  <form method="POST" action="/agentr/login" style="margin-top:22px;display:grid;gap:12px">
    <label style="font-size:14px;color:#cfe8e6">Username<input name="username" autocomplete="username" required autofocus style="display:block;width:100%;margin-top:5px;min-height:46px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-size:16px"></label>
    <label style="font-size:14px;color:#cfe8e6">Password<input type="password" name="password" autocomplete="current-password" required style="display:block;width:100%;margin-top:5px;min-height:46px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-size:16px"></label>
    <button type="submit" class="btn p" style="border:0;cursor:pointer;justify-content:center;font-family:inherit">Sign in</button>
  </form>
  ${BOOK_MINI}
</div></section>
${FOOT}`;
}

module.exports = { agentRPublicHTML, agentRLoginHTML, FRAMEWORK_LINE };

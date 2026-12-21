// AgentR resource centre: the post-sign-in introduction (videos + guide cards) and the written user guide.
// Media lives in ./media/agentr and is served only to signed-in AgentR accounts.

const M = '/agentr/media';

const STYLE = `<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;min-width:0}
:root{--ink:#0a2c30;--teal:#0d3b40;--teal2:#14575c;--or:#ff6a3d;--or-d:#c2410c;--text:#10191b;--muted:#4b5b5e;--line:#e3eaea;--soft:#f4f8f8}
html{scroll-behavior:smooth}
body{font-family:Inter,system-ui,sans-serif;color:var(--text);background:#fff;overflow-x:clip;-webkit-font-smoothing:antialiased}
a{color:inherit}
h1,h2,h3,h4{font-family:'Space Grotesk',Inter,sans-serif;line-height:1.1;letter-spacing:-.01em}
.top{display:flex;align-items:center;gap:10px;padding:14px max(5vw,16px);background:var(--ink);color:#eaf6f5;position:sticky;top:0;z-index:30}
.brand{display:flex;align-items:center;gap:9px;font:700 14px 'Space Grotesk',sans-serif;letter-spacing:.02em;text-decoration:none}
.brand b{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:var(--or);color:#fff;font-size:16px}
.top nav{margin-left:auto;display:flex;align-items:center;gap:18px;font-size:14px}
.top nav a{text-decoration:none;color:#bfe0dd}.top nav a:hover{color:#fff}
.top nav a.go{background:var(--or);color:#fff;padding:8px 14px;border-radius:8px;font-weight:600}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 20px;border-radius:10px;font-weight:600;font-size:15px;text-decoration:none;cursor:pointer;border:0;font-family:inherit}
.btn.p{background:var(--or);color:#fff}.btn.p:hover{filter:brightness(1.06)}
.btn.s{border:1px solid #6fb3ad;color:#e8f6f5;background:transparent}.btn.s:hover{background:rgba(255,255,255,.07)}
.wrap{max-width:1180px;margin:0 auto;padding:0 max(5vw,16px)}
footer{padding:22px max(5vw,16px);font-size:13px;color:#6b7b7e;border-top:1px solid var(--line);margin-top:56px}
/* welcome */
.hero{background:radial-gradient(120% 100% at 100% 0%,#14575c 0%,#0d3b40 55%,#0a2c30 100%);color:#f2fbfa;padding:clamp(36px,6vw,72px) 0 clamp(40px,6vw,64px)}
.hero .grid{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:28px;align-items:center}
@media(max-width:860px){.hero .grid{grid-template-columns:minmax(0,1fr)}.hero .av{display:none}}
.av{width:132px;height:132px;border-radius:50%;border:5px solid var(--or);object-fit:cover;background:#e8f5f3}
.kick{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#ffb59c;margin-bottom:10px}
.hero h1{font-size:clamp(30px,4.4vw,48px)}
.hero p.lead{font-size:clamp(16px,1.5vw,18px);line-height:1.55;color:#cfe8e6;max-width:60ch;margin-top:12px}
.intro-note{display:inline-flex;gap:10px;align-items:flex-start;margin-top:18px;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);font-size:14px;line-height:1.45;color:#d7efed;max-width:62ch}
.skipbox{display:flex;flex-direction:column;gap:10px;align-items:stretch;min-width:240px}
.skipbox label{display:flex;gap:8px;align-items:center;font-size:13px;color:#bfe0dd;cursor:pointer}
.skipbox input{accent-color:var(--or);width:16px;height:16px}
.sec{padding:48px 0 0}
.sec h2{font-size:clamp(24px,2.6vw,30px)}
.sec .sub{color:var(--muted);margin-top:6px;font-size:16px}
.vids{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-top:22px}
@media(max-width:860px){.vids{grid-template-columns:minmax(0,1fr)}}
.vid{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 1px 2px rgba(16,25,27,.04),0 8px 24px rgba(16,25,27,.06)}
.vid video{display:block;width:100%;aspect-ratio:16/9;background:#0a2c30}
.vid .meta{padding:14px 18px 18px}
.vid h3{font-size:19px;display:flex;align-items:center;gap:10px}
.pill{font:600 12px Inter,sans-serif;color:var(--or-d);background:#fff1eb;border:1px solid #ffd3c2;padding:2px 8px;border-radius:99px;letter-spacing:0}
.vid p{color:var(--muted);font-size:15px;line-height:1.5;margin-top:6px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:22px}
@media(max-width:960px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.cards{grid-template-columns:minmax(0,1fr)}}
.card{display:block;text-decoration:none;border:1px solid var(--line);border-radius:14px;padding:18px 18px 16px;background:#fff;transition:border-color .15s,box-shadow .15s,transform .15s}
.card:hover{border-color:#9ccfca;box-shadow:0 8px 22px rgba(13,59,64,.08);transform:translateY(-1px)}
.card .ic{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--soft);color:var(--teal);font:700 17px 'Space Grotesk',sans-serif;margin-bottom:12px}
.card h3{font-size:17px}
.card p{color:var(--muted);font-size:14px;line-height:1.5;margin-top:5px}
.card .more{display:inline-block;margin-top:10px;font-size:13px;font-weight:600;color:var(--or-d)}
.principle{margin-top:52px;border-radius:18px;background:var(--teal);color:#eaf6f5;padding:28px clamp(20px,4vw,40px);display:flex;gap:28px;align-items:center;flex-wrap:wrap}
.principle h3{font-size:clamp(22px,2.4vw,28px);color:#fff}
.principle h3 span{color:#ffb59c}
.principle p{max-width:62ch;line-height:1.55;color:#cfe8e6;margin-top:6px}
.principle .btn{margin-left:auto}
/* guide */
.doc{display:grid;grid-template-columns:240px minmax(0,1fr);gap:48px;max-width:1180px;margin:0 auto;padding:36px max(5vw,16px) 0}
@media(max-width:900px){.doc{grid-template-columns:minmax(0,1fr)}.toc{position:static!important}}
.toc{position:sticky;top:78px;align-self:start;font-size:14px}
.toc b{display:block;font:600 12px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#6b7b7e;margin-bottom:10px}
.toc a{display:block;text-decoration:none;color:var(--muted);padding:6px 10px;border-left:2px solid var(--line)}
.toc a:hover{color:var(--teal);border-left-color:var(--or)}
.toc .act{margin-top:16px;display:flex;flex-direction:column;gap:8px}
.toc .act a{border:1px solid var(--line);border-radius:8px;text-align:center;padding:8px;color:var(--teal);font-weight:600}
.art{max-width:780px}
.art .title{padding-bottom:20px;border-bottom:1px solid var(--line)}
.art .title h1{font-size:clamp(30px,3.6vw,42px)}
.art .title p{color:var(--muted);font-size:17px;line-height:1.55;margin-top:10px}
.art section{padding-top:40px;scroll-margin-top:70px}
.art h2{font-size:26px;margin-bottom:12px;display:flex;align-items:baseline;gap:10px}
.art h2 small{font:600 13px Inter,sans-serif;color:var(--or-d)}
.art h3{font-size:19px;margin:24px 0 8px}
.art p,.art li{font-size:16px;line-height:1.65;color:#26383b}
.art p+p{margin-top:10px}
.art ul,.art ol{padding-left:22px;margin-top:8px}.art li{margin-top:6px}
.art li b,.art p b{color:var(--text)}
.callout{margin-top:16px;padding:14px 16px;border-radius:12px;background:var(--soft);border-left:4px solid var(--or);font-size:15px;line-height:1.55}
.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
@media(max-width:640px){.three{grid-template-columns:minmax(0,1fr)}}
.three div{border:1px solid var(--line);border-radius:12px;padding:14px}
.three div.hot{border-color:var(--or);background:#fff7f3}
.three b{display:block;font:600 16px 'Space Grotesk',sans-serif}
.three span{font-size:14px;color:var(--muted)}
table{width:100%;border-collapse:collapse;margin-top:14px;font-size:15px}
th{text-align:left;font-weight:600;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#6b7b7e;padding:10px 12px;border-bottom:2px solid var(--line)}
td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.5}
td:first-child{font-weight:600;white-space:nowrap}
figure{margin:16px 0 6px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--soft)}
figure img{display:block;width:100%;height:auto}
figcaption{font-size:13.5px;color:var(--muted);padding:10px 14px;border-top:1px solid var(--line);background:#fff}
.dec{margin-top:12px;font-size:15px;padding:10px 14px;border-radius:10px;background:#0d3b40;color:#eaf6f5}
.dec b{color:#ffb59c}
.stuck{margin-top:10px;font-size:15px;color:var(--muted);line-height:1.55}
.stuck b{color:var(--text)}
.faq details{border-bottom:1px solid var(--line);padding:12px 0}
.faq summary{cursor:pointer;font-weight:600;font-size:16px}
.faq details p{margin-top:8px}
@media print{.top,.toc,footer,.noprint{display:none!important}.doc{display:block;padding:0}.art{max-width:none}.art section{break-inside:avoid-page}figure{break-inside:avoid}}
@media(max-width:700px){.top{flex-wrap:wrap}.top .brand{width:100%}.top nav{margin-left:0;width:100%;flex-wrap:wrap;align-items:center;white-space:nowrap}}
</style>`;

const head = (title) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${title}</title>${STYLE}</head><body>`;

const topbar = (active) => `<header class="top"><a class="brand" href="/agentr/welcome?stay=1"><b>R</b>SUSTAINABILITY AND RESILIENCE COMPASS · AgentR</a>
<nav><a href="/agentr/welcome?stay=1"${active === 'welcome' ? ' style="color:#fff"' : ''}>Introduction</a><a href="/agentr/guide"${active === 'guide' ? ' style="color:#fff"' : ''}>User guide</a><a href="/agentr/logout">Sign out</a><a class="go" href="/agentr/app">Go to workspace →</a></nav></header>`;

const FOOT = `<footer>© 2026 AcpitConsulting · Sustainability and Resilience Compass · AgentR. Proprietary and confidential.</footer>`;

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function agentRWelcomeHTML(user) {
  const name = esc((user && user.username) || '');
  return `${head('AgentR · Introduction')}${topbar('welcome')}
<script>
// Users who chose to skip the introduction go straight to the workspace, unless they came here on purpose (?stay=1).
try{if(localStorage.getItem('agentr_skip_intro')==='1'&&!/[?&]stay=1/.test(location.search))location.replace('/agentr/app')}catch(e){}
</script>
<section class="hero"><div class="wrap grid">
  <img class="av" src="${M}/avatar.jpg" alt="Agent R, your guide">
  <div>
    <div class="kick">Introduction${name ? ' · signed in as ' + name : ''}</div>
    <h1>Welcome to AgentR</h1>
    <p class="lead">Your AI sparring partner for sustainability and resilience strategy. Generate and test strategic options, build the business case, and rehearse it with an AI CFO and CEO.</p>
    <div class="intro-note"><span aria-hidden="true" style="flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#ff6a3d;color:#fff;font:700 12px Inter,sans-serif;margin-top:1px">i</span><span><b style="color:#fff">This page is just an introduction.</b> Watch the two short videos or skim the guide if you are new. You can skip it now and come back any time from <b style="color:#fff">Help &amp; resources</b> in your workspace.</span></div>
  </div>
  <div class="skipbox">
    <a class="btn p" href="/agentr/app" id="skip" style="justify-content:center">Skip to your workspace →</a>
    <label><input type="checkbox" id="noshow"> Skip this introduction next time</label>
  </div>
</div></section>

<div class="wrap">
  <div class="sec">
    <h2>Start with two short videos</h2>
    <p class="sub">About three minutes in total. Agent R explains what the tool does and how to find your way around the screen.</p>
    <div class="vids">
      <div class="vid"><video controls preload="none" poster="${M}/overview.jpg" playsinline><source src="${M}/overview.mp4" type="video/mp4"></video>
        <div class="meta"><h3>Overview <span class="pill">2 min</span></h3><p>What AgentR is for, the framework behind it, the five steps and what you take away.</p></div></div>
      <div class="vid"><video controls preload="none" poster="${M}/tour.jpg" playsinline><source src="${M}/tour.mp4" type="video/mp4"></video>
        <div class="meta"><h3>Interface tour <span class="pill">1 min</span></h3><p>The acts, the agent panel, cards and labels, the decision bar and how your work is saved.</p></div></div>
    </div>
  </div>

  <div class="sec">
    <h2>Read the user guide</h2>
    <p class="sub">Everything in writing, with annotated screenshots. Open any section, or print the whole guide as a PDF.</p>
    <div class="cards">
      <a class="card" href="/agentr/guide#framework"><div class="ic">◎</div><h3>The framework</h3><p>Stakeholder pressures, the link to your financials, evidence tiers and the resilience test.</p><span class="more">Read →</span></a>
      <a class="card" href="/agentr/guide#agents"><div class="ic">⚇</div><h3>What the agents do</h3><p>Who researches, who proposes, who challenges, and what stays your decision.</p><span class="more">Read →</span></a>
      <a class="card" href="/agentr/guide#steps"><div class="ic">5</div><h3>Step by step</h3><p>Each of the five acts with numbered clicks, the decision that ends it and tips if you get stuck.</p><span class="more">Read →</span></a>
      <a class="card" href="/agentr/guide#interface"><div class="ic">▦</div><h3>The screen at a glance</h3><p>Acts list, agent panel, cards, labels, microphone, decision bar and autosave.</p><span class="more">Read →</span></a>
      <a class="card" href="/agentr/guide#takeaways"><div class="ic">↗</div><h3>What you take away</h3><p>Board memo, presentation deck, three numbers and one belief, a tested proof of concept.</p><span class="more">Read →</span></a>
      <a class="card" href="/agentr/guide#notes"><div class="ic">?</div><h3>Practical notes and FAQ</h3><p>Timing, saving, voice, question limits and what a negative result means.</p><span class="more">Read →</span></a>
    </div>
  </div>

  <div class="principle">
    <div><h3>Not a consultant. <span>Your AI sparring partner.</span></h3>
    <p>AgentR gives you ideas, evidence and push-back on your journey towards a more sustainable and resilient organisation. Your organisation makes the calls.</p></div>
    <a class="btn p" href="/agentr/app">Go to your workspace →</a>
  </div>
</div>
${FOOT}
<script>
(function(){var cb=document.getElementById('noshow');
try{cb.checked=localStorage.getItem('agentr_skip_intro')==='1'}catch(e){}
cb.addEventListener('change',function(){try{cb.checked?localStorage.setItem('agentr_skip_intro','1'):localStorage.removeItem('agentr_skip_intro')}catch(e){}});})();
</script>
</body></html>`;
}

const ACTS = [
  { id: 'act0', n: 0, t: 'Brief: tell us who you are', img: 'act0',
    screen: '1 Organisation · 2 starting point · 3 your challenge · 4 research button (it reads “Research again” once used) · 5 the decision bar.',
    steps: ['Fill in <b>Organisation</b> and <b>Scope</b> (both required). The name and members fields are optional.',
      'Choose <b>We know our challenge</b> and write it in one sentence, or <b>Help us find it</b> to let the agents scan for you.',
      'Add anything the web cannot know under <b>What you know that the web doesn’t</b>. You can attach an annual or sustainability report (PDF up to 6 MB).',
      'Click <b>Research our organisation</b>. The Profile Agent needs about one minute.',
      'Check the profile. Rows shaded orange say <b>Please confirm</b>: correct them if needed.'],
    dec: 'Confirm profile →',
    stuck: 'The research button stays grey until Organisation, Scope and the challenge are filled. Tick <b>Disguised mode</b> if you must not name the organisation; the agents then work from your description only.' },
  { id: 'act1', n: 1, t: 'Why it matters: keep the pressures that count', img: 'act1',
    screen: '1 open a card · 2 keep (✓) or drop (✕) · 3 ask the agent. “Suggest the focal challenge” sits below the cards.',
    steps: ['Click <b>Brief the stakeholder agents</b>. Four agents research in parallel for 2–3 minutes; cards appear as each finishes.',
      'Open a card (▶) to read its evidence. Click <b>✓</b> to keep it or <b>✕</b> to drop it. Keep the ones with a clear money effect.',
      'Glance at the <b>materiality map</b>: top-left means urgent and large.',
      'Click <b>Suggest the focal challenge</b>. Agent R proposes two or three; pick one and edit its wording if you like.'],
    dec: 'Confirm challenge →',
    stuck: 'Unsure about a card? Click <b>Ask</b> next to the agent’s name and question it directly. If one agent fails, click its retry link; the others keep their cards.' },
  { id: 'act2', n: 2, t: 'What we’ll do: choose and test a strategy', img: 'act2',
    screen: '1 the chosen option · 2 its proof-of-concept segment · 3 its climate check · 4 test button. The lever and Resilience Agent cards appear below.',
    steps: ['Optionally type <b>your own idea</b>, then click <b>Get options from the Ideation Agent</b>.',
      'Read the options. Each shows its <b>proof-of-concept segment</b> and a <b>climate resilience</b> check. Click the one you want.',
      'Click <b>Test with the lever and resilience agents</b>. Tick <b>Use this lever</b> on the levers you will rely on.',
      'Click <b>Send to the Challenger Agent</b> and answer each of its three objections in one line. Push back if you disagree.',
      'Click <b>Send answers</b> and read the value proposition it writes. Edit it freely.'],
    dec: 'Build the numbers →',
    stuck: 'The Challenger button stays grey until at least one lever is ticked; <b>Send answers</b> waits until all three answers are filled. Choosing a different option later resets the tests below it.' },
  { id: 'act3', n: 3, t: 'Why it pays: build and defend the numbers', img: 'act3',
    screen: '1 NPV+ · 2 NPV+ under climate stress · 3 break-even · 4 assumptions you can correct. Sliders and the CFO review sit further down.',
    steps: ['Click <b>Build the NPV+ model</b>. Read the five numbers at the top: conventional NPV, NPV+, cost of inaction, NPV+ under climate stress and break-even.',
      'Answer the NPV+ Agent’s questions under <b>Assumptions</b> (revenue, margin, investment, discount rate) if you know better figures.',
      'Move the sliders on drivers you doubt; untick a driver to leave it out. The numbers update instantly.',
      'Click <b>Send to the CFO Agent</b>. For each objection, click its one-click fix, <b>Accept the point</b> or <b>Discuss</b>.'],
    dec: 'Go to the boardroom →',
    stuck: 'The boardroom button stays grey while a <b>blocking</b> objection is open: accept it or apply its fix. A negative NPV+ is allowed; the break-even tells you what must be true. You get two CFO reviews.' },
  { id: 'act4', n: 4, t: 'Boardroom: pitch and get a verdict', img: 'act4',
    screen: '1 the CEO verdict · 2 board pack button (it reads “Write it again” once used) · 3 Share with Agent R.',
    steps: ['Click <b>Get a pitch plan from Agent R</b>, read the storyline and likely questions, then <b>Use as our pitch</b>. Edit it in your own words.',
      'Click <b>Start the pitch</b>. The CEO Agent asks up to three questions; type an answer and click <b>Answer</b>.',
      'Click <b>Ask for the CEO Agent’s verdict</b>. Read the conditions and first milestone.',
      'Click <b>Prepare the board pack</b>. The memo appears, then the Presentation Agent writes the slides; <b>Open presentation</b> shows them.'],
    dec: 'Share with Agent R',
    stuck: 'Done before three questions? Click <b>That’s our case: ask for the verdict</b>. <b>Share</b> stays grey until the slides are written. An orange dot on an act means something earlier changed: rerun that step before sharing.' },
];

const AGENTS = [
  ['Guide', 'Agent R', 'Walks you through each step, suggests the focal challenge and plans your pitch'],
  ['Research', 'Profile, Nature, Customer, Regulator and Investor Agents', 'Profile your organisation, then bring the pressures and opportunities that could move your financials, each with timing, size and evidence'],
  ['Strategy', 'Ideation Agent', 'Proposes options, each with a proof-of-concept segment and a climate check'],
  ['Strategy', 'Cost, Willingness to Pay and Market Agents', 'Test whether the option lowers cost, earns a premium or more volume, or opens new customers'],
  ['Strategy', 'Resilience Agent', 'Finds the climate hazards that could hit your proof of concept and prices the fixes'],
  ['Strategy', 'Challenger Agent', 'Finds the three ways your plan could fail before the CFO does'],
  ['Finance', 'NPV+ Agent', 'Turns your decisions into model inputs'],
  ['Finance', 'CFO Agent', 'Challenges any number an auditor would question, with one-click fixes'],
  ['Leadership', 'CEO Agent', 'Hears your pitch, asks three questions, gives a verdict'],
  ['Leadership', 'Presentation Agent', 'Writes the slides of your board presentation'],
];

function agentRGuideHTML() {
  return `${head('AgentR · User guide')}${topbar('guide')}
<div class="doc">
  <nav class="toc" aria-label="Contents"><b>Contents</b>
    <a href="#about">What AgentR is</a><a href="#framework">1. The framework</a><a href="#agents">2. What the agents do</a>
    <a href="#steps">3. Step by step</a>${ACTS.map((a) => `<a href="#${a.id}" style="padding-left:22px;font-size:13px">Act ${a.n}</a>`).join('')}
    <a href="#interface">4. The screen at a glance</a><a href="#takeaways">5. What you take away</a><a href="#notes">6. Practical notes and FAQ</a>
    <div class="act noprint"><a href="/agentr/app">Go to workspace →</a><a href="#" onclick="window.print();return false">Print or save as PDF</a></div>
  </nav>
  <article class="art">
    <div class="title" id="about">
      <div class="kick" style="color:#c2410c">User guide</div>
      <h1>AgentR: your AI sparring partner for sustainability and resilience strategy</h1>
      <p>AgentR helps your organisation generate and test strategic options when sustainability or resilience pressures, or the opportunities that come with them, reach your business. A panel of AI agents researches, argues and stress-tests; your organisation makes every decision. In about 90 minutes you go from a challenge to a board-ready case: a memo, a presentation deck and a clear view of what would need to be true for your plan to work.</p>
      <div class="callout"><b>Not a consultant.</b> AgentR gives you starting points, evidence and push-back. It does not replace your judgement, your data or professional advice; treat every number as a hypothesis to test.</div>
    </div>

    <section id="framework"><h2>1. The framework behind AgentR</h2>
      <p>AgentR runs on a structured framework built on decades of partnerships with industry and exchanges with thousands of executives. It helps you work out which pressures and opportunities are truly material to your firm, and what acting on them is worth.</p>
      <ul>
        <li><b>Four stakeholder groups create the pressure and the opportunity.</b> Nature and resources, customers and NGOs, regulators, and financial institutions and investors.</li>
        <li><b>Every pressure is tied to the financials.</b> Sales, costs, investment or the cost of capital. If it cannot be tied to a line, it does not enter the model.</li>
        <li><b>Three paths to value.</b> Lowering costs, earning customers’ willingness to pay, or opening new markets.</li>
        <li><b>Compare with the disrupted baseline, not today.</b> The pressure arrives whether or not you act; losses you avoid count as value.</li>
        <li><b>Count only what evidence supports.</b> Each number is tiered: T1 hard, T2 estimable, T3 not yet quantifiable. T3 items are listed but kept out of the numbers.</li>
        <li><b>Test resilience.</b> Every strategy is first proven in one segment (product × customer × geography) and checked against physical climate risk, such as flood, heat or drought. The stress case compares the loss with and without your plan when the hazard strikes hard; the difference is the <b>value of resilience</b>, positive when the plan protects you and negative when it adds exposure.</li>
      </ul>
      <p style="margin-top:14px">The result is three numbers side by side:</p>
      <div class="three"><div><b>Conventional NPV</b><span>costs and direct savings only</span></div><div class="hot"><b>NPV+</b><span>with stakeholder value</span></div><div><b>NPV+ under climate stress</b><span>the case when the main hazard strikes hard</span></div></div>
    </section>

    <section id="agents"><h2>2. What the agents do</h2>
      <p>The agents do the legwork and push back; they never decide for you. They search the web for evidence, cite sources, label assumptions and check each other’s work. The app, not the AI, does every calculation, so the numbers are reproducible.</p>
      <table><thead><tr><th>Group</th><th>Agents</th><th>What they do for you</th></tr></thead><tbody>
      ${AGENTS.map(([g, a, d]) => `<tr><td>${g}</td><td>${a}</td><td>${d}</td></tr>`).join('')}
      </tbody></table>
      <p style="margin-top:14px">You can question any agent directly by clicking its name in the agent panel. Each account can ask up to 30 of these side questions per session, across all agents; the agents’ own research and reviews don’t count towards that limit.</p>
    </section>

    <section id="steps"><h2>3. Step by step</h2>
      <p>The work runs in five acts. Each act ends with one decision in the dark bar at the bottom of the screen; take it, and the next act opens. The screenshots come from Calvessa Foods, a fictional company used as a demo case.</p>
      ${ACTS.map((a) => `<section id="${a.id}" style="padding-top:28px"><h3>Act ${a.n} · ${a.t}</h3>
        <figure><img src="${M}/${a.img}.jpg" alt="Act ${a.n} screen with numbered markers" width="1024" height="640" loading="lazy"><figcaption>On screen: ${a.screen}</figcaption></figure>
        <ol>${a.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        <div class="dec"><b>Decision:</b> click <b>${a.dec}</b>${a.n === 4 ? '. The memo and presentation are sent to your organisation’s AgentR administrator.' : ' in the dark bar.'}</div>
        <p class="stuck"><b>If you get stuck.</b> ${a.stuck}</p></section>`).join('')}
    </section>

    <section id="interface"><h2>4. The screen at a glance</h2>
      <table><thead><tr><th>Element</th><th>What it does</th></tr></thead><tbody>
        <tr><td>Acts list</td><td>The five acts, on the left. A tick means done; an orange dot means something needs refreshing after you changed an earlier decision.</td></tr>
        <tr><td>Agent panel</td><td>Below the acts. Click any agent to ask it a question directly.</td></tr>
        <tr><td>Agent R strip</td><td>At the top of each act, Agent R tells you what to do next.</td></tr>
        <tr><td>Cards</td><td>Each agent’s work appears in a card. Open it for the evidence, then keep it (✓) or drop it (✕).</td></tr>
        <tr><td>Labels</td><td>Timing, size and evidence tier: T1 is a hard number, T3 not yet quantifiable.</td></tr>
        <tr><td>Microphone</td><td>Dictate instead of typing in most boxes.</td></tr>
        <tr><td>Decision bar</td><td>The dark bar at the bottom holds the one decision that moves you forward.</td></tr>
        <tr><td>Saved mark</td><td>Top right. Your work saves automatically, so you can come back any time.</td></tr>
        <tr><td>Help &amp; resources</td><td>Top right and in the sidebar. Opens this guide and the videos in a new tab.</td></tr>
      </tbody></table>
    </section>

    <section id="takeaways"><h2>5. What you take away</h2>
      <p>You leave with a decision-ready case and a way of thinking you can reuse on any sustainability or resilience question.</p>
      <ul>
        <li><b>A board memo.</b> Executive summary, the material pressures, the initiative, the NPV+ bridge, risks and the CEO’s verdict.</li>
        <li><b>A presentation deck.</b> About ten slides you can present with the arrow keys, including a live slider for the key assumption.</li>
        <li><b>Three numbers and one belief.</b> Conventional NPV, NPV+ and NPV+ under climate stress, plus the break-even: the one thing that must be true for the case to pay.</li>
        <li><b>A tested proof of concept.</b> The segment where you would prove the strategy first, its main climate risk and how you handle it.</li>
        <li><b>A verdict and next steps.</b> Approve, pilot with conditions or rework, with a first milestone and the KPIs that must change.</li>
      </ul>
    </section>

    <section id="notes" class="faq"><h2>6. Practical notes and FAQ</h2>
      <details open><summary>How long does it take?</summary><p>About 90 minutes end to end. Research steps take one to three minutes while the agents search the web; that wait is normal.</p></details>
      <details><summary>Is my work saved?</summary><p>Yes, automatically, to your account. You can close the browser and continue later from the same act.</p></details>
      <details><summary>Can several colleagues work on one case?</summary><p>Yes. One shared screen works best, with one person driving and the others challenging the agents.</p></details>
      <details><summary>What if the NPV+ comes out negative?</summary><p>That is a result, not a failure. The break-even tells you what you need to believe, and the CEO verdict tells you what to test first. A pilot with conditions is often the right answer.</p></details>
      <details><summary>Can I go back and change an earlier decision?</summary><p>Yes. Click any completed act. Work that depends on the change is marked with an orange dot so you know what to refresh.</p></details>
      <details><summary>Can I use voice?</summary><p>You can dictate into most boxes with the microphone, and tick “Agents speak replies” in the sidebar to hear the agents.</p></details>
      <details><summary>What if we must not name our organisation?</summary><p>Tick <b>Disguised mode</b> in the brief. The agents then work only from your description and do not search for the organisation by name.</p></details>
      <details><summary>Where do the memo and presentation go?</summary><p>When you click Share with Agent R, they are sent to your organisation’s AgentR administrator. You can also download the presentation yourself.</p></details>
    </section>
  </article>
</div>
${FOOT}</body></html>`;
}

module.exports = { agentRWelcomeHTML, agentRGuideHTML };

// AgentR evaluation terms: shown to demo accounts at first sign-in; acceptance is logged (terms_acceptances).
// DRAFT for legal review. Change TERMS_VERSION whenever the text changes, so demo users accept the new version.

const TERMS_VERSION = '2026-12-20-draft';
const LICENSOR = 'Acpit Consulting';

const SECTIONS = [
  ['1. Acceptance', [
    `These Evaluation Terms govern your access to AgentR, the Sustainability and Resilience Strategy Compass (the “Service”), provided by ${LICENSOR} (“we”, “us”). By ticking the box and clicking “I accept”, you confirm that you accept these terms on behalf of yourself and the organisation named on your account (together, “you”), and that you are authorised to do so.`,
    'If a separate written agreement (such as a non-disclosure agreement or licence) is in place between you and us, it applies alongside these terms; where they conflict, the written agreement prevails.',
  ]],
  ['2. Evaluation licence', [
    'We grant you a limited, non-exclusive, non-transferable, revocable right to use the Service, through the accounts we issue to you, solely to evaluate whether to license it, until your account expires or we end access.',
    'Accounts are personal to the named organisation. Do not share sign-in details outside the evaluation team or let others use your account.',
  ]],
  ['3. Confidential information', [
    'Everything you see or receive through the Service is our confidential information and trade secret, including: the structured framework and method; the sequence, roles and design of the AI agents; their instructions and prompts; the calculation models; the screens, templates, memo and presentation formats; the videos, guides and the demo case.',
    'You must keep it confidential, use it only for the evaluation, and protect it with at least reasonable care. This does not cover information that is already public through no fault of yours, that you already lawfully knew, or that you develop independently without using our information.',
  ]],
  ['4. What you must not do', [
    'You must not, and must not help anyone else to: (a) copy, reproduce, record, screen-capture for distribution, or document the Service, its method or its outputs beyond your internal evaluation; (b) reverse engineer, decompile, inspect or extract the Service’s code, prompts or calculation logic, including by trying to make the AI agents reveal their instructions; (c) use automated tools, scripts or bulk requests against the Service; (d) use the Service, its method or any confidential information to design, build, train, improve or benchmark a product or service that competes with it; (e) use any output of the Service to train or fine-tune an AI model; (f) remove or obscure any confidentiality, licence or ownership marks; (g) try to get around access limits, usage limits or security measures.',
  ]],
  ['5. Ownership', [
    'We, and our licensors, own all rights in the Service, the framework and method, the agents and their prompts, the calculation models, templates and materials, and any improvements to them. Nothing in these terms transfers any of these rights to you.',
    'You keep ownership of the information you enter about your organisation. You may use the reports and presentations the Service produces for your case internally, for the evaluation.',
  ]],
  ['6. Feedback', [
    'If you give us suggestions or feedback about the Service, we may use them freely, without obligation to you.',
  ]],
  ['7. Your information and AI processing', [
    'The Service sends what you enter, and the documents you upload, to third-party AI model providers to generate responses, and uses web search to gather public evidence. Do not enter personal data, or information you are not permitted to share, unless agreed with us in writing.',
    'We log usage of the Service (including sign-ins, actions, agent requests and your acceptance of these terms) to operate, secure and protect it.',
  ]],
  ['8. No professional advice', [
    'The Service is an AI-supported sparring partner. Its outputs are AI-generated starting points that may be incomplete or wrong. They are not financial, investment, legal, accounting or other professional advice, and must be checked before you rely on them.',
  ]],
  ['9. No warranty; limitation of liability', [
    'The Service is provided for evaluation “as is” and “as available”, without warranties of any kind. To the extent permitted by law, we are not liable for any indirect or consequential loss, or for any loss arising from reliance on outputs, and our total liability under these terms is limited to [amount to be set by counsel].',
  ]],
  ['10. Ending the evaluation', [
    'We may suspend or end access at any time. When access ends, or at our request, you must stop using the Service and delete or return any of our confidential information you hold. Sections 3 to 9 and 11 continue to apply after the evaluation ends.',
  ]],
  ['11. Remedies and law', [
    'A breach of sections 3 or 4 may cause us harm that money alone cannot remedy, so we may seek an injunction or other equitable relief in addition to any other remedy.',
    'These terms are governed by the laws of [jurisdiction to be set by counsel], and the courts of [venue] have exclusive jurisdiction.',
  ]],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function termsBodyHTML() {
  return SECTIONS.map(([h, ps]) => `<h3>${esc(h)}</h3>${ps.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('');
}

function termsMarkdown() {
  return SECTIONS.map(([h, ps]) => `## ${h}\n\n${ps.join('\n\n')}`).join('\n\n');
}

function agentRTermsHTML(user, error = '') {
  const lic = esc((user && (user.licensee || user.cohortName)) || '');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>AgentR · Evaluation terms</title>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;color:#10191b;background:#f4f8f8}
.top{display:flex;align-items:center;gap:10px;padding:14px max(5vw,16px);background:#0a2c30;color:#eaf6f5;font:700 14px 'Space Grotesk',sans-serif}
.top b{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#ff6a3d;color:#fff}
.top a{margin-left:auto;color:#bfe0dd;font:500 14px Inter,sans-serif;text-decoration:none}
main{max-width:820px;margin:32px auto;padding:0 16px}
.card{background:#fff;border:1px solid #e3eaea;border-radius:16px;padding:28px clamp(18px,4vw,36px)}
h1{font:700 30px 'Space Grotesk',sans-serif;letter-spacing:-.01em}
.sub{color:#4b5b5e;margin-top:8px;line-height:1.55}
.terms{margin-top:18px;max-height:52vh;overflow:auto;border:1px solid #e3eaea;border-radius:12px;padding:6px 20px 18px;background:#fbfdfd}
.terms h3{font:600 16px 'Space Grotesk',sans-serif;margin-top:16px}
.terms p{font-size:14.5px;line-height:1.6;color:#26383b;margin-top:6px}
form{margin-top:18px;display:grid;gap:14px}
label{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5}
input[type=checkbox]{width:18px;height:18px;margin-top:3px;accent-color:#ff6a3d}
.row{display:flex;gap:10px;flex-wrap:wrap}
button,.btn{min-height:46px;padding:0 20px;border-radius:10px;font:600 15px Inter,sans-serif;border:0;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
button{background:#ff6a3d;color:#fff}button:disabled{opacity:.45;cursor:not-allowed}
.btn{border:1px solid #c9d6d6;color:#0d3b40;background:#fff}
.err{background:#fdecec;border:1px solid #f5b5b5;color:#9b1c1c;border-radius:10px;padding:10px 12px;font-size:14px}
.ver{font-size:12.5px;color:#6b7b7e}
</style></head><body>
<header class="top"><b>R</b>STRATEGY COMPASS · AgentR<a href="/agentr/logout">Sign out</a></header>
<main><div class="card">
  <h1>Evaluation terms</h1>
  <p class="sub">Before you start your evaluation of AgentR${lic ? ` for <b>${lic}</b>` : ''}, please read and accept these terms. They protect the confidential method behind the tool. Your acceptance is recorded with the date and time.</p>
  ${error ? `<p class="err" style="margin-top:14px">${esc(error)}</p>` : ''}
  <div class="terms" tabindex="0" aria-label="Evaluation terms">${termsBodyHTML()}</div>
  <form method="POST" action="/agentr/terms">
    <label><input type="checkbox" name="agree" value="1" id="agree" required> I have read these Evaluation Terms and accept them on behalf of myself and my organisation.</label>
    <div class="row"><button type="submit" id="go" disabled>I accept</button><a class="btn" href="/agentr/logout">Decline and sign out</a></div>
    <div class="ver">Version ${TERMS_VERSION} · ${LICENSOR}</div>
  </form>
</div></main>
<script>var a=document.getElementById('agree'),g=document.getElementById('go');a.addEventListener('change',function(){g.disabled=!a.checked});</script>
</body></html>`;
}

// The exact wording shown, and its SHA-256 fingerprint. Every acceptance stores the fingerprint, and the full text
// is archived in terms_texts, so it can later be shown which wording each person agreed to.
const TERMS_TEXT = `AgentR Evaluation Terms\nVersion ${TERMS_VERSION} · ${LICENSOR}\n\n${termsMarkdown()}\n\nAcceptance statement: I have read these Evaluation Terms and accept them on behalf of myself and my organisation.`;
const TERMS_SHA256 = require('crypto').createHash('sha256').update(TERMS_TEXT, 'utf8').digest('hex');

module.exports = { TERMS_VERSION, LICENSOR, TERMS_TEXT, TERMS_SHA256, agentRTermsHTML, termsMarkdown };

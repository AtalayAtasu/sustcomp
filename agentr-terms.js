// AgentR evaluation terms and the privacy notice for the acceptance record.
// Demo accounts must accept the current TERMS_VERSION at sign-in; each acceptance is logged (terms_acceptances)
// with a SHA-256 fingerprint of the exact text, archived in terms_texts.
// Change TERMS_VERSION whenever any wording here changes, so every demo user accepts the new version.

const TERMS_VERSION = '2026-12-21b';
const LICENSOR = 'ACPIT Consulting Inc';
const LICENSOR_FULL = 'ACPIT Consulting Inc, a Delaware corporation (file number 6677966) with its registered office at 300 Creek View Road, Suite 209, Newark, Delaware 19711, USA';
const PRIVACY_EMAIL = 'acpitcons.adm@gmail.com';

const ACCEPT_STATEMENT = 'I have read these Evaluation Terms and the privacy notice, and accept the terms on behalf of myself and my organisation. I understand that AgentR is an ideation tool, not advice, and that any decision based on it is my own.';

// A section holds paragraphs (strings) and bullet lists ({ list: [[bold lead, text], ...] }).
const SECTIONS = [
  ['1. Acceptance', [
    `These Evaluation Terms govern your access to AgentR, the Sustainability and Resilience Compass (the “Service”), provided by ${LICENSOR_FULL} (“we”, “us”). By ticking the box and clicking “I accept”, you confirm that you accept these terms on behalf of yourself and the organisation named on your account (together, “you”), and that you are authorised to do so.`,
    'These terms add to the non-disclosure agreement you signed with us before receiving access, and to any licence agreement between us; they do not replace them. Where they conflict, the provision that gives our confidential information the greater protection applies.',
    'We keep an electronic record of your acceptance, including the account, organisation, date and time, IP address, and the version and fingerprint of the exact text accepted. You agree that this record is valid evidence of your acceptance of these terms.',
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
    'We log usage of the Service (including sign-ins, actions, agent requests and your acceptance of these terms) to operate, secure and protect it, and to show that these terms were accepted. We keep acceptance records for 5 years after the evaluation ends.',
  ]],
  ['8. An ideation tool, not advice; your decisions are yours', [
    'The Service is an AI-supported sparring partner for ideation. It helps you form your own thoughts and plans from the information you provide and publicly available information on the web. It is not a consultant, and its use does not constitute consultancy, advisory or any other professional service.',
    { list: [
      ['No advice.', 'Outputs are not financial, investment, strategic, legal, tax, accounting, engineering or other professional advice, or a recommendation to take or avoid any action.'],
      ['No relationship.', 'Using the Service creates no advisory, client or fiduciary relationship between you and us.'],
      ['Unverified information.', 'Outputs are generated by AI from your inputs and public web sources, which we do not check. They may be inaccurate, incomplete or out of date. Figures, including NPV+ results and climate stress cases, are illustrations, not forecasts or guarantees.'],
      ['Your responsibility.', 'You alone decide whether and how to use any output. You are solely responsible for every decision, action or omission based on the Service, for checking outputs independently, and for obtaining professional advice where needed.'],
      ['No liability for decisions.', 'To the extent permitted by law, we accept no liability for any loss or damage arising from any decision, action or omission based on the Service or its outputs.'],
      ['No attribution to us.', `You must not present outputs to anyone as advice from, or endorsed by, ${LICENSOR}.`],
    ] },
  ]],
  ['9. No warranty; limitation of liability', [
    'The Service is provided for evaluation “as is” and “as available”, without warranties of any kind. To the extent permitted by law, we are not liable for any indirect or consequential loss, or for any loss arising from reliance on outputs, and our total liability under these terms is limited to €1,000. These limits do not apply to loss caused by our gross negligence or wilful misconduct, or where the law does not allow liability to be limited.',
  ]],
  ['10. Ending the evaluation', [
    'We may suspend or end access at any time. When access ends, or at our request, you must stop using the Service and delete or return any of our confidential information you hold. Sections 3 to 9 and 11 continue to apply after the evaluation ends.',
  ]],
  ['11. Remedies and law', [
    'A breach of sections 3 or 4 may cause us harm that money alone cannot remedy, so we may seek an injunction or other equitable relief in addition to any other remedy.',
    'These terms, and any dispute arising from them, are governed by French law. The courts of Paris, France, have exclusive jurisdiction: the international commercial chamber of the Paris commercial court at first instance, and the international commercial chamber of the Paris Court of Appeal on appeal. Proceedings may be conducted in English.',
  ]],
];

const PRIVACY = [
  ['', [
    `This notice explains how ${LICENSOR} handles the record kept when you accept the AgentR Evaluation Terms.`,
  ]],
  ['Who is responsible', [
    `${LICENSOR}, a Delaware corporation (file number 6677966), registered office 300 Creek View Road, Suite 209, Newark, Delaware 19711, USA, is the controller of this data. Contact: ${PRIVACY_EMAIL}.`,
  ]],
  ['What we record', [
    { list: [
      ['Your account:', 'username and account ID.'],
      ['Your organisation:', 'the organisation named on your account.'],
      ['When:', 'the date and time you accepted.'],
      ['Where from:', 'your IP address and browser type (user agent).'],
      ['What you accepted:', 'the terms version and a fingerprint of the exact text.'],
      ['Later changes:', 'the date and reason, if the acceptance was later replaced by a new one.'],
    ] },
    'We collect this data directly from your account and your browser when you click “I accept”. You cannot use AgentR without accepting the terms, so this record is needed to give you access.',
  ]],
  ['Why we keep it, and on what basis', [
    'We keep the record to show that you and your organisation accepted the Evaluation Terms, and to protect our confidential information and intellectual property, including in a dispute. The legal basis is our legitimate interest in proving the agreement and protecting our rights (GDPR article 6(1)(f)). We do not use the record for marketing, profiling or automated decisions, and we do not send it to AI model providers.',
  ]],
  ['Who can see it', [
    `Only ${LICENSOR} and the providers that host the AgentR service and its database, under contract and on our instructions. We may also share it with our advisers, or with a court or authority, where needed to establish, exercise or defend legal claims.`,
  ]],
  ['Transfers outside Europe', [
    `${LICENSOR} and its hosting providers are based in the United States, so the record is stored and processed there. Transfers are protected by the safeguards GDPR requires, such as the European Commission’s standard contractual clauses.`,
  ]],
  ['How long we keep it', [
    'Five years after your evaluation ends, matching the French limitation period for contract claims (Civil Code article 2224). If a dispute is underway at that point, we keep it until the dispute is resolved. Records are not deleted when an account is reset or removed, as they are needed as evidence.',
  ]],
  ['Your rights', [
    'You can ask to access or correct your data, ask us to restrict its use, or object to our use of it. Because the record is evidence of an agreement, we may need to keep it after an objection or an erasure request, where we have compelling legitimate grounds or need it for legal claims; we will tell you if so. To exercise these rights, write to the contact above.',
    'You can also complain to a data protection authority, in particular in the EU country where you live or work. In France this is the CNIL (www.cnil.fr).',
  ]],
  ['Changes', [
    'We will update this notice if our handling of the record changes, and show the new version the next time you accept the terms.',
  ]],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function bodyHTML(sections) {
  return sections.map(([h, items]) => (h ? `<h3>${esc(h)}</h3>` : '') + items.map((it) => typeof it === 'string'
    ? `<p>${esc(it)}</p>`
    : `<ul>${it.list.map(([b, t]) => `<li><b>${esc(b)}</b> ${esc(t)}</li>`).join('')}</ul>`).join('')).join('');
}
function bodyMarkdown(sections) {
  return sections.map(([h, items]) => (h ? `## ${h}\n\n` : '') + items.map((it) => typeof it === 'string'
    ? it : it.list.map(([b, t]) => `- **${b}** ${t}`).join('\n')).join('\n\n')).join('\n\n');
}
const termsMarkdown = () => bodyMarkdown(SECTIONS);

// The exact wording shown, and its SHA-256 fingerprint. Every acceptance stores the fingerprint, and the full text
// is archived in terms_texts, so it can later be shown which wording each person agreed to.
const TERMS_TEXT = `AgentR Evaluation Terms\nVersion ${TERMS_VERSION} · ${LICENSOR}\n\n${termsMarkdown()}\n\n# Privacy notice: evaluation-terms acceptance records\n\n${bodyMarkdown(PRIVACY)}\n\nAcceptance statement: ${ACCEPT_STATEMENT}`;
const TERMS_SHA256 = require('crypto').createHash('sha256').update(TERMS_TEXT, 'utf8').digest('hex');

const STYLE = `<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;color:#10191b;background:#f4f8f8}
.top{display:flex;align-items:center;gap:10px;padding:14px max(5vw,16px);background:#0a2c30;color:#eaf6f5;font:700 14px 'Space Grotesk',sans-serif}
.top b{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#ff6a3d;color:#fff}
.top a{margin-left:auto;color:#bfe0dd;font:500 14px Inter,sans-serif;text-decoration:none}
main{max-width:820px;margin:32px auto;padding:0 16px}
.card{background:#fff;border:1px solid #e3eaea;border-radius:16px;padding:28px clamp(18px,4vw,36px)}
h1{font:700 30px 'Space Grotesk',sans-serif;letter-spacing:-.01em}
.sub{color:#4b5b5e;margin-top:8px;line-height:1.55}
.terms{margin-top:18px;max-height:52vh;overflow:auto;border:1px solid #e3eaea;border-radius:12px;padding:6px 20px 18px;background:#fbfdfd}
.terms h3{font:600 16px 'Space Grotesk',sans-serif;margin-top:16px}
.terms p,.terms li{font-size:14.5px;line-height:1.6;color:#26383b;margin-top:6px}
.terms ul{padding-left:20px}
.plain{max-height:none}
form{margin-top:18px;display:grid;gap:14px}
label{display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5}
input[type=checkbox]{width:18px;height:18px;margin-top:3px;flex:none;accent-color:#ff6a3d}
.row{display:flex;gap:10px;flex-wrap:wrap}
button,.btn{min-height:46px;padding:0 20px;border-radius:10px;font:600 15px Inter,sans-serif;border:0;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
button{background:#ff6a3d;color:#fff}button:disabled{opacity:.45;cursor:not-allowed}
.btn{border:1px solid #c9d6d6;color:#0d3b40;background:#fff}
.err{background:#fdecec;border:1px solid #f5b5b5;color:#9b1c1c;border-radius:10px;padding:10px 12px;font-size:14px}
.ver{font-size:12.5px;color:#6b7b7e}
.sub a,.ver a{color:#0d6b6f}
</style>`;

function agentRTermsHTML(user, error = '') {
  const lic = esc((user && (user.licensee || user.cohortName)) || '');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>AgentR · Evaluation terms</title>
${STYLE}</head><body>
<header class="top"><b>R</b>SUSTAINABILITY AND RESILIENCE COMPASS · AgentR<a href="/agentr/logout">Sign out</a></header>
<main><div class="card">
  <h1>Evaluation terms</h1>
  <p class="sub">Before you start your evaluation of AgentR${lic ? ` for <b>${lic}</b>` : ''}, please read and accept these terms. They add to the non-disclosure agreement you signed, protect the confidential method behind the tool, and make clear that AgentR is an ideation tool, not advice. Your acceptance is recorded with the date and time, as described in the <a href="/agentr/privacy" target="_blank" rel="noopener">privacy notice</a>.</p>
  ${error ? `<p class="err" style="margin-top:14px">${esc(error)}</p>` : ''}
  <div class="terms" tabindex="0" aria-label="Evaluation terms">${bodyHTML(SECTIONS)}</div>
  <form method="POST" action="/agentr/terms">
    <label><input type="checkbox" name="agree" value="1" id="agree" required> ${esc(ACCEPT_STATEMENT)}</label>
    <div class="row"><button type="submit" id="go" disabled>I accept</button><a class="btn" href="/agentr/logout">Decline and sign out</a></div>
    <div class="ver">Version ${TERMS_VERSION} · ${LICENSOR} · <a href="/agentr/privacy" target="_blank" rel="noopener">Privacy notice</a></div>
  </form>
</div></main>
<script>var a=document.getElementById('agree'),g=document.getElementById('go');a.addEventListener('change',function(){g.disabled=!a.checked});</script>
</body></html>`;
}

function agentRPrivacyHTML() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>AgentR · Privacy notice</title>
${STYLE}</head><body>
<header class="top"><b>R</b>SUSTAINABILITY AND RESILIENCE COMPASS · AgentR<a href="/agentr">AgentR home</a></header>
<main><div class="card">
  <h1>Privacy notice: evaluation-terms acceptance records</h1>
  <div class="terms plain">${bodyHTML(PRIVACY)}</div>
  <p class="ver" style="margin-top:14px">Version ${TERMS_VERSION} · ${LICENSOR}</p>
</div></main>
</body></html>`;
}

module.exports = { TERMS_VERSION, LICENSOR, TERMS_TEXT, TERMS_SHA256, agentRTermsHTML, agentRPrivacyHTML, termsMarkdown };

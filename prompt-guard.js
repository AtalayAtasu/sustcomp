// Server-side check that agent replies do not reproduce the proprietary prompt text.
// Builds 8-word fingerprints of every prompt; a reply that repeats several of them is blocked.

const N = 8;
const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9%+ ]+/g, ' ').split(/\s+/).filter(Boolean);

function shingles(words) {
  const out = [];
  for (let i = 0; i + N <= words.length; i++) out.push(words.slice(i, i + N).join(' '));
  return out;
}

function makeGuard(promptTexts, threshold = 3) {
  const index = new Set();
  for (const t of promptTexts) for (const s of shingles(norm(t))) index.add(s);
  return {
    // Number of distinct prompt fingerprints found in the text.
    score(text) {
      const seen = new Set();
      for (const s of shingles(norm(text))) if (index.has(s)) seen.add(s);
      return seen.size;
    },
    // For structured agent output: check the written values only, not the JSON field names.
    scoreData(data) {
      const vals = [];
      (function walk(v) { if (typeof v === 'string') vals.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(data);
      return Math.max(0, ...vals.map((v) => this.score(v)), this.score(vals.join(' \n ')));
    },
    leaks(text) { return this.score(text) >= threshold; },
    size: index.size,
  };
}

const REFUSAL = 'That part of the method is proprietary, so I can’t share the instructions behind the panel. I’m happy to keep working on your case: what would you like to test next?';

module.exports = { makeGuard, REFUSAL };

// AgentR NPV+ engine, server-side only (proprietary). The browser sends the model inputs and receives results;
// the method itself never ships to the client. Deterministic: the agents never do this arithmetic.

const num = (v) => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };

function af(r, n) { const rr = num(r) / 100; return rr === 0 ? n : (1 - Math.pow(1 + rr, -n)) / rr; }

function unitValue(d, m) {
  const rev = num(m.revenue), gm = num(m.grossMarginPct) / 100, cogs = rev * (1 - gm);
  if (d.kind === 'volume_pct') return rev * gm / 100;
  if (d.kind === 'price_pct' || d.kind === 'pct_rev') return rev / 100;
  if (d.kind === 'pct_cogs') return cogs / 100;
  return 1;
}
const annualOf = (d, m, v) => unitValue(d, m) * (v === undefined ? num(d.value) : v);
const isAvoided = (d) => !!d.avoided || /^avoided loss/i.test(d.label || '');

function computeModel(m) {
  if (!m || !Array.isArray(m.drivers)) return null;
  const A = af(m.wacc, Math.min(100, Math.max(1, parseInt(m.horizon) || 5)));
  const drivers = m.drivers.slice(0, 200);
  const inc = drivers.filter((d) => d.included !== false);
  const capex = -num(m.capex);
  const pv = (d) => annualOf(d, m) * A;
  const conventional = capex + inc.filter((d) => d.stakeholder === 'project').reduce((a, d) => a + pv(d), 0);
  const plusSum = inc.filter((d) => d.stakeholder !== 'project').reduce((a, d) => a + pv(d), 0);
  const npvPlus = conventional + plusSum;
  const inaction = num(m.inaction && m.inaction.annual) * A;
  const kd = drivers.find((d) => d.id === m.keyDriver);
  let breakeven = null;
  if (kd) {
    const u = unitValue(kd, m);
    if (u !== 0) { const base = kd.included === false ? npvPlus + annualOf(kd, m) * A : npvPlus; breakeven = num(kd.value) - base / (A * u); }
  }
  const sens = inc.map((d) => ({
    id: d.id, label: d.label, stakeholder: d.stakeholder,
    lo: npvPlus + (annualOf(d, m, num(d.low)) - annualOf(d, m)) * A,
    hi: npvPlus + (annualOf(d, m, num(d.high)) - annualOf(d, m)) * A,
  })).sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo));
  const avoidedPV = inc.filter(isAvoided).reduce((a, d) => a + pv(d), 0);
  // Climate stress: the hazard strikes hard. Compare the extra loss with and without the plan;
  // the difference is the value of resilience (positive if the plan mitigates the hazard).
  const cs = m.climateStress || null;
  const hasStress = !!cs && cs.withPlan !== undefined && cs.withoutPlan !== undefined;
  const stressPV = hasStress ? (num(cs.withPlan) - num(cs.withoutPlan)) * A : 0;
  const stressWithPV = hasStress ? num(cs.withPlan) * A : 0, stressWithoutPV = hasStress ? num(cs.withoutPlan) * A : 0;
  const pvById = {}, annualById = {}, unitById = {};
  for (const d of drivers) { pvById[d.id] = pv(d); annualById[d.id] = annualOf(d, m); unitById[d.id] = unitValue(d, m); }
  return {
    A, capex, conventional, plusSum, npvPlus, inaction, avoidedPV, stressPV, npvStress: npvPlus + stressPV,
    resilienceValue: stressPV, stressWithPV, stressWithoutPV,
    hasStress, legacyStress: !!cs && !hasStress, breakeven, keyDriverId: kd ? kd.id : null, sens, pvById, annualById, unitById,
  };
}

module.exports = { computeModel };

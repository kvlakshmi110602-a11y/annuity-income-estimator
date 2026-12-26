// Annuity Income Estimator — pure domain logic (sample/illustrative rates only,
// not a quote, not financial or insurance advice). All money in integer cents.

const PAYOUT_TABLE = [ // illustrative monthly income per $100,000 of premium, life-only, no COLA
  { age: 55, monthlyPer100kCents: 46000 }, { age: 60, monthlyPer100kCents: 52000 },
  { age: 62, monthlyPer100kCents: 56000 }, { age: 65, monthlyPer100kCents: 61000 },
  { age: 67, monthlyPer100kCents: 65000 }, { age: 70, monthlyPer100kCents: 72000 },
  { age: 75, monthlyPer100kCents: 83000 }, { age: 80, monthlyPer100kCents: 96000 },
];
const OPTIONS = {
  "life-only":        { label: "Life only", factor: 1.00, certainYears: 0,  survivorPct: 0 },
  "life-10-certain":  { label: "Life with 10 years certain", factor: 0.96, certainYears: 10, survivorPct: 0 },
  "life-20-certain":  { label: "Life with 20 years certain", factor: 0.90, certainYears: 20, survivorPct: 0 },
  "joint-100":        { label: "Joint & 100% survivor", factor: 0.88, certainYears: 0, survivorPct: 100 },
  "joint-75":         { label: "Joint & 75% survivor", factor: 0.92, certainYears: 0, survivorPct: 75 },
};
const COLA_FACTORS = { 0: 1.00, 2: 0.82, 3: 0.74 }; // higher COLA => lower starting income
const DEFAULT_PROFILE = {
  premiumCents: 20000000, currentAge: 60, incomeStartAge: 65, option: "life-10-certain",
  colaPct: 0, deferralGrowthPct: 3, desiredMonthlyCents: 250000, otherMonthlyIncomeCents: 180000,
};

function validateProfile(p) {
  const e = {};
  if (!p || typeof p !== "object") return { profile: "Profile object required" };
  if (!Number.isInteger(p.premiumCents) || p.premiumCents <= 0) e.premiumCents = "Premium must be a positive amount";
  if (!Number.isInteger(p.currentAge) || p.currentAge < 18 || p.currentAge > 95) e.currentAge = "Current age must be 18–95";
  if (!Number.isInteger(p.incomeStartAge) || p.incomeStartAge < 50 || p.incomeStartAge > 95) e.incomeStartAge = "Income start age must be 50–95";
  else if (Number.isInteger(p.currentAge) && p.incomeStartAge < p.currentAge) e.incomeStartAge = "Income cannot start before current age";
  if (!OPTIONS[p.option]) e.option = "Choose a payout option";
  if (!(p.colaPct in COLA_FACTORS)) e.colaPct = "COLA must be 0, 2, or 3 percent";
  if (typeof p.deferralGrowthPct !== "number" || p.deferralGrowthPct < 0 || p.deferralGrowthPct > 10) e.deferralGrowthPct = "Deferral growth must be 0–10%";
  if (!Number.isInteger(p.desiredMonthlyCents) || p.desiredMonthlyCents < 0) e.desiredMonthlyCents = "Desired monthly income cannot be negative";
  if (!Number.isInteger(p.otherMonthlyIncomeCents) || p.otherMonthlyIncomeCents < 0) e.otherMonthlyIncomeCents = "Other monthly income cannot be negative";
  return e;
}

// Linear interpolation between table ages; clamps outside the table.
function baseMonthlyPer100k(age) {
  if (age <= PAYOUT_TABLE[0].age) return PAYOUT_TABLE[0].monthlyPer100kCents;
  for (let i = 1; i < PAYOUT_TABLE.length; i++) {
    if (age <= PAYOUT_TABLE[i].age) {
      const a = PAYOUT_TABLE[i - 1], b = PAYOUT_TABLE[i];
      return Math.round(a.monthlyPer100kCents + (b.monthlyPer100kCents - a.monthlyPer100kCents) * (age - a.age) / (b.age - a.age));
    }
  }
  return PAYOUT_TABLE[PAYOUT_TABLE.length - 1].monthlyPer100kCents;
}

function monthlyIncomeCents(premiumAtStartCents, startAge, option, colaPct) {
  return Math.round(premiumAtStartCents / 10000000 * baseMonthlyPer100k(startAge) * OPTIONS[option].factor * COLA_FACTORS[colaPct]);
}

// Total nominal income received from startAge to toAge (exclusive), COLA applied yearly.
function totalIncomeToAge(monthlyCents, colaPct, startAge, toAge) {
  let total = 0;
  for (let age = startAge; age < toAge; age++)
    total += Math.round(monthlyCents * Math.pow(1 + colaPct / 100, age - startAge)) * 12;
  return total;
}

// First age at which cumulative income >= original premium; null if not by 110.
function breakEvenAge(monthlyCents, colaPct, startAge, premiumCents) {
  let total = 0;
  for (let age = startAge; age <= 110; age++) {
    total += Math.round(monthlyCents * Math.pow(1 + colaPct / 100, age - startAge)) * 12;
    if (total >= premiumCents) return age + 1;
  }
  return null;
}

function analyze(p) {
  const deferralYears = p.incomeStartAge - p.currentAge;
  const premiumAtStartCents = Math.round(p.premiumCents * Math.pow(1 + p.deferralGrowthPct / 100, deferralYears));
  const monthlyCents = monthlyIncomeCents(premiumAtStartCents, p.incomeStartAge, p.option, p.colaPct);
  const annualCents = monthlyCents * 12;
  const opt = OPTIONS[p.option];
  const gapCents = Math.max(0, p.desiredMonthlyCents - p.otherMonthlyIncomeCents);
  const coveragePct = gapCents === 0 ? 100 : Math.round(monthlyCents / gapCents * 1000) / 10;
  return {
    deferralYears, premiumAtStartCents, monthlyCents, annualCents,
    payoutRatePct: Math.round(annualCents / premiumAtStartCents * 1000) / 10,
    optionLabel: opt.label, survivorMonthlyCents: Math.round(monthlyCents * opt.survivorPct / 100),
    guaranteedMinimumCents: totalIncomeToAge(monthlyCents, p.colaPct, p.incomeStartAge, p.incomeStartAge + opt.certainYears),
    breakEvenAge: breakEvenAge(monthlyCents, p.colaPct, p.incomeStartAge, p.premiumCents),
    totalsByAge: [80, 85, 90, 95].map((age) => ({ age, totalCents: totalIncomeToAge(monthlyCents, p.colaPct, p.incomeStartAge, Math.max(age, p.incomeStartAge)) })),
    incomeGapCents: gapCents, remainingGapCents: Math.max(0, gapCents - monthlyCents), coveragePct,
    // What a fixed (0% COLA) payment buys after inflation at an assumed 3%/yr.
    purchasingPower: [10, 20].map((years) => ({ years, realMonthlyCents: Math.round(monthlyCents * Math.pow(1 + p.colaPct / 100, years) / Math.pow(1.03, years)) })),
  };
}

function compareOptions(p) {
  const a = analyze(p);
  return Object.keys(OPTIONS).map((key) => {
    const monthlyCents = monthlyIncomeCents(a.premiumAtStartCents, p.incomeStartAge, key, p.colaPct);
    return { option: key, label: OPTIONS[key].label, monthlyCents,
      guaranteedMinimumCents: totalIncomeToAge(monthlyCents, p.colaPct, p.incomeStartAge, p.incomeStartAge + OPTIONS[key].certainYears),
      survivorMonthlyCents: Math.round(monthlyCents * OPTIONS[key].survivorPct / 100) };
  }).sort((x, y) => y.monthlyCents - x.monthlyCents);
}

function startAgeSensitivity(p) {
  return [0, 2, 5].map((delay) => {
    const startAge = Math.min(95, p.incomeStartAge + delay);
    const r = analyze({ ...p, incomeStartAge: startAge });
    return { delayYears: delay, startAge, monthlyCents: r.monthlyCents, breakEvenAge: r.breakEvenAge };
  });
}

function createStore() {
  let scenarios = [], nextId = 1;
  return {
    listScenarios: () => [...scenarios],
    addScenario(input) {
      const errors = validateProfile(input);
      if (!input || typeof input.name !== "string" || !input.name.trim()) errors.name = "Scenario name required";
      if (Object.keys(errors).length) return { errors };
      const scenario = { id: `scenario-${nextId++}`, name: input.name.trim(), profile: input, monthlyCents: analyze(input).monthlyCents };
      scenarios.push(scenario);
      return { scenario };
    },
    deleteScenario(id) { const n = scenarios.length; scenarios = scenarios.filter((s) => s.id !== id); return scenarios.length < n; },
  };
}

module.exports = { PAYOUT_TABLE, OPTIONS, COLA_FACTORS, DEFAULT_PROFILE, validateProfile, baseMonthlyPer100k, monthlyIncomeCents, totalIncomeToAge, breakEvenAge, analyze, compareOptions, startAgeSensitivity, createStore };

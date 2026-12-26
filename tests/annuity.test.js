const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_PROFILE, validateProfile, baseMonthlyPer100k, monthlyIncomeCents, totalIncomeToAge, breakEvenAge, analyze, compareOptions, startAgeSensitivity, createStore } = require("../lib/annuity");

test("default profile is valid", () => assert.deepEqual(validateProfile(DEFAULT_PROFILE), {}));
test("rejects non-positive premium and start before current age", () => {
  const e = validateProfile({ ...DEFAULT_PROFILE, premiumCents: 0, incomeStartAge: 50 });
  assert.ok(e.premiumCents && e.incomeStartAge);
});
test("rejects unknown option and unsupported COLA", () => {
  const e = validateProfile({ ...DEFAULT_PROFILE, option: "bogus", colaPct: 5 });
  assert.ok(e.option && e.colaPct);
});
test("payout table hits exact ages and interpolates between", () => {
  assert.equal(baseMonthlyPer100k(65), 61000);
  assert.ok(baseMonthlyPer100k(63) > baseMonthlyPer100k(62) && baseMonthlyPer100k(63) < baseMonthlyPer100k(65));
});
test("payout rate rises with start age", () => assert.ok(baseMonthlyPer100k(70) > baseMonthlyPer100k(60)));
test("life-only pays more than joint-100 for same premium", () =>
  assert.ok(monthlyIncomeCents(10000000, 65, "life-only", 0) > monthlyIncomeCents(10000000, 65, "joint-100", 0)));
test("COLA lowers starting income", () =>
  assert.ok(monthlyIncomeCents(10000000, 65, "life-only", 3) < monthlyIncomeCents(10000000, 65, "life-only", 0)));
test("deferral growth compounds premium to start age", () => {
  const a = analyze(DEFAULT_PROFILE); // $200k, 5 years at 3%
  assert.equal(a.deferralYears, 5);
  assert.equal(a.premiumAtStartCents, Math.round(20000000 * Math.pow(1.03, 5)));
});
test("no deferral means premium at start equals premium", () =>
  assert.equal(analyze({ ...DEFAULT_PROFILE, incomeStartAge: 60 }).premiumAtStartCents, 20000000));
test("guaranteed minimum covers the certain period, zero for life-only", () => {
  assert.ok(analyze(DEFAULT_PROFILE).guaranteedMinimumCents > 0);
  assert.equal(analyze({ ...DEFAULT_PROFILE, option: "life-only" }).guaranteedMinimumCents, 0);
});
test("totals by age increase with longevity", () => {
  const t = analyze(DEFAULT_PROFILE).totalsByAge;
  assert.ok(t[3].totalCents > t[0].totalCents);
});
test("break-even age is after start and cumulative income reaches premium", () => {
  const a = analyze(DEFAULT_PROFILE);
  assert.ok(a.breakEvenAge > 65);
  assert.ok(totalIncomeToAge(a.monthlyCents, 0, 65, a.breakEvenAge) >= DEFAULT_PROFILE.premiumCents);
});
test("income gap and coverage are computed against other income", () => {
  const a = analyze(DEFAULT_PROFILE); // desired $2,500, other $1,800 => gap $700
  assert.equal(a.incomeGapCents, 70000);
  assert.ok(a.coveragePct > 100 && a.remainingGapCents === 0);
});
test("option comparison ranks life-only first and start-age delay raises income", () => {
  assert.equal(compareOptions(DEFAULT_PROFILE)[0].option, "life-only");
  const s = startAgeSensitivity(DEFAULT_PROFILE);
  assert.ok(s[2].monthlyCents > s[0].monthlyCents);
});
test("scenario store adds, lists, deletes, and validates", () => {
  const store = createStore();
  assert.ok(store.addScenario({ ...DEFAULT_PROFILE }).errors.name);
  const { scenario } = store.addScenario({ ...DEFAULT_PROFILE, name: "Base" });
  assert.equal(store.listScenarios().length, 1);
  assert.ok(store.deleteScenario(scenario.id) && store.listScenarios().length === 0);
});

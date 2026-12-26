import React, { useState } from "react";
import type { AnnuityAnalysis, AnnuityProfile, OptionComparison } from "../types";

const money = (cents: number) => `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// Accessible estimator form: labelled controls, aria-live results, real table
// semantics so screen readers announce option rows/columns correctly.
export function AnnuityEstimator() {
  const [profile, setProfile] = useState<AnnuityProfile>({
    premiumCents: 20000000, currentAge: 60, incomeStartAge: 65, option: "life-10-certain",
    colaPct: 0, deferralGrowthPct: 3, desiredMonthlyCents: 250000, otherMonthlyIncomeCents: 180000,
  });
  const [analysis, setAnalysis] = useState<AnnuityAnalysis | null>(null);
  const [options, setOptions] = useState<OptionComparison[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const res = await fetch("/api/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile),
    });
    const data = await res.json();
    if (!res.ok) { setErrors(Object.values(data.errors)); setAnalysis(null); return; }
    setErrors([]); setAnalysis(data.analysis); setOptions(data.options);
  }

  const num = (key: keyof AnnuityProfile) => (ev: React.ChangeEvent<HTMLInputElement>) =>
    setProfile({ ...profile, [key]: Number(ev.target.value) });

  return (
    <main>
      <h1>Annuity Income Estimator</h1>
      <p>Illustrative sample rates only — not a quote, not financial or insurance advice.</p>
      <form onSubmit={submit}>
        <label htmlFor="premium">Premium (cents)</label>
        <input id="premium" type="number" value={profile.premiumCents} onChange={num("premiumCents")} />
        <label htmlFor="currentAge">Current age</label>
        <input id="currentAge" type="number" value={profile.currentAge} onChange={num("currentAge")} />
        <label htmlFor="startAge">Income start age</label>
        <input id="startAge" type="number" value={profile.incomeStartAge} onChange={num("incomeStartAge")} />
        <label htmlFor="option">Payout option</label>
        <select id="option" value={profile.option}
          onChange={(ev) => setProfile({ ...profile, option: ev.target.value as AnnuityProfile["option"] })}>
          <option value="life-only">Life only</option>
          <option value="life-10-certain">Life with 10 years certain</option>
          <option value="life-20-certain">Life with 20 years certain</option>
          <option value="joint-100">Joint &amp; 100% survivor</option>
          <option value="joint-75">Joint &amp; 75% survivor</option>
        </select>
        <button type="submit">Estimate income</button>
      </form>
      <section aria-live="polite" aria-label="Estimate results">
        {errors.length > 0 && <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        {analysis && (
          <>
            <h2>Estimated income: {money(analysis.monthlyCents)}/month</h2>
            <p>{analysis.optionLabel} · payout rate {analysis.payoutRatePct}%/year ·
              break-even age {analysis.breakEvenAge ?? "beyond 110"} ·
              guaranteed minimum {money(analysis.guaranteedMinimumCents)} ·
              income gap {money(analysis.incomeGapCents)}/month ({analysis.coveragePct}% covered)</p>
            <table>
              <caption>All payout options at this start age</caption>
              <thead><tr><th scope="col">Option</th><th scope="col">Monthly</th>
                <th scope="col">Guaranteed minimum</th><th scope="col">Survivor monthly</th></tr></thead>
              <tbody>
                {options.map((o) => (
                  <tr key={o.option}><th scope="row">{o.label}</th><td>{money(o.monthlyCents)}</td>
                    <td>{money(o.guaranteedMinimumCents)}</td><td>{money(o.survivorMonthlyCents)}</td></tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </main>
  );
}

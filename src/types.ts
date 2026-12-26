export type PayoutOption = "life-only" | "life-10-certain" | "life-20-certain" | "joint-100" | "joint-75";

export interface AnnuityProfile {
  premiumCents: number;
  currentAge: number;
  incomeStartAge: number;
  option: PayoutOption;
  colaPct: 0 | 2 | 3;
  deferralGrowthPct: number;
  desiredMonthlyCents: number;
  otherMonthlyIncomeCents: number;
}

export interface AnnuityAnalysis {
  deferralYears: number;
  premiumAtStartCents: number;
  monthlyCents: number;
  annualCents: number;
  payoutRatePct: number;
  optionLabel: string;
  survivorMonthlyCents: number;
  guaranteedMinimumCents: number;
  breakEvenAge: number | null;
  totalsByAge: { age: number; totalCents: number }[];
  incomeGapCents: number;
  remainingGapCents: number;
  coveragePct: number;
  purchasingPower: { years: number; realMonthlyCents: number }[];
}

export interface OptionComparison {
  option: PayoutOption;
  label: string;
  monthlyCents: number;
  guaranteedMinimumCents: number;
  survivorMonthlyCents: number;
}

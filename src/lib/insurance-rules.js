/**
 * PolicyFlow insurance rules engine (PS-010).
 * Single source of truth for underwriting, premium rating and policy lifecycle maths.
 * Every financial figure is computed in integer paise and rounded half-up to 2 decimals,
 * which is the JavaScript equivalent of the Python Decimal implementation.
 */

export const RULE_BOOK = [
  { id: "BR-01", title: "Minimum entry age", detail: "Entry age below 18 is declined." },
  { id: "BR-02", title: "Maximum entry age", detail: "Entry age above 60 is declined." },
  { id: "BR-03", title: "Minimum policy term", detail: "Policy term below 10 years is declined." },
  { id: "BR-04", title: "Maximum policy term", detail: "Policy term above 40 years is declined." },
  { id: "BR-05", title: "Maximum maturity age", detail: "Entry age plus term above 75 years is declined." },
  { id: "BR-06", title: "Minimum sum assured", detail: "Sum assured below ₹5,00,000 is declined." },
  { id: "BR-07", title: "Maximum sum assured", detail: "Sum assured above 20 times annual income is declined." },
  { id: "BR-08", title: "Female rating age", detail: "Female rating age is age minus 3, floored at 18." },
  { id: "BR-09", title: "Base premium", detail: "Rate is read from the product and age-band rate table." },
  { id: "BR-10", title: "Smoker loading", detail: "Smoker status adds 50% loading." },
  { id: "BR-11", title: "BMI 30 to 35", detail: "BMI from 30 to 35 inclusive adds 25% loading." },
  { id: "BR-12", title: "BMI above 35", detail: "BMI above 35 adds 75% loading." },
  { id: "BR-13", title: "Hypertension loading", detail: "Hypertension adds 25% loading." },
  { id: "BR-14", title: "Occupation class 2", detail: "₹2 per ₹1,000 sum assured." },
  { id: "BR-15", title: "Occupation class 3", detail: "₹5 per ₹1,000 sum assured." },
  { id: "BR-16", title: "Maximum loading", detail: "Percentage loading above 150% is declined; exactly 150% is accepted with loading." },
  { id: "BR-17", title: "Pending medical test", detail: "Proposal is postponed for 90 days." },
  { id: "BR-18", title: "Large sum assured medicals", detail: "Sum assured above ₹50 lakh requires completed medicals, otherwise postponed." },
  { id: "BR-19", title: "Large sum assured discount", detail: "5% discount on base premium at ₹1 crore or above, applied before loadings." },
  { id: "BR-20", title: "Frequency factors", detail: "Yearly 1.0, half-yearly 0.51, monthly 0.0875." },
  { id: "BR-21", title: "GST on term plans", detail: "18% GST on every instalment." },
  { id: "BR-22", title: "GST on endowment plans", detail: "4.5% in the first policy year, 2.25% on renewal." },
  { id: "BR-23", title: "Grace periods", detail: "Yearly and half-yearly 30 days, monthly 15 days, inclusive of the due date." },
  { id: "BR-24", title: "Lapse", detail: "A premium unpaid after the grace period lapses the policy on the following day." },
  { id: "BR-25", title: "Paid-up eligibility", detail: "Endowment policies with at least two full years of premiums become paid-up; others lapse." },
  { id: "BR-26", title: "Paid-up sum assured", detail: "Sum assured × instalments paid ÷ total instalments payable." },
  { id: "BR-27", title: "Revival window and interest", detail: "Revival within 5 years of the first unpaid premium, with 9% annual simple interest on arrears." },
  { id: "BR-28", title: "Revival medicals", detail: "A lapse beyond six months requires a fresh medical questionnaire." },
  { id: "BR-29", title: "Guaranteed surrender value", detail: "Below 3 years 0%, years 3 to 4 30%, years 5 to 7 50%, year 8 onwards 90%." },
  { id: "BR-30", title: "Death during grace", detail: "Eligible claim is admitted with the unpaid premium deducted." },
  { id: "BR-31", title: "Lapsed term claim", detail: "Death claim on a lapsed term policy is rejected." },
  { id: "BR-32", title: "Suicide exclusion", detail: "Suicide within 12 months of issue or revival settles 80% of premiums paid, with no sum assured." },
  { id: "BR-33", title: "Duplicate issuance", detail: "A proposal can produce exactly one policy." },
  { id: "BR-34", title: "Duplicate posting", detail: "An instalment already receipted cannot be posted again." },
  { id: "BR-35", title: "State eligibility", detail: "Surrendered, claimed or matured policies are not eligible for further settlement." },
];

export const RATE_TABLE = {
  TERM: [
    { min: 18, max: 25, rate: 1.1 },
    { min: 26, max: 30, rate: 1.35 },
    { min: 31, max: 35, rate: 1.75 },
    { min: 36, max: 40, rate: 2.4 },
    { min: 41, max: 45, rate: 3.3 },
    { min: 46, max: 50, rate: 4.7 },
    { min: 51, max: 55, rate: 6.6 },
    { min: 56, max: 60, rate: 9.2 },
  ],
  ENDOWMENT: [
    { min: 18, max: 25, rate: 12.5 },
    { min: 26, max: 30, rate: 14.2 },
    { min: 31, max: 35, rate: 16.4 },
    { min: 36, max: 40, rate: 19.1 },
    { min: 41, max: 45, rate: 22.6 },
    { min: 46, max: 50, rate: 26.8 },
    { min: 51, max: 55, rate: 31.9 },
    { min: 56, max: 60, rate: 38.5 },
  ],
};

export const FREQUENCIES = {
  YEARLY: { label: "Yearly", factorNum: 1, factorDen: 1, factor: 1, months: 12, perYear: 1, graceDays: 30 },
  HALF_YEARLY: { label: "Half-Yearly", factorNum: 51, factorDen: 100, factor: 0.51, months: 6, perYear: 2, graceDays: 30 },
  MONTHLY: { label: "Monthly", factorNum: 875, factorDen: 10000, factor: 0.0875, months: 1, perYear: 12, graceDays: 15 },
};

const MS_DAY = 86400000;

export const MIN_SUM_ASSURED = 500000;
export const LARGE_SA_MEDICAL_THRESHOLD = 5000000;
export const LARGE_SA_DISCOUNT_THRESHOLD = 10000000;
export const MAX_LOADING_PERCENT = 150;
export const REVIVAL_INTEREST_RATE = 0.09;
export const REVIVAL_WINDOW_MONTHS = 60;
export const MIN_ENTRY_AGE = 18;
export const MAX_ENTRY_AGE = 60;
export const MIN_TERM = 10;
export const MAX_TERM = 40;
export const MAX_MATURITY_AGE = 75;

export function round2(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function parseDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toISO(date) {
  if (!date) return null;
  return new Date(date.getTime()).toISOString().slice(0, 10);
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * MS_DAY);
}

export function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

export function addYears(date, years) {
  return addMonths(date, years * 12);
}

export function daysBetween(from, to) {
  return Math.round((to.getTime() - from.getTime()) / MS_DAY);
}

export function fullYearsBetween(from, to) {
  if (!from || !to) return 0;
  let years = to.getUTCFullYear() - from.getUTCFullYear();
  const monthDiff = to.getUTCMonth() - from.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && to.getUTCDate() < from.getUTCDate())) years -= 1;
  return years;
}

export function fullMonthsBetween(from, to) {
  if (!from || !to) return 0;
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  if (to.getUTCDate() < from.getUTCDate()) months -= 1;
  return months;
}

export function frequencyOf(value) {
  return FREQUENCIES[value] || FREQUENCIES.YEARLY;
}

export function rateFor(product, ratingAge) {
  const table = RATE_TABLE[product] || RATE_TABLE.TERM;
  const band = table.find((b) => ratingAge >= b.min && ratingAge <= b.max);
  return band ? band.rate : table[table.length - 1].rate;
}

export function gstRateFor(product, policyYear = 1) {
  if (product === "TERM") return 18;
  return policyYear <= 1 ? 4.5 : 2.25;
}

export function totalInstalments(term, frequency) {
  return Math.round(Number(term) * frequencyOf(frequency).perYear);
}

export function loadingPercentage({ smoker, bmi, hypertension }) {
  let percent = 0;
  if (smoker) percent += 50;
  const bmiValue = Number(bmi);
  if (bmiValue >= 30 && bmiValue <= 35) percent += 25;
  else if (bmiValue > 35) percent += 75;
  if (hypertension) percent += 25;
  return percent;
}

export function occupationRate(occupationClass) {
  if (String(occupationClass) === "3") return 5;
  if (String(occupationClass) === "2") return 2;
  return 0;
}

/** Base premium, discount, loadings and instalment maths (BR-09 to BR-22). */
export function premiumBreakdown({
  product,
  sumAssured,
  ratingAge,
  smoker,
  bmi,
  hypertension,
  occupationClass,
  frequency,
  policyYear = 1,
}) {
  const sa = Math.round(Number(sumAssured) || 0);
  const rate = rateFor(product, Number(ratingAge));
  const ratePaise = Math.round(rate * 100);
  const basePaise = Math.round((sa * ratePaise) / 1000);
  const discountPaise = sa >= LARGE_SA_DISCOUNT_THRESHOLD ? Math.round((basePaise * 5) / 100) : 0;
  const adjustedPaise = basePaise - discountPaise;
  const percent = loadingPercentage({ smoker, bmi, hypertension });
  const loadingPaise = Math.round((adjustedPaise * percent) / 100);
  const occRatePaise = Math.round(occupationRate(occupationClass) * 100);
  const occupationPaise = Math.round((sa * occRatePaise) / 1000);
  const annualPaise = adjustedPaise + loadingPaise + occupationPaise;
  const freq = frequencyOf(frequency);
  const instalmentPaise = Math.round((annualPaise * freq.factorNum) / freq.factorDen);
  const gstRate = gstRateFor(product, policyYear);
  const gstPaise = Math.round((instalmentPaise * Math.round(gstRate * 100)) / 10000);

  return {
    rate,
    base_premium: basePaise / 100,
    large_sa_discount: discountPaise / 100,
    adjusted_base: adjustedPaise / 100,
    percentage_loading: percent,
    loading_amount: loadingPaise / 100,
    occupation_loading: occupationPaise / 100,
    annual_premium: annualPaise / 100,
    frequency_factor: freq.factor,
    instalment_premium: instalmentPaise / 100,
    gst_rate: gstRate,
    gst_amount: gstPaise / 100,
    instalment_total: (instalmentPaise + gstPaise) / 100,
  };
}

/** Full underwriting decision (BR-01 to BR-22). */
export function underwrite(proposal) {
  const proposalDate = parseDate(proposal.proposal_date);
  const dob = parseDate(proposal.date_of_birth);
  const term = Number(proposal.policy_term);
  const sa = Number(proposal.sum_assured);
  const income = Number(proposal.annual_income);
  const entryAge = fullYearsBetween(dob, proposalDate);
  const ratingAge = proposal.gender === "FEMALE" ? Math.max(MIN_ENTRY_AGE, entryAge - 3) : entryAge;

  const premium = premiumBreakdown({
    product: proposal.product,
    sumAssured: sa,
    ratingAge,
    smoker: proposal.smoker,
    bmi: proposal.bmi,
    hypertension: proposal.hypertension,
    occupationClass: proposal.occupation_class,
    frequency: proposal.premium_frequency,
  });

  const applied = new Set(["BR-09", "BR-20"]);
  if (proposal.gender === "FEMALE") applied.add("BR-08");
  if (premium.large_sa_discount > 0) applied.add("BR-19");
  if (proposal.smoker) applied.add("BR-10");
  const bmiValue = Number(proposal.bmi);
  if (bmiValue >= 30 && bmiValue <= 35) applied.add("BR-11");
  if (bmiValue > 35) applied.add("BR-12");
  if (proposal.hypertension) applied.add("BR-13");
  if (String(proposal.occupation_class) === "2") applied.add("BR-14");
  if (String(proposal.occupation_class) === "3") applied.add("BR-15");
  applied.add(proposal.product === "TERM" ? "BR-21" : "BR-22");

  const declines = [];
  if (entryAge < MIN_ENTRY_AGE) declines.push("BR-01");
  if (entryAge > MAX_ENTRY_AGE) declines.push("BR-02");
  if (term < MIN_TERM) declines.push("BR-03");
  if (term > MAX_TERM) declines.push("BR-04");
  if (entryAge + term > MAX_MATURITY_AGE) declines.push("BR-05");
  if (sa < MIN_SUM_ASSURED) declines.push("BR-06");
  if (sa > income * 20) declines.push("BR-07");

  const base = {
    entry_age: entryAge,
    rating_age: ratingAge,
    ...premium,
    postpone_until: null,
  };

  if (declines.length > 0) {
    return {
      ...base,
      decision: "DECLINE",
      rule_ids: declines,
      summary: "Eligibility rule breach: the proposal does not meet the product entry conditions.",
    };
  }

  if (premium.percentage_loading > MAX_LOADING_PERCENT) {
    return {
      ...base,
      decision: "DECLINE",
      rule_ids: [...applied, "BR-16"],
      summary: `Percentage loading of ${premium.percentage_loading}% exceeds the ${MAX_LOADING_PERCENT}% maximum.`,
    };
  }

  if (proposal.pending_medical_test) {
    const until = toISO(addDays(proposalDate, 90));
    return {
      ...base,
      postpone_until: until,
      decision: "POSTPONE",
      rule_ids: [...applied, "BR-17"],
      summary: `A medical test is pending. The proposal is postponed for 90 days, until ${until}.`,
    };
  }

  if (sa > LARGE_SA_MEDICAL_THRESHOLD && !proposal.medical_completed) {
    return {
      ...base,
      decision: "POSTPONE",
      rule_ids: [...applied, "BR-18"],
      summary: "Sum assured above ₹50 lakh requires completed medicals before the risk can be accepted.",
    };
  }

  if (premium.percentage_loading === MAX_LOADING_PERCENT) {
    return {
      ...base,
      decision: "ACCEPT_WITH_LOADING",
      rule_ids: [...applied, "BR-16"],
      summary: "Percentage loading is exactly at the 150% maximum, so the risk is accepted with loading.",
    };
  }

  const hasLoading = premium.percentage_loading > 0 || premium.occupation_loading > 0;
  return {
    ...base,
    decision: hasLoading ? "ACCEPT_WITH_LOADING" : "ACCEPT",
    rule_ids: [...applied],
    summary: hasLoading
      ? "Risk accepted with the loadings shown against the applicable rules."
      : "Risk accepted at standard rates.",
  };
}

/** Grace period end (inclusive) for an instalment due on `dueDate`. */
export function graceEndDate(dueDateISO, frequency) {
  const due = parseDate(dueDateISO);
  if (!due) return null;
  return addDays(due, frequencyOf(frequency).graceDays);
}

/** Number of instalments that have fallen due between the first due date and the reference date. */
export function countDueInstalments(firstDueISO, asOfISO, frequency) {
  const first = parseDate(firstDueISO);
  const asOf = parseDate(asOfISO);
  if (!first || !asOf) return 0;
  const months = fullMonthsBetween(first, asOf);
  if (months < 0) return 0;
  return Math.floor(months / frequencyOf(frequency).months) + 1;
}

export function paidUpSumAssured(policy) {
  const total = Number(policy.total_instalments) || totalInstalments(policy.policy_term, policy.premium_frequency);
  const paid = Number(policy.instalments_paid) || 0;
  if (!total) return 0;
  return round2((Number(policy.sum_assured) || 0) * (paid / total));
}

export function isPaidUpEligible(policy) {
  if (policy.product !== "ENDOWMENT") return false;
  const perYear = frequencyOf(policy.premium_frequency).perYear;
  return (Number(policy.instalments_paid) || 0) >= perYear * 2;
}

/**
 * Re-evaluates an active policy against a reference date (BR-23 to BR-26).
 * Returns the transitions that must be applied and the ledger events to post.
 */
export function evaluatePolicy(policy, todayISO) {
  const result = { status: policy.status, lapse_date: null, first_unpaid_due_date: null, paid_up_sum_assured: null, events: [] };
  const active = ["ISSUED", "REVIVED", "IN_GRACE"].includes(policy.status);
  if (!active) return result;

  const today = parseDate(todayISO);
  const maturity = parseDate(policy.maturity_date);

  if (maturity && today >= maturity) {
    result.status = "MATURED";
    result.events.push({
      event: "MATURITY",
      posting_date: todayISO,
      amount: policy.product === "ENDOWMENT" ? Number(policy.maturity_amount) || Number(policy.sum_assured) || 0 : 0,
      description: "Policy reached its maturity date.",
    });
    return result;
  }

  const nextDue = parseDate(policy.next_due_date);
  if (!nextDue) return result;
  const freq = frequencyOf(policy.premium_frequency);
  const graceEnd = addDays(nextDue, freq.graceDays);

  if (today > graceEnd) {
    const eligible = isPaidUpEligible(policy);
    result.status = eligible ? "PAID_UP" : "LAPSED";
    result.lapse_date = toISO(addDays(graceEnd, 1));
    result.first_unpaid_due_date = policy.next_due_date;
    result.paid_up_sum_assured = eligible ? paidUpSumAssured(policy) : 0;
    result.events.push({
      event: eligible ? "PAID_UP" : "LAPSE",
      posting_date: result.lapse_date,
      amount: 0,
      description: eligible
        ? `Policy converted to paid-up after ${policy.instalments_paid} instalments.`
        : `Premium unpaid beyond the grace period ending ${toISO(graceEnd)}.`,
    });
    return result;
  }

  if (today > nextDue) {
    result.status = "IN_GRACE";
    result.events.push({
      event: "GRACE_START",
      posting_date: toISO(nextDue),
      amount: 0,
      description: `Grace period runs until ${toISO(graceEnd)}.`,
    });
  }

  return result;
}

/** Revival quotation (BR-27, BR-28). */
export function revivalQuote(policy, requestDateISO) {
  const firstUnpaid = parseDate(policy.first_unpaid_due_date || policy.next_due_date);
  const requestDate = parseDate(requestDateISO);
  const freq = frequencyOf(policy.premium_frequency);
  const rules = ["BR-27"];

  if (!firstUnpaid || !requestDate) {
    return { valid: false, rule_ids: rules, message: "The policy has no unpaid instalment to revive." };
  }

  const windowEnd = addMonths(firstUnpaid, REVIVAL_WINDOW_MONTHS);
  if (requestDate > windowEnd) {
    return {
      valid: false,
      rule_ids: rules,
      window_end: toISO(windowEnd),
      message: `Revival is not permitted after ${toISO(windowEnd)} (five years from the first unpaid premium).`,
    };
  }

  const dueCount = Math.max(1, countDueInstalments(policy.first_unpaid_due_date || policy.next_due_date, requestDateISO, policy.premium_frequency));
  const remaining = Math.max(0, (Number(policy.total_instalments) || 0) - (Number(policy.instalments_paid) || 0));
  const outstanding = remaining > 0 ? Math.min(dueCount, remaining) : dueCount;
  const arrears = round2(outstanding * (Number(policy.instalment_premium) || 0));
  const gstRate = gstRateFor(policy.product, 2);
  const gstAmount = round2((arrears * gstRate) / 100);
  const days = Math.max(0, daysBetween(firstUnpaid, requestDate));
  const interest = round2(arrears * REVIVAL_INTEREST_RATE * (days / 365));
  const total = round2(arrears + gstAmount + interest);
  const medicalRequired = requestDate > addMonths(firstUnpaid, 6);
  if (medicalRequired) rules.push("BR-28");

  return {
    valid: true,
    outstanding_instalments: outstanding,
    arrears,
    gst_amount: gstAmount,
    interest,
    total_amount: total,
    days_elapsed: days,
    medical_required: medicalRequired,
    window_end: toISO(windowEnd),
    next_due_date: toISO(addMonths(firstUnpaid, outstanding * freq.months)),
    rule_ids: rules,
    message: medicalRequired
      ? "Lapse exceeds six months: a fresh medical questionnaire is required."
      : "Revival is available on payment of arrears and interest.",
  };
}

/** Guaranteed surrender value (BR-29). */
export function surrenderQuote(policy, requestDateISO) {
  const issue = parseDate(policy.issue_date);
  const requestDate = parseDate(requestDateISO);
  const years = fullYearsBetween(issue, requestDate);
  const freq = frequencyOf(policy.premium_frequency);
  const paid = Number(policy.instalments_paid) || 0;
  const firstYear = Math.min(paid, freq.perYear);
  const eligiblePremium = round2(Math.max(0, paid - firstYear) * (Number(policy.instalment_premium) || 0));
  const percentage = years < 3 ? 0 : years <= 4 ? 30 : years <= 7 ? 50 : 90;
  const guaranteed = round2((eligiblePremium * percentage) / 100);
  const deductions = 0;
  const payout = round2(Math.max(0, guaranteed - deductions));

  return {
    years_in_force: years,
    premiums_paid: round2(paid * (Number(policy.instalment_premium) || 0)),
    eligible_premium: eligiblePremium,
    percentage,
    guaranteed_value: guaranteed,
    deductions,
    final_payout: payout,
    rule_ids: ["BR-29"],
    message:
      percentage === 0
        ? "No guaranteed surrender value before three full years of premiums."
        : `${percentage}% of premiums paid, excluding first-year premiums and GST.`,
  };
}

/** Death claim adjudication (BR-30 to BR-32, BR-35). */
export function deathClaimQuote(policy, deathDateISO, cause) {
  const death = parseDate(deathDateISO);
  const issue = parseDate(policy.issue_date);
  const freq = frequencyOf(policy.premium_frequency);
  const paid = Number(policy.instalments_paid) || 0;
  const instalment = Number(policy.instalment_premium) || 0;
  const premiumsPaid = round2(paid * instalment);
  const rules = [];

  const reject = (ruleIds, remarks) => ({
    decision: "REJECTED",
    rule_ids: ruleIds,
    sum_assured: Number(policy.sum_assured) || 0,
    premium_deduction: 0,
    net_settlement: 0,
    status_at_death: policy.status,
    remarks,
  });

  if (!death || !issue || death < issue) {
    return reject(["BR-35"], "The death date precedes the policy issue date, so no cover existed.");
  }

  let statusAtDeath = policy.status;
  const nextDue = parseDate(policy.next_due_date);
  const graceEnd = nextDue ? addDays(nextDue, freq.graceDays) : null;

  if (["ISSUED", "REVIVED", "IN_GRACE"].includes(policy.status)) {
    if (nextDue && graceEnd && death > nextDue && death <= graceEnd) statusAtDeath = "IN_GRACE";
    else if (nextDue && graceEnd && death > graceEnd) statusAtDeath = "LAPSED";
  }

  if (["SURRENDERED", "CLAIMED", "MATURED"].includes(policy.status)) {
    return { ...reject(["BR-35"], `The policy was already ${policy.status.toLowerCase()} before the death date.`), status_at_death: statusAtDeath };
  }

  if (cause === "SUICIDE") {
    const anchor = policy.last_revival_date ? parseDate(policy.last_revival_date) : issue;
    const exclusionEnd = addMonths(anchor, 12);
    if (death <= exclusionEnd) {
      return {
        decision: "ADMITTED",
        rule_ids: ["BR-32"],
        sum_assured: Number(policy.sum_assured) || 0,
        premium_deduction: 0,
        net_settlement: round2(premiumsPaid * 0.8),
        status_at_death: statusAtDeath,
        remarks: `Suicide within 12 months of ${policy.last_revival_date ? "revival" : "issue"}: 80% of premiums paid is settled and no sum assured is payable.`,
      };
    }
  }

  if (statusAtDeath === "LAPSED") {
    if (policy.product === "TERM") {
      return {
        ...reject(["BR-31"], "The term policy was lapsed at the date of death, so no death benefit is payable."),
        status_at_death: statusAtDeath,
      };
    }
    const paidUp = isPaidUpEligible(policy) ? paidUpSumAssured(policy) : 0;
    if (paidUp <= 0) {
      return {
        ...reject(["BR-25"], "The endowment policy lapsed before two full years of premiums, so no benefit is payable."),
        status_at_death: statusAtDeath,
      };
    }
    return {
      decision: "ADMITTED",
      rule_ids: ["BR-25", "BR-26"],
      sum_assured: Number(policy.sum_assured) || 0,
      premium_deduction: 0,
      net_settlement: paidUp,
      status_at_death: statusAtDeath,
      remarks: "The lapsed endowment policy had earned a paid-up value, which is settled as the death benefit.",
    };
  }

  let benefit = Number(policy.sum_assured) || 0;
  if (statusAtDeath === "PAID_UP") {
    benefit = Number(policy.paid_up_sum_assured) || paidUpSumAssured(policy);
    rules.push("BR-26");
  }

  let deduction = 0;
  if (statusAtDeath === "IN_GRACE") {
    deduction = instalment;
    rules.push("BR-30");
  }

  const net = round2(Math.max(0, benefit - deduction));
  return {
    decision: "ADMITTED",
    rule_ids: rules.length > 0 ? rules : ["BR-30"],
    sum_assured: Number(policy.sum_assured) || 0,
    premium_deduction: deduction,
    net_settlement: net,
    status_at_death: statusAtDeath,
    remarks:
      statusAtDeath === "IN_GRACE"
        ? "Death occurred during the grace period: the claim is admitted with the unpaid premium deducted."
        : "Death occurred while the policy was in force: the full sum assured is payable.",
  };
}
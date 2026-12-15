// Business-rule test suite for the PolicyFlow insurance engine (T101-PS-010).
// Runs on Node's built-in test runner with no extra dependencies:
//   npm test        (or: node --test tests/)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/lib/insurance-rules.js";

// A proposal that passes every eligibility check at standard rates.
function proposal(overrides = {}) {
  return {
    proposal_date: "2026-01-01",
    date_of_birth: "1990-01-01", // entry age 36
    gender: "MALE",
    product: "TERM",
    sum_assured: 5000000,
    policy_term: 20,
    annual_income: 1000000,
    premium_frequency: "YEARLY",
    smoker: false,
    bmi: 22,
    hypertension: false,
    occupation_class: "1",
    pending_medical_test: false,
    medical_completed: false,
    ...overrides,
  };
}

test("rule book lists BR-01 through BR-35", () => {
  assert.equal(R.RULE_BOOK.length, 35);
  assert.equal(R.RULE_BOOK[0].id, "BR-01");
  assert.equal(R.RULE_BOOK[34].id, "BR-35");
});

test("standard-risk term proposal is accepted with exact premium figures", () => {
  const r = R.underwrite(proposal());
  assert.equal(r.decision, "ACCEPT");
  assert.equal(r.entry_age, 36);
  assert.equal(r.rating_age, 36);
  assert.equal(r.base_premium, 12000);
  assert.equal(r.annual_premium, 12000);
  assert.equal(r.instalment_premium, 12000);
  assert.equal(r.gst_rate, 18);
  assert.equal(r.gst_amount, 2160);
  assert.equal(r.instalment_total, 14160);
  assert.ok(r.rule_ids.includes("BR-09"));
  assert.ok(r.rule_ids.includes("BR-21"));
});

test("underwriting a proposal does not mutate it (registration is not approval)", () => {
  const p = proposal();
  const snapshot = JSON.stringify(p);
  R.underwrite(p);
  assert.equal(JSON.stringify(p), snapshot);
  assert.equal(p.status, undefined);
});

test("entry age below 18 is declined (BR-01)", () => {
  const r = R.underwrite(proposal({ date_of_birth: "2010-01-01" }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-01"));
});

test("entry age above 60 is declined (BR-02)", () => {
  const r = R.underwrite(proposal({ date_of_birth: "1960-01-01" }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-02"));
});

test("policy term below 10 years is declined (BR-03)", () => {
  const r = R.underwrite(proposal({ policy_term: 5 }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-03"));
});

test("policy term above 40 years is declined (BR-04)", () => {
  const r = R.underwrite(proposal({ policy_term: 45 }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-04"));
});

test("entry age plus term above 75 is declined (BR-05)", () => {
  const r = R.underwrite(proposal({ date_of_birth: "1970-01-01", policy_term: 20 })); // 56 + 20 = 76
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-05"));
});

test("sum assured below 5,00,000 is declined (BR-06)", () => {
  const r = R.underwrite(proposal({ sum_assured: 400000 }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-06"));
});

test("sum assured above 20 times annual income is declined (BR-07)", () => {
  const r = R.underwrite(proposal({ annual_income: 100000 }));
  assert.equal(r.decision, "DECLINE");
  assert.ok(r.rule_ids.includes("BR-07"));
});

test("female rating age is entry age minus 3, floored at 18 (BR-08)", () => {
  const a = R.underwrite(proposal({ gender: "FEMALE" })); // 36 -> 33
  assert.equal(a.rating_age, 33);
  assert.ok(a.rule_ids.includes("BR-08"));
  const b = R.underwrite(proposal({ gender: "FEMALE", date_of_birth: "2007-01-01" })); // 19 -> floor 18
  assert.equal(b.entry_age, 19);
  assert.equal(b.rating_age, 18);
});

test("loadings: smoker 50%, BMI 30-35 25%, BMI>35 75%, hypertension 25% (BR-10..13)", () => {
  assert.equal(R.loadingPercentage({ smoker: true, bmi: 22, hypertension: false }), 50);
  assert.equal(R.loadingPercentage({ smoker: false, bmi: 30, hypertension: false }), 25);
  assert.equal(R.loadingPercentage({ smoker: false, bmi: 35, hypertension: false }), 25);
  assert.equal(R.loadingPercentage({ smoker: false, bmi: 35.01, hypertension: false }), 75);
  assert.equal(R.loadingPercentage({ smoker: false, bmi: 22, hypertension: true }), 25);
  assert.equal(R.loadingPercentage({ smoker: true, bmi: 32, hypertension: true }), 100);
});

test("smoker loading adds 50% to the premium (BR-10)", () => {
  const r = R.underwrite(proposal({ smoker: true }));
  assert.equal(r.percentage_loading, 50);
  assert.equal(r.annual_premium, 18000);
  assert.equal(r.decision, "ACCEPT_WITH_LOADING");
  assert.ok(r.rule_ids.includes("BR-10"));
});

test("percentage loading exactly 150% is accepted with loading (BR-16)", () => {
  const r = R.underwrite(proposal({ smoker: true, bmi: 40, hypertension: true })); // 50 + 75 + 25 = 150
  assert.equal(r.percentage_loading, 150);
  assert.equal(r.decision, "ACCEPT_WITH_LOADING");
  assert.ok(r.rule_ids.includes("BR-16"));
  assert.equal(r.annual_premium, 30000);
});

test("occupation class 2 and 3 add per-mille loadings (BR-14, BR-15)", () => {
  const c2 = R.underwrite(proposal({ occupation_class: "2" }));
  assert.equal(c2.occupation_loading, 10000);
  assert.equal(c2.annual_premium, 22000);
  assert.ok(c2.rule_ids.includes("BR-14"));
  const c3 = R.underwrite(proposal({ occupation_class: "3" }));
  assert.equal(c3.occupation_loading, 25000);
  assert.equal(c3.annual_premium, 37000);
  assert.ok(c3.rule_ids.includes("BR-15"));
});

test("pending medical test postpones the proposal for 90 days (BR-17)", () => {
  const r = R.underwrite(proposal({ pending_medical_test: true }));
  assert.equal(r.decision, "POSTPONE");
  assert.equal(r.postpone_until, "2026-04-01");
  assert.ok(r.rule_ids.includes("BR-17"));
});

test("sum assured above 50 lakh postpones until medicals are completed (BR-18)", () => {
  const postponed = R.underwrite(proposal({ sum_assured: 6000000, medical_completed: false }));
  assert.equal(postponed.decision, "POSTPONE");
  assert.ok(postponed.rule_ids.includes("BR-18"));
  const accepted = R.underwrite(proposal({ sum_assured: 6000000, medical_completed: true }));
  assert.equal(accepted.decision, "ACCEPT");
  assert.equal(accepted.annual_premium, 14400);
});

test("5% discount on base premium at 1 crore sum assured, before loadings (BR-19)", () => {
  const r = R.underwrite(proposal({ sum_assured: 10000000, annual_income: 20000000, medical_completed: true }));
  assert.equal(r.large_sa_discount, 1200);
  assert.equal(r.adjusted_base, 22800);
  assert.equal(r.annual_premium, 22800);
  assert.ok(r.rule_ids.includes("BR-19"));
});

test("premium frequency factors: yearly 1.0, half-yearly 0.51, monthly 0.0875 (BR-20)", () => {
  const yearly = R.premiumBreakdown({ product: "TERM", sumAssured: 5000000, ratingAge: 36, frequency: "YEARLY" });
  const half = R.premiumBreakdown({ product: "TERM", sumAssured: 5000000, ratingAge: 36, frequency: "HALF_YEARLY" });
  const monthly = R.premiumBreakdown({ product: "TERM", sumAssured: 5000000, ratingAge: 36, frequency: "MONTHLY" });
  assert.equal(yearly.instalment_premium, 12000);
  assert.equal(half.instalment_premium, 6120);
  assert.equal(monthly.instalment_premium, 1050);
  assert.equal(R.frequencyOf("MONTHLY").factor, 0.0875);
});

test("GST is 18% on term plans and 4.5%/2.25% on endowment plans (BR-21, BR-22)", () => {
  assert.equal(R.gstRateFor("TERM", 1), 18);
  assert.equal(R.gstRateFor("ENDOWMENT", 1), 4.5);
  assert.equal(R.gstRateFor("ENDOWMENT", 2), 2.25);
  const year1 = R.premiumBreakdown({ product: "ENDOWMENT", sumAssured: 5000000, ratingAge: 36, frequency: "YEARLY", policyYear: 1 });
  const year2 = R.premiumBreakdown({ product: "ENDOWMENT", sumAssured: 5000000, ratingAge: 36, frequency: "YEARLY", policyYear: 2 });
  assert.equal(year1.base_premium, 95500);
  assert.equal(year1.gst_amount, 4297.5);
  assert.equal(year2.gst_amount, 2148.75);
});

test("grace periods are 30 days yearly/half-yearly and 15 days monthly (BR-23)", () => {
  assert.equal(R.toISO(R.graceEndDate("2026-01-10", "YEARLY")), "2026-02-09");
  assert.equal(R.toISO(R.graceEndDate("2026-01-10", "HALF_YEARLY")), "2026-02-09");
  assert.equal(R.toISO(R.graceEndDate("2026-01-10", "MONTHLY")), "2026-01-25");
});

test("countDueInstalments counts instalments fallen due", () => {
  assert.equal(R.countDueInstalments("2026-01-01", "2026-01-01", "YEARLY"), 1);
  assert.equal(R.countDueInstalments("2026-01-01", "2027-01-01", "YEARLY"), 2);
  assert.equal(R.countDueInstalments("2026-01-01", "2026-03-01", "MONTHLY"), 3);
});

test("paid-up eligibility needs an endowment with two full years; sum assured is pro-rated (BR-25, BR-26)", () => {
  const pol = { product: "ENDOWMENT", premium_frequency: "YEARLY", policy_term: 20, total_instalments: 20, instalments_paid: 5, sum_assured: 1000000 };
  assert.equal(R.isPaidUpEligible(pol), true);
  assert.equal(R.paidUpSumAssured(pol), 250000);
  assert.equal(R.isPaidUpEligible({ ...pol, product: "TERM" }), false);
  assert.equal(R.isPaidUpEligible({ ...pol, instalments_paid: 1 }), false);
});

test("evaluatePolicy moves a policy into grace, lapse, paid-up or maturity (BR-23..BR-26)", () => {
  const base = { status: "ISSUED", product: "TERM", premium_frequency: "YEARLY", next_due_date: "2026-01-01", maturity_date: "2046-01-01", sum_assured: 1000000, total_instalments: 20, instalments_paid: 3, policy_term: 20 };
  assert.equal(R.evaluatePolicy(base, "2026-01-15").status, "IN_GRACE");
  const lapsed = R.evaluatePolicy(base, "2026-02-05");
  assert.equal(lapsed.status, "LAPSED");
  assert.equal(lapsed.lapse_date, "2026-02-01");
  assert.equal(lapsed.first_unpaid_due_date, "2026-01-01");
  const paidUp = R.evaluatePolicy({ ...base, product: "ENDOWMENT" }, "2026-02-05");
  assert.equal(paidUp.status, "PAID_UP");
  assert.equal(paidUp.paid_up_sum_assured, 150000);
  assert.equal(R.evaluatePolicy({ ...base, maturity_date: "2026-01-10" }, "2026-01-15").status, "MATURED");
});

test("revival charges arrears, GST and 9% simple interest within a 5-year window (BR-27)", () => {
  const pol = { status: "LAPSED", product: "TERM", premium_frequency: "YEARLY", first_unpaid_due_date: "2025-01-01", next_due_date: "2025-01-01", instalment_premium: 1000, total_instalments: 20, instalments_paid: 5, sum_assured: 1000000, issue_date: "2020-01-01" };
  const r = R.revivalQuote(pol, "2025-03-01");
  assert.equal(r.valid, true);
  assert.equal(r.outstanding_instalments, 1);
  assert.equal(r.arrears, 1000);
  assert.equal(r.gst_amount, 180);
  assert.equal(r.interest, 14.55);
  assert.equal(r.total_amount, 1194.55);
  assert.equal(r.days_elapsed, 59);
  assert.equal(r.medical_required, false);
  assert.ok(r.rule_ids.includes("BR-27"));
});

test("revival beyond six months requires a fresh medical (BR-28)", () => {
  const pol = { status: "LAPSED", product: "TERM", premium_frequency: "YEARLY", first_unpaid_due_date: "2025-01-01", next_due_date: "2025-01-01", instalment_premium: 1000, total_instalments: 20, instalments_paid: 5, sum_assured: 1000000, issue_date: "2020-01-01" };
  const r = R.revivalQuote(pol, "2025-08-01");
  assert.equal(r.valid, true);
  assert.equal(r.medical_required, true);
  assert.ok(r.rule_ids.includes("BR-28"));
});

test("revival after five years is refused (BR-27)", () => {
  const pol = { status: "LAPSED", product: "TERM", premium_frequency: "YEARLY", first_unpaid_due_date: "2025-01-01", next_due_date: "2025-01-01", instalment_premium: 1000, total_instalments: 20, instalments_paid: 5, sum_assured: 1000000, issue_date: "2020-01-01" };
  const r = R.revivalQuote(pol, "2031-01-01");
  assert.equal(r.valid, false);
});

test("guaranteed surrender value steps by years in force, excluding first-year premiums (BR-29)", () => {
  const pol = { issue_date: "2020-01-01", premium_frequency: "YEARLY", instalments_paid: 5, instalment_premium: 1000 };
  assert.equal(R.surrenderQuote(pol, "2022-01-01").percentage, 0);
  const s3 = R.surrenderQuote(pol, "2023-06-01");
  assert.equal(s3.percentage, 30);
  assert.equal(s3.eligible_premium, 4000);
  assert.equal(s3.final_payout, 1200);
  assert.equal(R.surrenderQuote(pol, "2026-06-01").percentage, 50);
  assert.equal(R.surrenderQuote(pol, "2029-06-01").percentage, 90);
});

test("death in grace is admitted with the unpaid premium deducted (BR-30)", () => {
  const pol = { status: "ISSUED", product: "TERM", premium_frequency: "YEARLY", next_due_date: "2026-01-01", sum_assured: 1000000, instalments_paid: 5, instalment_premium: 1000, issue_date: "2020-01-01" };
  const c = R.deathClaimQuote(pol, "2026-01-15", "NATURAL");
  assert.equal(c.decision, "ADMITTED");
  assert.equal(c.status_at_death, "IN_GRACE");
  assert.equal(c.premium_deduction, 1000);
  assert.equal(c.net_settlement, 999000);
  assert.ok(c.rule_ids.includes("BR-30"));
});

test("death on a lapsed term policy is rejected (BR-31)", () => {
  const pol = { status: "ISSUED", product: "TERM", premium_frequency: "YEARLY", next_due_date: "2026-01-01", sum_assured: 1000000, instalments_paid: 5, instalment_premium: 1000, issue_date: "2020-01-01" };
  const c = R.deathClaimQuote(pol, "2026-03-01", "NATURAL");
  assert.equal(c.decision, "REJECTED");
  assert.ok(c.rule_ids.includes("BR-31"));
});

test("suicide within 12 months settles 80% of premiums and no sum assured (BR-32)", () => {
  const pol = { status: "ISSUED", product: "TERM", premium_frequency: "YEARLY", next_due_date: "2025-12-01", sum_assured: 1000000, instalments_paid: 1, instalment_premium: 1000, issue_date: "2025-12-01", last_revival_date: null };
  const c = R.deathClaimQuote(pol, "2026-03-01", "SUICIDE");
  assert.equal(c.decision, "ADMITTED");
  assert.equal(c.net_settlement, 800);
  assert.ok(c.rule_ids.includes("BR-32"));
});

test("death on a lapsed endowment with paid-up value settles the paid-up amount (BR-25, BR-26)", () => {
  const pol = { status: "LAPSED", product: "ENDOWMENT", premium_frequency: "YEARLY", next_due_date: "2026-01-01", sum_assured: 1000000, instalments_paid: 4, instalment_premium: 1000, issue_date: "2020-01-01", policy_term: 20, total_instalments: 20 };
  const c = R.deathClaimQuote(pol, "2026-03-01", "NATURAL");
  assert.equal(c.decision, "ADMITTED");
  assert.equal(c.net_settlement, 200000);
  assert.ok(c.rule_ids.includes("BR-25"));
  assert.ok(c.rule_ids.includes("BR-26"));
});

test("a policy already claimed, surrendered or matured is not settled again (BR-35)", () => {
  const pol = { status: "CLAIMED", product: "TERM", premium_frequency: "YEARLY", next_due_date: "2026-01-01", sum_assured: 1000000, instalments_paid: 5, instalment_premium: 1000, issue_date: "2020-01-01" };
  const c = R.deathClaimQuote(pol, "2026-01-15", "NATURAL");
  assert.equal(c.decision, "REJECTED");
  assert.ok(c.rule_ids.includes("BR-35"));
});

test("round2 rounds half-up to two decimals", () => {
  assert.equal(R.round2(14.5479), 14.55);
  assert.equal(R.round2(1101.6), 1101.6);
  assert.equal(R.round2(0), 0);
});
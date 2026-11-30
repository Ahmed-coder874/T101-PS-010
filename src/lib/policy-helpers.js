import {
  evaluatePolicy,
  addMonths,
  addYears,
  toISO,
  totalInstalments,
  countDueInstalments,
  frequencyOf,
  round2,
} from "@/lib/insurance-rules";

export function pageItems(page) {
  if (Array.isArray(page)) return page;
  return page?.items ?? [];
}

export async function listAll(db, entity, options = {}) {
  const page = await db.entities[entity].list({ limit: 500, sort: "-created_date", ...options });
  return pageItems(page);
}

/** Sequential document numbers scoped to the caller's own records. */
export async function nextNumber(db, entity, field, prefix, width = 4) {
  const rows = await listAll(db, entity);
  let max = 0;
  for (const row of rows) {
    const match = String(row[field] || "").match(/(\d+)\s*$/);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `${prefix}${String(max + 1).padStart(width, "0")}`;
}

export async function postLedger(db, policy, entry) {
  return db.entities.PolicyLedger.create({
    policy_id: policy.id,
    policy_number: policy.policy_number,
    applicant_name: policy.applicant_name,
    premium: 0,
    gst: 0,
    interest: 0,
    ...entry,
  });
}

/** Applies BR-23 to BR-26 for one policy and posts the resulting ledger events once. */
export async function applyPolicyState(db, policy, todayISO) {
  const evaluation = evaluatePolicy(policy, todayISO);
  const patch = {};

  if (evaluation.status !== policy.status) patch.status = evaluation.status;
  if (evaluation.lapse_date) patch.lapse_date = evaluation.lapse_date;
  if (evaluation.first_unpaid_due_date) patch.first_unpaid_due_date = evaluation.first_unpaid_due_date;
  if (evaluation.paid_up_sum_assured != null) patch.paid_up_sum_assured = evaluation.paid_up_sum_assured;

  if (Object.keys(patch).length === 0) return policy;

  const updated = await db.entities.Policy.update(policy.id, patch);
  const ledger = await listAll(db, "PolicyLedger", { filter: { policy_id: policy.id } });

  for (const event of evaluation.events) {
    const duplicate = ledger.some(
      (row) => row.event === event.event && String(row.posting_date).slice(0, 10) === String(event.posting_date).slice(0, 10),
    );
    if (duplicate) continue;
    await postLedger(db, { ...policy, ...patch }, {
      posting_date: event.posting_date,
      event: event.event,
      amount: event.amount ?? 0,
      state_after: patch.status || policy.status,
      description: event.description,
    });
  }

  return { ...policy, ...patch, ...(updated || {}) };
}

/** Sweeps every active policy so grace, lapse, paid-up and maturity states are current. */
export async function syncActivePolicies(db, todayISO) {
  const policies = await listAll(db, "Policy");
  const active = policies.filter((p) => ["ISSUED", "REVIVED", "IN_GRACE"].includes(p.status));
  const synced = [];
  for (const policy of active) {
    synced.push(await applyPolicyState(db, policy, todayISO));
  }
  const byId = new Map(synced.map((p) => [p.id, p]));
  return policies.map((p) => byId.get(p.id) || p);
}

export function buildPolicyDraft(proposal, result, issueDateISO) {
  const total = totalInstalments(proposal.policy_term, proposal.premium_frequency);
  return {
    proposal_id: proposal.id,
    proposal_number: proposal.proposal_number,
    applicant_name: proposal.applicant_name,
    gender: proposal.gender,
    date_of_birth: proposal.date_of_birth,
    product: proposal.product,
    sum_assured: Number(proposal.sum_assured),
    policy_term: Number(proposal.policy_term),
    premium_frequency: proposal.premium_frequency,
    annual_premium: Number(result.annual_premium),
    instalment_premium: Number(result.instalment_premium),
    gst_rate: Number(result.gst_rate),
    issue_date: issueDateISO,
    maturity_date: toISO(addYears(new Date(`${issueDateISO}T00:00:00Z`), Number(proposal.policy_term))),
    maturity_amount: proposal.product === "ENDOWMENT" ? Number(proposal.sum_assured) : 0,
    total_instalments: total,
    instalments_paid: 0,
    next_due_date: issueDateISO,
    paid_up_sum_assured: 0,
    rating_age: Number(result.rating_age),
    status: "ISSUED",
    premiums_paid_total: 0,
    gst_paid_total: 0,
  };
}

/** Premium that has fallen due but is not yet receipted, across the portfolio. */
export function outstandingForPolicy(policy, todayISO) {
  const freq = frequencyOf(policy.premium_frequency);
  const paid = Number(policy.instalments_paid) || 0;
  const total = Number(policy.total_instalments) || 0;
  const remaining = Math.max(0, total - paid);
  if (remaining === 0) return { count: 0, amount: 0 };
  if (!policy.next_due_date) return { count: 0, amount: 0 };
  const due = Math.min(remaining, countDueInstalments(policy.next_due_date, todayISO, policy.premium_frequency));
  const perInstalment = round2(
    (Number(policy.instalment_premium) || 0) * (1 + (Number(policy.gst_rate) || 0) / 100),
  );
  return { count: due, amount: round2(due * perInstalment) };
}

export function nextDueAfter(policy, instalmentsPaid) {
  const freq = frequencyOf(policy.premium_frequency);
  const base = new Date(`${policy.issue_date}T00:00:00Z`);
  return toISO(addMonths(base, freq.months * instalmentsPaid));
}

export function monthsAhead(iso, months) {
  return toISO(addMonths(new Date(`${iso}T00:00:00Z`), months));
}
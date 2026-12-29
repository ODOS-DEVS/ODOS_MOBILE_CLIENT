/** Why a job is disputed and what would put it right, with the API's own codes. */
export const DISPUTE_REASONS = [
  { value: "work_not_done", label: "The work was never done" },
  { value: "work_incomplete", label: "It was started but not finished" },
  { value: "work_unsatisfactory", label: "It was done badly" },
  { value: "not_as_described", label: "It wasn’t the service I was sold" },
  { value: "provider_no_show", label: "They never turned up" },
  { value: "scope_disagreement", label: "We disagree about what was agreed" },
  { value: "overcharged", label: "I was charged more than agreed" },
  { value: "other", label: "Something else" },
];

export const DISPUTE_OUTCOMES = [
  { value: "full_refund", label: "A full refund" },
  { value: "partial_refund", label: "A partial refund" },
  { value: "work_completed", label: "The job finished" },
  { value: "redo", label: "The work done again" },
  { value: "other", label: "Something else" },
];

export const MIN_ACCOUNT = 20;
export const MAX_ACCOUNT = 4000;
export const MAX_EVIDENCE = 15;

export const disputeReason = (code: string) => DISPUTE_REASONS.find((reason) => reason.value === code)?.label ?? "Something else";
export const disputeOutcome = (code: string | null) => (code ? (DISPUTE_OUTCOMES.find((outcome) => outcome.value === code)?.label ?? null) : null);

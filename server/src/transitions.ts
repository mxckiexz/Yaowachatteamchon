// F-11 revises F-03 AC-31/TEST-46: a submitted request may be returned to DRAFT.
const ALLOWED: Record<string, string[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["APPROVED", "REJECTED", "DRAFT"],
  APPROVED: [],
  // Lab 7: the owner may reopen a rejected request. The route checks that the status is REJECTED itself,
  // because SUBMITTED may also go to DRAFT (F-11).
  REJECTED: ["DRAFT"],
  CANCELLED: [],
};

export function canTransition(from: string, to: string): boolean {
  return (ALLOWED[from] ?? []).includes(to);
}

// F-14, BR-42: the total of a request decides how many approval steps it needs before it can be submitted.
// The limits are fixed by the contract and compared in satang.
const NO_STEPS_UP_TO_SATANG = 10_000 * 100;
const TWO_STEPS_UP_TO_SATANG = 100_000 * 100;

export function requiredApprovalSteps(totalSatang: number | bigint): 0 | 2 | 3 {
  const total = Number(totalSatang);
  if (total <= NO_STEPS_UP_TO_SATANG) return 0;
  return total <= TWO_STEPS_UP_TO_SATANG ? 2 : 3;
}

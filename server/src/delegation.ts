import type { Prisma } from "@prisma/client";

export function bangkokDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

export async function findEffectiveDelegation(
  tx: Prisma.TransactionClient,
  requestId: number,
  stepApproverId: number,
  callerId: number,
  submittedAt: Date | null,
) {
  if (callerId === stepApproverId) return null;
  const today = bangkokDate();
  const row = await tx.delegation.findFirst({
    where: { delegatorId: stepApproverId, delegateId: callerId, cancelledAt: null, startDate: { lte: new Date(`${today}T00:00:00.000Z`) }, endDate: { gte: new Date(`${today}T00:00:00.000Z`) } },
    include: { delegator: { select: { id: true, name: true, role: true, isActive: true } }, delegate: { select: { id: true, name: true, role: true, isActive: true } } },
  });
  if (!row || !row.delegator.isActive || row.delegator.role !== "APPROVER" || !row.delegate.isActive || row.delegate.role !== "APPROVER") return null;
  // Decision transactions must serialize with cancellation and account changes.
  // The request row is locked by the caller first; these share locks are then
  // acquired in a stable delegation -> delegator -> delegate order.
  if (typeof tx.$queryRaw === "function") {
    await tx.$queryRaw`SELECT "id" FROM "Delegation" WHERE "id" = ${row.id} FOR SHARE`;
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" IN (${row.delegatorId}, ${row.delegateId}) ORDER BY "id" FOR SHARE`;
  }
  const locked = await tx.delegation.findUnique({
    where: { id: row.id },
    include: { delegator: { select: { id: true, name: true, role: true, isActive: true } }, delegate: { select: { id: true, name: true, role: true, isActive: true } } },
  });
  if (!locked || locked.cancelledAt || !locked.delegator.isActive || locked.delegator.role !== "APPROVER" || !locked.delegate.isActive || locked.delegate.role !== "APPROVER") return null;
  if (await tx.approvalStep.findFirst({ where: { requestId, approverId: callerId }, select: { id: true } })) return { forbidden: "DELEGATE_NOT_ALLOWED" as const };
  if (submittedAt && await tx.requestHistory.findFirst({ where: { requestId, actorId: callerId, createdAt: { gte: submittedAt } }, select: { id: true } })) return { forbidden: "DELEGATE_NOT_ALLOWED" as const };
  return { row: locked };
}

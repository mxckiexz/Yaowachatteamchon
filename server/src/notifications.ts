import type { Prisma } from "@prisma/client";
import { bangkokDate, findEffectiveDelegation } from "./delegation.js";

// F-12, BR-27: notifications are written with the transaction client of the status change, so they are stored
// together with the new status and its history entry, or not at all.

// A submit tells every approver who is active at that moment, except the requester.
export async function notifyApprovers(tx: Prisma.TransactionClient, requestId: number, requesterId: number, recipientIds?: number[]) {
  const approvers = await tx.user.findMany({
    where: { role: "APPROVER", isActive: true, id: { not: requesterId, ...(recipientIds ? { in: recipientIds } : {}) } },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  await tx.notification.createMany({
    data: approvers.map((a) => ({ recipientId: a.id, requestId, actorId: requesterId, type: "SUBMITTED" as const })),
  });
}

export async function notifyApprover(tx: Prisma.TransactionClient, requestId: number, approverId: number, actorId: number) {
  await tx.notification.create({ data: { recipientId: approverId, requestId, actorId, type: "SUBMITTED" } });
}

export async function notifyEffectiveDelegates(tx: Prisma.TransactionClient, requestId: number, approverId: number, actorId: number, submittedAt: Date | null) {
  const day = new Date(`${bangkokDate()}T00:00:00.000Z`);
  const rows = await tx.delegation.findMany({ where: { delegatorId: approverId, cancelledAt: null, startDate: { lte: day }, endDate: { gte: day } }, select: { delegateId: true } });
  for (const row of rows) {
    const allowed = await findEffectiveDelegation(tx, requestId, approverId, row.delegateId, submittedAt);
    if (allowed && "row" in allowed) await tx.notification.create({ data: { recipientId: row.delegateId, requestId, actorId, type: "SUBMITTED" } });
  }
}

// A decision or a return tells the requester.
export async function notifyRequester(
  tx: Prisma.TransactionClient,
  note: { requestId: number; requesterId: number; actorId: number; type: "APPROVED" | "REJECTED" | "RETURNED" }
) {
  const { requestId, requesterId, actorId, type } = note;
  await tx.notification.create({ data: { recipientId: requesterId, requestId, actorId, type } });
}

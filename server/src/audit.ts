import type { AuditAction, Prisma } from "@prisma/client";

export type AuditTarget = "request" | "user" | "department" | "delegation";

export async function writeAudit(
  tx: Prisma.TransactionClient,
  input: {
    action: AuditAction;
    actorId: number;
    targetType: AuditTarget;
    targetId?: number | null;
    context?: Prisma.InputJsonValue;
  },
) {
  return tx.auditEvent.create({
    data: {
      action: input.action,
      actorId: input.actorId,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      contextJson: input.context ?? {},
    },
  });
}

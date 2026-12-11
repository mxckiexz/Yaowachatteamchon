-- F-18: append-only audit events. No backfill.
CREATE TYPE "AuditAction" AS ENUM (
  'REQUEST_SUBMITTED',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'REQUEST_RETURNED',
  'REQUEST_REOPENED',
  'REQUEST_CANCELLED',
  'STEP_APPROVED',
  'USER_CHANGED',
  'DEPARTMENT_CREATED',
  'DEPARTMENT_CHANGED'
);

CREATE TABLE "AuditEvent" (
  "id" SERIAL NOT NULL,
  "action" "AuditAction" NOT NULL,
  "actorId" INTEGER,
  "targetType" TEXT NOT NULL,
  "targetId" INTEGER,
  "contextJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");
CREATE INDEX "AuditEvent_action_idx" ON "AuditEvent"("action");
CREATE INDEX "AuditEvent_actorId_idx" ON "AuditEvent"("actorId");
CREATE INDEX "AuditEvent_targetType_targetId_idx" ON "AuditEvent"("targetType", "targetId");
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

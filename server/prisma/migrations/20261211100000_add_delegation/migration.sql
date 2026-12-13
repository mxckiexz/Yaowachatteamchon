CREATE TABLE "Delegation" (
  "id" SERIAL NOT NULL,
  "delegatorId" INTEGER NOT NULL,
  "delegateId" INTEGER NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cancelledAt" TIMESTAMP(3),
  CONSTRAINT "Delegation_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ApprovalStep" ADD COLUMN "decidedByDelegateId" INTEGER;
ALTER TABLE "RequestHistory" ADD COLUMN "onBehalfOfId" INTEGER;

CREATE INDEX "Delegation_delegatorId_startDate_endDate_idx" ON "Delegation"("delegatorId", "startDate", "endDate");
CREATE INDEX "Delegation_delegateId_startDate_endDate_idx" ON "Delegation"("delegateId", "startDate", "endDate");
CREATE INDEX "ApprovalStep_decidedByDelegateId_idx" ON "ApprovalStep"("decidedByDelegateId");
CREATE INDEX "RequestHistory_onBehalfOfId_idx" ON "RequestHistory"("onBehalfOfId");

ALTER TABLE "Delegation" ADD CONSTRAINT "Delegation_delegatorId_fkey" FOREIGN KEY ("delegatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delegation" ADD CONSTRAINT "Delegation_delegateId_fkey" FOREIGN KEY ("delegateId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ApprovalStep" ADD CONSTRAINT "ApprovalStep_decidedByDelegateId_fkey" FOREIGN KEY ("decidedByDelegateId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RequestHistory" ADD CONSTRAINT "RequestHistory_onBehalfOfId_fkey" FOREIGN KEY ("onBehalfOfId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

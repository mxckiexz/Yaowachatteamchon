import { Router } from "express";
import { Prisma } from "@prisma/client";
import { requireAuth, requireRole, type AuthedRequest } from "./auth.js";
import { asyncHandler, parseId } from "./http.js";
import { calculateTotalSatang, satangToBaht } from "./money.js";
import { notifyApprover, notifyApprovers, notifyEffectiveDelegates, notifyRequester } from "./notifications.js";
import { getPrisma } from "./prisma.js";
import { APPROVAL_STEPS_INCLUDE, HISTORY_INCLUDE, REQUEST_INCLUDE, serializeHistory, serializeRequest } from "./requestView.js";
import { canTransition } from "./transitions.js";
import { cleanText, validateRequestInput, visibleLength } from "./validation.js";
import { visibilityWhere } from "./visibility.js";
import { activateApprovalSteps } from "./approvalStepRoutes.js";
import { requiredApprovalSteps } from "./approvalRules.js";
import { writeAudit } from "./audit.js";
import { findEffectiveDelegation } from "./delegation.js";

export const requestRouter = Router();
const REQUEST_WITH_STEPS = { ...REQUEST_INCLUDE, ...APPROVAL_STEPS_INCLUDE };

const notFound = { error: "Request not found.", code: "NOT_FOUND" };
const validationError = (fields: Record<string, string>) => ({
  error: "Please correct the highlighted fields.",
  code: "VALIDATION_ERROR",
  fields,
});

// F-02: create a DRAFT. FR-01, BR-01 to BR-05, BR-14, BR-15.
requestRouter.post(
  "/requests",
  requireAuth,
  requireRole("REQUESTER", "APPROVER"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = validateRequestInput(req.body);
    if (!parsed.ok) return res.status(422).json(validationError(parsed.fields));
    const v = parsed.value;
    const prisma = getPrisma();
    const created = await prisma.$transaction(async (tx) => {
      // BR-14: the number comes from a database sequence, so simultaneous creates never share one.
      const [{ n }] = await tx.$queryRaw<{ n: bigint }[]>`SELECT nextval('request_number_seq') AS n`;
      const requestNumber = `PR-${new Date().getUTCFullYear()}-${String(n).padStart(4, "0")}`;
      const request = await tx.purchaseRequest.create({
        data: {
          requestNumber,
          requesterId: req.user!.id,
          itemName: v.itemName,
          description: v.description,
          quantity: v.quantity,
          unitPriceSatang: v.unitPriceSatang,
          totalSatang: BigInt(calculateTotalSatang(v.quantity, v.unitPriceSatang)),
          reason: v.reason,
          category: v.category,
          status: "DRAFT",
        },
      });
      await tx.requestHistory.create({
        data: { requestId: request.id, actorId: req.user!.id, action: "CREATED", fromStatus: null, toStatus: "DRAFT" },
      });
      return request;
    });
    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: created.id }, include: REQUEST_WITH_STEPS });
    res.status(201).json({ request: serializeRequest(full) });
  })
);

// Only a REQUESTER or an APPROVER may change their own request. The role comes from the session lookup,
// which reads the user from the database on every request, so a promotion takes effect at once.
const isReadOnly = (req: AuthedRequest) => req.user!.role === "ADMIN";

// F-02: the owner edits a DRAFT. FR-02, BR-10, BR-18. For everyone else the request is "not found".
requestRouter.patch(
  "/requests/:id",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    // DEF-03 (UAT #69): the administrator is read only (AC-17, BR-18), even for a draft created before a promotion.
    if (isReadOnly(req)) return res.status(404).json(notFound);
    const prisma = getPrisma();
    const existing = await prisma.purchaseRequest.findFirst({ where: { id, requesterId: req.user!.id } });
    if (!existing) return res.status(404).json(notFound);
    if (existing.status !== "DRAFT") {
      return res.status(409).json({ error: "Only a draft can be edited.", code: "NOT_EDITABLE" });
    }

    const body = req.body ?? {};
    const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
    const merged = {
      itemName: has("itemName") ? body.itemName : existing.itemName,
      description: has("description") ? body.description : existing.description,
      quantity: has("quantity") ? body.quantity : existing.quantity,
      unitPrice: has("unitPrice") ? body.unitPrice : satangToBaht(existing.unitPriceSatang),
      reason: has("reason") ? body.reason : existing.reason,
      category: has("category") ? body.category : existing.category,
    };
    const parsed = validateRequestInput(merged);
    if (!parsed.ok) return res.status(422).json(validationError(parsed.fields));
    const v = parsed.value;

    const result = await prisma.purchaseRequest.updateMany({
      where: { id, requesterId: req.user!.id, status: "DRAFT" },
      data: {
        itemName: v.itemName,
        description: v.description,
        quantity: v.quantity,
        unitPriceSatang: v.unitPriceSatang,
        totalSatang: BigInt(calculateTotalSatang(v.quantity, v.unitPriceSatang)),
        reason: v.reason,
        category: v.category,
      },
    });
    if (result.count !== 1) return res.status(409).json({ error: "Only a draft can be edited.", code: "NOT_EDITABLE" });
    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: REQUEST_WITH_STEPS });
    res.json({ request: serializeRequest(full) });
  })
);

// F-02: the owner submits a complete DRAFT. FR-03, BR-06, BR-18.
requestRouter.post(
  "/requests/:id/submit",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    if (isReadOnly(req)) return res.status(404).json(notFound);
    const prisma = getPrisma();
    const userId = req.user!.id;

    const existing = await prisma.purchaseRequest.findFirst({ where: { id, requesterId: userId } });
    if (!existing) return res.status(404).json(notFound);
    if (!canTransition(existing.status, "SUBMITTED")) {
      return res.status(409).json({ error: "Only a draft can be submitted.", code: "ILLEGAL_TRANSITION" });
    }

    const missing: Record<string, string> = {};
    if (visibleLength(existing.reason) === 0) missing.reason = "Reason is required to submit.";
    if (existing.category === null) missing.category = "Category is required to submit.";
    if (Object.keys(missing).length > 0) {
      return res.status(422).json({ error: "The request is incomplete.", code: "INCOMPLETE", fields: missing });
    }

    let tooFewSteps: { required: number; configured: number } | null = null;
    const changed = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${id} FOR UPDATE`;
      const locked = await tx.purchaseRequest.findUnique({ where: { id, requesterId: userId }, select: { status: true, totalSatang: true } });
      if (!locked || locked.status !== "DRAFT") return 0;
      // F-14, BR-42: read after the row lock, so a change of the amount or of the chain is either seen here
      // or waits for this transaction and then finds a request that is no longer a draft.
      const required = requiredApprovalSteps(locked.totalSatang);
      const configured = await tx.approvalStep.count({ where: { requestId: id } });
      if (configured < required) {
        tooFewSteps = { required, configured };
        return 0;
      }
      const chain = await activateApprovalSteps(tx, id);
      if (!chain.valid) return -1;
      const submittedAt = new Date();
      const result = await tx.purchaseRequest.updateMany({
        where: { id, requesterId: userId, status: "DRAFT" },
        data: { status: "SUBMITTED", submittedAt },
      });
      if (result.count === 1) {
        await tx.requestHistory.create({
          data: { requestId: id, actorId: userId, action: "SUBMITTED", fromStatus: "DRAFT", toStatus: "SUBMITTED" },
        });
        await writeAudit(tx, { action: "REQUEST_SUBMITTED", actorId: userId, targetType: "request", targetId: id, context: { fromStatus: "DRAFT", toStatus: "SUBMITTED" } });
        const first = chain.configured ? await tx.approvalStep.findFirst({ where: { requestId: id, status: "CURRENT" } }) : null;
        if (first) { await notifyApprover(tx, id, first.approverId, userId); await notifyEffectiveDelegates(tx, id, first.approverId, userId, submittedAt); }
        else await notifyApprovers(tx, id, userId);
      }
      return result.count;
    });
    if (tooFewSteps) {
      const { required, configured } = tooFewSteps as { required: number; configured: number };
      return res.status(422).json({
        error: `This amount needs at least ${required} approval steps. Ask the administrator to set them.`,
        code: "APPROVAL_STEPS_REQUIRED",
        requiredSteps: required,
        configuredSteps: configured,
      });
    }
    if (changed === -1) return res.status(409).json({ error: "An approval step is no longer an active approver.", code: "APPROVER_IN_USE" });
    if (changed !== 1) return res.status(409).json({ error: "Only a draft can be submitted.", code: "ILLEGAL_TRANSITION" });

    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: REQUEST_WITH_STEPS });
    res.json({ request: serializeRequest(full) });
  })
);

const MIN_REASON_LENGTH = 5;
const MAX_TEXT_LENGTH = 500;

// F-03: approve or reject a SUBMITTED request. FR-07 to FR-09, FR-11, FR-13, BR-07 to BR-09, BR-11, BR-17.
// Check order: session (401), role APPROVER (403), the request exists and is visible (404; another user's
// draft is never visible to an approver), not the requester (403), the reason of a rejection (422), then one
// conditional update that only succeeds while the request is SUBMITTED (409 otherwise).
function decisionHandler(decision: "APPROVED" | "REJECTED") {
  return asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    const prisma = getPrisma();
    const userId = req.user!.id;

    const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json(notFound);
    if (existing.requesterId === userId) {
      return res.status(403).json({ error: "You cannot decide your own request.", code: "SELF_APPROVAL" });
    }
    if (existing.status === "DRAFT") return res.status(404).json(notFound);
    const currentStep = existing.status === "SUBMITTED" ? await prisma.approvalStep.findFirst({ where: { requestId: id, status: "CURRENT" } }) : null;
    const checkedStepId = currentStep?.id ?? null;
    if (currentStep && currentStep.approverId !== userId) {
      const delegated = await findEffectiveDelegation(prisma as any, id, currentStep.approverId, userId, existing.submittedAt);
      if (!delegated) return res.status(403).json({ error: "You are not the current approver.", code: "NOT_CURRENT_APPROVER" });
      if ("forbidden" in delegated) return res.status(403).json({ error: "The delegate is not allowed for this request.", code: "DELEGATE_NOT_ALLOWED" });
    }

    const raw = decision === "REJECTED" ? req.body?.reason : req.body?.comment;
    const text = typeof raw === "string" ? cleanText(raw) : "";
    if (raw !== undefined && raw !== null && typeof raw !== "string") {
      return res.status(422).json({ error: "The text must be a string.", code: "VALIDATION_ERROR", fields: { text: "Must be text." } });
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return res.status(422).json({ error: "The text is too long (at most 500 characters).", code: "VALIDATION_ERROR", fields: { text: "Too long." } });
    }
    if (decision === "REJECTED" && visibleLength(text) < MIN_REASON_LENGTH) {
      return res.status(422).json({
        error: `A rejection needs a reason of at least ${MIN_REASON_LENGTH} characters.`,
        code: "REASON_REQUIRED",
        fields: { reason: `Reason is required (at least ${MIN_REASON_LENGTH} characters).` },
      });
    }
    if (!canTransition(existing.status, decision)) {
      return res.status(409).json({ error: "This request has already been decided or cannot be decided.", code: "ILLEGAL_TRANSITION" });
    }

    let refusalCode: "NOT_CURRENT_APPROVER" | "DELEGATE_NOT_ALLOWED" | null = null;
    const changed = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${id} FOR UPDATE`;
      const locked = await tx.purchaseRequest.findUnique({ where: { id }, select: { status: true, requesterId: true, submittedAt: true } });
      if (!locked || locked.status !== "SUBMITTED") return 0;
      const configured = await tx.approvalStep.findFirst({ where: { requestId: id }, select: { id: true } });
      let delegateActingFor: number | null = null;
      let step = configured && checkedStepId ? await tx.approvalStep.findFirst({ where: { id: checkedStepId, status: "CURRENT" } }) : null;
      if (configured && !step) { refusalCode = "NOT_CURRENT_APPROVER"; return 0; }
      if (step && step.approverId !== userId) {
        const delegated = await findEffectiveDelegation(tx, id, step.approverId, userId, existing.submittedAt);
        if (!delegated) { refusalCode = "NOT_CURRENT_APPROVER"; return 0; }
        if ("forbidden" in delegated) { refusalCode = "DELEGATE_NOT_ALLOWED"; return 0; }
        delegateActingFor = delegated.row.delegatorId;
      }
      const next = step ? await tx.approvalStep.findFirst({ where: { requestId: id, stepNumber: step.stepNumber + 1 } }) : null;
      const targetStatus = step && decision === "APPROVED" && next ? "SUBMITTED" : decision;
      // The status condition makes two simultaneous decisions safe: only one update can match (BR-17).
      const result = await tx.purchaseRequest.updateMany({
        where: { id, status: "SUBMITTED" },
        data: { status: targetStatus, decidedAt: targetStatus === "SUBMITTED" ? null : new Date(), rejectionReason: decision === "REJECTED" ? text : null },
      });
      if (result.count === 1) {
        if (step) {
          await tx.approvalStep.update({ where: { id: step.id }, data: { status: decision === "REJECTED" ? "REJECTED" : "APPROVED", decidedAt: new Date(), decisionComment: text || null, decidedByDelegateId: delegateActingFor ? userId : null } });
          if (next && decision === "APPROVED") {
            await tx.approvalStep.update({ where: { id: next.id }, data: { status: "CURRENT" } });
            await notifyApprover(tx, id, next.approverId, locked.requesterId);
            await notifyEffectiveDelegates(tx, id, next.approverId, locked.requesterId, locked.submittedAt);
          }
        }
        await tx.requestHistory.create({
          data: { requestId: id, actorId: userId, onBehalfOfId: delegateActingFor, action: step && targetStatus === "SUBMITTED" ? "STEP_APPROVED" : decision, fromStatus: "SUBMITTED", toStatus: targetStatus, comment: text || null },
        });
        await writeAudit(tx, { action: step && targetStatus === "SUBMITTED" ? "STEP_APPROVED" : decision === "APPROVED" ? "REQUEST_APPROVED" : "REQUEST_REJECTED", actorId: userId, targetType: "request", targetId: id, context: { fromStatus: "SUBMITTED", toStatus: targetStatus, ...(delegateActingFor ? { onBehalfOfId: delegateActingFor } : {}) } });
        if (!step || targetStatus !== "SUBMITTED") await notifyRequester(tx, { requestId: id, requesterId: existing.requesterId, actorId: userId, type: decision });
      }
      return result.count;
    });
    if (changed !== 1) {
      if (refusalCode === "DELEGATE_NOT_ALLOWED") return res.status(403).json({ error: "The delegate is not allowed for this request.", code: refusalCode });
      if (refusalCode === "NOT_CURRENT_APPROVER") return res.status(403).json({ error: "You are not the current approver.", code: refusalCode });
      return res.status(409).json({ error: "This request has already been decided or cannot be decided.", code: "ILLEGAL_TRANSITION" });
    }

    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: REQUEST_WITH_STEPS });
    res.json({ request: serializeRequest(full) });
  });
}

requestRouter.post("/requests/:id/approve", requireAuth, requireRole("APPROVER"), decisionHandler("APPROVED"));
requestRouter.post("/requests/:id/reject", requireAuth, requireRole("APPROVER"), decisionHandler("REJECTED"));

// F-06: the owner cancels an eligible request. FR-05, BR-11, BR-12, BR-17, BR-21.
// The conditional update makes cancellation race-safe with another cancel or a decision.
requestRouter.post(
  "/requests/:id/cancel",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    if (isReadOnly(req)) return res.status(404).json(notFound);
    const prisma = getPrisma();
    const userId = req.user!.id;
    const existing = await prisma.purchaseRequest.findFirst({ where: { id, requesterId: userId } });
    if (!existing) return res.status(404).json(notFound);
    if (existing.status !== "DRAFT" && existing.status !== "SUBMITTED") {
      return res.status(409).json({ error: "This request cannot be cancelled.", code: "ILLEGAL_TRANSITION" });
    }

    const changed = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${id} FOR UPDATE`;
      const locked = await tx.purchaseRequest.findUnique({ where: { id }, select: { status: true, requesterId: true } });
      if (!locked || locked.status !== existing.status) return 0;
      const result = await tx.purchaseRequest.updateMany({
        // Match the status read before the transaction so the history fromStatus
        // cannot become stale if submit races with cancellation.
        where: { id, requesterId: userId, status: existing.status },
        data: { status: "CANCELLED" },
      });
      if (result.count === 1) {
        await tx.requestHistory.create({
          data: { requestId: id, actorId: userId, action: "CANCELLED", fromStatus: existing.status, toStatus: "CANCELLED" },
        });
        await writeAudit(tx, { action: "REQUEST_CANCELLED", actorId: userId, targetType: "request", targetId: id, context: { fromStatus: existing.status, toStatus: "CANCELLED" } });
      }
      return result.count;
    });
    if (changed !== 1) {
      return res.status(409).json({ error: "This request cannot be cancelled.", code: "ILLEGAL_TRANSITION" });
    }

    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: { ...REQUEST_INCLUDE, ...HISTORY_INCLUDE } });
    res.json({ request: serializeRequest(full) });
  })
);

// F-11: an approver returns another user's submitted request for correction.
// The request becomes a private DRAFT immediately; after the 200 response this approver
// must use the review queue and can no longer read the request detail (BR-12, BR-26).
requestRouter.post(
  "/requests/:id/return",
  requireAuth,
  requireRole("APPROVER"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    const prisma = getPrisma();
    const userId = req.user!.id;
    const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
    // A caller's own request and another user's draft are not visible to this action.
    if (!existing || existing.requesterId === userId || existing.status === "DRAFT") return res.status(404).json(notFound);
    if (existing.status !== "SUBMITTED") {
      return res.status(409).json({ error: "Only a submitted request can be returned.", code: "ILLEGAL_TRANSITION" });
    }
    const configuredStep = await prisma.approvalStep.findFirst({ where: { requestId: id, status: "CURRENT" } });
    const checkedReturnStepId = configuredStep?.id ?? null;
    if (configuredStep && configuredStep.approverId !== userId) {
      const delegated = await findEffectiveDelegation(prisma as any, id, configuredStep.approverId, userId, existing.submittedAt);
      if (!delegated) return res.status(403).json({ error: "You are not the current approver.", code: "NOT_CURRENT_APPROVER" });
      if ("forbidden" in delegated) return res.status(403).json({ error: "The delegate is not allowed for this request.", code: "DELEGATE_NOT_ALLOWED" });
    }
    const raw = req.body?.reason;
    const reason = typeof raw === "string" ? cleanText(raw) : "";
    if (typeof raw !== "string" || visibleLength(reason) < MIN_REASON_LENGTH || reason.length > MAX_TEXT_LENGTH || reason.includes("\u0000")) {
      return res.status(422).json({
        error: "A return reason is required (5 to 500 characters).",
        code: "VALIDATION_ERROR",
        fields: { reason: "Use 5 to 500 characters and do not include U+0000." },
      });
    }

    let refusalCode: "NOT_CURRENT_APPROVER" | "DELEGATE_NOT_ALLOWED" | null = null;
    const changed = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${id} FOR UPDATE`;
      const locked = await tx.purchaseRequest.findUnique({ where: { id }, select: { status: true, requesterId: true } });
      if (!locked || locked.status !== "SUBMITTED" || locked.requesterId === userId) return 0;
      const current = checkedReturnStepId ? await tx.approvalStep.findFirst({ where: { id: checkedReturnStepId, status: "CURRENT" } }) : null;
      if (configuredStep && !current) { refusalCode = "NOT_CURRENT_APPROVER"; return 0; }
      let delegateActingFor: number | null = null;
      if (current && current.approverId !== userId) {
        const delegated = await findEffectiveDelegation(tx, id, current.approverId, userId, existing.submittedAt);
        if (!delegated) { refusalCode = "NOT_CURRENT_APPROVER"; return 0; }
        if ("forbidden" in delegated) { refusalCode = "DELEGATE_NOT_ALLOWED"; return 0; }
        delegateActingFor = delegated.row.delegatorId;
      }
      const result = await tx.purchaseRequest.updateMany({
        where: { id, requesterId: { not: userId }, status: "SUBMITTED" },
        data: { status: "DRAFT", submittedAt: null, decidedAt: null },
      });
      if (result.count === 1) {
        if (current) {
          await tx.approvalStep.updateMany({ where: { requestId: id }, data: { status: "PLANNED", decidedAt: null, decisionComment: null, decidedByDelegateId: null } });
        }
        await tx.requestHistory.create({
          data: { requestId: id, actorId: userId, onBehalfOfId: delegateActingFor, action: "RETURNED", fromStatus: "SUBMITTED", toStatus: "DRAFT", comment: reason },
        });
        await writeAudit(tx, { action: "REQUEST_RETURNED", actorId: userId, targetType: "request", targetId: id, context: { fromStatus: "SUBMITTED", toStatus: "DRAFT", ...(delegateActingFor ? { onBehalfOfId: delegateActingFor } : {}) } });
        await notifyRequester(tx, { requestId: id, requesterId: existing.requesterId, actorId: userId, type: "RETURNED" });
      }
      return result.count;
    });
    if (changed !== 1) {
      if (refusalCode === "DELEGATE_NOT_ALLOWED") return res.status(403).json({ error: "The delegate is not allowed for this request.", code: refusalCode });
      if (refusalCode === "NOT_CURRENT_APPROVER") return res.status(403).json({ error: "You are not the current approver.", code: refusalCode });
      return res.status(409).json({ error: "This request is no longer submitted.", code: "ILLEGAL_TRANSITION" });
    }
    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: { ...REQUEST_INCLUDE, ...HISTORY_INCLUDE } });
    res.json({ request: serializeRequest(full) });
  }),
);

const notReopenable = { error: "Only a rejected request can be reopened.", code: "NOT_REOPENABLE" };

// Lab 7: the owner reopens a REJECTED request as a DRAFT, to correct it and submit it again. The rejection stays
// in the history. No notification is created. Check order: origin, session (401), owner (404), status (409),
// then a locked transaction with a conditional update. An administrator only reads (BR-18).
requestRouter.post(
  "/requests/:id/reopen",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null || req.user!.role === "ADMIN") return res.status(404).json(notFound);
    const prisma = getPrisma();
    const userId = req.user!.id;
    const existing = await prisma.purchaseRequest.findFirst({ where: { id, requesterId: userId }, select: { status: true } });
    if (!existing) return res.status(404).json(notFound);
    if (existing.status !== "REJECTED") return res.status(409).json(notReopenable);

    const changed = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${id} FOR UPDATE`;
      const result = await tx.purchaseRequest.updateMany({
        where: { id, requesterId: userId, status: "REJECTED" },
        data: { status: "DRAFT", rejectionReason: null, submittedAt: null, decidedAt: null },
      });
      if (result.count === 1) {
        await tx.approvalStep.updateMany({ where: { requestId: id }, data: { status: "PLANNED", decidedAt: null, decisionComment: null, decidedByDelegateId: null } });
        await tx.requestHistory.create({
          data: { requestId: id, actorId: userId, action: "REOPENED", fromStatus: "REJECTED", toStatus: "DRAFT" },
        });
        await writeAudit(tx, { action: "REQUEST_REOPENED", actorId: userId, targetType: "request", targetId: id, context: { fromStatus: "REJECTED", toStatus: "DRAFT" } });
      }
      return result.count;
    });
    if (changed !== 1) return res.status(409).json(notReopenable);

    const full = await prisma.purchaseRequest.findUniqueOrThrow({ where: { id }, include: { ...REQUEST_WITH_STEPS, ...HISTORY_INCLUDE } });
    res.json({ request: serializeRequest(full) });
  })
);

// F-04: lists. scope=mine (default), scope=review (approvers: submitted requests of others), scope=all (administrator).
requestRouter.get(
  "/requests",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const single = (name: string): { value?: string; repeated: boolean } => {
      const raw = req.query[name];
      if (raw === undefined) return { repeated: false };
      if (Array.isArray(raw)) return { repeated: true };
      return { value: String(raw), repeated: false };
    };
    const scopeParam = single("scope");
    const statusParam = single("status");
    const categoryParam = single("category");
    const qParam = single("q");
    const scope = scopeParam.value === undefined ? "mine" : scopeParam.value;
    const repeatedFields: Record<string, string> = {};
    if (scopeParam.repeated) repeatedFields.scope = "This parameter may be supplied only once.";
    if (statusParam.repeated) repeatedFields.status = "This parameter may be supplied only once.";
    if (categoryParam.repeated) repeatedFields.category = "This parameter may be supplied only once.";
    if (qParam.repeated) repeatedFields.q = "This parameter may be supplied only once.";
    if (Object.keys(repeatedFields).length > 0) return res.status(422).json(validationError(repeatedFields));
    const statusValues = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"] as const;
    const categoryValues = ["EQUIPMENT", "SOFTWARE", "FURNITURE", "STATIONERY", "OTHER"] as const;
    const status = statusParam.value === "" ? undefined : statusParam.value;
    const category = categoryParam.value === "" ? undefined : categoryParam.value;
    const q = qParam.value?.trim() || undefined;
    const fields: Record<string, string> = {};
    if (!["mine", "review", "all"].includes(scope)) fields.scope = "Unknown scope.";
    if (status !== undefined && !(statusValues as readonly string[]).includes(status)) fields.status = "Unknown status.";
    if (category !== undefined && !(categoryValues as readonly string[]).includes(category)) fields.category = "Unknown category.";
    if (q !== undefined && q.length > 100) fields.q = "Search text must be at most 100 characters.";
    if (Object.keys(fields).length > 0) return res.status(422).json(validationError(fields));
    const user = req.user!;
    let where: object;
    let orderBy: object[];
    if (scope === "mine") {
      where = { requesterId: user.id };
      orderBy = [{ createdAt: "desc" }, { id: "desc" }];
    } else if (scope === "review") {
      if (user.role !== "APPROVER") return res.status(403).json({ error: "You do not have permission to perform this action.", code: "FORBIDDEN" });
      where = { status: "SUBMITTED", requesterId: { not: user.id } };
      orderBy = [{ submittedAt: "asc" }, { id: "asc" }];
    } else if (scope === "all") {
      if (user.role !== "ADMIN") return res.status(403).json({ error: "You do not have permission to perform this action.", code: "FORBIDDEN" });
      where = {};
      orderBy = [{ createdAt: "desc" }, { id: "desc" }];
    } else {
      return res.status(422).json({ error: "scope must be mine, review or all.", code: "VALIDATION_ERROR", fields: { scope: "Unknown scope." } });
    }
    const conditions: any[] = [where];
    if (status !== undefined) conditions.push({ status });
    if (category !== undefined) conditions.push({ category });
    const prisma = getPrisma();
    let ids: number[] | undefined;
    if (q !== undefined) {
      const candidates = await prisma.purchaseRequest.findMany({ where: { AND: conditions }, select: { id: true } });
      if (candidates.length === 0) return res.json({ requests: [] });
      const escaped = q.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
      const pattern = `%${escaped}%`;
      const matches = await prisma.$queryRaw<{ id: number }[]>`
        SELECT "id" FROM "PurchaseRequest"
        WHERE "id" IN (${Prisma.join(candidates.map((candidate) => candidate.id))})
          AND (
            COALESCE("requestNumber", '') ILIKE ${pattern} ESCAPE '\\'
            OR COALESCE("itemName", '') ILIKE ${pattern} ESCAPE '\\'
            OR COALESCE("description", '') ILIKE ${pattern} ESCAPE '\\'
            OR COALESCE("reason", '') ILIKE ${pattern} ESCAPE '\\'
          )`;
      ids = matches.map((match) => match.id);
      if (ids.length === 0) return res.json({ requests: [] });
    }
    const filters = { AND: [...conditions, ...(ids ? [{ id: { in: ids } }] : [])] };
    const rows = await prisma.purchaseRequest.findMany({ where: filters, include: REQUEST_INCLUDE, orderBy: orderBy as any });
    res.json({
      requests: rows.map((r) => {
        const s = serializeRequest(r);
        return {
          id: s.id,
          requestNumber: s.requestNumber,
          itemName: s.itemName,
          quantity: s.quantity,
          total: s.total,
          category: s.category,
          status: s.status,
          createdAt: s.createdAt,
          submittedAt: s.submittedAt,
          requester: s.requester,
        };
      }),
    });
  })
);

// F-04: one request with its history. FR-04, FR-06, FR-10, FR-11, FR-12, BR-12.
requestRouter.get(
  "/requests/:id",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    const row = await getPrisma().purchaseRequest.findFirst({
      where: { id, ...visibilityWhere(req.user!) },
      include: { ...REQUEST_WITH_STEPS, ...HISTORY_INCLUDE },
    });
    if (!row) return res.status(404).json(notFound);
    // F-14: only the detail of a draft says how many approval steps its amount needs.
    const needed = row.status === "DRAFT" ? { requiredApprovalSteps: requiredApprovalSteps(row.totalSatang) } : {};
    let actingFor: { id: number; name: string } | null = null;
    const current = row.approvalSteps?.find((step) => step.status === "CURRENT");
    if (req.user?.role === "APPROVER" && row.status === "SUBMITTED" && current && current.approverId !== req.user.id && row.submittedAt) {
      const delegation = await findEffectiveDelegation(getPrisma(), row.id, current.approverId, req.user.id, row.submittedAt);
      if (delegation?.row) actingFor = { id: current.approverId, name: current.approver.name };
    }
    res.json({ request: { ...serializeRequest(row), ...needed, ...(actingFor ? { actingFor } : {}) } });
  })
);

// F-04: the history alone, same visibility as the detail. FR-11.
requestRouter.get(
  "/requests/:id/history",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json(notFound);
    const row = await getPrisma().purchaseRequest.findFirst({
      where: { id, ...visibilityWhere(req.user!) },
      include: HISTORY_INCLUDE,
    });
    if (!row) return res.status(404).json(notFound);
    res.json({ history: (row.history ?? []).map(serializeHistory) });
  })
);

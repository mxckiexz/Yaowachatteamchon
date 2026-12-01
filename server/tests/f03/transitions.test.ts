import { describe, expect, it } from "vitest";
import { canTransition } from "../../src/transitions.js";

const STATUSES = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"];

describe("F-03 status transitions (unit)", () => {
  it("TEST-46 / AC-31 revised by F-11 AC-177 and Lab 7 L7-01: five lifecycle transitions are allowed", () => {
    const allowed: string[] = [];
    for (const from of STATUSES) for (const to of STATUSES) if (canTransition(from, to)) allowed.push(`${from}>${to}`);
    // Lab 7 changes the requirement that REJECTED is final: its only new way out is back to DRAFT.
    expect(allowed.sort()).toEqual(["DRAFT>SUBMITTED", "REJECTED>DRAFT", "SUBMITTED>APPROVED", "SUBMITTED>DRAFT", "SUBMITTED>REJECTED"]);
  });
});

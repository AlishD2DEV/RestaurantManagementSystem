import { describe, expect, it } from "vitest";
import {
  proposalStateError,
  resolveProposalState,
} from "@/modules/chatbot/proposal-state";

const NOW = new Date("2026-12-09T12:00:00.000Z");
const pending = (overrides: Partial<{ userId: string; status: string; expiresAt: Date }> = {}) => ({
  userId: "user-a",
  status: "pending",
  expiresAt: new Date(NOW.getTime() + 60_000),
  ...overrides,
});

describe("resolveProposalState", () => {
  it("allows the owner to confirm a pending, unexpired proposal", () => {
    expect(resolveProposalState(pending(), "user-a", NOW)).toEqual({ ok: true });
  });

  it("hides another user's proposal as not_found", () => {
    expect(resolveProposalState(pending(), "user-b", NOW)).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("reports a missing proposal as not_found", () => {
    expect(resolveProposalState(null, "user-a", NOW)).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("expires a pending proposal at expiresAt (boundary inclusive)", () => {
    const atBoundary = pending({ expiresAt: NOW });
    expect(resolveProposalState(atBoundary, "user-a", NOW)).toEqual({
      ok: false,
      reason: "expired",
    });

    const oneMsLeft = pending({ expiresAt: new Date(NOW.getTime() + 1) });
    expect(resolveProposalState(oneMsLeft, "user-a", NOW)).toEqual({ ok: true });
  });

  it("rejects proposals that are no longer pending", () => {
    for (const status of ["confirmed", "cancelled", "expired"]) {
      expect(resolveProposalState(pending({ status }), "user-a", NOW)).toEqual({
        ok: false,
        reason: "not_pending",
      });
    }
  });

  it("checks ownership before status, so another user's confirmed proposal stays hidden", () => {
    expect(
      resolveProposalState(pending({ status: "confirmed" }), "user-b", NOW),
    ).toEqual({ ok: false, reason: "not_found" });
  });
});

describe("proposalStateError", () => {
  it("maps reasons to the documented status codes", () => {
    expect(
      proposalStateError({ ok: false, reason: "expired" }).status,
    ).toBe(410);
    expect(
      proposalStateError({ ok: false, reason: "not_pending" }).status,
    ).toBe(409);
    // not_found and wrong-owner are deliberately the same 404.
    expect(
      proposalStateError({ ok: false, reason: "not_found" }).status,
    ).toBe(404);
  });
});

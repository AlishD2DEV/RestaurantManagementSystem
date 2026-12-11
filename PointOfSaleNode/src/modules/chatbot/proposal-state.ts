/**
 * The ownership / status / expiry rule for proposals, as a pure function so
 * it can be unit tested without a database. service.ts is the only caller
 * that turns the result into an HTTP error.
 */

import { CustomError } from "@/errors/CustomError";

export type T_ProposalState =
  | { ok: true }
  | { ok: false; reason: "not_found" | "expired" | "not_pending" };

/**
 * A viewer may act on a proposal only when it exists, belongs to them, is
 * still pending, and has not passed `expiresAt`. `now` is injectable.
 *
 * A proposal belonging to someone else reports "not_found" — the same as a
 * missing id — so one user can never learn that another user's proposal
 * exists.
 */
export const resolveProposalState = (
  proposal: { userId: string; status: string; expiresAt: Date } | null,
  viewerId: string,
  now: Date = new Date(),
): T_ProposalState => {
  if (!proposal || proposal.userId !== viewerId)
    return { ok: false, reason: "not_found" };
  if (proposal.status === "pending" && proposal.expiresAt.getTime() <= now.getTime())
    return { ok: false, reason: "expired" };
  if (proposal.status !== "pending") return { ok: false, reason: "not_pending" };
  return { ok: true };
};

export const proposalStateError = (
  state: Extract<T_ProposalState, { ok: false }>,
): CustomError => {
  switch (state.reason) {
    case "expired":
      return new CustomError("This proposal has expired — ask for a new one.", 410);
    case "not_pending":
      return new CustomError("This proposal is no longer pending.", 409);
    default:
      // Same 404 whether it doesn't exist or belongs to someone else.
      return new CustomError("Proposal not found", 404);
  }
};

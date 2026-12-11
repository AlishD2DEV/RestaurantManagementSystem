export type CardStatus = "loading" | "error" | "empty" | "ready";

/**
 * Maps a TanStack Query result to what a card should show.
 * A failed background refetch keeps showing the old data instead of an error.
 */
export function getCardStatus(
  query: { isPending: boolean; isError: boolean; data: unknown },
  isEmpty: boolean,
): CardStatus {
  if (query.isPending) return "loading";
  if (query.isError && query.data === undefined) return "error";
  return isEmpty ? "empty" : "ready";
}

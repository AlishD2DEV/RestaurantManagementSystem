/**
 * Types shared by the chat drawer, the stream hook and the chat service.
 * The proposal shapes mirror the server's preview (see
 * PointOfSaleNode/src/modules/chatbot/service.ts).
 */

export type T_ChatRole = "user" | "assistant";

/** Reply language options offered in the drawer (must match the API enum). */
export type T_ChatLanguage = "english" | "ninglish" | "nepali";

export type T_PreviewRow = {
  index: number;
  name: string;
  shortName?: string;
  category?: string;
  newCategory?: boolean;
  costPrice?: number;
  price?: number;
  quantity?: number;
  discountType?: string;
  discount?: number;
  active?: boolean;
  warnings: string[];
};

export type T_DiffRow = { field: string; from: string; to: string };

export type T_Preview =
  | { kind: "rows"; rows: T_PreviewRow[] }
  | { kind: "diff"; diffs: T_DiffRow[] }
  | { kind: "fields"; fields: { label: string; value: string }[] };

export type T_Proposal = {
  id: string;
  type: string;
  status: "pending" | "confirmed" | "cancelled" | "expired" | string;
  preview: T_Preview;
  warnings: string[];
  createdAt: string;
  expiresAt: string;
};

export type T_ItemResult = {
  index: number;
  name: string;
  ok: boolean;
  message: string;
  id?: string;
};

/** One row of the conversation rendered in the drawer. */
export type T_ChatMessage = {
  id: string;
  role: T_ChatRole;
  /** Reply text; empty for proposal / result rows. */
  content: string;
  kind: "text" | "proposal" | "result";
  proposal?: T_Proposal;
  results?: T_ItemResult[];
  /** The message failed (stream error); the retry button targets it. */
  failed?: boolean;
};

/** Events decoded from the POST /chat/stream SSE response. */
export type T_ChatStreamEvent =
  | { type: "token"; data: { text: string } }
  | { type: "tool_status"; data: { status: string } }
  | { type: "proposal"; data: { proposal: T_Proposal } }
  | { type: "error"; data: { message: string } }
  | { type: "done"; data: Record<string, never> };

import axiosInstance from "@/lib/axios-request";
import { UrlConstants } from "@/constants/endpoints";
import type { T_AxiosResponseWithoutPagination } from "@/types/common";
import type {
  T_ChatLanguage,
  T_ChatMessage,
  T_ChatStreamEvent,
  T_ItemResult,
  T_Proposal,
} from "../types/types";

/**
 * Chat service. The stream endpoint is POST (it carries the message history),
 * so it uses fetch + ReadableStream rather than EventSource; everything else
 * goes through the shared axios instance like the rest of the app.
 */

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:8000/api");

/** Roles the server accepts in `messages` (proposal rows are client-only). */
type T_HistoryMessage = Pick<T_ChatMessage, "role" | "content">;

/* ── SSE decoding ────────────────────────────────────────────────────────── */

/**
 * Incremental client-side SSE parser: feeds raw chunks in, yields the
 * `event:` / `data:` pairs out. Handles frames split across chunk boundaries
 * and several frames in one chunk.
 */
class SSEClientParser {
  private buffer = "";

  push(chunk: string): T_ChatStreamEvent[] {
    this.buffer += chunk;
    const events: T_ChatStreamEvent[] = [];

    const separator = /\r?\n\r?\n/;
    let match = separator.exec(this.buffer);

    while (match) {
      const rawFrame = this.buffer.slice(0, match.index);
      this.buffer = this.buffer.slice(match.index + match[0].length);

      let type = "";
      const dataLines: string[] = [];
      for (const line of rawFrame.split(/\r?\n/)) {
        if (line.startsWith("event:")) type = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
      }

      if (type && dataLines.length) {
        try {
          events.push({ type, data: JSON.parse(dataLines.join("\n")) } as T_ChatStreamEvent);
        } catch {
          // A frame we can't parse is skipped rather than killing the stream.
        }
      }

      match = separator.exec(this.buffer);
    }

    return events;
  }
}

/**
 * Stream one chat turn. Calls `onEvent` for every server event and resolves
 * when the server sends `done` (or the stream ends). Aborting `signal` stops
 * both the fetch and the server-side agent.
 */
export const streamChatMessage = async (args: {
  messages: T_HistoryMessage[];
  /** Reply language for this turn (english | ninglish | nepali). */
  language: T_ChatLanguage;
  signal: AbortSignal;
  onEvent: (event: T_ChatStreamEvent) => void;
}): Promise<void> => {
  const { messages, language, signal, onEvent } = args;

  const response = await fetch(`${API_BASE}${UrlConstants.CHAT_STREAM_URL}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ messages, language }),
    signal,
  });

  if (!response.ok || !response.body) {
    let message = "Couldn't reach the chatbot, please try again.";
    try {
      const body = (await response.json()) as { message?: string };
      if (body?.message) message = body.message;
    } catch {
      // keep the friendly default
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = new SSEClientParser();

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const event of parser.push(decoder.decode(value, { stream: true }))) {
        onEvent(event);
        if (event.type === "done") return;
      }
    }
  } finally {
    reader.cancel().catch(() => undefined);
  }
};

/* ── Proposal endpoints ──────────────────────────────────────────────────── */

export const getProposal = async (id: string): Promise<T_Proposal> => {
  const response: T_AxiosResponseWithoutPagination<T_Proposal> =
    await axiosInstance.get(`${UrlConstants.CHAT_PROPOSAL_URL}/${id}`);
  return response.data.data;
};

export type T_ConfirmResponse = {
  proposal: T_Proposal;
  results: T_ItemResult[];
};

export const confirmProposal = async (id: string): Promise<T_ConfirmResponse> => {
  const response: T_AxiosResponseWithoutPagination<T_ConfirmResponse> =
    await axiosInstance.post(`${UrlConstants.CHAT_PROPOSAL_URL}/${id}/confirm`);
  return response.data.data;
};

export const cancelProposal = async (id: string): Promise<T_Proposal> => {
  const response: T_AxiosResponseWithoutPagination<T_Proposal> =
    await axiosInstance.post(`${UrlConstants.CHAT_PROPOSAL_URL}/${id}/cancel`);
  return response.data.data;
};

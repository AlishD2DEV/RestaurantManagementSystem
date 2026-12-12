/**
 * OpenRouter chat-completions client (streaming) and the SSE parser it feeds.
 *
 * Everything here runs on the server: the API key never leaves the backend.
 * The parser is a pure function so it can be unit tested against the awkward
 * realities of SSE — one event split across several chunks, several events in
 * one chunk, and tool-call argument fragments that only make sense once
 * concatenated.
 */

import axios, { type AxiosError } from "axios";

/* ── Types ───────────────────────────────────────────────────────────────── */

export type T_OrToolCall = {
  id: string;
  /** The fragment index OpenRouter uses to keep parallel calls apart. */
  index?: number;
  name: string;
  /** Raw JSON arguments accumulated so far (may be incomplete). */
  arguments: string;
};

export type T_OrTool = {
  type: "function";
  function: { name: string; parameters: unknown };
};

export type T_OrMessage =
  | { role: "system" | "user" | "assistant"; content: string }
  | {
      role: "assistant";
      content: string | null;
      tool_calls: { id: string; type: "function"; function: { name: string; arguments: string } }[];
    }
  | { role: "tool"; tool_call_id: string; content: string };

export type T_OrDeltaEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; toolCall: T_OrToolCall }
  | { type: "done"; finishReason: string | null }
  | { type: "error"; message: string };

export type T_OrStreamOptions = {
  messages: T_OrMessage[];
  tools?: T_OrTool[];
  signal?: AbortSignal;
};

const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";
const REQUEST_TIMEOUT_MS = 60_000;

const getConfig = () => {
  // API_KEY is a legacy alias the repo already used; prefer OPENROUTER_API_KEY.
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || process.env.API_KEY?.trim();
  // A sensible default keeps the chat working with just the key set.
  const model =
    process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini";
  const baseUrl =
    process.env.OPENROUTER_BASE_URL?.trim() || DEFAULT_BASE_URL;

  return { apiKey, model, baseUrl };
};

export const isChatConfigured = () => {
  const { apiKey, model } = getConfig();
  return Boolean(apiKey && model);
};

/** The message shown when .env is missing the key or the model. */
export const chatConfigError = () => {
  const { apiKey, model } = getConfig();
  if (!apiKey)
    return "Sous Assistant is not configured: set OPENROUTER_API_KEY in the server .env.";
  if (!model)
    return "Sous Assistant is not configured: set OPENROUTER_MODEL in the server .env.";
  return "Sous Assistant is not configured.";
};

/* ── SSE parsing (pure) ──────────────────────────────────────────────────── */

/**
 * Incremental SSE parser: feed it raw chunks as they arrive, it returns the
 * decoded `data:` payloads. Handles events split across chunk boundaries,
 * several events arriving in a single chunk, CRLF line endings, and heartbeat
 * comments. The [DONE] marker terminates the stream (returned as null); after
 * it the parser stays quiet.
 */
export class SSEParser {
  private buffer = "";
  private stopped = false;

  /** A blank line (LF or CRLF) ends one SSE event. */
  private static readonly SEPARATOR = /\r?\n\r?\n/;

  /**
   * @returns the data payloads found in this chunk, in order.
   *          `null` is appended for the final [DONE] marker.
   */
  push(chunk: string): (string | null)[] {
    if (this.stopped) return [];
    this.buffer += chunk;

    const events: (string | null)[] = [];
    let match = SSEParser.SEPARATOR.exec(this.buffer);

    while (match) {
      const rawEvent = this.buffer.slice(0, match.index);
      this.buffer = this.buffer.slice(match.index + match[0].length);

      const data = SSEParser.readData(rawEvent);
      if (data !== null) {
        if (data.trim() === "[DONE]") {
          this.stopped = true;
          return [...events, null];
        }
        events.push(data);
      }

      match = SSEParser.SEPARATOR.exec(this.buffer);
    }

    return events;
  }

  /** Pull the `data:` lines out of one raw event (comments are ignored). */
  private static readData(rawEvent: string): string | null {
    const dataLines: string[] = [];
    for (const line of rawEvent.split(/\r?\n/)) {
      if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
      // lines starting with ":" are heartbeats, anything else is ignored
    }
    return dataLines.length ? dataLines.join("\n") : null;
  }
}

/* ── Delta decoding ──────────────────────────────────────────────────────── */

type T_OpenRouterChunk = {
  choices?: {
    delta?: {
      content?: string | null;
      tool_calls?: {
        index?: number;
        id?: string;
        function?: { name?: string; arguments?: string };
      }[];
    };
    finish_reason?: string | null;
  }[];
};

/**
 * Turn one decoded SSE payload into the events the agent loop cares about.
 * Unknown payloads (usage, metadata) produce nothing.
 */
export const decodeChunk = (payload: string): T_OrDeltaEvent[] => {
  let parsed: T_OpenRouterChunk;
  try {
    parsed = JSON.parse(payload) as T_OpenRouterChunk;
  } catch {
    return [];
  }

  const events: T_OrDeltaEvent[] = [];
  const choice = parsed.choices?.[0];

  if (choice?.delta?.content) {
    events.push({ type: "text", text: choice.delta.content });
  }

  if (choice?.delta?.tool_calls) {
    for (const fragment of choice.delta.tool_calls) {
      events.push({
        type: "tool_call",
        toolCall: {
          // The id only arrives on the first fragment; the index is what
          // identifies a call across the rest.
          id: fragment.id ?? `call_${fragment.index ?? 0}`,
          index: fragment.index,
          name: fragment.function?.name ?? "",
          arguments: fragment.function?.arguments ?? "",
        },
      });
    }
  }

  if (choice?.finish_reason) {
    events.push({ type: "done", finishReason: choice.finish_reason });
  }

  return events;
};

/** Merge tool-call fragments, keyed by their fragment index (or id). */
export const mergeToolCalls = (events: T_OrDeltaEvent[]): T_OrToolCall[] => {
  const merged = new Map<string, T_OrToolCall>();
  const order: string[] = [];

  for (const event of events) {
    if (event.type !== "tool_call") continue;
    const fragment = event.toolCall;
    const key =
      fragment.index !== undefined ? `i:${fragment.index}` : `id:${fragment.id}`;

    const existing = merged.get(key);
    if (existing) {
      if (fragment.name) existing.name = fragment.name;
      if (fragment.id && !existing.id) existing.id = fragment.id;
      existing.arguments += fragment.arguments;
    } else {
      merged.set(key, { ...fragment });
      order.push(key);
    }
  }

  return order.map((key) => merged.get(key)!);
};

/* ── Streaming request ───────────────────────────────────────────────────── */

/**
 * Call OpenRouter with `stream: true` and yield decoded events as they land.
 *
 * Aborts the upstream request (via `signal`) when the caller stops, so a
 * cancelled chat doesn't keep burning tokens.
 */
export async function* streamChatCompletion(
  options: T_OrStreamOptions,
): AsyncGenerator<T_OrDeltaEvent> {
  const { apiKey, model, baseUrl } = getConfig();
  if (!apiKey || !model) throw new Error(chatConfigError());

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (process.env.OPENROUTER_REFERER) headers["HTTP-Referer"] = process.env.OPENROUTER_REFERER;
  if (process.env.OPENROUTER_APP_TITLE)
    headers["X-Title"] = process.env.OPENROUTER_APP_TITLE;

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onAbort, { once: true });

  let response;
  try {
    response = await axios.post(
      `${baseUrl.replace(/\/$/, "")}/chat/completions`,
      {
        model,
        stream: true,
        messages: options.messages,
        ...(options.tools?.length ? { tools: options.tools } : {}),
      },
      {
        headers,
        responseType: "stream",
        timeout: REQUEST_TIMEOUT_MS,
        signal: controller.signal,
        // Non-2xx: axios still gives us the parsed error below.
        validateStatus: (status) => status >= 200 && status < 300,
      },
    );
  } catch (error) {
    throw toFriendlyError(error);
  }

  try {
    const parser = new SSEParser();
    const stream = response.data as NodeJS.ReadableStream;

    for await (const chunk of stream) {
      const events = parser.push(String(chunk));
      for (const payload of events) {
        if (payload === null) {
          yield { type: "done", finishReason: "stop" };
          return;
        }
        for (const event of decodeChunk(payload)) yield event;
      }
    }

    // Stream ended without [DONE] — treat as finished.
    yield { type: "done", finishReason: null };
  } catch (error) {
    if (options.signal?.aborted) return; // caller pressed Stop: not an error
    throw toFriendlyError(error);
  } finally {
    options.signal?.removeEventListener("abort", onAbort);
    // Stop consuming (and paying for) the upstream stream.
    (response.data as { destroy?: () => void }).destroy?.();
  }
}

/** Map transport/HTTP problems onto one short, human sentence. */
export const toFriendlyError = (error: unknown): Error => {
  const axiosError = error as AxiosError<{ error?: { message?: string } }>;

  if (axiosError?.response) {
    const status = axiosError.response.status;
    if (status === 401 || status === 403)
      return new Error("Sous Assistant's API key was rejected. Check OPENROUTER_API_KEY.");
    if (status === 402)
      return new Error("Sous Assistant has no OpenRouter credit left.");
    if (status === 429)
      return new Error("Sous Assistant is rate limited right now — try again in a moment.");
    if (status >= 500)
      return new Error("The chat service had a problem — try again in a moment.");
    const upstream = axiosError.response.data?.error?.message;
    if (upstream) return new Error(upstream);
  }

  if ((error as Error)?.name === "CanceledError" || (error as Error)?.name === "AbortError")
    return new Error("The request was cancelled.");

  if (axiosError?.code === "ECONNABORTED")
    return new Error("Sous Assistant timed out — try again.");

  return new Error("Couldn't reach Sous Assistant, please try again.");
};

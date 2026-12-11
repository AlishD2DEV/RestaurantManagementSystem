import { useCallback, useEffect, useRef, useState } from "react";
import { streamChatMessage } from "../service/service";
import type {
  T_ChatLanguage,
  T_ChatMessage,
  T_ChatStreamEvent,
} from "../types/types";

/** How much of the conversation the client replays to the server. */
const MAX_HISTORY = 12;

/** Remember the chosen reply language across drawer sessions. */
const LANGUAGE_KEY = "possify.chat.language";
const LANGUAGES: T_ChatLanguage[] = ["english", "ninglish", "nepali"];

let seq = 0;
const nextId = () => `msg-${++seq}`;

type T_HistoryEntry = { role: "user" | "assistant"; content: string };

/**
 * The streaming chat state machine: message list, token accumulation,
 * tool-status indicator, proposal rows, error/retry and Stop (AbortController).
 *
 * History is session-only — nothing is persisted on the client beyond this
 * state, and only the last MAX_HISTORY text messages are ever sent.
 */
export function useChatStream() {
  const [messages, setMessages] = useState<T_ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The drawer's language selector: english (default), ninglish, nepali.
  const [language, setLanguageState] = useState<T_ChatLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      if (saved && (LANGUAGES as string[]).includes(saved)) {
        return saved as T_ChatLanguage;
      }
    } catch {
      // Storage unavailable (private mode) — fall back to English.
    }
    return "english";
  });

  const setLanguage = useCallback((next: T_ChatLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // Persisting is a nicety; the in-memory state already switched.
    }
  }, []);

  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<T_ChatMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /** Patch one message by id. */
  const patchMessage = useCallback((id: string, patch: Partial<T_ChatMessage>) => {
    setMessages((prev) =>
      prev.map((message) => (message.id === id ? { ...message, ...patch } : message)),
    );
  }, []);

  const appendToken = useCallback((id: string, text: string) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id ? { ...message, content: message.content + text } : message,
      ),
    );
  }, []);

  /** Only real text turns are replayed; proposal/result rows are client-only. */
  const buildHistory = useCallback((upTo?: number): T_HistoryEntry[] => {
    const textMessages = messagesRef.current.filter(
      (message) => message.kind === "text" && message.content.trim() && !message.failed,
    );
    const source = upTo === undefined ? textMessages : textMessages.slice(0, upTo + 1);
    return source.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
  }, []);

  const run = useCallback(
    async (history: T_HistoryEntry[]) => {
      const assistantId = nextId();
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", kind: "text" },
      ]);
      setIsStreaming(true);
      setToolStatus(null);
      setError(null);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamChatMessage({
          messages: history,
          language,
          signal: controller.signal,
          onEvent: (event: T_ChatStreamEvent) => {
            switch (event.type) {
              case "token":
                appendToken(assistantId, event.data.text);
                break;
              case "tool_status":
                setToolStatus(event.data.status);
                break;
              case "proposal":
                setMessages((prev) => [
                  ...prev,
                  {
                    id: nextId(),
                    role: "assistant",
                    content: "",
                    kind: "proposal",
                    proposal: event.data.proposal,
                  },
                ]);
                break;
              case "error":
                patchMessage(assistantId, {
                  failed: true,
                  content: event.data.message,
                });
                setError(event.data.message);
                break;
              case "done":
                setToolStatus(null);
                break;
            }
          },
        });
      } catch (streamError) {
        // Aborted = the user pressed Stop: keep whatever already streamed.
        if (!controller.signal.aborted) {
          const message =
            streamError instanceof Error
              ? streamError.message
              : "Couldn't reach the chatbot, please try again.";
          patchMessage(assistantId, { failed: true, content: message });
          setError(message);
        }
      } finally {
        // A stop before the first token leaves an empty bubble — drop it.
        setMessages((prev) =>
          prev.filter(
            (message) =>
              !(message.id === assistantId && !message.content.trim() && !message.failed),
          ),
        );
        setIsStreaming(false);
        setToolStatus(null);
        abortRef.current = null;
      }
    },
    [appendToken, patchMessage, language],
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const userMessage: T_ChatMessage = {
        id: nextId(),
        role: "user",
        content: trimmed,
        kind: "text",
      };
      setMessages((prev) => [...prev, userMessage]);

      const history = [...buildHistory(), { role: "user" as const, content: trimmed }].slice(
        -MAX_HISTORY,
      );
      await run(history);
    },
    [buildHistory, isStreaming, run],
  );

  /** Stop button: aborts the fetch AND the server-side agent loop. */
  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  /** Retry after a failed turn: drop the failed reply and replay the question. */
  const retry = useCallback(async () => {
    if (isStreaming) return;
    const list = messagesRef.current;
    const failedIndex = list.findIndex((message) => message.failed);
    if (failedIndex === -1) return;

    const target = list[failedIndex - 1];
    if (!target || target.role !== "user") return;

    // Keep everything up to (and including) the user's question; the failed
    // reply and anything after it are dropped.
    const kept = list.slice(0, failedIndex);
    setMessages(kept);

    const history = kept
      .filter((message) => message.kind === "text" && message.content.trim())
      .slice(-(MAX_HISTORY - 1))
      .map(({ role, content }) => ({ role, content }));
    await run([...history, { role: "user", content: target.content }]);
  }, [isStreaming, run]);

  const clear = useCallback(() => {
    if (isStreaming) abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setToolStatus(null);
  }, [isStreaming]);

  return {
    messages,
    isStreaming,
    toolStatus,
    error,
    language,
    setLanguage,
    sendMessage,
    stop,
    retry,
    clear,
  };
}

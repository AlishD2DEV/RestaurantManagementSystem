import { describe, expect, it } from "vitest";
import {
  SSEParser,
  decodeChunk,
  mergeToolCalls,
  type T_OrDeltaEvent,
} from "@/modules/chatbot/openrouter";

const chunk = (delta: object, finish: string | null = null) =>
  JSON.stringify({ choices: [{ delta, finish_reason: finish }] });

describe("SSEParser", () => {
  it("parses a single event", () => {
    const parser = new SSEParser();
    expect(parser.push(`data: {"a":1}\n\n`)).toEqual(['{"a":1}']);
  });

  it("handles an event split across chunk boundaries", () => {
    const parser = new SSEParser();
    expect(parser.push('data: {"to')).toEqual([]);
    expect(parser.push('ken":"hel')).toEqual([]);
    expect(parser.push('lo"}\n\n')).toEqual(['{"token":"hello"}']);
  });

  it("handles several events in one chunk", () => {
    const parser = new SSEParser();
    expect(parser.push("data: 1\n\ndata: 2\n\ndata: 3\n\n")).toEqual([
      "1",
      "2",
      "3",
    ]);
  });

  it("joins multi-line data payloads with a newline", () => {
    const parser = new SSEParser();
    expect(parser.push("data: line1\ndata: line2\n\n")).toEqual([
      "line1\nline2",
    ]);
  });

  it("ignores heartbeat comments", () => {
    const parser = new SSEParser();
    expect(parser.push(": ping\n\ndata: real\n\n")).toEqual(["real"]);
  });

  it("returns null for the [DONE] marker and stops", () => {
    const parser = new SSEParser();
    expect(parser.push("data: x\n\ndata: [DONE]\n\n")).toEqual(["x", null]);
    expect(parser.push("data: after\n\n")).toEqual([]);
  });

  it("survives CRLF line endings", () => {
    const parser = new SSEParser();
    expect(parser.push("data: crlf\r\n\r\n")).toEqual(["crlf"]);
  });
});

describe("decodeChunk", () => {
  it("extracts text deltas", () => {
    expect(decodeChunk(chunk({ content: "hi" }))).toEqual([
      { type: "text", text: "hi" },
    ]);
  });

  it("extracts tool-call fragments", () => {
    const events = decodeChunk(
      chunk({
        tool_calls: [
          { index: 0, id: "call_1", function: { name: "search_docs", arguments: "" } },
        ],
      }),
    );
    expect(events).toEqual([
      {
        type: "tool_call",
        toolCall: { id: "call_1", index: 0, name: "search_docs", arguments: "" },
      },
    ]);
  });

  it("reports finish_reason", () => {
    expect(decodeChunk(chunk({}, "tool_calls"))).toEqual([
      { type: "done", finishReason: "tool_calls" },
    ]);
  });

  it("ignores non-JSON and unrelated payloads", () => {
    expect(decodeChunk("not json")).toEqual([]);
    expect(decodeChunk(JSON.stringify({ usage: { total: 1 } }))).toEqual([]);
  });
});

describe("mergeToolCalls", () => {
  it("accumulates argument fragments for the same call id", () => {
    const events: T_OrDeltaEvent[] = [
      ...decodeChunk(
        chunk({
          tool_calls: [
            { index: 0, id: "call_1", function: { name: "low_stock_products", arguments: "" } },
          ],
        }),
      ),
      ...decodeChunk(
        chunk({
          tool_calls: [{ index: 0, function: { arguments: '{"limit"' } }],
        }),
      ),
      ...decodeChunk(
        chunk({
          tool_calls: [{ index: 0, function: { arguments: ":5}" } }],
        }),
      ),
    ];

    expect(mergeToolCalls(events)).toEqual([
      {
        id: "call_1",
        index: 0,
        name: "low_stock_products",
        arguments: '{"limit":5}',
      },
    ]);
  });

  it("keeps separate calls separate", () => {
    const events: T_OrDeltaEvent[] = [
      ...decodeChunk(
        chunk({
          tool_calls: [
            { index: 0, id: "a", function: { name: "one", arguments: "{}" } },
            { index: 1, id: "b", function: { name: "two", arguments: "{}" } },
          ],
        }),
      ),
    ];
    expect(mergeToolCalls(events).map((call) => call.name)).toEqual([
      "one",
      "two",
    ]);
  });
});

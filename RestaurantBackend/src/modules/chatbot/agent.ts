/**
 * The server-side agent loop.
 *
 * One request = one loop: stream the model's reply to the client, and when it
 * asks for a tool, run it and feed the result back. Read tools return data;
 * propose tools only create a ChatProposal row (never a business write) and
 * tell the model a card is waiting for the user's confirmation.
 *
 * Capped at MAX_TOOL_ROUNDS rounds of tool use, abortable via `signal`
 * (client disconnect or the Stop button).
 */

import type { T_OrMessage, T_OrTool } from "./openrouter";
import { streamChatCompletion, mergeToolCalls, toFriendlyError } from "./openrouter";
import {
  parseProposeArgs,
  readToolDefs,
  runReadTool,
  toolDefsAsJson,
  proposeToolDefs,
} from "./tools";
import { ChatProposalService, type T_ProposalDto } from "./service";
import { buildMessages } from "./system-prompt";
import type { T_ChatLanguage } from "./validator";

const MAX_TOOL_ROUNDS = 6;

export type T_AgentEmit = {
  token: (text: string) => void;
  toolStatus: (status: string) => void;
  proposal: (proposal: T_ProposalDto) => void;
  error: (message: string) => void;
  done: () => void;
};

/** Friendly "what are you doing" line per tool. */
const TOOL_LABELS: Record<string, string> = {
  search_docs: "Searching the docs…",
  list_categories: "Checking categories…",
  search_products: "Looking up items…",
  get_product_details: "Reading item details…",
  low_stock_products: "Checking stock alerts…",
  get_sales_summary: "Summarising sales…",
  best_sellers: "Ranking best sellers…",
  list_bills: "Reading bills…",
  get_bill: "Reading that bill…",
  list_offers: "Checking offers…",
  get_dashboard_summary: "Reading the dashboard…",
  table_performance: "Comparing table performance…",
  waiter_performance: "Comparing waiter performance…",
  item_daypart_performance: "Comparing afternoon and evening items…",
  sales_by_hour: "Finding peak hours…",
  propose_create_products: "Preparing an item proposal…",
  propose_create_category: "Preparing a category proposal…",
  propose_update_product: "Preparing an item change…",
  propose_update_category: "Preparing a category change…",
  propose_create_offer: "Preparing an offer proposal…",
  propose_update_offer: "Preparing an offer change…",
  propose_add_batch: "Preparing a restock…",
  propose_update_batch: "Preparing a batch change…",
};

const tools: T_OrTool[] = toolDefsAsJson([...readToolDefs, ...proposeToolDefs]);

export type T_AgentArgs = {
  userId: string;
  history: { role: string; content: string }[];
  /** Reply language picked in the drawer (default english). */
  language: T_ChatLanguage;
  emit: T_AgentEmit;
  signal: AbortSignal;
};

export const runAgent = async ({
  userId,
  history,
  language,
  emit,
  signal,
}: T_AgentArgs) => {
  const messages: T_OrMessage[] = buildMessages(
    history,
    language,
  ) as T_OrMessage[];
  let rounds = 0;
  let allowTools = true;
  // `done` must fire exactly once: the loop ends in several places and the
  // finally block is the single place that emits it.
  let doneFired = false;
  const done = () => {
    if (doneFired) return;
    doneFired = true;
    emit.done();
  };

  try {
    while (!signal.aborted) {
      let finishReason: string | null = null;
      const toolCallEvents: Parameters<typeof mergeToolCalls>[0] = [];

      for await (const event of streamChatCompletion({
        messages,
        tools: allowTools ? tools : undefined,
        signal,
      })) {
        if (signal.aborted) return;
        if (event.type === "text") {
          emit.token(event.text);
        } else if (event.type === "tool_call") {
          toolCallEvents.push(event);
        } else if (event.type === "done") {
          finishReason = event.finishReason;
        } else if (event.type === "error") {
          emit.error(event.message);
          done();
          return;
        }
      }

      if (signal.aborted) return;

      const toolCalls = mergeToolCalls(toolCallEvents);
      const wantsTools =
        toolCalls.length > 0 || finishReason === "tool_calls";

      if (!wantsTools) {
        done();
        return;
      }

      // Round cap: one last pass with no tools so the model must answer
      // with what it already has instead of looping forever.
      if (rounds >= MAX_TOOL_ROUNDS) {
        allowTools = false;
        messages.push({
          role: "user",
          content:
            "Tool limit reached for this request. Answer now using what you already have; say when you are missing a number.",
        } as T_OrMessage);
        continue;
      }
      rounds++;

      messages.push({
        role: "assistant",
        content: null,
        tool_calls: toolCalls.map((call) => ({
          id: call.id,
          type: "function" as const,
          function: { name: call.name, arguments: call.arguments },
        })),
      } as T_OrMessage);

      for (const call of toolCalls) {
        if (signal.aborted) return;
        emit.toolStatus(TOOL_LABELS[call.name] ?? "Working…");

        let result: string;
        if (proposeToolDefs.some((tool) => tool.name === call.name)) {
          result = await runProposeTool(userId, call.name, call.arguments, emit);
        } else {
          result = await runReadTool(call.name, call.arguments, userId);
        }

        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: result,
        } as T_OrMessage);
      }
    }
  } catch (error) {
    if (signal.aborted) return;
    emit.error(toFriendlyError(error).message);
  } finally {
    done();
  }
};

/**
 * A propose_* call: validate the arguments, store the proposal, hand the card
 * to the client, and report back to the model that nothing is written yet.
 */
const runProposeTool = async (
  userId: string,
  name: string,
  rawArgs: string,
  emit: T_AgentEmit,
): Promise<string> => {
  try {
    const args = parseProposeArgs(name, rawArgs);
    const proposal = await ChatProposalService.create(
      userId,
      name.replace(/^propose_/, "") as Parameters<typeof ChatProposalService.create>[1],
      args,
    );
    emit.proposal(proposal);
    return JSON.stringify({
      status: "proposal_created",
      note: "Proposal created, awaiting user confirmation. Nothing has been written yet. Tell the user a confirmation card is ready and ask them to press Confirm.",
      proposalId: proposal.id,
      warnings: proposal.warnings,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not build that proposal";
    return JSON.stringify({
      status: "proposal_rejected",
      note: "Nothing was created. Tell the user what is missing or wrong and ask one short clarifying question.",
      error: message,
    });
  }
};

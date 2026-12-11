// chatbot/controller.ts
import { Request, Response } from "express";
import { ResponseHandler } from "@/utils/response";
import { ErrorHandler } from "@/utils/error";
import { CustomError } from "@/errors/CustomError";
import { validateChatStreamInput, validateProposalId } from "./validator";
import { ChatProposalService } from "./service";
import { runAgent } from "./agent";
import { chatConfigError, isChatConfigured } from "./openrouter";

/** SSE heartbeat so proxies and browsers never see an idle connection. */
const HEARTBEAT_MS = 15_000;

/**
 * One SSE frame: `event:` names the kind, `data:` carries JSON. Written with
 * res.write, which flushes immediately on a plain HTTP response.
 */
const writeEvent = (res: Response, event: string, data: unknown) => {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

const ChatController = {
  /**
   * POST /api/chat/stream — the whole agent loop runs here. The response is
   * a text/event-stream the client reads with fetch + ReadableStream (so the
   * request can carry a body; EventSource could not).
   *
   * Nothing of the conversation is persisted: history is session-only and
   * only ChatProposal rows are ever written.
   */
  stream: async (req: Request, res: Response) => {
    const userId = res.locals.context.userId as string;

    let input;
    try {
      input = validateChatStreamInput(req.body);
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }

    if (!isChatConfigured()) {
      return ErrorHandler.handleError(res, new CustomError(chatConfigError(), 503));
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // nginx: never buffer SSE
    res.flushHeaders?.();

    const controller = new AbortController();
    const onClose = () => controller.abort();
    req.on("close", onClose);

    const heartbeat = setInterval(() => {
      if (res.writableEnded || res.destroyed) return;
      res.write(": heartbeat\n\n");
    }, HEARTBEAT_MS);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(heartbeat);
      req.off("close", onClose);
      if (!res.writableEnded && !res.destroyed) res.end();
    };

    try {
      await runAgent({
        userId,
        history: input.messages,
        language: input.language,
        signal: controller.signal,
        emit: {
          token: (text) => writeEvent(res, "token", { text }),
          toolStatus: (status) => writeEvent(res, "tool_status", { status }),
          proposal: (proposal) => writeEvent(res, "proposal", { proposal }),
          // Never leak internals: the agent already maps to friendly text.
          error: (message) => writeEvent(res, "error", { message }),
          done: () => writeEvent(res, "done", {}),
        },
      });
    } catch (error) {
      writeEvent(res, "error", {
        message:
          error instanceof Error ? error.message : "Couldn't reach Chotu Assistant, please try again.",
      });
      writeEvent(res, "done", {});
    } finally {
      finish();
    }
  },

  /** GET /api/chat/proposals/:id — reload a card (ownership enforced). */
  getProposal: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId as string;
      const { id } = validateProposalId(req.params);
      const proposal = await ChatProposalService.getById(userId, id);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Proposal fetched",
        data: proposal,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  /** POST /api/chat/proposals/:id/confirm — the ONLY write path. */
  confirmProposal: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId as string;
      const { id } = validateProposalId(req.params);
      const result = await ChatProposalService.confirm(userId, id);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Proposal executed",
        data: result,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  /** POST /api/chat/proposals/:id/cancel — reject a pending proposal. */
  cancelProposal: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId as string;
      const { id } = validateProposalId(req.params);
      const proposal = await ChatProposalService.cancel(userId, id);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Proposal cancelled",
        data: proposal,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default ChatController;

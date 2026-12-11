import { Router } from "express";
import rateLimit from "express-rate-limit";
import ChatController from "./controller";
import { isUser } from "@/middlewares/isUser";

const chatRouter: Router = Router();

// Chat is expensive (one OpenRouter call per message), so keep it tight.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 429,
    message: "Too many chat messages, slow down a moment",
  },
});

const proposalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 429,
    message: "Too many requests, try again in a moment",
  },
});

chatRouter.post("/stream", isUser, chatLimiter, ChatController.stream);
chatRouter.get(
  "/proposals/:id",
  isUser,
  proposalLimiter,
  ChatController.getProposal,
);
chatRouter.post(
  "/proposals/:id/confirm",
  isUser,
  proposalLimiter,
  ChatController.confirmProposal,
);
chatRouter.post(
  "/proposals/:id/cancel",
  isUser,
  proposalLimiter,
  ChatController.cancelProposal,
);

export default chatRouter;

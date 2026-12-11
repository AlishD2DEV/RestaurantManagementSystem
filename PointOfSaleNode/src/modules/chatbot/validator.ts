import z from "zod";

/**
 * Validation for the chat endpoints. The history is session-only: the client
 * replays the last few messages on every request and nothing is persisted
 * (proposals are the only rows the chat writes).
 */
export const chatMessageInputSchema = z.object({
  role: z.enum(["user", "assistant"], {
    message: "Role must be user or assistant",
  }),
  content: z
    .string({ message: "Message is required" })
    .max(4000, "Message must be at most 4000 characters"),
});

export const chatStreamInputSchema = z.object({
  messages: z
    .array(chatMessageInputSchema)
    .min(1, "At least one message is required")
    .max(12, "Send at most 12 messages at a time"),
  // Which language Chotu replies in. Old clients that don't send it get
  // English, the app's default.
  language: z
    .enum(["english", "ninglish", "nepali"], {
      message: "Language must be english, ninglish or nepali",
    })
    .default("english"),
});

/** Reply language chosen in the drawer UI. */
export type T_ChatLanguage = z.infer<
  typeof chatStreamInputSchema
>["language"];

export type T_ChatStreamInput = z.infer<typeof chatStreamInputSchema>;
export type T_ChatMessage = z.infer<typeof chatMessageInputSchema>;

export const validateChatStreamInput = (data: unknown) =>
  chatStreamInputSchema.parse(data);

export const proposalIdParamSchema = z.object({
  id: z
    .string({ message: "Proposal ID is required" })
    .min(1, "Proposal ID is required")
    .max(64, "Invalid proposal ID"),
});

export type T_ProposalIdParam = z.infer<typeof proposalIdParamSchema>;

export const validateProposalId = (data: unknown) =>
  proposalIdParamSchema.parse(data);

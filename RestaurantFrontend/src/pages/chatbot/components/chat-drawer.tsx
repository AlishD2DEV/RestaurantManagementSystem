import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  Eraser,
  Languages,
  Loader2,
  MessageCircleDashed,
  RefreshCw,
  Square,
  X,
} from "lucide-react";

import {
  DrawerRight,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { cn } from "@/lib/utils";
import { EyeTracker } from "@/components/common/EyeTracker";
import { Suggestions, Suggestion } from "@/components/ai-elements/suggestion";
import { useChatStream } from "../hooks/use-chat-stream";
import { ProposalCard } from "./proposal-card";
import type { T_ChatLanguage, T_ChatMessage } from "../types/types";

const SUGGESTIONS = [
  "What's low on stock?",
  "How do offers and discounts work?",
  "What sold best this month?",
  "Show my dashboard summary",
];

/** Compact markdown styles — the app has no typography plugin. */
const markdownComponents = {
  p: ({ children }: { children?: ReactNode }) => (
    <p className="my-1 first:mt-0 last:mb-0">{children}</p>
  ),
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="my-1 list-disc space-y-0.5 pl-4 first:mt-0 last:mb-0">{children}</ul>
  ),
  ol: ({ children }: { children?: ReactNode }) => (
    <ol className="my-1 list-decimal space-y-0.5 pl-4 first:mt-0 last:mb-0">{children}</ol>
  ),
  h1: ({ children }: { children?: ReactNode }) => (
    <h3 className="mb-1 mt-2 text-sm font-semibold first:mt-0">{children}</h3>
  ),
  h2: ({ children }: { children?: ReactNode }) => (
    <h3 className="mb-1 mt-2 text-sm font-semibold first:mt-0">{children}</h3>
  ),
  h3: ({ children }: { children?: ReactNode }) => (
    <h4 className="mb-1 mt-2 text-xs font-semibold first:mt-0">{children}</h4>
  ),
  a: ({ children, href }: { children?: ReactNode; href?: string }) => (
    <a href={href} target="_blank" rel="noreferrer" className="underline">
      {children}
    </a>
  ),
  strong: ({ children }: { children?: ReactNode }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  code: ({ children }: { children?: ReactNode }) => (
    <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-[11px]">{children}</code>
  ),
  pre: ({ children }: { children?: ReactNode }) => (
    <pre className="my-1 overflow-x-auto rounded-md bg-background p-2 font-mono text-[11px]">
      {children}
    </pre>
  ),
  table: ({ children }: { children?: ReactNode }) => (
    <div className="my-1 overflow-x-auto">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  th: ({ children }: { children?: ReactNode }) => (
    <th className="border bg-background px-1.5 py-1 text-left font-medium text-foreground">
      {children}
    </th>
  ),
  td: ({ children }: { children?: ReactNode }) => (
    <td className="border px-1.5 py-1 align-top">{children}</td>
  ),
};

/**
 * Chotu's reply text. Every turn reads like a chat message: the text sits in
 * a shadcn `Bubble` (proposal cards are the exception — they stay full width,
 * un-bubbled, inside the proposal card itself).
 */
function AssistantMessage({ message }: { message: T_ChatMessage }) {
  if (message.kind === "proposal" && message.proposal) {
    return <ProposalCard proposal={message.proposal} />;
  }

  if (message.kind === "result") {
    return null; // results are rendered inside the proposal card itself
  }

  if (message.failed) {
    return (
      <Bubble variant="destructive" className="max-w-full">
        <BubbleContent>
          <p>{message.content}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The reply was interrupted — your question is still here.
          </p>
        </BubbleContent>
      </Bubble>
    );
  }

  if (!message.content) {
    return (
      <Bubble variant="muted">
        <BubbleContent className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Thinking…
        </BubbleContent>
      </Bubble>
    );
  }

  return (
    <Bubble variant="muted">
      <BubbleContent>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
          {message.content}
        </ReactMarkdown>
      </BubbleContent>
    </Bubble>
  );
}

/** Chotu's profile picture — the Zippy mascot, zoomed to fill the circle. */
function ChotuAvatar() {
  return (
    <MessageAvatar className="size-8 min-w-8 border bg-white p-0">
      <img
        src="/zippy-mascot.svg"
        alt="Chotu Assistant"
        className="size-full scale-150 object-cover"
      />
    </MessageAvatar>
  );
}

/**
 * Chotu Assistant: a floating button on every authenticated page that
 * opens a right-hand Drawer (shadcn/vaul) with a streaming conversation.
 *
 * The message list is a shadcn `MessageScroller` (auto-scrolls to the newest
 * content while streaming, and lets you scroll up to read history), user
 * turns are `Bubble`s, and the composer is an `InputGroup` form.
 *
 * `Mod+K` (registered in lib/shortcuts.ts and handled in
 * use-global-shortcuts) dispatches `possify:toggle-chat`, which this drawer
 * listens for — one source of open state, no context needed.
 */
export default function ChatDrawer() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const chat = useChatStream();
  const formRef = useRef<HTMLFormElement>(null);

  const canSend = input.trim().length > 0 && !chat.isStreaming;

  // Toggle from the global shortcut; close when the Escape key asks.
  useEffect(() => {
    const onToggle = () => setOpen((value) => !value);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("possify:toggle-chat", onToggle);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("possify:toggle-chat", onToggle);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleSend = () => {
    if (!canSend) return;
    setInput("");
    void chat.sendMessage(input.trim());
  };

  const handleSuggestion = (text: string) => {
    if (chat.isStreaming) return;
    setInput("");
    void chat.sendMessage(text);
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSend();
  };

  const onTextareaKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const showRetry = Boolean(chat.error) && !chat.isStreaming;

  return (
    <>
      {/* Floating button — on every authenticated page. */}
      <Button
        aria-label="Open Chotu Assistant (Ctrl+K)"
        title="Chotu Assistant — Ctrl+K"
        onClick={() => setOpen(true)}
        className={cn(
          "chat-fab fixed bottom-4 right-4 z-40 size-13 rounded-full shadow-lg transition-transform hover:scale-105",
          open && "hidden",
        )}
      >
        <EyeTracker shape="Ball" size={40} within="html" />
      </Button>

      <DrawerRight open={open} onOpenChange={setOpen} className="gap-0 p-0">
        <MessageScrollerProvider autoScroll>
          <DrawerHeader className="border-b">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {/* Chotu's profile picture — the Zippy mascot. The circle
                    clips the square SVG and `scale-150` zooms past its
                    pale-blue backdrop so the face fills the chip; the backdrop
                    still covers the corners at that zoom, so no white shows. */}
                <span className="size-8 shrink-0 overflow-hidden rounded-full border bg-white">
                  <img
                    src="/zippy-mascot.svg"
                    alt="Chotu Assistant"
                    className="size-full scale-150 object-cover"
                  />
                </span>
                <div>
                  <DrawerTitle>Chotu Assistant</DrawerTitle>
                  <DrawerDescription>
                    Ask about your shop, or create products by chat
                  </DrawerDescription>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {/* Fresh conversation: drops every message from this session
                    (the server keeps no history, so clearing is instant).
                    Hidden while the chat is already empty. */}
                {chat.messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Clear chat"
                    title="Clear chat and start fresh"
                    disabled={chat.isStreaming}
                    onClick={chat.clear}
                  >
                    <Eraser className="size-4" />
                  </Button>
                )}
                <DrawerClose asChild>
                  <Button variant="ghost" size="icon" aria-label="Close chat">
                    <X className="size-4" />
                  </Button>
                </DrawerClose>
              </div>
            </div>
          </DrawerHeader>

          <div className="flex min-h-0 flex-1 flex-col">
            {chat.messages.length === 0 ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                <Empty className="h-full">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <MessageCircleDashed />
                    </EmptyMedia>
                    <EmptyTitle>Namaste! I can help you</EmptyTitle>
                    <EmptyDescription>
                      Create many products from a pasted list, explain how
                      billing and discounts work, or check stock, sales and
                      dashboard numbers.
                    </EmptyDescription>
                  </EmptyHeader>
                  <p className="text-xs text-muted-foreground">
                    Nothing is saved to your shop until you press Confirm on a
                    proposal.
                  </p>
                </Empty>
              </div>
            ) : (
              <MessageScroller className="min-h-0 flex-1">
                <MessageScrollerViewport>
                  <MessageScrollerContent
                    aria-busy={chat.isStreaming}
                    className="gap-4 px-4 py-4"
                  >
                    {chat.messages.map((message) => {
                      if (message.kind === "result") return null;

                      if (message.role === "user") {
                        return (
                          <MessageScrollerItem
                            key={message.id}
                            messageId={message.id}
                            scrollAnchor
                          >
                            <Message align="end">
                              <MessageContent>
                                <Bubble align="end" variant="muted">
                                  <BubbleContent className="whitespace-pre-wrap">
                                    {message.content}
                                  </BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        );
                      }

                      return (
                        <MessageScrollerItem
                          key={message.id}
                          messageId={message.id}
                        >
                          <Message>
                            <ChotuAvatar />
                            <MessageContent className="gap-3">
                              <AssistantMessage message={message} />
                            </MessageContent>
                          </Message>
                        </MessageScrollerItem>
                      );
                    })}

                    {/* Tool / thinking indicator */}
                    {chat.isStreaming && (
                      <MessageScrollerItem messageId="chat-tool-status">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2 className="size-3.5 animate-spin" />
                          {chat.toolStatus ?? "Thinking…"}
                        </div>
                      </MessageScrollerItem>
                    )}

                    {/* Friendly error + retry */}
                    {showRetry && (
                      <MessageScrollerItem messageId="chat-error">
                        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm">
                          <p className="text-destructive">{chat.error}</p>
                          <div className="mt-2 flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void chat.retry()}
                            >
                              <RefreshCw className="mr-1.5 size-3.5" />
                              Retry
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setInput("")}
                            >
                              New message
                            </Button>
                          </div>
                        </div>
                      </MessageScrollerItem>
                    )}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            )}
          </div>

          {/* No separator here: the suggestions and the input sit straight
              on the chat area, one unit, with no line between them. */}
          <DrawerFooter>
            {/* Suggestion — a prompt you send without typing: a row of Buttons
                above the input, each one sending its label in one click. */}
            <Suggestions>
              {SUGGESTIONS.map((suggestion) => (
                <Suggestion
                  key={suggestion}
                  suggestion={suggestion}
                  disabled={chat.isStreaming}
                  onClick={handleSuggestion}
                />
              ))}
            </Suggestions>
            <form ref={formRef} onSubmit={onSubmit} className="w-full">
              <InputGroup>
                <InputGroupTextarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={onTextareaKeyDown}
                  placeholder="Ask anything… (Enter to send, Shift+Enter for a new line)"
                  aria-label="Chat message"
                  className="min-h-14 max-h-40"
                />
                <InputGroupAddon align="block-end" className="pt-1">
                  {/* Reply language sits in the composer like a model picker:
                      english (default), ninglish (Nepali in English letters) or
                      Devanagari Nepali. Sent with every message and remembered
                      in localStorage. */}
                  <Select
                    value={chat.language}
                    onValueChange={(value) =>
                      chat.setLanguage(value as T_ChatLanguage)
                    }
                  >
                    <SelectTrigger
                      type="button"
                      size="sm"
                      aria-label="Reply language"
                      title="Reply language"
                      className="h-7 w-auto gap-1 border-0 bg-transparent px-1.5 text-xs font-normal text-muted-foreground shadow-none hover:bg-muted/70 focus-visible:ring-0 dark:hover:bg-muted/50 [&_svg]:size-3.5"
                    >
                      <Languages className="size-3.5" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="english">English</SelectItem>
                      <SelectItem value="ninglish">Ninglish</SelectItem>
                      <SelectItem value="nepali">नेपाली</SelectItem>
                    </SelectContent>
                  </Select>
                  {chat.isStreaming ? (
                    <InputGroupButton
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      onClick={chat.stop}
                      aria-label="Stop the reply"
                      title="Stop"
                      className="ml-auto"
                    >
                      <Square className="size-3.5 fill-current" />
                    </InputGroupButton>
                  ) : (
                    <InputGroupButton
                      type="submit"
                      variant="primary"
                      size="icon-sm"
                      disabled={!canSend}
                      aria-label="Send message"
                      title="Send"
                      className="ml-auto"
                    >
                      <ArrowUp />
                    </InputGroupButton>
                  )}
                </InputGroupAddon>
              </InputGroup>
            </form>
            <p className="text-[11px] text-muted-foreground">
              The assistant proposes changes — you confirm them. It can't delete
              anything.
            </p>
          </DrawerFooter>
        </MessageScrollerProvider>
      </DrawerRight>
    </>
  );
}

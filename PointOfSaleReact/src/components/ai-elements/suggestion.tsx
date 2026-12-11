import type { ComponentProps } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

/**
 * Suggestion — a prompt you send without typing. Each one is a Button with
 * the prompt as its label; put a row of them above the Prompt Input.
 *
 * Built on the shadcn Button rather than AI SDK Elements' ScrollArea wrapper:
 * the row is a plain div that scrolls sideways when the labels don't fit
 * (`scroll-fade-x` fades the edge that has more to show, `shrink-0` keeps each
 * label on one line). The export names and props are unchanged, so the code
 * that imports them keeps working.
 */

type SuggestionsProps = ComponentProps<"div">;

function Suggestions({ className, ...props }: SuggestionsProps) {
  return (
    <div
      data-slot="suggestions"
      className={cn(
        "flex scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain",
        className,
      )}
      {...props}
    />
  );
}

type SuggestionProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  /** The prompt itself: shown as the label, sent as the message. */
  suggestion: string;
  /** Called with the suggestion, so the caller can send it as-is. */
  onClick?: (suggestion: string) => void;
};

function Suggestion({ suggestion, onClick, className, ...props }: SuggestionProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("shrink-0", className)}
      onClick={() => onClick?.(suggestion)}
      {...props}
    >
      {suggestion}
    </Button>
  );
}

export { Suggestions, Suggestion };
export type { SuggestionsProps, SuggestionProps };

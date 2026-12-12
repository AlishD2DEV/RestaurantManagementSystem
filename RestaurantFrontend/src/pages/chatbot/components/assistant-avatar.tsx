import { cn } from "@/lib/utils";

/**
 * Sous — the restaurant assistant. A small chef character drawn with the
 * theme tokens so it follows light and dark mode without extra assets.
 */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("block", className)}
      role="img"
      aria-label="Sous, the restaurant assistant"
    >
      {/* Background disc */}
      <circle cx="32" cy="32" r="32" className="fill-primary" />

      {/* Chef hat */}
      <g className="fill-primary-foreground">
        <circle cx="21" cy="21" r="8" />
        <circle cx="32" cy="16.5" r="9" />
        <circle cx="43" cy="21" r="8" />
        <rect x="17" y="21" width="30" height="9" rx="4" />
      </g>

      {/* Face */}
      <circle cx="32" cy="37" r="13" className="fill-primary-foreground" />

      {/* Eyes */}
      <circle cx="26.5" cy="35.5" r="1.8" className="fill-primary" />
      <circle cx="37.5" cy="35.5" r="1.8" className="fill-primary" />

      {/* Moustache */}
      <path
        d="M25 41.5c2.2-2.2 5-2.2 7 0 2-2.2 4.8-2.2 7 0-.8 3.6-4.8 4.8-7 2.6-2.2 2.2-6.2 1-7-2.6Z"
        className="fill-primary"
      />

      {/* Smile */}
      <path
        d="M28.5 46.5c1.8 1.8 5.2 1.8 7 0"
        className="fill-none stroke-primary"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

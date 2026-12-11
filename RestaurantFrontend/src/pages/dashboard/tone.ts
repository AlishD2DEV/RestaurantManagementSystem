/**
 * Red / amber / green are reserved for STATUS only (stock level, margin
 * health, up/down change). Charts use the --chart-* theme tokens instead.
 * The -700 / -400 pairs keep text above 4.5:1 in light and dark mode.
 */
export type Tone = "good" | "warn" | "bad" | "neutral";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-green-700 dark:text-green-400",
  warn: "text-amber-700 dark:text-amber-400",
  bad: "text-red-700 dark:text-red-400",
  neutral: "text-muted-foreground",
};

export const TONE_BADGE: Record<Tone, string> = {
  good: "bg-green-500/10 text-green-700 dark:text-green-400",
  warn: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  bad: "bg-red-500/10 text-red-700 dark:text-red-400",
  neutral: "bg-muted text-muted-foreground",
};

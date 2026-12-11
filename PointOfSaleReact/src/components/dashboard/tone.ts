/** Dashboard tone scale — a small set of semantic values reused across dashboard cards. */
export type Tone = "good" | "neutral" | "warn" | "bad";

export const TONE_TEXT: Record<Tone, string> = {
  good: "Good",
  neutral: "Neutral",
  warn: "Watch",
  bad: "Critical",
};

// Badge colors live here so any card can ask for a tag without redefining its palette.
export const TONE_BADGE: Record<Tone, string> = {
  good: "#1a7f37",
  neutral: "#6b6862",
  warn: "#c98a00",
  bad: "#d33",
};

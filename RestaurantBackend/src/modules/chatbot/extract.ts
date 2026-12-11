/**
 * Deterministic helpers behind the chatbot.
 *
 * The model may *propose* a product name or a category, but short names,
 * category matching and duplicate detection are decided here, in code, so two
 * identical requests always produce the same result — the LLM is never trusted
 * for anything that has to be unique.
 */

/* ── Short names ─────────────────────────────────────────────────────────── */

const stripNonAlphanumeric = (value: string) => value.replace(/[^A-Za-z0-9]/g, "");

/**
 * A short name of at most 5 characters, unique against `taken`.
 *
 * Strategy, in order, first free candidate wins:
 *   1. the first 5 alphanumeric characters of the name ("Coke 500ml" -> COKE5)
 *   2. the initials of the words ("Coke 500ml" -> C5, "Lays Small" -> LS)
 *   3. each word on its own ("Lays Small" -> LAYSS)
 * then, for every base, a numeric suffix (BASE1 … BASE9, then BA10 … BA99).
 *
 * Comparison is case-insensitive because the app treats short names as codes.
 * `maxLength` is 5 for products and 3 for categories (the app's own limits).
 * Returns null only when every candidate is taken (the space is large enough
 * that this is practically unreachable).
 */
export const generateShortName = (
  name: string,
  taken: Iterable<string>,
  maxLength = 5,
): string | null => {
  const used = new Set(
    [...taken].map((value) => value.trim().toUpperCase()).filter(Boolean),
  );

  const upper = name.toUpperCase();
  const compact = stripNonAlphanumeric(upper);
  const words = upper.split(/[^A-Z0-9]+/).filter(Boolean);

  const bases: string[] = [];
  const pushBase = (base: string) => {
    const clean = stripNonAlphanumeric(base).slice(0, maxLength);
    if (clean && !bases.includes(clean)) bases.push(clean);
  };

  if (compact) pushBase(compact.slice(0, maxLength));
  if (words.length > 1) pushBase(words.map((word) => word[0]).join(""));
  for (const word of words) pushBase(word);
  if (!bases.length) pushBase("ITEM");

  const firstFree = (candidate: string) =>
    used.has(candidate) ? null : candidate;

  for (const base of bases) {
    const plain = firstFree(base);
    if (plain) return plain;

    for (let i = 1; i <= 9; i++) {
      const candidate = firstFree(`${base.slice(0, maxLength - 1)}${i}`);
      if (candidate) return candidate;
    }
    for (let i = 10; i <= 99; i++) {
      const candidate = firstFree(`${base.slice(0, maxLength - 2)}${i}`);
      if (candidate) return candidate;
    }
  }

  return null;
};

/* ── Category matching ───────────────────────────────────────────────────── */

export type T_ExistingCategory = {
  id: string;
  name: string;
  shortName: string;
};

export type T_CategoryMatch = {
  categoryId: string;
  name: string;
  /** "exact" = the same name/short name, "close" = a fuzzy match. */
  confidence: "exact" | "close";
};

/** Lowercase and drop everything that is not a letter or a digit. */
export const normalizeKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Classic Levenshtein distance, two rows of state. */
export const editDistance = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let current = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost,
      );
    }
    [previous, current] = [current, previous];
  }
  return previous[b.length];
};

/**
 * The category a pasted line refers to, or null when nothing is close enough
 * (the assistant then proposes creating a new one).
 *
 * "Groceries", "groceries " and "GRO" all resolve to the same category;
 * "Electronix" matches "Electronics" (edit distance 2), but "Toys" does not
 * match "Groceries" — a wrong match would file stock under the wrong heading,
 * so the threshold is deliberately tight.
 */
export const matchCategory = (
  input: string,
  existing: T_ExistingCategory[],
): T_CategoryMatch | null => {
  const raw = input.trim();
  const key = normalizeKey(raw);
  if (!key) return null;

  // 1. Exact: same name, or the category's short code.
  for (const category of existing) {
    if (normalizeKey(category.name) === key) {
      return { categoryId: category.id, name: category.name, confidence: "exact" };
    }
    if (
      category.shortName &&
      category.shortName.toUpperCase() === raw.toUpperCase()
    ) {
      return { categoryId: category.id, name: category.name, confidence: "exact" };
    }
  }

  // 2. Fuzzy: containment or a small edit distance, best score wins.
  let best: { score: number; category: T_ExistingCategory } | null = null;

  for (const category of existing) {
    const candidate = normalizeKey(category.name);
    if (!candidate) continue;

    let score = 0;
    if (candidate === key) score = 1;
    else if (candidate.startsWith(key) || key.startsWith(candidate))
      score = 0.9;
    else if (candidate.includes(key) || key.includes(candidate)) score = 0.8;
    else {
      const distance = editDistance(candidate, key);
      const longest = Math.max(candidate.length, key.length);
      if (longest >= 4 && distance <= Math.max(1, Math.floor(longest * 0.3)))
        score = Math.max(0, 0.75 - distance * 0.05);
    }

    if (score > 0 && (!best || score > best.score))
      best = { score, category };
  }

  if (best && best.score >= 0.6)
    return {
      categoryId: best.category.id,
      name: best.category.name,
      confidence: "close",
    };

  return null;
};

/* ── Duplicate detection ─────────────────────────────────────────────────── */

/**
 * Indexes of rows whose name or short name repeats an EARLIER row in the same
 * list (normalised, so "Coke" and " coke " collide). The first occurrence is
 * kept: only the later duplicates are flagged.
 */
export const detectDuplicateIndexes = (
  rows: { name: string; shortName?: string }[],
): Set<number> => {
  const seenNames = new Set<string>();
  const seenShortNames = new Set<string>();
  const duplicates = new Set<number>();

  rows.forEach((row, index) => {
    const name = normalizeKey(row.name ?? "");
    const shortName = (row.shortName ?? "").trim().toUpperCase();
    const clash =
      (name && seenNames.has(name)) ||
      (shortName && seenShortNames.has(shortName));

    if (clash) duplicates.add(index);

    if (name) seenNames.add(name);
    if (shortName) seenShortNames.add(shortName);
  });

  return duplicates;
};

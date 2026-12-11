/**
 * The chatbot's knowledge base: markdown docs under `knowledge/`, split into
 * one chunk per heading, synced into Postgres on server start and searched
 * with PostgreSQL full-text search (no embeddings).
 *
 * Sync is hash-based: a chunk whose sha256 is unchanged is skipped, chunks
 * whose file or heading disappeared are deleted, and the tsvector column is
 * refreshed with a raw UPDATE (Prisma has no tsvector support).
 */

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { prismaMain } from "@/lib/prismaClient";
import { Prisma } from "@/generated/prisma/client";

/**
 * Where the markdown lives. `__dirname` is unavailable (tsx runs the file as
 * an ES module) and `import.meta` would break the CommonJS `dist` build, so
 * resolve from the working directory instead — both `pnpm dev` and
 * `pnpm start` run from PointOfSaleNode.
 */
const findKnowledgeDir = (): string => {
  const candidates = [
    path.join(process.cwd(), "src", "modules", "chatbot", "knowledge"),
    path.join(process.cwd(), "RestaurantBackend", "src", "modules", "chatbot", "knowledge"),
    path.join(process.cwd(), "dist", "modules", "chatbot", "knowledge"),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0];
};

export const KNOWLEDGE_DIR = findKnowledgeDir();

/** How many chunks search_docs returns. */
export const KNOWLEDGE_TOP_K = 5;

export type T_Chunk = {
  /** "<file slug>#<heading anchor>" — stable across content edits. */
  slug: string;
  title: string;
  content: string;
  source: string;
  contentHash: string;
};

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

/**
 * Split one markdown file into chunks, one per `##` heading. Text before the
 * first `##` becomes a chunk titled after the file.
 */
export const chunkMarkdown = (source: string, body: string): T_Chunk[] => {
  const slugBase = source.replace(/\.md$/i, "");
  const chunks: T_Chunk[] = [];

  const lines = body.split(/\r?\n/);
  let currentTitle = slugBase;
  let currentLines: string[] = [];
  const seen = new Set<string>();

  const flush = () => {
    const content = currentLines.join("\n").trim();
    if (!content) return;
    let slug = `${slugBase}#${anchorOf(currentTitle) || "intro"}`;
    if (seen.has(slug)) slug = `${slug}-${seen.size}`;
    seen.add(slug);
    chunks.push({
      slug,
      title: currentTitle,
      content,
      source,
      contentHash: "",
    });
  };

  for (const line of lines) {
    const match = /^##\s+(.+)$/.exec(line);
    if (match) {
      flush();
      currentTitle = match[1].trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }
  flush();

  // The file itself gets a hash over everything so a re-read is cheap.
  return chunks.map((chunk) => ({
    ...chunk,
    contentHash: hash(`${source}\u0000${chunk.title}\u0000${chunk.content}`),
  }));
};

/** Read every `knowledge/*.md` and chunk it. */
export const loadKnowledgeChunks = async (): Promise<T_Chunk[]> => {
  let files: string[];
  try {
    files = (await readdir(KNOWLEDGE_DIR)).filter((name) =>
      name.toLowerCase().endsWith(".md"),
    );
  } catch {
    return [];
  }

  const chunks: T_Chunk[] = [];
  for (const file of files.sort()) {
    const body = await readFile(path.join(KNOWLEDGE_DIR, file), "utf8");
    chunks.push(...chunkMarkdown(file, body));
  }
  return chunks;
};

/**
 * Bring the table in line with the files: upsert changed chunks, delete
 * chunks whose file or heading is gone, and refresh every tsvector.
 * Runs on server start; never throws into the boot path.
 */
export const syncKnowledge = async (): Promise<{ upserted: number; removed: number }> => {
  const chunks = await loadKnowledgeChunks();

  // No markdown found (missing directory, broken deploy): never treat that
  // as "every file was deleted" — keep whatever is already in the table.
  if (!chunks.length) return { upserted: 0, removed: 0 };

  const existing = await prismaMain.chatKnowledge.findMany({
    select: { slug: true, contentHash: true },
  });
  const existingBySlug = new Map(existing.map((row) => [row.slug, row.contentHash]));
  const keptSlugs = new Set(chunks.map((chunk) => chunk.slug));

  let upserted = 0;
  for (const chunk of chunks) {
    if (existingBySlug.get(chunk.slug) === chunk.contentHash) continue;
    await prismaMain.chatKnowledge.upsert({
      where: { slug: chunk.slug },
      update: {
        title: chunk.title,
        content: chunk.content,
        source: chunk.source,
        contentHash: chunk.contentHash,
      },
      create: {
        slug: chunk.slug,
        title: chunk.title,
        content: chunk.content,
        source: chunk.source,
        contentHash: chunk.contentHash,
      },
    });
    upserted++;
  }

  const stale = existing.filter((row) => !keptSlugs.has(row.slug));
  if (stale.length) {
    await prismaMain.$executeRaw`
      DELETE FROM "ChatKnowledge"
      WHERE "slug" IN (${Prisma.join(stale.map((row) => row.slug))})`;
  }

  // Refresh the search vector for everything (plain column, not generated).
  await prismaMain.$executeRaw`
    UPDATE "ChatKnowledge"
    SET "searchVector" = to_tsvector('english', "title" || ' ' || "content")`;

  return { upserted, removed: stale.length };
};

export type T_KnowledgeHit = {
  slug: string;
  title: string;
  content: string;
  source: string;
  rank: number;
};

/**
 * Full-text search over the knowledge base. `query` is a user-shaped search
 * string; `websearch_to_tsquery` tolerates quotes, OR and -exclusion.
 * When the strict AND of a verbose question matches nothing, it falls back
 * to OR-ing the meaningful words so "how do offers and discounts interact"
 * still finds the discounts doc. Scoped to nothing (docs are global).
 */
export const searchKnowledge = async (
  query: string,
  limit: number = KNOWLEDGE_TOP_K,
): Promise<T_KnowledgeHit[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const capped = Math.min(Math.max(limit, 1), KNOWLEDGE_TOP_K);

  const strict = await prismaMain.$queryRaw<
    { slug: string; title: string; content: string; source: string; rank: number }[]
  >`
    SELECT "slug", "title", "content", "source",
           ts_rank("searchVector", q) AS "rank"
    FROM "ChatKnowledge",
         websearch_to_tsquery('english', ${trimmed}) AS q
    WHERE "searchVector" @@ q
    ORDER BY "rank" DESC
    LIMIT ${capped}
  `;
  if (strict.length) return strict;

  // Fallback: OR of the query's own words (already lower-case alphanumeric,
  // so they are safe inside a to_tsquery expression).
  const words = [
    ...new Set(
      trimmed
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length >= 3),
    ),
  ].slice(0, 8);
  if (!words.length) return [];

  return prismaMain.$queryRaw<
    { slug: string; title: string; content: string; source: string; rank: number }[]
  >`
    SELECT "slug", "title", "content", "source",
           ts_rank("searchVector", q) AS "rank"
    FROM "ChatKnowledge",
         to_tsquery('english', ${words.join(" | ")}) AS q
    WHERE "searchVector" @@ q
    ORDER BY "rank" DESC
    LIMIT ${capped}
  `;
};

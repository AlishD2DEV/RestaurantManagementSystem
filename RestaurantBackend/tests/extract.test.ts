import { describe, expect, it } from "vitest";
import {
  detectDuplicateIndexes,
  editDistance,
  generateShortName,
  matchCategory,
  normalizeKey,
} from "@/modules/chatbot/extract";

describe("generateShortName", () => {
  it("uses the first 5 alphanumeric characters of the name", () => {
    expect(generateShortName("Coke 500ml", [])).toBe("COKE5");
  });

  it("is at most 5 characters and alphanumeric", () => {
    const shortName = generateShortName("Masala Chaat Powder!", []);
    expect(shortName).toMatch(/^[A-Z0-9]{1,5}$/);
  });

  it("never clashes with the taken set", () => {
    expect(generateShortName("Coke 500ml", ["COKE5"])).toBe("COKE1");
    expect(generateShortName("Coke 500ml", ["COKE5", "COKE1"])).toBe("COKE2");
  });

  it("produces unique names for a whole pasted list", () => {
    const names = [
      "Coke 500ml",
      "Coke 500ml", // exact duplicate line
      "Coke Diet",
      "Lays Small",
      "Lays Large",
    ];
    const pool: string[] = [];
    const generated = names.map((name) => {
      const shortName = generateShortName(name, pool);
      expect(shortName).not.toBeNull();
      pool.push(shortName!);
      return shortName!;
    });

    expect(new Set(generated).size).toBe(generated.length);
  });

  it("respects a smaller max length (categories use 3)", () => {
    const shortName = generateShortName("Groceries", [], 3);
    expect(shortName).toMatch(/^[A-Z0-9]{1,3}$/);
    expect(generateShortName("Groceries", ["GRO"], 3)).toBe("GR1");
  });

  it("returns null only when the whole candidate space is taken", () => {
    const taken = ["AB"];
    for (let i = 1; i <= 9; i++) taken.push(`AB${i}`);
    for (let i = 10; i <= 99; i++) taken.push(`A${i}`);
    expect(generateShortName("ab", taken, 3)).toBeNull();
  });

  it("falls back for names with no alphanumeric characters", () => {
    expect(generateShortName("!!!", [])).toBe("ITEM");
  });
});

describe("normalizeKey / editDistance", () => {
  it("normalises case, spaces and punctuation", () => {
    expect(normalizeKey(" Groceries ")).toBe("groceries");
    expect(normalizeKey("Fast-Food!")).toBe("fastfood");
  });

  it("computes classic edit distance", () => {
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("groceries", "groceries")).toBe(0);
    expect(editDistance("", "abc")).toBe(3);
  });
});

describe("matchCategory", () => {
  const existing = [
    { id: "cat-1", name: "Groceries", shortName: "GRO" },
    { id: "cat-2", name: "Electronics", shortName: "ELE" },
    { id: "cat-3", name: "Beverages", shortName: "BEV" },
  ];

  it("matches case-insensitively with an exact confidence", () => {
    expect(matchCategory("groceries", existing)).toEqual({
      categoryId: "cat-1",
      name: "Groceries",
      confidence: "exact",
    });
    expect(matchCategory("  Groceries  ", existing)?.categoryId).toBe("cat-1");
  });

  it("matches on the category's short code", () => {
    expect(matchCategory("ELE", existing)).toEqual({
      categoryId: "cat-2",
      name: "Electronics",
      confidence: "exact",
    });
  });

  it("fuzzily matches small spelling mistakes", () => {
    const match = matchCategory("Electonics", existing);
    expect(match?.categoryId).toBe("cat-2");
    expect(match?.confidence).toBe("close");
  });

  it("does not force a match for unrelated words", () => {
    expect(matchCategory("Toys", existing)).toBeNull();
    expect(matchCategory("", existing)).toBeNull();
  });

  it("matches by containment", () => {
    expect(matchCategory("beverage", existing)?.categoryId).toBe("cat-3");
  });
});

describe("detectDuplicateIndexes", () => {
  it("flags later duplicates but keeps the first occurrence", () => {
    const rows = [
      { name: "Coke", shortName: "COKE1" },
      { name: " coke ", shortName: "COKE2" }, // same name, normalised
      { name: "Lays", shortName: "COKE1" }, // same short name
      { name: "Fanta", shortName: "FAN1" },
    ];
    expect([...detectDuplicateIndexes(rows)].sort()).toEqual([1, 2]);
  });

  it("returns an empty set for a clean list", () => {
    expect(
      detectDuplicateIndexes([
        { name: "Coke" },
        { name: "Lays" },
        { name: "Fanta" },
      ]).size,
    ).toBe(0);
  });
});

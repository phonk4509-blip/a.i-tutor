import { describe, expect, it } from "vitest";
import { chunkText } from "./chunk";

describe("chunkText", () => {
  it("returns no chunks for empty input", () => {
    expect(chunkText("")).toEqual([]);
    expect(chunkText("   \n\n  ")).toEqual([]);
  });

  it("keeps short text as a single chunk", () => {
    const text = "Hello world. This is a short document.";
    const chunks = chunkText(text);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toBe(text);
    expect(chunks[0].idx).toBe(0);
  });

  it("merges small paragraphs up to the size limit", () => {
    const paragraphs = Array.from(
      { length: 6 },
      (_, i) => `Paragraph ${i} with some content.`,
    );
    const chunks = chunkText(paragraphs.join("\n\n"), 1000, 150);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).toContain("Paragraph 0");
    expect(chunks[0].text).toContain("Paragraph 5");
  });

  it("splits when paragraphs exceed the limit", () => {
    const paragraphs = Array.from(
      { length: 10 },
      (_, i) => `Paragraph number ${i} ` + "x".repeat(90),
    );
    const chunks = chunkText(paragraphs.join("\n\n"), 200, 50);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(200);
    }
    expect(chunks.map(c => c.idx)).toEqual(
      chunks.map((_, i) => i),
    );
  });

  it("does not lose content when splitting long paragraphs", () => {
    const words = Array.from(
      { length: 500 },
      (_, i) => `word${i}`,
    );
    const text = words.join(" ");
    const chunks = chunkText(text, 300, 60);
    expect(chunks.length).toBeGreaterThan(1);
    const reconstructed = chunks.map(c => c.text).join(" ");
    for (const word of words) {
      expect(reconstructed).toContain(word);
    }
  });

  it("handles Windows line endings", () => {
    const chunks = chunkText("First line.\r\n\r\nSecond line.");
    expect(chunks).toHaveLength(1);
    expect(chunks[0].text).not.toContain("\r");
  });
});

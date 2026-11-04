import { describe, expect, it } from "vitest";
import { validateAnimationHtml } from "./animation-html";
import { composeAnimationFromIdea, composeAnimationFromCode } from "./animation-ideas";

describe("composeAnimationFromIdea", () => {
  it("routes common ideas to the matching scene", () => {
    expect(composeAnimationFromIdea("fireworks for new year").scene).toBe(
      "fireworks",
    );
    expect(composeAnimationFromIdea("matrix code rain").scene).toBe("matrix");
    expect(composeAnimationFromIdea("a rainy day").scene).toBe("rain");
    expect(composeAnimationFromIdea("underwater fish").scene).toBe("ocean");
    expect(composeAnimationFromIdea("christmas snow").scene).toBe("snow");
    expect(composeAnimationFromIdea("bouncing balls").scene).toBe("bounce");
    expect(composeAnimationFromIdea("floating hearts").scene).toBe("hearts");
    expect(composeAnimationFromIdea("galaxy in space").scene).toBe("space");
    expect(composeAnimationFromIdea("magic sparkles").scene).toBe("particles");
    expect(composeAnimationFromIdea("burning campfire").scene).toBe("flame");
    expect(composeAnimationFromIdea("neon glow sign").scene).toBe("neon");
    expect(composeAnimationFromIdea("how does a database work").scene).toBe(
      "database",
    );
    expect(composeAnimationFromIdea("sql query on postgres").scene).toBe(
      "database",
    );
    expect(composeAnimationFromIdea("how does the internet work").scene).toBe(
      "internet",
    );
    expect(composeAnimationFromIdea("http api request and response").scene).toBe(
      "internet",
    );
    expect(composeAnimationFromIdea("create an animation how loop works").scene).toBe(
      "loop",
    );
    expect(composeAnimationFromIdea("how arrays work in memory").scene).toBe(
      "array",
    );
    expect(composeAnimationFromIdea("how recursion and call stack work").scene).toBe(
      "callstack",
    );
    expect(composeAnimationFromIdea("a train moving along tracks").scene).toBe(
      "train",
    );
    expect(composeAnimationFromIdea("animate a cartoon cat chasing a red laser").scene).toBe(
      "cat",
    );
  });

  it("does not misroute on substrings", () => {
    expect(composeAnimationFromIdea("start the show").scene).toBe("aurora");
    expect(composeAnimationFromIdea("football tricks").scene).toBe("aurora");
    expect(composeAnimationFromIdea("season greetings").scene).toBe("aurora");
    expect(composeAnimationFromIdea("abstract glowing particles drifting").scene).toBe(
      "particles",
    );
  });

  it("falls back to aurora for unknown non-concept ideas", () => {
    const composed = composeAnimationFromIdea("quantum trombone parade");
    expect(composed.scene).toBe("aurora");
    expect(composed.matched).toBe(false);
  });

  it("marks built-in scenes and concept explainers as matched", () => {
    expect(composeAnimationFromIdea("fireworks").matched).toBe(true);
    expect(composeAnimationFromIdea("how does a database work").matched).toBe(
      true,
    );
    expect(composeAnimationFromIdea("neon sign saying OPEN").matched).toBe(
      true,
    );
    expect(
      composeAnimationFromIdea("create an animation of how loop works").matched,
    ).toBe(true);
    expect(
      composeAnimationFromIdea("how the internet works").matched,
    ).toBe(true);
    expect(
      composeAnimationFromIdea("explain how a compiler pipeline works").matched,
    ).toBe(true);
    expect(
      composeAnimationFromIdea("explain how a compiler pipeline works").scene,
    ).toBe("concept");
  });

  it("extracts quoted text for neon scenes", () => {
    const composed = composeAnimationFromIdea('neon sign saying "OPEN LATE"');
    expect(composed.scene).toBe("neon");
    expect(composed.html).toContain("OPEN LATE");
  });

  it("applies color words to the palette", () => {
    const pink = composeAnimationFromIdea("pink fireworks tonight");
    expect(pink.html).toContain("#ff6ec7");
    const blue = composeAnimationFromIdea("blue ocean waves");
    expect(blue.html).toContain("#4cc9f0");
  });

  it("produces a valid self-contained document with sound and start overlay", () => {
    for (const idea of [
      "fireworks",
      "neon saying HI",
      "space",
      "matrix",
      "rain",
      "snow",
      "ocean",
      "campfire",
      "hearts",
      "particles",
      "bouncing balls",
      "aurora ribbons",
      "how a database works",
      "binary search algorithm",
      "how the internet works",
      "how a loop works",
      "how arrays work in memory",
      "how recursion works",
      "explain how a compiler pipeline works",
      "a train moving along tracks",
      "cartoon cat chasing a red laser",
    ]) {
      const { html, name } = composeAnimationFromIdea(idea);
      expect(html.startsWith("<!doctype html")).toBe(true);
      expect(html).toContain("AudioContext");
      expect(html).toContain("Click to start");
      expect(html).toContain("requestAnimationFrame");
      expect(html.length).toBeLessThan(500_000);
      expect(name.length).toBeGreaterThan(0);
      expect(html).not.toMatch(/src=["']https?:/i);
      expect(html).not.toMatch(/href=["']https?:/i);
      expect(validateAnimationHtml(html)).toBeNull();
    }
  });

  it("composes valid code execution animation from raw code input", () => {
    const code = `function quicksort(arr) {
  if (arr.length <= 1) return arr;
  const pivot = arr[0];
  const left = arr.slice(1).filter(x => x < pivot);
  const right = arr.slice(1).filter(x => x >= pivot);
  return [...quicksort(left), pivot, ...quicksort(right)];
}`;
    const composed = composeAnimationFromCode(code, {
      title: "Quicksort Visualizer",
      language: "typescript",
      style: "sorting",
    });
    expect(composed.scene).toBe("code");
    expect(composed.name).toBe("Quicksort Visualizer");
    expect(composed.html.startsWith("<!doctype html")).toBe(true);
    expect(composed.html).toContain("quicksort");
    expect(validateAnimationHtml(composed.html)).toBeNull();
  });
});

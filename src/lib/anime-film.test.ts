import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildShotSheet,
  validateAnimeFilmHtml,
  wrapAnimeFilmForPlayer,
} from "./anime-film";

const ROOF = readFileSync(
  "vendor/html-anime/films/roof/index.html",
  "utf8",
);
const OPTS = { seconds: 8, script: "indigo" } as const;

describe("buildShotSheet", () => {
  it("compiles a sheet with shots, budget, and closed palette", () => {
    const r = buildShotSheet({
      logline: "A lone swordsman under a red moon in the rain",
      seconds: 8,
      aspect: "16:9",
      script: "indigo",
    });
    if ("error" in r) throw new Error(r.error);
    expect(r.sheet).toContain("# html-anime");
    expect(r.sheet).toContain("8s · 24fps · 192 frames · 1920×1080");
    expect(r.sheet).toContain("Sakuga — the expensive shot");
    expect(r.sheet).toContain("- sky #1b2d6b");
    expect(r.sheet).toContain("## Build");
    expect(r.sheet).not.toContain("npx hyperframes");
    expect(r.sheet).not.toContain("skills/html-anime");
    expect(r.seconds).toBe(8);
    expect(r.width).toBe(1920);
  });

  it("rejects a bad runtime", () => {
    const r = buildShotSheet({
      logline: "A scene",
      seconds: 10 as unknown as 8,
      aspect: "16:9",
      script: "indigo",
    });
    expect(r).toHaveProperty("error");
  });

  it("rejects an empty logline and over-long dialogue", () => {
    expect(
      buildShotSheet({
        logline: "   ",
        seconds: 8,
        aspect: "16:9",
        script: "indigo",
      }),
    ).toHaveProperty("error");
    expect(
      buildShotSheet({
        logline: "A scene",
        seconds: 8,
        aspect: "16:9",
        script: "indigo",
        dialogue: "x".repeat(181),
      }),
    ).toHaveProperty("error");
  });
});

describe("validateAnimeFilmHtml", () => {
  it("accepts the reference roof film", () => {
    expect(validateAnimeFilmHtml(ROOF, OPTS)).toBeNull();
  });

  it("rejects a runtime that does not match the sheet", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace('data-duration="8"', 'data-duration="12"'),
      OPTS,
    );
    expect(err).toMatch(/data-duration/);
  });

  it("rejects Math.random", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace("const tl = gsap.timeline", "Math.random(); const tl = gsap.timeline"),
      OPTS,
    );
    expect(err).toMatch(/Math\.random/);
  });

  it("rejects a clock read", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace("const tl = gsap.timeline", "Date.now(); const tl = gsap.timeline"),
      OPTS,
    );
    expect(err).toMatch(/clock/);
  });

  it("rejects setTimeout", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace(
        "const tl = gsap.timeline",
        "setTimeout(function(){}); const tl = gsap.timeline",
      ),
      OPTS,
    );
    expect(err).toMatch(/synchronously/);
  });

  it("rejects a hex that is not on the sheet", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace(
        '<rect width="1920" height="1080" fill="url(#sky)" />',
        '<rect width="1920" height="1080" fill="url(#sky)" /><rect width="10" height="10" fill="#00ff00" />',
      ),
      OPTS,
    );
    expect(err).toMatch(/Off-sheet/);
    expect(err).toMatch(/#00ff00/);
  });

  it("rejects overlapping clips on the same track", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace('data-start="0" data-duration="6.15" data-track-index="1"', 'data-start="0" data-duration="6.15" data-track-index="2"'),
      OPTS,
    );
    expect(err).toMatch(/overlap on track 2/);
  });

  it("rejects a missing color-dip cut", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace('id="dip"', 'id="dap"'),
      OPTS,
    );
    expect(err).toMatch(/color dip/i);
  });

  it("rejects a missing __timelines registration", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace(/__timelines/g, "__tlx"),
      OPTS,
    );
    expect(err).toMatch(/__timelines/);
  });

  it("rejects a missing GSAP load", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace(/<script src="https:\/\/cdn\.jsdelivr[^"]+"><\/script>/, ""),
      OPTS,
    );
    expect(err).toMatch(/Load GSAP/);
  });
});

describe("validateAnimeFilmHtml craft gates", () => {
  const THIN = readFileSync("src/lib/__fixtures__/film-thin.html", "utf8");

  it("rejects a thin film whose later shots are sparse", () => {
    expect(validateAnimeFilmHtml(THIN, OPTS)).toMatch(/shot 2: 3, shot 3: 2/);
  });

  it("rejects a swap target that starts visible", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace('id="fig-a" class="fig"', 'id="fig-a"'),
      OPTS,
    );
    expect(err).toMatch(/#fig-a starts visible/);
  });

  it("accepts a complete model-generated film", () => {
    const ORPHAN = readFileSync(
      "src/lib/__fixtures__/film-orphan-fig.html",
      "utf8",
    );
    expect(validateAnimeFilmHtml(ORPHAN, OPTS)).toBeNull();
  });

  it("rejects hidden elements that no tween ever reveals", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace(
        '<g id="fig-a"',
        '<rect id="ghost" class="flare" width="8" height="8"/><g id="fig-a"',
      ),
      OPTS,
    );
    expect(err).toMatch(/Hidden forever/);
    expect(err).toContain('id="ghost"');
  });

  it("rejects tweens that target missing elements", () => {
    const err = validateAnimeFilmHtml(
      ROOF.replace('id="line"', 'id="line-gone"'),
      OPTS,
    );
    expect(err).toContain('#line (no id="line")');
  });

  it("rejects a film with no sakuga drawing swaps", () => {
    const noSwaps = ROOF.replace(
      /^\s*tl\.set\("#(?:fig-a|fig-b|fig-reach|flare)"[^\n]*\n/gm,
      "",
    );
    expect(validateAnimeFilmHtml(noSwaps, OPTS)).toMatch(/drawing swaps/);
  });

  it("rejects a timeline with too few calls", () => {
    const gutted = ROOF.replace(/^\s*tl\.(?!.*#dip)[^\n]*\n/gm, "");
    expect(validateAnimeFilmHtml(gutted, OPTS)).toMatch(/timeline call/);
  });
});

describe("wrapAnimeFilmForPlayer", () => {
  it("injects the scale-and-autoplay driver", () => {
    const wrapped = wrapAnimeFilmForPlayer(ROOF);
    expect(wrapped).toContain('id="ua-film-player"');
    expect(wrapped).toContain("scale(");
    expect(wrapped).toContain("__timelines");
    expect(wrapped.indexOf("ua-film-player")).toBeLessThan(
      wrapped.lastIndexOf("</body>"),
    );
  });

  it("is idempotent", () => {
    const once = wrapAnimeFilmForPlayer(ROOF);
    expect(wrapAnimeFilmForPlayer(once)).toBe(once);
  });
});

import { describe, expect, it } from "vitest";
import {
  extractVisibleTexts,
  getMotionBoard,
  loadMotionBoardHtml,
  prepareBoardHtml,
  MOTION_BOARDS,
} from "./motion-boards";

describe("motion boards", () => {
  it("has 74 boards with unique ids", () => {
    expect(MOTION_BOARDS.length).toBe(74);
    const ids = new Set(MOTION_BOARDS.map(b => b.id));
    expect(ids.size).toBe(74);
    for (const b of MOTION_BOARDS) {
      expect(b.id).toMatch(/^[A-Za-z0-9]{1,20}$/);
      expect(b.name.length).toBeGreaterThan(0);
      expect(b.when.length).toBeGreaterThan(0);
    }
  });

  it("resolves known ids and rejects unknown/path-traversal ids", () => {
    expect(getMotionBoard("D43Bars")?.name).toBe("Bar chart");
    expect(getMotionBoard("../secrets")).toBeNull();
    expect(getMotionBoard("D43Bars.html")).toBeNull();
    expect(getMotionBoard("nope")).toBeNull();
  });

  it("loads a real board as a full HTML document", async () => {
    const { name, html } = await loadMotionBoardHtml("D43Bars");
    expect(name).toBe("Bar chart");
    expect(html.toLowerCase().startsWith("<!doctype html")).toBe(true);
    expect(html).toContain('class="ebs"');
    expect(html.length).toBeGreaterThan(5000);
  });

  it("strips missing-asset media and the camera box, and speeds up playback", async () => {
    const { html } = await loadMotionBoardHtml("B134Request");
    expect(html).not.toContain("assets/");
    expect(html).not.toContain('class="camera"');
    expect(html).not.toContain("<video");
    expect(html).toContain("overflow:hidden");
    expect(html).toContain("playbackRate=3");
    expect(html).toContain('class="ebs"');
  });

  it("prepareBoardHtml is idempotent and skips non-board animations", () => {
    const board = prepareBoardHtml(
      '<body class="ebs"><div>hi</div></body>',
    );
    expect(board).toContain("playbackRate=3");
    expect(prepareBoardHtml(board)).toBe(board);
    const film = "<!doctype html><html><body>film</body></html>";
    expect(prepareBoardHtml(film)).toBe(film);
  });

  it("applies text edits literally", async () => {
    const first = await loadMotionBoardHtml("D43Bars");
    const texts = extractVisibleTexts(first.html);
    expect(texts.length).toBeGreaterThan(3);
    const target = texts.find(
      t => t.length >= 6 && first.html.includes(`>${t}<`),
    );
    expect(target).toBeDefined();
    const { html } = await loadMotionBoardHtml("D43Bars", [
      { find: target!, replace: "MY CUSTOM LABEL" },
    ]);
    expect(html).toContain("MY CUSTOM LABEL");
    expect(html).not.toContain(`>${target}<`);
  });

  it("lists visible texts when an edit target is missing", async () => {
    await expect(
      loadMotionBoardHtml("D43Bars", [
        { find: "THIS TEXT IS NOT ON THE BOARD", replace: "x" },
      ]),
    ).rejects.toThrow(/Visible text on this board/);
  });

  it("rejects unknown board ids", async () => {
    await expect(loadMotionBoardHtml("NotABoard")).rejects.toThrow(
      /Unknown board/,
    );
  });

  it("extracts visible texts without script/style content", () => {
    const texts = extractVisibleTexts(
      "<style>.a{color:red}</style><div>Hello world</div><script>var x='secret';</script><p>Second</p>",
    );
    expect(texts).toContain("Hello world");
    expect(texts).toContain("Second");
    expect(texts.join(" ")).not.toContain("secret");
  });
});

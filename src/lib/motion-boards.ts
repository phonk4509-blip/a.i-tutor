import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export type MotionBoard = {
  id: string;
  name: string;
  when: string;
};

const BOARD_DIR = resolve(
  process.cwd(),
  "vendor/YouTube-AI-Motion-Graphics/boards",
);

/**
 * The 74 explainer boards from github.com/sirioberati/YouTube-AI-Motion-Graphics
 * (MIT). Catalog distilled from the repo's board-catalog.md "say it when" tags.
 */
export const MOTION_BOARDS: MotionBoard[] = [
  { id: "D43Bars", name: "Bar chart", when: "comparing amounts, 'this one is way bigger'" },
  { id: "D44Line", name: "Line chart", when: "'it went up', 'over time', growth" },
  { id: "D45Numbers", name: "Share and big numbers", when: "'X percent', one big number, a share" },
  { id: "D46Pyramid", name: "Pyramid", when: "'it all builds on', foundations" },
  { id: "D47Cycle", name: "Cycle / loop", when: "'loop', 'repeat', 'over and over', feedback" },
  { id: "D48Funnel", name: "Funnel", when: "'out of all of these, only', narrowing down" },
  { id: "D49Timeline", name: "Timeline", when: "'first… then…', history, sequence" },
  { id: "D50Venn", name: "Venn", when: "'where these overlap', 'both'" },
  { id: "D51Matrix", name: "2×2 matrix", when: "'trade-off', 'fast but expensive'" },
  { id: "D52Tree", name: "Tree", when: "'it's made of', 'breaks down into'" },
  { id: "D53Steps", name: "Numbered steps", when: "'step one, step two', how-to" },
  { id: "D54Terminal", name: "Terminal", when: "'run this command', 'type this'" },
  { id: "D56Chapter", name: "Chapter divider", when: "'part two', 'now let's move on to'" },
  { id: "D57Quote", name: "Kinetic quote", when: "the one line people should remember" },
  { id: "Y165Devices", name: "Device connections", when: "'connected to', 'talks to'" },
  { id: "C108Waterfall", name: "Waterfall", when: "'it adds up to', 'where the cost goes'" },
  { id: "C109Stacked", name: "Stacked bars", when: "'the total is made of'" },
  { id: "C110Grouped", name: "Grouped bars", when: "'compared on price, speed and quality'" },
  { id: "C111Slope", name: "Slope chart", when: "'before and after', 'it went from X to Y'" },
  { id: "C112Scatter", name: "Dot plot", when: "'cheap but slow', two qualities at once" },
  { id: "C113KPI", name: "KPI row + sparklines", when: "'the numbers', stars, views, members" },
  { id: "C114Ranking", name: "Ranking table", when: "'the best one is', ranking tools" },
  { id: "C115Gauge", name: "Gauge + progress", when: "'how risky', 'how real', a score on a scale" },
  { id: "C116Heatmap", name: "Heatmap", when: "'every day', activity over time" },
  { id: "Y163Share", name: "Share split", when: "'how much is X, how much is Y'" },
  { id: "C239PriceCard", name: "Price card reveal", when: "'it costs', a price" },
  { id: "C240TableFocus", name: "Table: cascade + row focus", when: "'and the answer is this row'" },
  { id: "C241ChartFocus", name: "Chart: build + focus bar", when: "'look at this bar'" },
  { id: "C242AppFocus", name: "App window: focus area", when: "'in the app, click here', a UI area" },
  { id: "C243CodeFocus", name: "Code panel: line focus", when: "'this line does', explaining code" },
  { id: "C244Receipt", name: "Receipt prints out", when: "'the bill', 'what you pay'" },
  { id: "C245NodeGraph", name: "Node graph: build + pulse", when: "'the data flows through', a pipeline" },
  { id: "C246Phone", name: "Phone: spring + notify", when: "'on your phone', a notification" },
  { id: "C247ChipFilter", name: "Chips: cloud → filter", when: "'out of all these options, pick'" },
  { id: "C248KPIFocus", name: "KPI tiles: flip + count", when: "'the number that matters'" },
  { id: "C249VersusCards", name: "Versus cards + winner", when: "'X vs Y, and the winner is'" },
  { id: "C251FolderTree", name: "Folder tree: grow + open", when: "'open this folder'" },
  { id: "C252Lens", name: "Magnifier lens", when: "'look closer', finding one value" },
  { id: "C254DealPull", name: "Stack: deal + pull one out", when: "'pick one out of the pile'" },
  { id: "P36Focus", name: "Focus pull", when: "walking through a list, 'first this, then this'" },
  { id: "P37Keyframes", name: "Keyframes", when: "'it moves from here to there'" },
  { id: "P196Kinetic", name: "Kinetic type", when: "a punchline with numbers" },
  { id: "P197MaskReveal", name: "Mask line reveal", when: "a statement title" },
  { id: "P198Odometer", name: "Odometer roll", when: "the payoff number" },
  { id: "P199Scramble", name: "Scramble decode", when: "a name appearing: a skill, a file, a command" },
  { id: "P200LineDraw", name: "Line draw + follow", when: "'from here to there'" },
  { id: "P209Flip", name: "Card flip", when: "'before / after', question to answer" },
  { id: "P211Fan", name: "Deck fan-out", when: "'there are N of these', options, versions" },
  { id: "P217Cable", name: "Live cable", when: "'connected', stays linked while moving" },
  { id: "P218Loader", name: "Loader → done", when: "'it runs… and it's done'" },
  { id: "P219Chat", name: "Chat + typing", when: "'I asked it', talking to an agent" },
  { id: "P220LetterWave", name: "Letter wave", when: "one emphasised word" },
  { id: "P221Confetti", name: "Confetti burst", when: "'it worked', 'done', a win" },
  { id: "P226LiquidFill", name: "Liquid text fill", when: "'filling up', progress, capacity" },
  { id: "P227ScribbleFill", name: "Scribble fill", when: "'colour it in'" },
  { id: "P228CrossOut", name: "Cross out + rewrite", when: "'not this, that', old way to new way" },
  { id: "P230WordSlot", name: "Rotating word", when: "'it does X, Y and Z'" },
  { id: "P236Checklist", name: "Scribble checklist", when: "'done, done, next'" },
  { id: "P237Highlighter", name: "Highlighter sweep", when: "the two phrases that matter" },
  { id: "W69Nodes", name: "Node graph (workflow)", when: "'the workflow', a pipeline as a system" },
  { id: "Y175Render", name: "Render pipeline", when: "'how code becomes a video'" },
  { id: "Y182SystemMap", name: "Steps on a track", when: "'the whole process in N steps'" },
  { id: "A136FileAnatomy", name: "File anatomy", when: "'the skill file', 'the prompt file'" },
  { id: "A137FolderTree", name: "Folder tree (map)", when: "'where do I find it'" },
  { id: "A138Diff", name: "Diff view", when: "'change this to that'" },
  { id: "A139ErrorFix", name: "Error → fix", when: "'it broke, here's the fix'" },
  { id: "A141Decision", name: "Decision flowchart", when: "'which one do I pick'" },
  { id: "B134Request", name: "Request → response", when: "'what is an API', request and response" },
  { id: "H143Agenda", name: "Agenda / chapter map", when: "'here's what we'll cover', chapters" },
  { id: "H144MythFact", name: "Myth vs fact", when: "correcting a belief, 'everyone thinks… but'" },
  { id: "H145Recap", name: "3 things to remember", when: "'three things to remember'" },
  { id: "Y164Versus", name: "Versus ledger", when: "'X vs Y on several things'" },
  { id: "K123Scorecard", name: "Scorecard", when: "'which one should I use'" },
  { id: "X41EndLayout", name: "End-screen layout", when: "the sign-off, end screen" },
];

const BOARD_IDS = new Set(MOTION_BOARDS.map(b => b.id));

export function getMotionBoard(id: string): MotionBoard | null {
  return BOARD_IDS.has(id) ? MOTION_BOARDS.find(b => b.id === id) ?? null : null;
}

export function extractVisibleTexts(html: string, limit = 40): string[] {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of stripped.matchAll(/>([^<>]{2,60})</g)) {
    const text = m[1].replace(/\s+/g, " ").trim();
    if (!text || seen.has(text)) continue;
    if (!/[A-Za-z0-9]/.test(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length >= limit) break;
  }
  return out;
}

export type BoardEdit = { find: string; replace: string };

const BOARD_SPEEDUP = `<style>html,body{overflow:hidden}</style>
<script>(function(){function s(){var a=document.getAnimations?document.getAnimations():[];for(var i=0;i<a.length;i++){try{a[i].playbackRate=3}catch(e){}}}if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",s)}else{s()}})();</script>`;

export function prepareBoardHtml(html: string): string {
  if (!html.includes('class="ebs"') || html.includes("playbackRate")) {
    return html;
  }
  let out = html
    .replace(/<video\b[^>]*\bsrc="assets\/[^"]*"[^>]*>[\s\S]*?<\/video>/gi, "")
    .replace(/<img\b[^>]*\bsrc="assets\/[^"]*"[^>]*\/?>/gi, "")
    .replace(
      /<div class="[^"]*\b(?:camera|film)\b[^"]*"[^>]*>\s*<\/div>/gi,
      "",
    )
    .replace(/<div class="spec"[^>]*>[\s\S]*?<\/div>/gi, "")
    .replace(/<div class="n"[^>]*>example request[\s\S]*?<\/div>/gi, "");
  if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${BOARD_SPEEDUP}</body>`);
  } else {
    out += BOARD_SPEEDUP;
  }
  return out;
}

export async function loadMotionBoardHtml(
  id: string,
  edits?: BoardEdit[],
): Promise<{ name: string; html: string }> {
  const board = getMotionBoard(id);
  if (!board) {
    throw new Error(
      `Unknown board "${id}". Pick an id from the board catalog in your instructions.`,
    );
  }
  const html = prepareBoardHtml(
    await readFile(resolve(BOARD_DIR, `${id}.html`), "utf8"),
  );
  let out = html;
  if (edits && edits.length > 0) {
    for (const edit of edits) {
      if (!out.includes(edit.find)) {
        const texts = extractVisibleTexts(html);
        throw new Error(
          `Edit target not found on board ${id}: "${edit.find.slice(0, 80)}". ` +
            `Visible text on this board: ${JSON.stringify(texts)}. ` +
            `Retry with one of these exact strings as "find".`,
        );
      }
      out = out.split(edit.find).join(edit.replace);
    }
  }
  return { name: board.name, html: out };
}

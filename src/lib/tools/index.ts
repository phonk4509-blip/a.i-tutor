import { tool, type ToolSet } from "ai";
import { z } from "zod";
import { saveAnimation } from "@/lib/animations";
import {
  buildShotSheet,
  validateAnimeFilmHtml,
  wrapAnimeFilmForPlayer,
} from "@/lib/anime-film";
import {
  composeAnimationFromIdea,
  composeAnimationFromCode,
} from "@/lib/animation-ideas";
import { validateAnimationForChat } from "@/lib/animation-html";
import { loadMotionBoardHtml } from "@/lib/motion-boards";
import {
  findDocumentByText,
  listReadyFileNames,
  truncateForTool,
} from "@/lib/files";
import { searchKnowledge } from "@/lib/rag/search";
import { fetchPageText, webSearch } from "@/lib/tools/web";

const SECONDS = z.union([
  z.literal(8),
  z.literal(12),
  z.literal(20),
]);
const COLOR_SCRIPT = z.enum(["indigo", "eclipse", "noon", "festival"]);

export function buildTools(): ToolSet {
  return {
    create_animation: tool({
      description:
        "Create and display a full 60fps interactive educational animation (Canvas/HTML5 with moving elements, data packets, sequential stages, and audio synthesis) to visually demonstrate how a technical concept, system, algorithm, or process works. ALWAYS use this instead of use_motion_board when the user asks for an animation explaining how something works (e.g. 'how internet works', 'how a database works', 'how loops work', 'how arrays work in memory', 'binary search', 'recursion', 'how APIs work'). Pass 'idea' to auto-generate a rich interactive simulator, 'code' for an interactive code execution stepper, or 'html' for custom Canvas/SVG animation.",
      inputSchema: z.object({
        idea: z
          .string()
          .min(1)
          .max(2000)
          .optional()
          .describe(
            "The concept or process to animate (e.g. 'how the internet works', 'how loops work in programming', 'how arrays work in memory', 'how databases work', 'binary search algorithm')",
          ),
        title: z
          .string()
          .max(120)
          .optional()
          .describe("Title for the animation player"),
        code: z
          .string()
          .max(10000)
          .optional()
          .describe("Source code to visualize with an interactive line-by-line stepper"),
        style: z
          .enum(["stepper", "sorting", "binary-search", "pipeline", "tree", "callstack"])
          .optional()
          .describe("Visualization style when providing code"),
        html: z
          .string()
          .max(500_000)
          .optional()
          .describe(
            "Full custom self-contained HTML5 Canvas animation document starting with <!doctype html>",
          ),
      }),
      execute: async ({ idea, title, code, style, html }) => {
        try {
          let composedName = title || "Concept Animation";
          let composedHtml = "";

          if (html) {
            const invalid = validateAnimationForChat(html);
            if (invalid) {
              return { error: invalid, note: "Fix the animation HTML and retry." };
            }
            composedHtml = html;
          } else if (code) {
            const res = composeAnimationFromCode(code, { title, style });
            composedName = res.name;
            composedHtml = res.html;
          } else if (idea) {
            const res = composeAnimationFromIdea(idea);
            if (!res.matched) {
              return {
                error: `No built-in animation engine matches "${idea}".`,
                availableBuiltins: [
                  "train / locomotive on mountain tracks",
                  "cartoon cat chasing red laser",
                  "internet / http / api request-response flow",
                  "database / sql tables / b-tree / join lifecycle",
                  "loop / for loop execution flow",
                  "array / contiguous memory allocation",
                  "recursion / call stack frames",
                  "code execution / binary search / sorting",
                  "fireworks",
                  "matrix rain",
                  "space galaxy",
                  "ocean waves",
                  "campfire",
                  "snow",
                  "rain",
                  "neon sign",
                  "system / architecture concept pipeline",
                ],
                instruction:
                  `Do NOT return a mismatched animation. To animate "${idea}", either: (1) provide the 'html' parameter in create_animation with complete Canvas/SVG drawing code for ${idea}, or (2) call build_shot_sheet -> create_anime_film to draw and animate the scene with SVG cels and GSAP.`,
              };
            }
            composedName = title || res.name;
            composedHtml = res.html;
          } else {
            return { error: "Please provide either an 'idea', 'code', or 'html'." };
          }

          const meta = await saveAnimation(composedName, composedHtml);
          return {
            ...meta,
            url: `/api/animations/${meta.id}`,
            note: "Saved. The interactive animation autoplays in the chat preview.",
          };
        } catch (error) {
          return {
            error: error instanceof Error ? error.message : "Animation creation failed",
          };
        }
      },
    }),

    build_shot_sheet: tool({
      description:
        "FIRST call for any scene, story, cartoon, or cinematic request (not for charts/explainers — those use use_motion_board). Turns a logline into an html-anime shot sheet: runtime, shot list with one sakuga shot, drawing budget, and the closed color script. You draw against this sheet next, then call create_anime_film.",
      inputSchema: z.object({
        logline: z
          .string()
          .min(1)
          .max(400)
          .describe("The scene in one sentence, e.g. 'A lone swordsman under a red moon in the rain'"),
        seconds: SECONDS.describe("Runtime: 8, 12, or 20 seconds"),
        aspect: z
          .enum(["16:9", "9:16"])
          .describe("16:9 for wide cinema (default), 9:16 for vertical"),
        script: COLOR_SCRIPT.describe(
          "Color script: indigo = night moon, eclipse = vermilion dark, noon = paper light, festival = warm night",
        ),
        dialogue: z
          .string()
          .max(180)
          .optional()
          .describe("One line of dialogue for the button shot, or omit for none"),
      }),
      execute: async (input) => buildShotSheet(input),
    }),

    create_anime_film: tool({
      description:
        "Save the complete html-anime film document (SVG cels + paused GSAP timeline) and render an auto-playing preview. Call after build_shot_sheet, following the film rules in your instructions. Validation enforces the sheet contract: #root data-duration matches seconds, only the color script's hexes, clips fit the runtime without same-track overlap, one #dip color-dip cut, paused timeline registered on window.__timelines, no Math.random/clock/async/setTimeout. Fix the reported error and call again.",
      inputSchema: z.object({
        name: z
          .string()
          .min(1)
          .max(80)
          .describe("Short human-readable title, e.g. 'Red moon duel'"),
        seconds: SECONDS.describe("The sheet's runtime (8, 12, or 20)"),
        script: COLOR_SCRIPT.describe("The sheet's color script id"),
        html: z
          .string()
          .min(1)
          .max(500_000)
          .describe("The full self-contained HTML document, starting with <!doctype html>"),
      }),
      execute: async ({ name, seconds, script, html }) => {
        const invalid = validateAnimeFilmHtml(html, { seconds, script });
        if (invalid) {
          return {
            error: invalid,
            note: "NOTHING was saved. Fix the reported problem and call create_anime_film AGAIN in your very next tool call — do not reply to the user, do not explain, do not give up. The film is only done when the output contains a url.",
          };
        }
        try {
          const meta = await saveAnimation(name, wrapAnimeFilmForPlayer(html));
          return {
            ...meta,
            url: `/api/animations/${meta.id}`,
            seconds,
            script,
            note: "Saved. The film autoplays in the preview — do not paste the HTML into your reply.",
          };
        } catch (error) {
          return {
            error: error instanceof Error ? error.message : "Save failed",
          };
        }
      },
    }),
    use_motion_board: tool({
      description:
        "Play one of 74 built-in professional motion-graphics explainer boards (charts, diagrams, comparisons, timelines, KPIs, quotes — polished CSS animation that autoplays in the preview). Use this when the request is an explainer/data-viz board: pick the boardId from the board catalog in your instructions using the 'say it when' cues. Pass optional edits (find→replace of exact visible strings) to put the user's real words and numbers on the board — never invent stats. If an edit misses, the error lists the board's visible texts — retry with exact strings. For custom scenes, characters, games, or anything with no matching board, use create_animation instead.",
      inputSchema: z.object({
        boardId: z
          .string()
          .regex(/^[A-Za-z0-9]{1,20}$/)
          .describe("Board id from the catalog, e.g. 'D43Bars'"),
        edits: z
          .array(
            z.object({
              find: z
                .string()
                .min(1)
                .max(200)
                .describe("Exact visible text on the board to replace"),
              replace: z
                .string()
                .max(300)
                .describe("The user's real text/number to put in its place"),
            }),
          )
          .max(12)
          .optional()
          .describe(
            "Optional text replacements using the user's actual words/numbers",
          ),
      }),
      execute: async ({ boardId, edits }) => {
        try {
          const { name, html } = await loadMotionBoardHtml(boardId, edits);
          const meta = await saveAnimation(name, html);
          return {
            ...meta,
            url: `/api/animations/${meta.id}`,
            boardId,
            note: "Saved. The board autoplays in the preview — do not paste HTML into your reply.",
          };
        } catch (error) {
          return {
            error:
              error instanceof Error ? error.message : "Board load failed",
            note: "Retry use_motion_board with one of the exact 'find' strings listed in the error. Do NOT switch to create_animation or drop the edits.",
          };
        }
      },
    }),
    web_search: tool({
      description:
        "Search the web (DuckDuckGo) and get top results with titles, URLs and snippets. Use for current events, facts you are unsure about, or anything after your training cutoff.",
      inputSchema: z.object({
        query: z.string().min(1).describe("The search query"),
        maxResults: z
          .number()
          .int()
          .min(1)
          .max(8)
          .default(5)
          .describe("Number of results to return"),
      }),
      execute: async ({ query, maxResults }) => {
        try {
          const results = await webSearch(query, maxResults);
          return { query, results };
        } catch (error) {
          return {
            error: error instanceof Error ? error.message : "Search failed",
          };
        }
      },
    }),

    fetch_page: tool({
      description:
        "Fetch a web page by URL and return its main content as readable text. Use after web_search (or when given a URL) to read the full page.",
      inputSchema: z.object({
        url: z.string().url().describe("The full http(s) URL to fetch"),
      }),
      execute: async ({ url }) => {
        try {
          const page = await fetchPageText(url);
          return page;
        } catch (error) {
          return {
            error: error instanceof Error ? error.message : "Fetch failed",
          };
        }
      },
    }),

    read_uploaded_file: tool({
      description:
        "Read the extracted text content of a file the user uploaded in this conversation. Use the exact filename.",
      inputSchema: z.object({
        filename: z
          .string()
          .min(1)
          .describe("The filename as shown in the attachment chip"),
      }),
      execute: async ({ filename }) => {
        const doc = await findDocumentByText(filename);
        if (!doc) {
          const available = await listReadyFileNames();
          return {
            error: `File "${filename}" not found.`,
            availableFiles: available,
          };
        }
        if ((doc.status !== "ready" && doc.status !== "indexed") || !doc.content) {
          return { error: `File "${filename}" could not be processed.` };
        }
        return {
          filename: doc.filename,
          content: truncateForTool(doc.content),
        };
      },
    }),

    search_knowledge: tool({
      description:
        "Semantic search over the user's local knowledge base (all files they have uploaded and indexed). Returns the most relevant excerpts with their source filenames. Prefer this over read_uploaded_file when looking for specific information in uploaded documents.",
      inputSchema: z.object({
        query: z
          .string()
          .min(1)
          .describe("Natural-language search query"),
        maxResults: z
          .number()
          .int()
          .min(1)
          .max(10)
          .default(5)
          .describe("Number of excerpts to return"),
      }),
      execute: async ({ query, maxResults }) => {
        try {
          const results = await searchKnowledge(query, maxResults);
          if (results.length === 0) {
            return {
              results: [],
              note: "Knowledge base is empty — no documents indexed yet.",
            };
          }
          return { results };
        } catch (error) {
          return {
            error:
              error instanceof Error
                ? error.message
                : "Knowledge search failed",
          };
        }
      },
    }),
  };
}

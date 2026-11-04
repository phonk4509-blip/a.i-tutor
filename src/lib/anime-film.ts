import { compileBrief, SCRIPTS } from "../../vendor/html-anime/harness/compile.js";
import { looksLikeHtmlDocument } from "./animation-html";

export type SheetInput = {
  logline: string;
  seconds: 8 | 12 | 20;
  aspect: "16:9" | "9:16";
  script: "indigo" | "eclipse" | "noon" | "festival";
  dialogue?: string;
};

export type SheetResult =
  | {
      sheet: string;
      slug: string;
      seconds: number;
      width: number;
      height: number;
      frames: number;
      script: string;
    }
  | { error: string };

export function buildShotSheet(input: SheetInput): SheetResult {
  const result = compileBrief(input);
  if (!result.ok) return { error: result.error };
  const build = [
    "## Build",
    "Draw the whole film as ONE html document, then call create_anime_film with:",
    `- name: a short human title`,
    `- seconds: ${result.seconds}, script: ${result.script} (the same values as this sheet)`,
    `- html: the complete document — #root is ${result.width}×${result.height}`,
    "Do not write files and do not paste the html into chat. Follow the film rules in your instructions.",
    "",
  ].join("\n");
  const sheet = result.markdown.replace(/## Build[\s\S]*$/, build);
  return {
    sheet,
    slug: result.slug,
    seconds: result.seconds,
    width: result.width,
    height: result.height,
    frames: result.frames,
    script: result.script,
  };
}

function expandHex(hex: string): string {
  const h = hex.slice(1).toLowerCase();
  if (h.length === 3) return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  return `#${h}`;
}

function inlineScripts(html: string): string {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(
      (m) =>
        !/\bsrc\s*=/i.test(m[1] ?? "") &&
        !/id="ua-film-player"/i.test(m[1] ?? ""),
    )
    .map((m) => m[2])
    .join("\n");
}

function attr(tag: string, name: string): string | null {
  return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

export function validateAnimeFilmHtml(
  html: string,
  opts: { seconds: number; script: string },
): string | null {
  const { seconds, script } = opts;
  if (!looksLikeHtmlDocument(html)) {
    return "html must be a full HTML document starting with <!doctype html>.";
  }
  if (!/<svg\b/i.test(html)) {
    return "Draw every shot as inline <svg> — html-anime films are flat SVG cels, not canvas.";
  }

  const rootTag =
    /<div\b[^>]*\bdata-composition-id\b[^>]*>/i.exec(html)?.[0] ??
    /<div\b[^>]*\bid="root"[^>]*>/i.exec(html)?.[0] ??
    "";
  if (!/data-composition-id=/.test(rootTag)) {
    return 'The root element must be <div id="root" data-composition-id="film" data-start="0" data-duration="…" data-width="…" data-height="…">.';
  }
  const dur = parseFloat(attr(rootTag, "data-duration") ?? "");
  if (dur !== seconds) {
    return `#root data-duration="${attr(rootTag, "data-duration")}" but the sheet says ${seconds} seconds — match the sheet exactly.`;
  }
  if (!attr(rootTag, "data-width") || !attr(rootTag, "data-height")) {
    return "#root needs numeric data-width and data-height from the sheet.";
  }

  if (!/gsap\.min\.js|cdn\.jsdelivr\.net\/npm\/gsap/i.test(html)) {
    return "Load GSAP: <script src=\"https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js\"></script> in <head>.";
  }
  if (!/gsap\.timeline\(\s*\{[^}]*paused\s*:\s*true/i.test(html)) {
    return "Build the timeline synchronously as: const tl = gsap.timeline({ paused: true });";
  }
  if (!/__timelines/.test(html)) {
    return 'Register the timeline: window.__timelines = window.__timelines || {}; window.__timelines["<composition-id>"] = tl;';
  }
  if (!/id="dip"/.test(html)) {
    return 'Every cut is a color dip: add <div id="dip" class="clip" data-start="…" data-duration="0.85" data-track-index="…"></div> as the LAST child of #root, filled with accent or ink.';
  }

  const clipTags = [...html.matchAll(/<div\b[^>]*\bdata-start="([^"]+)"[^>]*>/gi)]
    .map((m) => m[0])
    .filter((t) => !/data-composition-id/.test(t));
  if (clipTags.length < 2) {
    return "Each shot is its own clip: <div class=\"clip\" data-start data-duration data-track-index>. The sheet's shots all exist as clips.";
  }
  const clips = clipTags.map((t) => ({
    start: parseFloat(attr(t, "data-start") ?? ""),
    dur: parseFloat(attr(t, "data-duration") ?? ""),
    track: parseInt(attr(t, "data-track-index") ?? "0", 10),
  }));
  for (const [i, c] of clips.entries()) {
    if (Number.isNaN(c.start) || Number.isNaN(c.dur)) {
      return `Clip ${i + 1} needs numeric data-start and data-duration.`;
    }
    if (c.start + c.dur > seconds + 0.01) {
      return `Clip ${i + 1} runs to ${(c.start + c.dur).toFixed(2)}s but the film is ${seconds}s — shot times must fit the runtime.`;
    }
  }
  const byTrack = new Map<number, typeof clips>();
  for (const c of clips) {
    byTrack.set(c.track, [...(byTrack.get(c.track) ?? []), c]);
  }
  for (const [track, list] of byTrack) {
    const sorted = [...list].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].start < sorted[i - 1].start + sorted[i - 1].dur - 0.001) {
        return `Clips overlap on track ${track} at ${sorted[i].start}s — same-track clips must not overlap (data-track-index is not z-order; use CSS z-index and DOM order).`;
      }
    }
  }

  const scripts = inlineScripts(html);
  if (/Math\.random\(/.test(scripts)) {
    return "No Math.random() — write variation out (rain positions, stars) exactly as the cel skill requires. No clock reads either.";
  }
  if (/\bDate\.now\(|\bnew Date\(/.test(scripts)) {
    return "No clock reads (Date.now / new Date) — the timeline is built at fixed times.";
  }
  if (/setTimeout|setInterval/.test(scripts)) {
    return "Build everything synchronously — no setTimeout/setInterval in the film.";
  }
  if (/\basync\b|\bawait\b|\bPromise\b/.test(scripts)) {
    return "Build the timeline synchronously — no async/await/Promise in the film.";
  }

  // Craft gates — a structurally valid film must still animate like the sheet demands.
  const clipOpens = [...html.matchAll(/<div\b[^>]*class="clip"[^>]*>/gi)];
  let sceneClips = 0;
  const thinShots: string[] = [];
  for (const [i, m] of clipOpens.entries()) {
    if (/id="dip"/i.test(m[0])) continue;
    const seg = html.slice(
      (m.index ?? 0) + m[0].length,
      i + 1 < clipOpens.length ? (clipOpens[i + 1].index ?? html.length) : html.length,
    );
    sceneClips++;
    const shapes = (seg.match(/<(path|rect|circle|ellipse|polygon|polyline|line|text|g)\b/gi) ?? []).length;
    if (shapes < 6) thinShots.push(`shot ${sceneClips}: ${shapes}`);
  }
  if (thinShots.length > 0) {
    return `${thinShots.join(", ")} drawn element(s) — every shot needs at least 6 (sky, ground, silhouette, light/moon, rain or blade, type) so each frame is fully composed like the sheet's hero frame. Fix ALL of these shots in one edit.`;
  }
  if (sceneClips < 2) {
    return "Every shot on the sheet is its own clip with an <svg> drawing — found fewer than 2 scene clips.";
  }
  const docShapes = (html.match(/<(path|rect|circle|ellipse|polygon|polyline|line|text|g)\b/gi) ?? []).length;
  if (docShapes < 16) {
    return `Only ${docShapes} drawn elements in the whole film — aim for 16+ (each shot fully inked: cels, rain layer, ground, type).`;
  }

  const tlCalls = (scripts.match(/\btl\.(?:set|to|fromTo|from)\(/g) ?? []).length;
  if (tlCalls < 6) {
    return `Only ${tlCalls} timeline call(s) — a film needs at least 6: the color-dip cut (3), a camera move, a sakuga drawing swap, and the type entrance.`;
  }

  const idSet = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const classSet = new Set(
    [...html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)),
  );
  const dead: string[] = [];
  for (const m of scripts.matchAll(/\btl\.(?:set|to|fromTo|from)\(\s*["']([^"']+)["']/g)) {
    for (const part of m[1].split(",")) {
      const sel = part.trim();
      if (!sel || sel.startsWith("{") || !/^[#.]/.test(sel)) continue;
      const name = sel.slice(1);
      if (sel.startsWith("#") && !idSet.has(name)) {
        dead.push(`${sel} (no id="${name}")`);
      } else if (sel.startsWith(".") && !classSet.has(name)) {
        dead.push(`${sel} (no class="${name}")`);
      }
    }
  }
  if (dead.length > 0) {
    return `The timeline animates missing element(s): ${dead.join(", ")} — every tween must target an element that exists (dead tweens make shots freeze). Fix all of them in one edit.`;
  }

  let swaps = 0;
  for (const m of scripts.matchAll(/\btl\.set\(\s*["']([#.][\w-]+)["']\s*,\s*\{\s*opacity/g)) {
    if (!/dip/i.test(m[1])) swaps++;
  }
  if (swaps < 1) {
    return "No sakuga drawing swaps — the action shot needs stepped cel swaps like tl.set(\"#fig-b\", {opacity: 1}, 1.6) to swap drawings (the dip does not count).";
  }

  const styleText = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((m) => m[1])
    .join("\n");
  const cssRules: { sel: string; decl: string }[] = [];
  for (const m of styleText.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const s of (m[1] ?? "").split(",")) {
      cssRules.push({ sel: s.trim(), decl: m[2] ?? "" });
    }
  }
  function startsHidden(target: string, swapTime: number): string | null {
    const isId = target.startsWith("#");
    const name = target.slice(1);
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const m of scripts.matchAll(
      new RegExp(
        `tl\\.set\\(\\s*["']${escaped}["']\\s*,\\s*\\{[^}]*opacity:\\s*0[^}]*\\}\\s*,\\s*([0-9.]+)`,
        "g",
      ),
    )) {
      if (parseFloat(m[1] ?? "Infinity") < swapTime) return null;
    }
    if (isId) {
      const tag = new RegExp(`<[^>]*\\bid="${name}"[^>]*>`).exec(html)?.[0] ?? "";
      const classes = (attr(tag, "class") ?? "").split(/\s+/).filter(Boolean);
      const hiddenByCss = cssRules.some(
        (r) =>
          /opacity:\s*0/.test(r.decl) &&
          (r.sel === `#${name}` || (r.sel.startsWith(".") && classes.includes(r.sel.slice(1)))),
      );
      return hiddenByCss
        ? null
        : `The swap target ${target} starts visible, so tl.set(..., {opacity: 1}, ${swapTime}) does nothing — give the element class="fig" with .fig{opacity: 0} in CSS (or tl.set it to 0 before ${swapTime}s), then swap.`;
    }
    return cssRules.some((r) => r.sel === target && /opacity:\s*0/.test(r.decl))
      ? null
      : `The swap target ${target} starts visible — add ${target}{opacity: 0} to CSS (or tl.set it to 0 first) so the swap actually changes the frame.`;
  }
  const fakeSwaps: string[] = [];
  for (const m of scripts.matchAll(
    /\btl\.set\(\s*["']([#.][\w-]+)["']\s*,\s*\{\s*opacity:\s*1[^}]*\}\s*,\s*([0-9.]+)/g,
  )) {
    if (/dip/i.test(m[1])) continue;
    const problem = startsHidden(m[1], parseFloat(m[2] ?? "0"));
    if (problem) fakeSwaps.push(problem);
  }
  if (fakeSwaps.length > 0) return fakeSwaps.join(" ");

  const tweenTargets = new Set<string>();
  for (const m of scripts.matchAll(/\btl\.(?:set|to|fromTo|from)\(\s*["']([^"']+)["']/g)) {
    for (const part of m[1].split(",")) {
      const s = part.trim();
      if (/^[#.]/.test(s)) tweenTargets.add(s);
    }
  }
  const orphanHidden: string[] = [];
  for (const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    const tag = m[0];
    if (/id="dip"/.test(tag)) continue;
    const id = attr(tag, "id");
    const classes = (attr(tag, "class") ?? "").split(/\s+/).filter(Boolean);
    const cssHidden = cssRules.some(
      (r) =>
        /opacity:\s*0/.test(r.decl) &&
        ((r.sel.startsWith("#") && id !== null && r.sel === `#${id}`) ||
          (r.sel.startsWith(".") && classes.includes(r.sel.slice(1)))),
    );
    const inlineHidden = /opacity:\s*0/.test(attr(tag, "style") ?? "");
    if (!cssHidden && !inlineHidden) continue;
    const revealable =
      (id !== null && tweenTargets.has(`#${id}`)) ||
      classes.some((c) => tweenTargets.has(`.${c}`));
    if (!revealable) {
      orphanHidden.push(
        `<${m[1]}${id !== null ? ` id="${id}"` : ""}${classes.length ? ` class="${classes.join(" ")}"` : ""}>`,
      );
    }
  }
  if (orphanHidden.length > 0) {
    const shown = orphanHidden.slice(0, 4).join(", ");
    const more = orphanHidden.length > 4 ? ` (+${orphanHidden.length - 4} more)` : "";
    return `Hidden forever (opacity:0 with no tween to reveal them): ${shown}${more} — a hidden figure never appears on screen. Give it an id and tl.set it to opacity 1 in its shot (stepped cel swap), tween its class, or drop the hidden class.`;
  }

  const palette = (
    SCRIPTS as Record<string, { colors?: Record<string, string> }>
  )[script]?.colors;
  if (!palette) {
    return `Unknown color script "${script}" — use one of: indigo, eclipse, noon, festival.`;
  }
  const allowed = new Set(
    Object.values(palette).map((c) => String(c).toLowerCase()),
  );
  const offenders = new Set<string>();
  for (const m of html.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) ?? []) {
    const full = expandHex(m);
    if (!allowed.has(full)) offenders.add(full);
  }
  if (offenders.size > 0) {
    return `Off-sheet hexes: ${[...offenders].join(", ")}. The ${script} script allows only: ${[...allowed].join(", ")}. A hex not on the sheet is not done.`;
  }
  return null;
}

const PLAYER_DRIVER = `<script id="ua-film-player">
(function(){
try{
var root=document.getElementById("root");if(!root)return;
document.body.style.margin="0";document.body.style.overflow="hidden";
var W=parseFloat(root.getAttribute("data-width"))||1920,H=parseFloat(root.getAttribute("data-height"))||1080;
var clips=[],nodes=root.querySelectorAll(".clip[data-start]");
for(var i=0;i<nodes.length;i++){var el=nodes[i];var st=parseFloat(el.getAttribute("data-start"))||0;var du=parseFloat(el.getAttribute("data-duration"))||0;clips.push({el:el,st:st,en:st+du});}
function fit(){var s=Math.min(innerWidth/W,innerHeight/H)||1;root.style.position="absolute";root.style.transformOrigin="0 0";root.style.transform="scale("+s+")";root.style.left=Math.max(0,(innerWidth-W*s)/2)+"px";root.style.top=Math.max(0,(innerHeight-H*s)/2)+"px";}
addEventListener("resize",fit);fit();
function go(){
var id=root.getAttribute("data-composition-id");var tl=(window.__timelines||{})[id];if(!tl)return;
function upd(){var t=tl.time();for(var i=0;i<clips.length;i++){var c=clips[i];c.el.style.visibility=(t>=c.st-1e-6&&t<c.en)?"visible":"hidden";}}
tl.eventCallback("onUpdate",upd);
tl.eventCallback("onComplete",function(){tl.progress(0).play();});
upd();tl.play(0);
}
if(window.gsap){go();}else{var n=0;var h=setInterval(function(){if(window.gsap){clearInterval(h);go();}else if(++n>200){clearInterval(h);}},50);}
}catch(e){}
})();
</script>
`;

export function wrapAnimeFilmForPlayer(html: string): string {
  if (html.includes('id="ua-film-player"')) return html;
  const driver = PLAYER_DRIVER;
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${driver}</body>`);
  }
  if (/<\/html>/i.test(html)) {
    return html.replace(/<\/html>/i, `${driver}</html>`);
  }
  return html + driver;
}

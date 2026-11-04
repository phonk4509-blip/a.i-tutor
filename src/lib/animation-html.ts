import vm from "node:vm";

export function looksLikeHtmlDocument(html: string): boolean {
  const head = html.trimStart().slice(0, 200).toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html");
}

const REQUIRED_PATTERNS: { re: RegExp; msg: string }[] = [
  {
    re: /<canvas\b|<svg\b/i,
    msg: "Draw graphics with a <canvas> or <svg> element.",
  },
  {
    re: /AudioContext/i,
    msg: "Synthesize sound with the Web Audio API (create an AudioContext).",
  },
  {
    re: /requestAnimationFrame/i,
    msg: "Animate with requestAnimationFrame (one loop, started from the overlay click).",
  },
  {
    re: /click to start/i,
    msg: "Include a visible centered overlay with the text 'Click to start' that starts the animation and audio on click.",
  },
  {
    re: /<\/html>/i,
    msg: "End the document with </html>.",
  },
  {
    re: /getContext/,
    msg: "Get the canvas drawing context (canvas.getContext('2d')) and draw inside the animation loop — a <canvas> that is never drawn to renders nothing.",
  },
  {
    re: /fillRect|clearRect|\.fill\(|\.stroke\(|arc\(|quadraticCurveTo|drawImage/,
    msg: "Actually draw in the loop (fillRect/fill/stroke/arc…) — the animation must paint shapes every frame.",
  },
  {
    re: /(?:Date|performance)\.now\s*\(|\bt\+\+|\bframe\+\+|\btick\+\+|elapsed|deltaTime|\bprogress\b/i,
    msg: "Advance the animation over time: track elapsed time (performance.now()) or a frame counter (t++) in the requestAnimationFrame loop and move/ease elements from it. Redrawing an identical static scene every frame is rejected.",
  },
  {
    re: /shadowBlur|create(?:Linear|Radial)Gradient|Math\.(?:sin|cos|pow|random)|globalAlpha|setLineDash|quadraticCurveTo/,
    msg: "Add visual richness — include at least one polished layer: glow (ctx.shadowBlur), gradient background (createLinearGradient), sine/cosine motion, particle field (Math.random), or alpha fades (globalAlpha). A flat solid background with plain rectangles is rejected.",
  },
];

export function validateAnimationHtml(html: string): string | null {
  if (!looksLikeHtmlDocument(html)) {
    return "html must be a full HTML document starting with <!doctype html> or <html>.";
  }
  const openDiv = (html.match(/<div\b/g) ?? []).length;
  const closeDiv = (html.match(/<\/div>/g) ?? []).length;
  if (openDiv !== closeDiv) {
    return `Unbalanced <div> tags: ${openDiv} opening vs ${closeDiv} closing. Close every <div> with </div> (a common bug is writing </canvas> where </div> belongs). Fix the markup and call the tool again.`;
  }
  const openBody = (html.match(/<body\b/gi) ?? []).length;
  const closeBody = (html.match(/<\/body>/gi) ?? []).length;
  if (openBody !== closeBody) {
    return `Unbalanced <body> tags: ${openBody} opening vs ${closeBody} closing. Fix the markup and call the tool again.`;
  }
  for (const { re, msg } of REQUIRED_PATTERNS) {
    if (!re.test(html)) return msg;
  }
  return null;
}

const DRAW_CALL_RE =
  /fillRect|clearRect|strokeRect|\.fill\(|\.stroke\(|arc\(|fillText|strokeText|lineTo|quadraticCurveTo|bezierCurveTo|drawImage|ellipse|\.rect\(|clip\(/g;
const MIN_DRAW_CALLS = 10;
const SMOKE_FRAMES = 900;
const CHECKPOINT_FRAMES = new Set([0, 5, 450, SMOKE_FRAMES - 1]);

function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    const rec = e as Record<string, unknown>;
    const name = typeof rec.name === "string" && rec.name ? rec.name : "Error";
    return `${name}: ${String(rec.message)}`;
  }
  return String(e);
}

const DRIVER_SOURCE = `
__state.failedPhase = "start";
for (let i = 0; i < __clicks.length; i++) {
  __clicks[i]({ type: "click", preventDefault: function () {}, stopPropagation: function () {}, clientX: 640, clientY: 360 });
}
__state.failedPhase = "frame";
for (let frame = 0; frame < __state.frames; frame++) {
  __state.frame = frame;
  __state.now += 1000 / 60;
  for (let i = 0; i < __timeouts.length; i++) {
    const t = __timeouts[i];
    if (!t.done && __state.now >= t.at) {
      t.done = true;
      if (++__execs > 4000) break;
      t.fn();
    }
  }
  for (let i = 0; i < __intervals.length; i++) {
    const it = __intervals[i];
    if (__state.now >= it.at && it.count < 400) {
      it.count++;
      it.at += it.every;
      if (++__execs > 4000) break;
      it.fn();
    }
  }
  const q = __rafQueue.splice(0, __rafQueue.length);
  for (let i = 0; i < q.length; i++) q[i](__state.now);
}
__state.done = true;
`;

export type SmokeResult =
  | { ok: true; drawFrames: number }
  | { ok: false; error: string };

export function runAnimationSmokeTest(html: string): SmokeResult {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((m) => {
      const attrs = m[1] ?? "";
      if (/\bsrc\s*=/i.test(attrs)) return false;
      const type = /type\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      if (!type) return true;
      return /javascript|module/i.test(type);
    })
    .map((m) => m[2])
    .join("\n;\n");
  if (!scripts.trim()) {
    return { ok: false, error: "No inline <script> code found." };
  }

  const DRAW_PRIMS = new Set([
    "fillRect",
    "clearRect",
    "strokeRect",
    "fill",
    "stroke",
    "arc",
    "fillText",
    "strokeText",
    "lineTo",
    "moveTo",
    "quadraticCurveTo",
    "bezierCurveTo",
    "drawImage",
    "ellipse",
    "rect",
    "clip",
    "roundRect",
  ]);

  let lastFrame = -1;
  let hadDraw = false;
  let drawFrames = 0;
  let curSig = "";
  const sigs = new Map<number, string>();

  const state = { frame: -1, now: 1000, frames: SMOKE_FRAMES, failedPhase: "load", done: false };
  const rafQueue: ((t: number) => void)[] = [];
  const timeouts: { fn: () => void; at: number; done: boolean }[] = [];
  const intervals: { fn: () => void; at: number; every: number; count: number }[] = [];
  const clicks: ((ev: unknown) => void)[] = [];
  const byId = new Map<string, unknown>();
  const elements: {
    handlers: Record<string, ((ev: unknown) => void)[]>;
  }[] = [];

  const noteFrame = () => {
    const f = state.frame;
    if (f !== lastFrame) {
      if (hadDraw) drawFrames++;
      if (CHECKPOINT_FRAMES.has(lastFrame)) sigs.set(lastFrame, curSig);
      hadDraw = false;
      lastFrame = f;
      curSig = "";
    }
  };
  const record = (text: string) => {
    noteFrame();
    hadDraw = true;
    if (CHECKPOINT_FRAMES.has(state.frame) && curSig.length < 20000) {
      curSig += text;
    }
  };

  const ctxStore: Record<string, unknown> = {};
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(_t, p) {
      if (typeof p === "symbol") return undefined;
      if (p === "measureText") return () => ({ width: 10 });
      if (
        p === "createLinearGradient" ||
        p === "createRadialGradient" ||
        p === "createConicGradient"
      )
        return () => ({ addColorStop() {} });
      if (p === "createPattern") return () => ({});
      if (p === "createImageData")
        return (w = 1, h = 1) => ({
          data: new Uint8ClampedArray(4 * Math.max(1, w * h)),
          width: w,
          height: h,
        });
      if (p === "getImageData")
        return (_x: number, _y: number, w = 1, h = 1) => ({
          data: new Uint8ClampedArray(4 * Math.max(1, w * h)),
          width: w,
          height: h,
        });
      if (p === "isPointInPath" || p === "isPointInStroke") return () => false;
      if (p === "putImageData") return () => undefined;
      if (Object.prototype.hasOwnProperty.call(ctxStore, p)) return ctxStore[p];
      return (...args: unknown[]) => {
        if (typeof p === "string" && DRAW_PRIMS.has(p)) {
          record(
            p +
              "|" +
              args
                .slice(0, 6)
                .map((a) =>
                  typeof a === "number"
                    ? a.toFixed(1)
                    : typeof a === "string"
                      ? a.slice(0, 20)
                      : typeof a,
                )
                .join(",") +
              ";",
          );
        }
        return undefined;
      };
    },
    set(_t, p, v) {
      ctxStore[p as string] = v;
      if (
        typeof p === "string" &&
        ["fillStyle", "strokeStyle", "globalAlpha", "lineWidth", "font", "textAlign"].includes(p)
      ) {
        record(p + "=" + String(v).slice(0, 32) + ";");
      }
      return true;
    },
  });

  const CLICK_EVENTS = ["click", "pointerdown", "mousedown", "touchstart"];
  const START_EVENTS = [...CLICK_EVENTS, "load", "DOMContentLoaded"];

  const makeEl = (tag: string, id?: string) => {
    const store: Record<string, unknown> = {};
    const handlers: Record<string, ((ev: unknown) => void)[]> = {};
    const styleStore: Record<string, unknown> = {};
    const el = new Proxy(function () {}, {
      get(_t, p) {
        if (typeof p === "symbol") return undefined;
        if (p === "addEventListener" || p === "removeEventListener")
          return (ev: string, fn: (ev: unknown) => void) => {
            if (p === "addEventListener") {
              (handlers[ev] ??= []).push(fn);
              if (START_EVENTS.includes(ev)) clicks.push(fn);
            }
          };
        if (p === "getContext") return () => ctx;
        if (p === "style")
          return new Proxy(styleStore, {
            get: (o, k) =>
              typeof k === "symbol" ? undefined : ((o[k as string] as string) ?? ""),
            set: (o, k, v) => {
              o[k as string] = v;
              return true;
            },
          });
        if (p === "dataset" || p === "classList")
          return (store[p] ??=
            p === "dataset"
              ? {}
              : { add() {}, remove() {}, toggle() {}, contains: () => false });
        if (p === "getBoundingClientRect")
          return () => ({
            left: 0,
            top: 0,
            width: 1280,
            height: 720,
            right: 1280,
            bottom: 720,
            x: 0,
            y: 0,
          });
        if (p === "querySelector") return () => makeEl("div");
        if (p === "querySelectorAll") return () => [];
        if (p === "getAttribute") return () => null;
        if (
          p === "appendChild" ||
          p === "append" ||
          p === "remove" ||
          p === "removeChild" ||
          p === "focus" ||
          p === "blur" ||
          p === "click" ||
          p === "setAttribute" ||
          p === "setPointerCapture" ||
          p === "releasePointerCapture"
        )
          return () => undefined;
        if (p in store) return store[p];
        return undefined;
      },
      set(_t, p, v) {
        store[p as string] = v;
        return true;
      },
      apply() {
        return undefined;
      },
    });
    elements.push({ handlers });
    if (id) byId.set(id, el);
    return el;
  };

  const documentMock = {
    getElementById: (id: string) => byId.get(id) ?? makeEl("div", id),
    createElement: (tag: string) => makeEl(tag),
    querySelector: () => makeEl("div"),
    querySelectorAll: () => [],
    addEventListener: (ev: string, fn: (ev: unknown) => void) => {
      if (START_EVENTS.includes(ev)) clicks.push(fn);
    },
    removeEventListener: () => {},
    fonts: { ready: Promise.resolve(), load: async () => [] },
    hidden: false,
    visibilityState: "visible",
    title: "animation",
    body: makeEl("body"),
    documentElement: makeEl("html"),
  };

  const makeAuto = (): unknown => {
    const s: Record<string, unknown> = {};
    return new Proxy(function () {}, {
      get(_t, p) {
        if (typeof p === "symbol") return undefined;
        if (p in s) return s[p];
        s[p] = makeAuto();
        return s[p];
      },
      set(_t, p, v) {
        if (typeof p === "symbol") return true;
        s[p] = v;
        return true;
      },
      apply() {
        return makeAuto();
      },
    });
  };

  class AudioContextMock {
    currentTime = 0;
    sampleRate = 44100;
    state = "running";
    baseLatency = 0;
    destination = makeAuto();
    listener = makeAuto();
    createOscillator = () => makeAuto();
    createGain = () => makeAuto();
    createBuffer = () => makeAuto();
    createBufferSource = () => makeAuto();
    createBiquadFilter = () => makeAuto();
    createDynamicsCompressor = () => makeAuto();
    createDelay = () => makeAuto();
    createWaveShaper = () => makeAuto();
    createAnalyser = () => makeAuto();
    createStereoPanner = () => makeAuto();
    createConvolver = () => makeAuto();
    createPeriodicWave = () => makeAuto();
    createIIRFilter = () => makeAuto();
    decodeAudioData = async () => makeAuto();
    resume = async () => {};
    suspend = async () => {};
    close = async () => {};
  }

  const RealDate = Date;
  const VDate: unknown = function (...args: unknown[]) {
    return args.length > 0
      ? new (RealDate as unknown as new (...a: unknown[]) => Date)(...args)
      : new RealDate(state.now);
  };
  (VDate as Record<string, unknown>).now = () => state.now;
  (VDate as Record<string, unknown>).parse = RealDate.parse;
  (VDate as Record<string, unknown>).UTC = RealDate.UTC;
  (VDate as Record<string, unknown>).prototype = RealDate.prototype;

  const sandbox: Record<string, unknown> = {
    document: documentMock,
    navigator: {
      userAgent: "Mozilla/5.0 (animation-smoke-test)",
      hardwareConcurrency: 4,
      platform: "Win32",
      maxTouchPoints: 0,
    },
    location: { href: "http://localhost/", protocol: "http:", search: "" },
    localStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
      clear() {},
    },
    sessionStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
      clear() {},
    },
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {} },
    performance: { now: () => state.now, timeOrigin: 0 },
    Date: VDate,
    requestAnimationFrame: (cb: (t: number) => void) => {
      rafQueue.push(cb);
      return rafQueue.length;
    },
    cancelAnimationFrame: () => {},
    setTimeout: (fn: () => void, ms = 0) => {
      timeouts.push({
        fn,
        at: state.now + Math.max(0, Number(ms) || 0),
        done: false,
      });
      return timeouts.length;
    },
    clearTimeout: () => {},
    setInterval: (fn: () => void, ms = 16) => {
      const every = Math.max(1, Number(ms) || 16);
      intervals.push({ fn, at: state.now + every, every, count: 0 });
      return intervals.length;
    },
    clearInterval: () => {},
    innerWidth: 1280,
    innerHeight: 720,
    outerWidth: 1280,
    outerHeight: 720,
    devicePixelRatio: 1,
    addEventListener: (ev: string, fn: (ev: unknown) => void) => {
      if (START_EVENTS.includes(ev)) clicks.push(fn);
    },
    removeEventListener: () => {},
    dispatchEvent: () => true,
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }),
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    requestIdleCallback: () => 1,
    cancelIdleCallback: () => {},
    fetch: async () => ({
      ok: false,
      status: 404,
      json: async () => ({}),
      text: async () => "",
    }),
    alert() {},
    confirm: () => false,
    prompt: () => "",
    Image: class {
      onload: unknown;
      onerror: unknown;
      width = 0;
      height = 0;
      set src(_v: string) {}
    },
    Path2D: class {
      moveTo() {}
      lineTo() {}
      rect() {}
      closePath() {}
      arc() {}
    },
    AudioContext: AudioContextMock,
    webkitAudioContext: AudioContextMock,
    HTMLElement: class {},
    HTMLCanvasElement: class {},
    HTMLInputElement: class {},
    HTMLImageElement: class {},
    SVGElement: class {},
    Event: class {},
    CustomEvent: class {},
    IntersectionObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
    atob: (s: string) => Buffer.from(s, "base64").toString("binary"),
    btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    queueMicrotask: (fn: () => void) => {
      timeouts.push({ fn, at: state.now, done: false });
    },
    crypto: { getRandomValues: (a: unknown) => a },
    __state: state,
    __rafQueue: rafQueue,
    __timeouts: timeouts,
    __intervals: intervals,
    __clicks: clicks,
    __execs: 0,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  try {
    new vm.Script(scripts, { filename: "animation.js" }).runInContext(context, {
      timeout: 3000,
    });
  } catch (e) {
    state.failedPhase = "load";
    return { ok: false, error: `JavaScript error on load: ${errorMessage(e)}` };
  }
  try {
    new vm.Script(DRIVER_SOURCE, { filename: "driver.js" }).runInContext(context, {
      timeout: 8000,
    });
  } catch (e) {
    const where =
      state.failedPhase === "start"
        ? "JavaScript error in the start/click handler"
        : `JavaScript error at frame ${state.frame}`;
    return { ok: false, error: `${where}: ${errorMessage(e)}` };
  }
  if (hadDraw) {
    if (CHECKPOINT_FRAMES.has(lastFrame)) sigs.set(lastFrame, curSig);
    drawFrames++;
    hadDraw = false;
  }

  if (drawFrames === 0) {
    if (/<svg\b/i.test(html)) return { ok: true, drawFrames };
    return {
      ok: false,
      error:
        "The canvas never drew anything during the 900-frame run — nothing appeared on screen.",
    };
  }
  const endSig = sigs.get(SMOKE_FRAMES - 1);
  if (!endSig) {
    if (/<svg\b/i.test(html)) return { ok: true, drawFrames };
    return {
      ok: false,
      error:
        "The animation stopped drawing before the end of the run — keep painting (or redraw the final scene) in every frame of the loop.",
    };
  }
  const sigList = [0, 5, 450, SMOKE_FRAMES - 1]
    .map((f) => sigs.get(f) ?? "")
    .filter((s) => s.length > 0);
  const moved = sigList.some((s) => s !== sigList[0]);
  if (!moved) {
    return {
      ok: false,
      error:
        "The animation is static: every frame painted an identical scene. Move elements and change colors from time (frame counter t or performance.now) so the picture visibly changes every frame.",
    };
  }
  return { ok: true, drawFrames };
}

export function validateAnimationForChat(html: string): string | null {
  const base = validateAnimationHtml(html);
  if (base) return base;
  const drawCalls = (html.match(DRAW_CALL_RE) ?? []).length;
  if (drawCalls < MIN_DRAW_CALLS) {
    return `Too simple: only ${drawCalls} drawing statements found (need ${MIN_DRAW_CALLS}+). Give the frame real content — labeled boxes (ctx.fillText), arrows (moveTo/lineTo), icons (arc), multiple colors — instead of a background and one shape. Add more drawing code and call create_animation again.`;
  }
  const smoke = runAnimationSmokeTest(html);
  if (!smoke.ok) {
    return `${smoke.error} The animation was executed in a sandbox for 900 frames — it must start, animate, and run without errors. Fix the code and call create_animation again.`;
  }
  return null;
}

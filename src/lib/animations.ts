import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { looksLikeHtmlDocument } from "@/lib/animation-html";
import { DATA_DIR } from "@/lib/db";

export {
  looksLikeHtmlDocument,
  runAnimationSmokeTest,
  validateAnimationForChat,
  validateAnimationHtml,
} from "@/lib/animation-html";

export const ANIMATIONS_DIR = resolve(DATA_DIR, "animations");

const MAX_HTML_BYTES = 500_000;

export type AnimationMeta = {
  id: string;
  name: string;
  createdAt: string;
  size: number;
};

type StoredAnimation = AnimationMeta & { html: string };

function isSafeId(id: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);
}

function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "animation";
}

export async function saveAnimation(
  name: string,
  html: string,
): Promise<AnimationMeta> {
  if (!looksLikeHtmlDocument(html)) {
    throw new Error(
      "html must be a full HTML document starting with <!doctype html> or <html>",
    );
  }
  const bytes = Buffer.byteLength(html, "utf8");
  if (bytes > MAX_HTML_BYTES) {
    throw new Error(
      `Animation too large (${bytes} bytes, max ${MAX_HTML_BYTES})`,
    );
  }
  await mkdir(ANIMATIONS_DIR, { recursive: true });
  const cleanName = name.trim().slice(0, 80) || slugify(name);
  const id = `${slugify(name)}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const record: StoredAnimation = {
    id,
    name: cleanName,
    createdAt: new Date().toISOString(),
    size: bytes,
    html,
  };
  await writeFile(join(ANIMATIONS_DIR, `${id}.json`), JSON.stringify(record), "utf8");
  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt,
    size: record.size,
  };
}

export async function listAnimations(): Promise<AnimationMeta[]> {
  let entries: string[];
  try {
    entries = await readdir(ANIMATIONS_DIR);
  } catch {
    return [];
  }
  const metas: AnimationMeta[] = [];
  for (const entry of entries) {
    if (!entry.endsWith(".json")) continue;
    try {
      const raw = await readFile(join(ANIMATIONS_DIR, entry), "utf8");
      const parsed = JSON.parse(raw) as StoredAnimation;
      if (typeof parsed.id === "string" && isSafeId(parsed.id)) {
        metas.push({
          id: parsed.id,
          name: parsed.name,
          createdAt: parsed.createdAt,
          size: parsed.size,
        });
      }
    } catch {
      // skip corrupt entries
    }
  }
  return metas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAnimationHtml(id: string): Promise<string | null> {
  if (!isSafeId(id)) return null;
  try {
    const raw = await readFile(join(ANIMATIONS_DIR, `${id}.json`), "utf8");
    const parsed = JSON.parse(raw) as StoredAnimation;
    if (typeof parsed.html !== "string") return null;
    return parsed.html;
  } catch {
    return null;
  }
}

export async function getAnimationMeta(
  id: string,
): Promise<AnimationMeta | null> {
  if (!isSafeId(id)) return null;
  try {
    const raw = await readFile(join(ANIMATIONS_DIR, `${id}.json`), "utf8");
    const parsed = JSON.parse(raw) as StoredAnimation;
    if (typeof parsed.id !== "string") return null;
    return {
      id: parsed.id,
      name: parsed.name,
      createdAt: parsed.createdAt,
      size: parsed.size,
    };
  } catch {
    return null;
  }
}

export async function deleteAnimation(id: string): Promise<boolean> {
  if (!isSafeId(id)) return false;
  try {
    await unlink(join(ANIMATIONS_DIR, `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

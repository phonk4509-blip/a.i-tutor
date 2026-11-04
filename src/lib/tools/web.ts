import * as cheerio from "cheerio";
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_PAGE_BYTES = 2_000_000;
const MAX_PAGE_CHARS = 60_000;
const MAX_SEARCH_RESULTS = 8;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) {
    return true;
  }
  if (h === "0.0.0.0" || h === "::1" || h === "0:0:0:0:0:0:0:1") return true;
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4) {
    const [a, b] = [
      Number(ipv4[1]),
      Number(ipv4[2]),
    ];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

function decodeDdgRedirect(href: string): string {
  try {
    const url = new URL(href, "https://duckduckgo.com");
    if (url.hostname.endsWith("duckduckgo.com") && url.pathname === "/l/") {
      const target = url.searchParams.get("uddg");
      if (target) return decodeURIComponent(target);
    }
    return url.toString();
  } catch {
    return href;
  }
}

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
};

export async function webSearch(
  query: string,
  maxResults = 5,
): Promise<SearchResult[]> {
  const limit = Math.min(Math.max(maxResults, 1), MAX_SEARCH_RESULTS);
  const res = await fetchWithTimeout(
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
    { headers: { "User-Agent": USER_AGENT } },
  );
  if (!res.ok) {
    throw new Error(`Search failed: HTTP ${res.status}`);
  }
  const html = await res.text();
  const $ = cheerio.load(html);

  const results: SearchResult[] = [];
  $("a.result__a").each((_i, el) => {
    if (results.length >= limit) return;
    const title = $(el).text().trim();
    const href = $(el).attr("href") ?? "";
    const snippet =
      $(el)
        .closest(".result")
        .find(".result__snippet")
        .text()
        .trim() ||
      $(el).closest(".web-result").find(".result__snippet").text().trim();
    if (!title || !href) return;
    results.push({ title, url: decodeDdgRedirect(href), snippet });
  });

  if (results.length === 0) {
    return [
      {
        title: "No results",
        url: "",
        snippet: `No results found for "${query}". Try different keywords.`,
      },
    ];
  }
  return results;
}

export async function fetchPageText(
  url: string,
): Promise<{ url: string; title: string; text: string }> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http(s) URLs are allowed.");
  }

  const { lookup } = await import("node:dns/promises");
  try {
    const addresses = await lookup(parsed.hostname, { all: true });
    if (addresses.some(a => isPrivateHostname(a.address))) {
      throw new Error("Requests to private network addresses are blocked.");
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("blocked")) {
      throw error;
    }
    // DNS failure surfaces as a fetch error below.
  }
  if (isPrivateHostname(parsed.hostname)) {
    throw new Error("Requests to private network addresses are blocked.");
  }

  const res = await fetchWithTimeout(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain,*/*" },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`Fetch failed: HTTP ${res.status} ${res.statusText}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength > MAX_PAGE_BYTES) {
    throw new Error("Page too large to fetch.");
  }
  const body = new TextDecoder("utf-8", { fatal: false }).decode(buffer);

  if (!contentType.includes("text/html")) {
    return {
      url: res.url || url,
      title: parsed.hostname,
      text: body.slice(0, MAX_PAGE_CHARS),
    };
  }

  const { document } = parseHTML(body);
  let title = parsed.hostname;
  let text = "";

  try {
    const reader = new Readability(document as unknown as Document);
    const article = reader.parse();
    if (article?.textContent) {
      title = article.title || title;
      text = article.textContent.replace(/\n{3,}/g, "\n\n").trim();
    }
  } catch {
    // fall through to full-text extraction
  }

  if (!text) {
    const doc = document as unknown as {
      body?: { textContent?: string | null };
      querySelector?: (s: string) => { textContent?: string | null } | null;
    };
    const heading = doc.querySelector?.("title")?.textContent;
    if (heading) title = heading.trim();
    text = (doc.body?.textContent ?? "").replace(/\s{3,}/g, "\n\n").trim();
  }

  if (!text) {
    throw new Error("Could not extract readable text from the page.");
  }

  return {
    url: res.url || url,
    title,
    text: text.slice(0, MAX_PAGE_CHARS),
  };
}

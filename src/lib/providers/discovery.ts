import {
  NIM_BASE_URL,
  OPENROUTER_BASE_URL,
  type ProviderId,
} from "@/lib/providers/registry";
import {
  getAppSettings,
  resolveProviderApiKey,
} from "@/lib/settings";

export type DiscoveredModels = {
  provider: ProviderId;
  models: string[];
  source: "live" | "fallback";
  error?: string;
};

const FALLBACK_MODELS: Record<ProviderId, string[]> = {
  openai: ["gpt-5.2", "gpt-5.2-mini", "gpt-4.1"],
  anthropic: ["claude-sonnet-4-5", "claude-opus-4-1", "claude-haiku-4-5"],
  google: ["gemini-2.5-pro", "gemini-2.5-flash"],
  nim: [
    "meta/llama-3.3-70b-instruct",
    "meta/llama-3.1-8b-instruct",
    "mistralai/mistral-large-2-instruct",
    "qwen/qwen2.5-coder-32b-instruct",
    "deepseek-ai/deepseek-r1",
  ],
  openrouter: [
    "openai/gpt-4o-mini",
    "anthropic/claude-3.5-sonnet",
    "google/gemini-2.0-flash-001",
    "meta-llama/llama-3.3-70b-instruct",
    "deepseek/deepseek-chat-v3",
  ],
  custom: [],
};
async function fetchJson(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function listOpenAI(apiKey: string): Promise<string[]> {
  const data = (await fetchJson("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
  })) as { data?: { id: string }[] };
  const ids = (data.data ?? []).map(m => m.id);
  return ids
    .filter(id =>
      /(gpt|chat|o[0-9]|codex|mini|micro|kimi|deepseek)/i.test(id) &&
      !/(embedding|whisper|tts|dall-e|dalle|search|audio|moderation|realtime|transcribe|image)/i.test(
        id,
      ),
    )
    .sort();
}

async function listAnthropic(apiKey: string): Promise<string[]> {
  const data = (await fetchJson("https://api.anthropic.com/v1/models?limit=100", {
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
  })) as { data?: { id: string; model?: string }[] };
  return (data.data ?? [])
    .map(m => m.id ?? m.model ?? "")
    .filter(Boolean)
    .filter(id => !id.endsWith("-latest"))
    .sort();
}

async function listGoogle(apiKey: string): Promise<string[]> {
  const data = (await fetchJson(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=200`,
  )) as {
    models?: {
      name?: string;
      supportedGenerationMethods?: string[];
    }[];
  };
  return (data.models ?? [])
    .filter(m => (m.supportedGenerationMethods ?? []).includes("generateContent"))
    .map(m => (m.name ?? "").replace(/^models\//, ""))
    .filter(Boolean)
    .filter(name => name !== "aqa")
    .sort();
}

async function listOpenAICompatible(
  baseURL: string,
  apiKey?: string,
): Promise<string[]> {
  const url = `${baseURL.replace(/\/$/, "")}/models`;
  const data = (await fetchJson(url, {
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
  })) as { data?: { id?: string }[] };
  return (data.data ?? []).map(m => m.id ?? "").filter(Boolean);
}

export async function discoverModels(
  provider: ProviderId,
): Promise<DiscoveredModels> {
  const settings = await getAppSettings();
  try {
    switch (provider) {
      case "openai": {
        const key = resolveProviderApiKey("openai", settings);
        if (!key) throw new Error("No API key configured");
        return { provider, models: await listOpenAI(key), source: "live" };
      }
      case "anthropic": {
        const key = resolveProviderApiKey("anthropic", settings);
        if (!key) throw new Error("No API key configured");
        return { provider, models: await listAnthropic(key), source: "live" };
      }
      case "google": {
        const key = resolveProviderApiKey("google", settings);
        if (!key) throw new Error("No API key configured");
        return { provider, models: await listGoogle(key), source: "live" };
      }
      case "nim": {
        const key = resolveProviderApiKey("nim", settings);
        if (!key) throw new Error("No API key configured");
        const models = await listOpenAICompatible(NIM_BASE_URL, key);
        return {
          provider,
          models: models
            .filter(id => !/(embed|rerank|reward|moderation)/i.test(id))
            .sort(),
          source: "live",
        };
      }
      case "openrouter": {
        const key = resolveProviderApiKey("openrouter", settings);
        if (!key) throw new Error("No API key configured");
        const models = await listOpenAICompatible(OPENROUTER_BASE_URL, key);
        return {
          provider,
          models: models.filter(id => !/(embedding|whisper|tts)/i.test(id)),
          source: "live",
        };
      }
      case "custom": {
        const config = settings.providers.custom;
        if (!config?.baseURL) throw new Error("No base URL configured");
        return {
          provider,
          models: await listOpenAICompatible(config.baseURL, config.apiKey),
          source: "live",
        };
      }
    }
  } catch (error) {
    return {
      provider,
      models: FALLBACK_MODELS[provider],
      source: "fallback",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

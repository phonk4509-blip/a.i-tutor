import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { settings as settingsTable } from "@/lib/db/schema";
import { PROVIDERS } from "@/lib/providers/registry-meta";

export type ProviderConfig = {
  apiKey?: string;
  baseURL?: string;
  name?: string;
};

export type AppSettings = {
  providers: {
    openai?: ProviderConfig;
    anthropic?: ProviderConfig;
    google?: ProviderConfig;
    nim?: ProviderConfig;
    openrouter?: ProviderConfig;
    custom?: ProviderConfig;
  };
  defaultModel?: string;
};

export type MaskedProvider = {
  apiKeySet: boolean;
  baseURL?: string;
  name?: string;
};

export type MaskedSettings = {
  providers: Record<string, MaskedProvider>;
  defaultModel?: string;
};

const SETTINGS_KEY = "app";

const ENV_API_KEYS: Record<string, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GEMINI_API_KEY",
  nim: "NVIDIA_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

export async function getAppSettings(): Promise<AppSettings> {
  const rows = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, SETTINGS_KEY));
  if (rows.length === 0) return { providers: {} };
  try {
    const parsed = JSON.parse(rows[0].value) as AppSettings;
    const known = new Set<string>(PROVIDERS.map(p => p.id));
    const providers: AppSettings["providers"] = {};
    for (const [id, config] of Object.entries(parsed.providers ?? {})) {
      if (known.has(id)) {
        providers[id as keyof AppSettings["providers"]] = config;
      }
    }
    return { ...parsed, providers };
  } catch {
    return { providers: {} };
  }
}

type ProviderPatch = {
  apiKey?: string | null;
  baseURL?: string | null;
  name?: string | null;
};

type SettingsPatch = {
  providers?: Record<string, ProviderPatch | null | undefined>;
  defaultModel?: string | null;
};

export async function updateAppSettings(
  patch: SettingsPatch,
): Promise<AppSettings> {
  const current = await getAppSettings();
  const next: AppSettings = { providers: { ...current.providers } };

  if (patch.providers) {
    for (const [id, config] of Object.entries(patch.providers)) {
      if (config === null || config === undefined) {
        delete next.providers[id as keyof AppSettings["providers"]];
        continue;
      }
      const existing = next.providers[id as keyof AppSettings["providers"]] ?? {};
      const merged: ProviderConfig = { ...existing };
      if (typeof config.apiKey === "string") {
        if (config.apiKey.trim() === "") delete merged.apiKey;
        else merged.apiKey = config.apiKey.trim();
      }
      if (typeof config.baseURL === "string") {
        if (config.baseURL.trim() === "") delete merged.baseURL;
        else merged.baseURL = config.baseURL.trim();
      }
      if (typeof config.name === "string") {
        if (config.name.trim() === "") delete merged.name;
        else merged.name = config.name.trim();
      }
      next.providers[id as keyof AppSettings["providers"]] = merged;
    }
  }

  if (patch.defaultModel !== undefined) {
    if (patch.defaultModel === null || patch.defaultModel === "") {
      delete next.defaultModel;
    } else {
      next.defaultModel = patch.defaultModel;
    }
  }

  await db
    .insert(settingsTable)
    .values({ key: SETTINGS_KEY, value: JSON.stringify(next) })
    .onConflictDoUpdate({
      target: settingsTable.key,
      set: { value: JSON.stringify(next) },
    });

  return next;
}

export function maskSettings(s: AppSettings): MaskedSettings {
  const providers: Record<string, MaskedProvider> = {};
  for (const [id, config] of Object.entries(s.providers)) {
    if (!config) continue;
    providers[id] = {
      apiKeySet:
        Boolean(config.apiKey) ||
        Boolean(
          ENV_API_KEYS[id] &&
            process.env[ENV_API_KEYS[id]] &&
            process.env[ENV_API_KEYS[id]]!.length > 0,
        ),
      baseURL: config.baseURL,
      name: config.name,
    };
  }
  return { providers, defaultModel: s.defaultModel };
}

export function resolveProviderApiKey(
  provider: string,
  s: AppSettings,
): string | undefined {
  const fromSettings = s.providers[provider as keyof AppSettings["providers"]]
    ?.apiKey;
  if (fromSettings) return fromSettings;
  const envVar = ENV_API_KEYS[provider];
  if (envVar && process.env[envVar]) return process.env[envVar];
  return undefined;
}

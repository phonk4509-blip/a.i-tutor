import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import {
  NIM_BASE_URL,
  OPENROUTER_BASE_URL,
  PROVIDERS,
  parseModelRef,
} from "@/lib/providers/registry-meta";
import {
  getAppSettings,
  resolveProviderApiKey,
  type AppSettings,
} from "@/lib/settings";

export * from "@/lib/providers/registry-meta";

export class ProviderConfigError extends Error {}

function providerLabel(provider: string): string {
  return PROVIDERS.find(p => p.id === provider)?.label ?? provider;
}

export function resolveModelFromRef(
  ref: string,
  settings: AppSettings,
): LanguageModel {
  const parsed = parseModelRef(ref);
  if (!parsed) {
    throw new ProviderConfigError(
      `Invalid model reference "${ref}". Expected format: provider:model-id`,
    );
  }
  const { provider, modelId } = parsed;

  switch (provider) {
    case "openai": {
      const apiKey = resolveProviderApiKey("openai", settings);
      if (!apiKey) {
        throw new ProviderConfigError(
          `No API key configured for ${providerLabel("openai")}. Add one in Settings.`,
        );
      }
      return createOpenAI({ apiKey })(modelId);
    }
    case "anthropic": {
      const apiKey = resolveProviderApiKey("anthropic", settings);
      if (!apiKey) {
        throw new ProviderConfigError(
          `No API key configured for ${providerLabel("anthropic")}. Add one in Settings.`,
        );
      }
      return createAnthropic({ apiKey })(modelId);
    }
    case "google": {
      const apiKey =
        resolveProviderApiKey("google", settings) ??
        process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      if (!apiKey) {
        throw new ProviderConfigError(
          `No API key configured for ${providerLabel("google")}. Add one in Settings.`,
        );
      }
      return createGoogleGenerativeAI({ apiKey })(modelId);
    }
    case "nim": {
      const apiKey = resolveProviderApiKey("nim", settings);
      if (!apiKey) {
        throw new ProviderConfigError(
          `No API key configured for ${providerLabel("nim")}. Add one in Settings.`,
        );
      }
      return createOpenAICompatible({
        name: "nvidia",
        baseURL: NIM_BASE_URL,
        apiKey,
      })(modelId);
    }
    case "openrouter": {
      const apiKey = resolveProviderApiKey("openrouter", settings);
      if (!apiKey) {
        throw new ProviderConfigError(
          `No API key configured for ${providerLabel("openrouter")}. Add one in Settings.`,
        );
      }
      return createOpenAICompatible({
        name: "openrouter",
        baseURL: OPENROUTER_BASE_URL,
        apiKey,
      })(modelId);
    }
    case "custom": {
      const config = settings.providers.custom;
      if (!config?.baseURL) {
        throw new ProviderConfigError(
          "No base URL configured for the custom provider. Add one in Settings.",
        );
      }
      return createOpenAICompatible({
        name: config.name || "custom",
        baseURL: config.baseURL,
        apiKey: config.apiKey ?? "no-key",
      })(modelId);
    }
  }
}

export async function resolveModel(ref: string): Promise<LanguageModel> {
  const settings = await getAppSettings();
  return resolveModelFromRef(ref, settings);
}

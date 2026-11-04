export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "nim"
  | "openrouter"
  | "custom";

export type ProviderMeta = {
  id: ProviderId;
  label: string;
  needsKey: boolean;
  envKey?: string;
};

export const PROVIDERS: ProviderMeta[] = [
  { id: "openai", label: "OpenAI", needsKey: true, envKey: "OPENAI_API_KEY" },
  {
    id: "anthropic",
    label: "Anthropic",
    needsKey: true,
    envKey: "ANTHROPIC_API_KEY",
  },
  {
    id: "google",
    label: "Google Gemini",
    needsKey: true,
    envKey: "GEMINI_API_KEY",
  },
  {
    id: "nim",
    label: "NVIDIA NIM",
    needsKey: true,
    envKey: "NVIDIA_API_KEY",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    needsKey: true,
    envKey: "OPENROUTER_API_KEY",
  },
  { id: "custom", label: "Custom (OpenAI-compatible)", needsKey: false },
];

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";

export function parseModelRef(
  ref: string,
): { provider: ProviderId; modelId: string } | null {
  const idx = ref.indexOf(":");
  if (idx <= 0) return null;
  const provider = ref.slice(0, idx);
  const modelId = ref.slice(idx + 1);
  if (!PROVIDERS.some(p => p.id === provider) || !modelId) return null;
  return { provider: provider as ProviderId, modelId };
}

export function buildModelRef(provider: string, modelId: string): string {
  return `${provider}:${modelId}`;
}

import type { UIMessage } from "ai";

export type ConversationSummary = {
  id: string;
  title: string;
  model: string | null;
  createdAt: string | number | Date;
  updatedAt: string | number | Date;
};

export type ConversationDetail = ConversationSummary & {
  messages: UIMessage[];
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

export type ProviderModelList = {
  provider: string;
  models: string[];
  source: "live" | "fallback";
  error?: string;
};

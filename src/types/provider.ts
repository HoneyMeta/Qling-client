// AI Provider 相关类型定义

export type ModelCapability = 'text' | 'vision' | 'reasoning' | 'function_calling' | 'web_search';

export interface Model {
  id: string;
  name: string;
  group: string;
  capabilities: ModelCapability[];
}

export interface Provider {
  id: string;
  name: string;
  isSystem: boolean;
  enabled: boolean;
  logo: string;
  website: string;
  docsUrl: string;
  requiresApiKey?: boolean;
  requiresAuth?: boolean;
  apiKey?: string;
  apiHost?: string;
  models: Model[];
}

export interface ProviderConfig {
  enabled: boolean;
  apiKey?: string;
  apiHost?: string;
}

export interface ModelCapabilities {
  vision: boolean;
  reasoning: boolean;
  webSearch: boolean;
  functionCalling: boolean;
  isNativeReasoning: boolean;
}

export interface ModelCapabilityTag {
  label: string;
  icon: string;
  color: string;
}

export interface APIKeyConfig {
  provider: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  apiHost?: string;
}

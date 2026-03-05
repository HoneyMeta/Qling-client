// AI 服务相关类型定义

export type AgentType = 'disk-cleaner' | 'ai-chat' | 'memory-cleaner' | 'registry-cleaner' | 'app-launcher' | 'general';

export interface AIRequestOptions {
  provider: string;
  apiKey?: string;
  model: string;
  apiHost?: string;
  messages: AIMessage[];
  maxTokens?: number;
  temperature?: number;
}

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | AIMessageContent[];
}

export interface AIMessageContent {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: {
    url: string;
  };
}

export interface AIStreamChunk {
  type: 'thinking_start' | 'thinking' | 'thinking_end' | 'content' | 'error' | 'finish';
  text?: string;
  textDelta?: string;
  reasoning?: string;
  fullText?: string;
  error?: string;
  content?: string;
}

export interface SystemPromptOptions {
  enableActionControls?: boolean;
  systemPrompt?: string;
}

export interface PromptBuilderOptions {
  role?: string;
  context?: string;
  enableTools?: boolean;
  enableActionControls?: boolean;
  customRules?: string;
}

export interface WelcomePromptParams {
  userName: string;
  randomTopic: string;
  selectedButtons: { value: string; text: string }[];
  hour: number;
  holiday?: string;
}

// Qling 服务相关类型
export interface QlingUser {
  id: string;
  username?: string;
  nickname?: string;
  email?: string;
  phone?: string;
  avatar?: string;
}

export interface QlingAuthData {
  accessToken: string;
  refreshToken: string;
  user: QlingUser;
}

export interface QlingLoginParams {
  identifier: string;
  password: string;
  deviceInfo?: string;
  deviceId?: string;
}

export interface QlingRegisterParams {
  phone?: string;
  email?: string;
  username?: string;
  password: string;
  verificationCode: string;
}

export interface QlingResetPasswordParams {
  email: string;
  verificationCode: string;
  newPassword: string;
}

export interface QlingAIUsage {
  freeUsed: number;
  freeLimit: number;
  premiumUsed: number;
  premiumLimit: number;
}

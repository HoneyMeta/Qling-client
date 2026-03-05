// AI Provider 和 Model 数据配置
// 迁移自: ai-desktop-assistant/src/scripts/providers-data.js

import type { Provider, Model, ModelCapability, ModelCapabilities, ModelCapabilityTag, ProviderConfig } from '../types';
import { apiKeyManager } from './APIKeyManager';
import { qlingAI } from './QlingAIService';

/**
 * 系统内置的 Provider 配置
 */
const SYSTEM_PROVIDERS: Record<string, Provider> = {
  // 轻灵助手 (自有后端服务)
  qling: {
    id: 'qling',
    name: '轻灵助手',
    isSystem: true,
    enabled: false,
    logo: '🌟',
    website: '',
    docsUrl: '',
    requiresApiKey: false,
    requiresAuth: true,
    models: [
      { id: 'free', name: '免费模式 (Qwen3-8B)', group: '轻灵助手', capabilities: ['text', 'vision'] },
    ]
  },

  // OpenAI
  openai: {
    id: 'openai',
    name: 'OpenAI',
    isSystem: true,
    enabled: false,
    logo: '🤖',
    website: 'https://openai.com',
    docsUrl: 'https://platform.openai.com/docs',
    models: [
      // GPT-5 系列
      { id: 'gpt-5.2-pro', name: 'GPT-5.2 Pro', group: 'GPT-5', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      { id: 'gpt-5.2', name: 'GPT-5.2', group: 'GPT-5', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-5.1', name: 'GPT-5.1', group: 'GPT-5', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-5', name: 'GPT-5', group: 'GPT-5', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-5-mini', name: 'GPT-5 Mini', group: 'GPT-5', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-5-nano', name: 'GPT-5 Nano', group: 'GPT-5', capabilities: ['text', 'vision', 'function_calling'] },
      // GPT-4 系列
      { id: 'gpt-4.1', name: 'GPT-4.1', group: 'GPT-4', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-4o', name: 'GPT-4o', group: 'GPT-4', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', group: 'GPT-4', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', group: 'GPT-4', capabilities: ['text', 'vision', 'function_calling'] },
      // o 系列推理模型
      { id: 'o4-mini', name: 'o4-mini', group: 'o-series', capabilities: ['text', 'reasoning', 'function_calling'] },
      { id: 'o3', name: 'o3', group: 'o-series', capabilities: ['text', 'reasoning', 'function_calling'] },
      { id: 'o3-mini', name: 'o3-mini', group: 'o-series', capabilities: ['text', 'reasoning', 'function_calling'] },
      { id: 'o1', name: 'o1', group: 'o-series', capabilities: ['text', 'reasoning'] },
      { id: 'o1-mini', name: 'o1-mini', group: 'o-series', capabilities: ['text', 'reasoning'] },
    ]
  },

  // Anthropic (Claude)
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    isSystem: true,
    enabled: false,
    logo: '🧠',
    website: 'https://anthropic.com',
    docsUrl: 'https://docs.anthropic.com',
    models: [
      // Claude 4 系列
      { id: 'claude-opus-4-6', name: 'Claude Opus 4.6', group: 'Claude 4', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      { id: 'claude-opus-4-5', name: 'Claude Opus 4.5', group: 'Claude 4', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', group: 'Claude 4', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      { id: 'claude-opus-4-0', name: 'Claude Opus 4', group: 'Claude 4', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      { id: 'claude-sonnet-4-0', name: 'Claude Sonnet 4', group: 'Claude 4', capabilities: ['text', 'vision', 'reasoning', 'function_calling'] },
      // Claude 3.7/3.5 系列
      { id: 'claude-3-7-sonnet-latest', name: 'Claude 3.7 Sonnet', group: 'Claude 3.5+', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'claude-3-5-sonnet-latest', name: 'Claude 3.5 Sonnet', group: 'Claude 3.5+', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'claude-3-5-haiku-latest', name: 'Claude 3.5 Haiku', group: 'Claude 3.5+', capabilities: ['text', 'vision', 'function_calling'] },
    ]
  },

  // Google Gemini
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    isSystem: true,
    enabled: false,
    logo: '✨',
    website: 'https://gemini.google.com',
    docsUrl: 'https://ai.google.dev/docs',
    models: [
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', group: 'Gemini 2.0', capabilities: ['text', 'vision', 'function_calling', 'web_search'] },
      { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite', group: 'Gemini 2.0', capabilities: ['text', 'vision'] },
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', group: 'Gemini 2.5', capabilities: ['text', 'vision', 'reasoning', 'function_calling', 'web_search'] },
      { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', group: 'Gemini 2.5', capabilities: ['text', 'vision', 'reasoning', 'function_calling', 'web_search'] },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', group: 'Gemini 1.5', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', group: 'Gemini 1.5', capabilities: ['text', 'vision', 'function_calling'] },
    ]
  },

  // DeepSeek
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    isSystem: true,
    enabled: false,
    logo: '🔮',
    website: 'https://deepseek.com',
    docsUrl: 'https://platform.deepseek.com/api-docs',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat', group: 'DeepSeek', capabilities: ['text', 'function_calling'] },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', group: 'DeepSeek', capabilities: ['text', 'reasoning'] },
    ]
  },

  // Groq
  groq: {
    id: 'groq',
    name: 'Groq',
    isSystem: true,
    enabled: false,
    logo: '⚡',
    website: 'https://groq.com',
    docsUrl: 'https://console.groq.com/docs',
    models: [
      { id: 'llama-3.3-70b-versatile', name: 'LLaMA 3.3 70B', group: 'Llama', capabilities: ['text', 'function_calling'] },
      { id: 'llama-3.1-8b-instant', name: 'LLaMA 3.1 8B', group: 'Llama', capabilities: ['text', 'function_calling'] },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', group: 'Mixtral', capabilities: ['text', 'function_calling'] },
      { id: 'gemma2-9b-it', name: 'Gemma 2 9B', group: 'Gemma', capabilities: ['text', 'function_calling'] },
    ]
  },

  // Mistral
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    isSystem: true,
    enabled: false,
    logo: '🌀',
    website: 'https://mistral.ai',
    docsUrl: 'https://docs.mistral.ai',
    models: [
      { id: 'mistral-large-latest', name: 'Mistral Large', group: 'Mistral', capabilities: ['text', 'vision', 'function_calling'] },
      { id: 'mistral-small-latest', name: 'Mistral Small', group: 'Mistral', capabilities: ['text', 'function_calling'] },
      { id: 'codestral-latest', name: 'Codestral', group: 'Mistral Code', capabilities: ['text'] },
      { id: 'pixtral-large-latest', name: 'Pixtral Large', group: 'Pixtral', capabilities: ['text', 'vision'] },
    ]
  },

  // Perplexity
  perplexity: {
    id: 'perplexity',
    name: 'Perplexity',
    isSystem: true,
    enabled: false,
    logo: '🔍',
    website: 'https://perplexity.ai',
    docsUrl: 'https://docs.perplexity.ai',
    models: [
      { id: 'sonar', name: 'Sonar', group: 'Sonar', capabilities: ['text', 'web_search'] },
      { id: 'sonar-pro', name: 'Sonar Pro', group: 'Sonar', capabilities: ['text', 'web_search'] },
      { id: 'sonar-reasoning', name: 'Sonar Reasoning', group: 'Sonar', capabilities: ['text', 'reasoning', 'web_search'] },
    ]
  },

  // xAI (Grok)
  grok: {
    id: 'grok',
    name: 'xAI Grok',
    isSystem: true,
    enabled: false,
    logo: '🦾',
    website: 'https://x.ai',
    docsUrl: 'https://docs.x.ai',
    models: [
      { id: 'grok-3', name: 'Grok 3', group: 'Grok', capabilities: ['text', 'reasoning', 'function_calling', 'web_search'] },
      { id: 'grok-3-fast', name: 'Grok 3 Fast', group: 'Grok', capabilities: ['text', 'function_calling', 'web_search'] },
      { id: 'grok-3-mini', name: 'Grok 3 Mini', group: 'Grok', capabilities: ['text', 'reasoning', 'function_calling'] },
      { id: 'grok-2-1212', name: 'Grok 2', group: 'Grok', capabilities: ['text', 'function_calling'] },
    ]
  },

  // Together AI
  together: {
    id: 'together',
    name: 'Together AI',
    isSystem: true,
    enabled: false,
    logo: '🤝',
    website: 'https://www.together.ai',
    docsUrl: 'https://docs.together.ai',
    models: [
      { id: 'meta-llama/Llama-3.2-90B-Vision-Instruct-Turbo', name: 'Llama 3.2 90B Vision', group: 'Llama', capabilities: ['text', 'vision'] },
      { id: 'meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo', name: 'Llama 3.2 11B Vision', group: 'Llama', capabilities: ['text', 'vision'] },
      { id: 'google/gemma-2-27b-it', name: 'Gemma 2 27B', group: 'Gemma', capabilities: ['text'] },
      { id: 'Qwen/Qwen2.5-72B-Instruct-Turbo', name: 'Qwen 2.5 72B', group: 'Qwen', capabilities: ['text'] },
    ]
  },

  // Ollama (本地部署)
  ollama: {
    id: 'ollama',
    name: 'Ollama',
    isSystem: true,
    enabled: false,
    logo: '🦙',
    website: 'https://ollama.com',
    docsUrl: 'https://github.com/ollama/ollama/blob/main/docs/api.md',
    requiresApiKey: false,
    models: [
      // Llama 系列
      { id: 'llama3.3:latest', name: 'Llama 3.3', group: 'Llama', capabilities: ['text', 'function_calling'] },
      { id: 'llama3.2:latest', name: 'Llama 3.2', group: 'Llama', capabilities: ['text', 'function_calling'] },
      { id: 'llama3.2-vision:latest', name: 'Llama 3.2 Vision', group: 'Llama', capabilities: ['text', 'vision'] },
      { id: 'llama3.1:latest', name: 'Llama 3.1', group: 'Llama', capabilities: ['text', 'function_calling'] },
      // Qwen 系列
      { id: 'qwen3:latest', name: 'Qwen 3', group: 'Qwen', capabilities: ['text', 'reasoning', 'function_calling'] },
      { id: 'qwen2.5:latest', name: 'Qwen 2.5', group: 'Qwen', capabilities: ['text', 'function_calling'] },
      { id: 'qwen2.5-coder:latest', name: 'Qwen 2.5 Coder', group: 'Qwen', capabilities: ['text'] },
      // DeepSeek 系列
      { id: 'deepseek-r1:latest', name: 'DeepSeek R1', group: 'DeepSeek', capabilities: ['text', 'reasoning'] },
      { id: 'deepseek-coder-v2:latest', name: 'DeepSeek Coder V2', group: 'DeepSeek', capabilities: ['text'] },
      // Gemma 系列
      { id: 'gemma3:latest', name: 'Gemma 3', group: 'Gemma', capabilities: ['text', 'vision'] },
      { id: 'gemma2:latest', name: 'Gemma 2', group: 'Gemma', capabilities: ['text'] },
      // Phi 系列
      { id: 'phi4:latest', name: 'Phi 4', group: 'Phi', capabilities: ['text'] },
      { id: 'phi3:latest', name: 'Phi 3', group: 'Phi', capabilities: ['text'] },
      // Mistral 系列
      { id: 'mistral:latest', name: 'Mistral', group: 'Mistral', capabilities: ['text', 'function_calling'] },
      { id: 'mixtral:latest', name: 'Mixtral', group: 'Mistral', capabilities: ['text', 'function_calling'] },
      { id: 'codestral:latest', name: 'Codestral', group: 'Mistral', capabilities: ['text'] },
      // 其他
      { id: 'command-r:latest', name: 'Command R', group: 'Cohere', capabilities: ['text', 'function_calling'] },
      { id: 'yi:latest', name: 'Yi', group: 'Yi', capabilities: ['text'] },
    ]
  },
};

/**
 * 模型能力标签配置
 */
export const MODEL_CAPABILITY_TAGS: Record<string, ModelCapabilityTag> = {
  vision: { label: '视觉', icon: '👁️', color: 'blue' },
  reasoning: { label: '推理', icon: '🧠', color: 'purple' },
  web_search: { label: '搜索', icon: '🔍', color: 'green' },
  function_calling: { label: '工具', icon: '🔧', color: 'orange' },
};

interface StreamHandler {
  onChunk: (chunk: any) => void;
  onEnd: () => void;
}

interface ChatCompletionOptions {
  messages: any[];
  model?: string;
  stream?: boolean;
  onUpdate?: (chunk: string) => void;
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
}

/**
 * Provider 管理器
 */
class ProvidersManager {
  private providers: Record<string, Provider>;
  private activeRequests = new Map<string, StreamHandler>();

  constructor() {
    this.providers = JSON.parse(JSON.stringify(SYSTEM_PROVIDERS)); // 深拷贝
    this.loadUserConfig();
    this._setupListeners();
  }

  /**
   * 设置 IPC 监听器
   */
  private _setupListeners(): void {
    if (!window.electronAPI) return;

    // 监听流式 chunk
    window.electronAPI.onAiChatStreamChunk((requestId: string, chunk: any) => {
      const handler = this.activeRequests.get(requestId);
      if (handler) {
        handler.onChunk(chunk);
      }
    });

    // 监听流式结束
    window.electronAPI.onAiChatStreamEnd((requestId: string) => {
      const handler = this.activeRequests.get(requestId);
      if (handler) {
        handler.onEnd();
        this.activeRequests.delete(requestId);
      }
    });
  }

  /**
   * 执行聊天补全
   */
  async chatCompletion(options: ChatCompletionOptions): Promise<void> {
    const config = apiKeyManager.load();

    // 默认值
    const temperature = options.temperature || 0.7;
    const maxTokens = options.maxTokens || 4096;

    // 获取当前配置
    let { provider, apiKey, model } = config || {} as any;
    let apiHost: string | undefined;

    // 确定 Provider
    if (options.model) {
      model = options.model;
      const qlingModels = ['free', 'premium', 'qling-free', 'qling-premium'];
      if (qlingModels.includes(model) || model.startsWith('qwen')) {
        provider = 'qling';
      } else {
        const allProviders = this.getAllProviders();
        for (const p of allProviders) {
          if (p.models.find(m => m.id === model)) {
            if (!provider) provider = p.id;
            break;
          }
        }
      }
    }

    if (!provider) {
      const enabled = this.getEnabledProviders();
      if (enabled.length > 0) {
        provider = enabled[0].id;
        model = this.getDefaultModel(provider);
      } else {
        throw new Error('请先在设置中配置 AI 服务');
      }
    }

    const providerConfig = this.getProvider(provider);
    apiHost = providerConfig?.apiHost;

    const requestId = 'req_' + Date.now() + Math.random().toString(36).substr(2, 9);

    if (options.stream) {
      // 特殊处理 Qling Provider
      if (provider === 'qling' || model === 'free' || model === 'premium') {
        if (!qlingAI) {
          throw new Error('轻灵助手服务未初始化');
        }

        let systemPrompt = '';
        const chatMessages = options.messages.filter(m => {
          if (m.role === 'system') {
            systemPrompt = m.content;
            return false;
          }
          return true;
        });

        const mode = (model === 'premium' || model === 'qling-premium') ? 'premium' : 'free';

        return qlingAI.chatStream(
          mode,
          chatMessages,
          (chunk, _fullText, _meta) => {
            if (options.onUpdate) {
              options.onUpdate(chunk);
            }
          },
          options.signal,
          systemPrompt
        ) as any;
      }

      if (!window.electronAPI?.aiChatStreamStart) {
        throw new Error('Electron API 不可用');
      }

      return new Promise(async (resolve, reject) => {
        this.activeRequests.set(requestId, {
          onChunk: (chunk) => {
            if (typeof chunk === 'string') {
              options.onUpdate?.(chunk);
            } else if (chunk && chunk.type === 'text-delta') {
              options.onUpdate?.(chunk.textDelta);
            } else if (chunk && typeof chunk.textDelta === 'string') {
              options.onUpdate?.(chunk.textDelta);
            } else if (chunk && chunk.content) {
              options.onUpdate?.(chunk.content);
            }
          },
          onEnd: () => {
            resolve();
          }
        });

        if (options.signal) {
          options.signal.addEventListener('abort', () => {
            window.electronAPI.aiChatStreamAbort(requestId);
            this.activeRequests.delete(requestId);
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }

        try {
          const result = await window.electronAPI.aiChatStreamStart(requestId, {
            provider,
            apiKey,
            model,
            apiHost,
            messages: options.messages,
            maxTokens,
            temperature
          });

          if (!result.success) {
            this.activeRequests.delete(requestId);
            reject(new Error(result.error));
          }
        } catch (e) {
          this.activeRequests.delete(requestId);
          reject(e);
        }
      });
    } else {
      throw new Error('目前仅支持流式模式 (stream: true)');
    }
  }

  /**
   * 从本地存储加载用户配置
   */
  loadUserConfig(): void {
    try {
      // 先重置所有 provider 到默认状态
      this.providers = JSON.parse(JSON.stringify(SYSTEM_PROVIDERS));

      const saved = localStorage.getItem('ai_providers_config');
      if (saved) {
        const config = JSON.parse(saved);
        for (const [id, providerConfig] of Object.entries(config) as [string, ProviderConfig][]) {
          if (this.providers[id]) {
            this.providers[id] = {
              ...this.providers[id],
              enabled: providerConfig.enabled,
              apiKey: providerConfig.apiKey,
              ...(providerConfig.apiHost ? { apiHost: providerConfig.apiHost } : {}),
            };
          }
        }
      }
    } catch (e) {
      console.error('加载 Provider 配置失败:', e);
    }
  }

  /**
   * 保存用户配置
   */
  saveUserConfig(): void {
    try {
      const config: Record<string, ProviderConfig> = {};
      for (const [id, provider] of Object.entries(this.providers)) {
        if (provider.enabled || provider.apiKey) {
          config[id] = {
            enabled: provider.enabled,
            apiKey: provider.apiKey,
            ...(provider.apiHost ? { apiHost: provider.apiHost } : {}),
          };
        }
      }
      localStorage.setItem('ai_providers_config', JSON.stringify(config));
    } catch (e) {
      console.error('保存 Provider 配置失败:', e);
    }
  }

  /**
   * 获取所有 Provider（返回数组）
   */
  getAllProviders(): Provider[] {
    return Object.values(this.providers);
  }

  /**
   * 获取已启用的 Provider（返回数组）
   */
  getEnabledProviders(): Provider[] {
    return Object.values(this.providers).filter(p => p.enabled);
  }

  /**
   * 获取所有启用 Provider 的模型
   */
  getAllEnabledModels(): (Model & { provider: string; providerName: string })[] {
    const models: (Model & { provider: string; providerName: string })[] = [];
    for (const provider of this.getEnabledProviders()) {
      for (const model of this.getModels(provider.id)) {
        models.push({ ...model, provider: provider.id, providerName: provider.name });
      }
    }
    return models;
  }

  /**
   * 获取单个 Provider
   */
  getProvider(id: string): Provider | undefined {
    return this.providers[id];
  }

  /**
   * 更新 Provider 配置
   */
  updateProvider(id: string, config: Partial<Provider>): void {
    if (this.providers[id]) {
      this.providers[id] = { ...this.providers[id], ...config };
      this.saveUserConfig();
    }
  }

  /**
   * 启用/禁用 Provider
   */
  setProviderEnabled(id: string, enabled: boolean): void {
    this.updateProvider(id, { enabled });
  }

  /**
   * 设置 Provider API Key
   */
  setProviderApiKey(id: string, apiKey: string): void {
    this.updateProvider(id, { apiKey });
  }

  /**
   * 获取 Provider 的模型列表
   */
  getModels(providerId: string): Model[] {
    const provider = this.getProvider(providerId);
    return provider?.models || [];
  }

  /**
   * 获取默认模型
   */
  getDefaultModel(providerId: string): string {
    const models = this.getModels(providerId);
    return models[0]?.id || '';
  }

  /**
   * 检查 Provider 是否支持某能力
   */
  hasCapability(providerId: string, modelId: string, capability: ModelCapability): boolean {
    const models = this.getModels(providerId);
    const model = models.find(m => m.id === modelId);
    return model?.capabilities?.includes(capability) || false;
  }

  /**
   * 获取当前选中模型的能力
   */
  getCurrentModelCapabilities(): ModelCapabilities {
    const config = apiKeyManager.load();
    if (!config) {
      return { vision: false, reasoning: false, webSearch: false, functionCalling: false, isNativeReasoning: false };
    }

    const { provider, model } = config;
    return this.getModelCapabilities(provider, model);
  }

  /**
   * 获取模型能力
   */
  getModelCapabilities(providerId: string, modelId: string): ModelCapabilities {
    const defaultCaps: ModelCapabilities = { vision: false, reasoning: false, webSearch: false, functionCalling: false, isNativeReasoning: false };

    const provider = this.getProvider(providerId);
    if (!provider) return defaultCaps;

    const model = provider.models?.find(m => m.id === modelId);
    if (!model || !model.capabilities) return defaultCaps;

    const caps = model.capabilities;
    const hasReasoning = caps.includes('reasoning');
    const isNativeReasoning = this.isNativeReasoningModel(providerId, modelId);

    return {
      vision: caps.includes('vision'),
      reasoning: hasReasoning,
      webSearch: caps.includes('web_search'),
      functionCalling: caps.includes('function_calling'),
      isNativeReasoning: isNativeReasoning
    };
  }

  /**
   * 判断模型是否是原生推理模型
   */
  isNativeReasoningModel(providerId: string, modelId: string): boolean {
    const id = modelId.toLowerCase();

    // OpenAI o 系列模型和 GPT-5 系列
    if (providerId === 'openai') {
      if (id.startsWith('o1') || id.startsWith('o3') || id.startsWith('o4')) {
        return true;
      }
      // GPT-5 系列也是推理模型
      if (id.includes('gpt-5')) {
        return true;
      }
    }

    // DeepSeek Reasoner
    if (providerId === 'deepseek' && id.includes('reasoner')) {
      return true;
    }

    // Anthropic Claude 4+ 推理模型
    if (providerId === 'anthropic') {
      if (id.includes('claude-opus-4') || id.includes('claude-sonnet-4')) {
        return true;
      }
    }

    // Gemini 2.5+ 推理模型
    if (providerId === 'gemini') {
      if (id.includes('gemini-2.5') || id.includes('gemini-3')) {
        return true;
      }
    }

    // Perplexity reasoning 模型
    if (providerId === 'perplexity' && id.includes('reasoning')) {
      return true;
    }

    // Grok reasoning 模型
    if (providerId === 'grok' && (id === 'grok-3' || id === 'grok-3-mini')) {
      return true;
    }

    // Ollama 推理模型
    if (providerId === 'ollama') {
      if (id.includes('qwen3') || id.includes('deepseek-r1')) {
        return true;
      }
    }

    return false;
  }

  /**
   * 获取模型的能力标签
   */
  getCapabilityTags(model: Model): ModelCapabilityTag[] {
    if (!model.capabilities) return [];
    return model.capabilities
      .filter(c => c !== 'text')
      .map(c => MODEL_CAPABILITY_TAGS[c])
      .filter(Boolean);
  }

  /**
   * 按分组整理模型
   */
  getModelsGrouped(providerId: string): Record<string, Model[]> {
    const models = this.getModels(providerId);
    const groups: Record<string, Model[]> = {};
    for (const model of models) {
      const group = model.group || 'Other';
      if (!groups[group]) groups[group] = [];
      groups[group].push(model);
    }
    return groups;
  }
}

// 导出单例实例
export const providersManager = new ProvidersManager();

// 导出系统 Provider 配置
export { SYSTEM_PROVIDERS };

// 默认导出类
export default ProvidersManager;

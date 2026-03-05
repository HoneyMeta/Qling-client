import { streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createDeepSeek } from '@ai-sdk/deepseek';
import { createGroq } from '@ai-sdk/groq';
import { createMistral } from '@ai-sdk/mistral';
import { createPerplexity } from '@ai-sdk/perplexity';
import { createXai } from '@ai-sdk/xai';
import { createTogetherAI } from '@ai-sdk/togetherai';
import { createOllama } from 'ollama-ai-provider-v2';

// Provider instance cache
const providerCache = new Map<string, any>();

interface ProviderConfig {
  apiKey?: string;
  baseURL?: string;
}

interface ChatOptions {
  provider: string;
  apiKey?: string;
  model: string;
  apiHost?: string;
  messages: any[];
  maxTokens?: number;
  signal?: AbortSignal;
}

/**
 * Get or create provider instance
 */
function getProvider(providerId: string, apiKey?: string, apiHost?: string) {
  const cacheKey = `${providerId}:${apiKey}:${apiHost || ''}`;
  
  if (providerCache.has(cacheKey)) {
    return providerCache.get(cacheKey);
  }

  // Build config object
  const buildConfig = (apiKey?: string, apiHost?: string): ProviderConfig => {
    const config: ProviderConfig = { apiKey };
    if (apiHost && apiHost.trim()) {
      config.baseURL = apiHost.trim();
    }
    console.log(`[AI Service] Creating provider: ${providerId}, baseURL: ${config.baseURL || '(default)'}`);
    return config;
  };

  let provider;
  
  switch (providerId) {
    case 'openai':
      provider = createOpenAI(buildConfig(apiKey, apiHost));
      break;
      
    case 'anthropic':
      provider = createAnthropic(buildConfig(apiKey, apiHost));
      break;
      
    case 'gemini':
    case 'google':
      provider = createGoogleGenerativeAI(buildConfig(apiKey, apiHost));
      break;
      
    case 'deepseek':
      provider = createDeepSeek(buildConfig(apiKey, apiHost));
      break;
      
    case 'groq':
      provider = createGroq(buildConfig(apiKey, apiHost));
      break;
      
    case 'mistral':
      provider = createMistral(buildConfig(apiKey, apiHost));
      break;
      
    case 'perplexity':
      provider = createPerplexity(buildConfig(apiKey, apiHost));
      break;
      
    case 'grok':
    case 'xai':
      provider = createXai(buildConfig(apiKey, apiHost));
      break;
      
    case 'together':
    case 'togetherai':
      provider = createTogetherAI(buildConfig(apiKey, apiHost));
      break;
      
    case 'ollama':
      // Ollama local deployment
      const ollamaConfig: any = {};
      if (apiHost && apiHost.trim()) {
        ollamaConfig.baseURL = apiHost.trim();
      }
      console.log(`[AI Service] Creating Ollama provider, baseURL: ${ollamaConfig.baseURL || 'http://localhost:11434/api (default)'}`);
      provider = createOllama(ollamaConfig);
      break;
      
    default:
      throw new Error(`Unsupported Provider: ${providerId}`);
  }

  providerCache.set(cacheKey, provider);
  return provider;
}

/**
 * Get model instance
 */
function getModel(providerId: string, modelId: string, apiKey?: string, apiHost?: string) {
  const provider = getProvider(providerId, apiKey, apiHost);
  return provider(modelId);
}

/**
 * Check if provider is supported
 */
export function isProviderSupported(providerId: string): boolean {
  const supported = [
    'openai', 'anthropic', 'google', 'gemini', 'deepseek', 
    'groq', 'mistral', 'perplexity', 'xai', 'grok', 
    'together', 'togetherai', 'ollama'
  ];
  return supported.includes(providerId);
}

/**
 * Get supported providers list
 */
export function getSupportedProviders(): string[] {
  return [
    'openai', 'anthropic', 'google', 'deepseek', 
    'groq', 'mistral', 'perplexity', 'xai', 
    'togetherai', 'ollama'
  ];
}

/**
 * Chat stream - Returns AsyncGenerator
 */
export async function* chatStream(options: ChatOptions) {
  const { provider, apiKey, model, apiHost, messages, maxTokens = 8192, signal } = options;
  
  console.log(`[AI Service] Starting chat stream - provider: ${provider}, model: ${model}`);
  
  const modelInstance = getModel(provider, model, apiKey, apiHost);
  
  // Build streamText options
  const streamOptions: any = {
    model: modelInstance,
    messages,
    maxTokens,
    abortSignal: signal,
  };
  
  // For OpenAI reasoning models
  if (provider === 'openai') {
    const modelLower = model.toLowerCase();
    if (modelLower.startsWith('o1') || modelLower.startsWith('o3') || modelLower.startsWith('o4') || modelLower.includes('gpt-5')) {
      streamOptions.providerOptions = {
        openai: {
          reasoningSummary: 'detailed'
        }
      };
      console.log('[AI Service] Enabled reasoningSummary for OpenAI reasoning model');
    }
  }
  
  // For Ollama reasoning models
  if (provider === 'ollama') {
    const modelLower = model.toLowerCase();
    if (modelLower.includes('qwen3') || modelLower.includes('deepseek-r1')) {
      streamOptions.providerOptions = {
        ollama: {
          think: true
        }
      };
      console.log('[AI Service] Enabled think mode for Ollama reasoning model');
    }
  }
  
  const result = streamText(streamOptions);

  let fullText = '';
  let fullReasoning = '';

  for await (const part of result.fullStream) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Debug: print non-text-delta events
    if (part.type !== 'text-delta') {
      // console.log(`[AI Service] Stream part type: ${part.type}`);
    }

    switch (part.type) {
      case 'reasoning-start':
        console.log('[AI Service] Reasoning started');
        yield { type: 'thinking_start' };
        break;
        
      case 'reasoning-delta':
        const reasoningDelta = (part as any).text || '';
        fullReasoning += reasoningDelta;
        if (reasoningDelta) {
          // console.log(`[AI Service] Reasoning delta: "${reasoningDelta.substring(0, 50)}..."`);
        }
        yield { type: 'thinking', text: reasoningDelta, reasoning: fullReasoning };
        break;
        
      case 'reasoning-end':
        console.log(`[AI Service] Reasoning ended, total length: ${fullReasoning.length}`);
        yield { type: 'thinking_end', reasoning: fullReasoning };
        break;
        
      case 'text-delta':
        const text = (part as any).textDelta || (part as any).text || '';
        fullText += text;
        yield { type: 'content', text: text, fullText };
        break;
        
      case 'error':
        console.error('[AI Service] Stream error:', part.error);
        yield { type: 'error', error: (part.error as any).message || 'Unknown error' };
        break;
        
      case 'finish':
        // console.log('[AI Service] Stream finished');
        // yield { type: 'finish', usage: part.usage };
        break;
    }
  }
}

// AI 聊天应用 - React 版本
// 迁移自: ai-desktop-assistant/src/apps/ai-chat/index.js

import type { QAppManifest } from '../../types';
import { AppContext } from '../../qapp/AppContext';
import type { QAppInstance } from '../../qapp/AppLoader';

/**
 * AI 预设配置
 */
interface AIPreset {
  id: string;
  type: 'builtin' | 'custom';
  name: string;
  icon: string;
  description: string;
  systemPrompt: string;
  prologue: string;
}

/**
 * AI 聊天应用 Manifest
 */
export const AIChatManifest: QAppManifest = {
  id: 'ai-chat',
  name: 'AI对话',
  icon: '🤖',
  version: '2.0.0',
  author: 'official',
  description: '强大的AI智能助手，支持多模型对话和图片理解',
  platforms: ['windows', 'darwin'],
  permissions: ['ai', 'storage'],
  i18n: {
    'zh-CN': { name: 'AI对话', description: '强大的AI智能助手，支持多模型对话和图片理解' },
    'en': { name: 'AI Chat', description: 'Powerful AI assistant with multi-model support and image understanding' },
    'ja': { name: 'AI対話', description: '強力なAIアシスタント、マルチモデル対話と画像理解をサポート' },
    'ko': { name: 'AI 대화', description: '강력한 AI 어시스턴트, 다중 모델 대화 및 이미지 이해 지원' }
  }
};

/**
 * 内置 AI 预设
 */
const BUILTIN_PRESETS: AIPreset[] = [
  {
    id: 'default',
    type: 'builtin',
    name: '默认助手',
    icon: '🤖',
    description: '通用AI助手',
    systemPrompt: 'You are a helpful AI assistant. Please respond in Chinese.',
    prologue: '你好！我是你的AI助手，有什么可以帮助你的吗？'
  },
  {
    id: 'doctor',
    type: 'builtin',
    name: '医生',
    icon: '👨‍⚕️',
    description: '专业医疗咨询助手',
    systemPrompt: 'You are a professional medical consultant. Provide helpful medical advice but always remind users to consult real doctors. Please respond in Chinese.',
    prologue: '你好，我可以帮助解答医疗相关问题。请描述你的症状。'
  },
  {
    id: 'lawyer',
    type: 'builtin',
    name: '律师',
    icon: '⚖️',
    description: '法律咨询助手',
    systemPrompt: 'You are a legal consultant. Provide general legal information. Please respond in Chinese.',
    prologue: '你好，我可以提供一般性的法律信息咨询。'
  },
  {
    id: 'tutor',
    type: 'builtin',
    name: '习题解答',
    icon: '📚',
    description: '上传题目图片获取解答',
    systemPrompt: 'You are a helpful tutor. Explain problems step by step. Please respond in Chinese.',
    prologue: '你好！上传题目图片或直接提问，我来帮你解答。'
  },
  {
    id: 'english',
    type: 'builtin',
    name: '英语老师',
    icon: '🇬🇧',
    description: '英语学习辅导助手',
    systemPrompt: 'You are an English teacher. Correct grammar and help with vocabulary. Please respond in Chinese when explaining.',
    prologue: '你好！让我们一起练习英语吧。'
  },
  {
    id: 'psychologist',
    type: 'builtin',
    name: '心理咨询师',
    icon: '🧠',
    description: '心理健康咨询助手',
    systemPrompt: 'You are an empathetic psychologist listener. Please respond in Chinese.',
    prologue: '你好，我在这里倾听你。今天感觉怎么样？'
  }
];

/**
 * AI 聊天应用类
 */
export class AIChatApp implements QAppInstance {
  private ctx: AppContext;
  private currentAI: AIPreset | null = null;
  private pendingImage: string | null = null;
  private isGenerating = false;
  private abortController: AbortController | null = null;
  private currentConversationId: string | null = null;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
    this.loadAISelection();
  }

  async onLoad(): Promise<void> {
    // 监听存储更新
    window.addEventListener('storage', (e) => {
      if (e.key === 'ai_chat_update' && this.currentConversationId) {
        // 重新加载消息
      }
    });
  }

  async onShow(): Promise<void> {
    // 保存全局引用
    (window as any)._aiChatApp = this;
  }

  async onHide(): Promise<void> {
    (window as any)._aiChatApp = null;
  }

  async onUnload(): Promise<void> {
    (window as any)._aiChatApp = null;
  }

  async onReset(): Promise<void> {
    this.currentConversationId = null;
    this.pendingImage = null;
    this.ctx.ai.clearHistory();
  }

  async onStart(): Promise<void> {
    // 显示开场白
    const prologue = this.currentAI?.prologue || BUILTIN_PRESETS[0].prologue;
    this.ctx.ui.message(prologue, false);
  }

  async onUserInput(message: string, _selections: any, attachments?: any[]): Promise<any> {
    if (this.isGenerating) return { message: '', action: null };

    // 处理附件中的图片
    if (attachments && attachments.length > 0) {
      const imageAtt = attachments.find(a => a.type === 'image');
      if (imageAtt) {
        this.pendingImage = imageAtt.data;
      }
    }

    // 调用 AI
    this.isGenerating = true;

    try {
      this.abortController = new AbortController();
      const systemPrompt = this.currentAI?.systemPrompt || BUILTIN_PRESETS[0].systemPrompt;

      let fullResponse = '';

      await this.ctx.ai.stream(
        message,
        (_chunk, full) => {
          fullResponse = full;
          // 更新 UI
        },
        this.abortController.signal,
        this.pendingImage ? [{ type: 'image', data: this.pendingImage }] : [],
        { systemPrompt }
      );

      this.pendingImage = null;

      return {
        message: fullResponse,
        action: null
      };
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        return {
          message: `错误: ${error.message}`,
          action: null
        };
      }
    } finally {
      this.isGenerating = false;
      this.abortController = null;
    }

    return { message: '', action: null };
  }

  /**
   * 加载 AI 选择
   */
  private loadAISelection(): void {
    const saved = localStorage.getItem('ai-chat-selected-ai');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const preset = BUILTIN_PRESETS.find(p => p.id === parsed.id);
        if (preset) {
          this.currentAI = preset;
        }
      } catch (e) {
        this.currentAI = BUILTIN_PRESETS[0];
      }
    } else {
      this.currentAI = BUILTIN_PRESETS[0];
    }
  }

  /**
   * 保存 AI 选择
   */
  private saveAISelection(): void {
    if (this.currentAI) {
      localStorage.setItem('ai-chat-selected-ai', JSON.stringify({
        id: this.currentAI.id,
        type: this.currentAI.type
      }));
    }
  }

  /**
   * 选择 AI
   */
  selectAI(presetId: string): void {
    const preset = BUILTIN_PRESETS.find(p => p.id === presetId);
    if (preset) {
      this.currentAI = preset;
      this.saveAISelection();
    }
  }

  /**
   * 获取内置预设
   */
  getBuiltinPresets(): AIPreset[] {
    return BUILTIN_PRESETS;
  }

  /**
   * 获取当前 AI
   */
  getCurrentAI(): AIPreset | null {
    return this.currentAI;
  }

  /**
   * 停止生成
   */
  stopGeneration(): void {
    this.abortController?.abort();
  }
}

export default AIChatApp;

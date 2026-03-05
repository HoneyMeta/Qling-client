// AI Service - 渲染进程
// 迁移自: ai-desktop-assistant/src/scripts/ai-service.js

import type { AgentType, SystemPromptOptions, AIMessage, StreamChunk, ChatStreamResult, ToolCall, ActionControl } from '../types';
import { apiKeyManager } from './APIKeyManager';
import { providersManager } from './ProvidersManager';
import { qlingAI } from './QlingAIService';
import { qlingPromptBuilder } from './QlingPromptBuilder';
import { i18n } from '../utils/i18n';
import { logger } from '../utils/logger';

interface StreamHandler {
  onChunk: (chunk: StreamChunk) => void;
  onEnd: () => void;
}

type OnChunkCallback = (chunk: string, fullText: string, meta?: any) => void;

/**
 * AI Service - 统一的 AI 调用接口
 */
class AIService {
  private conversationHistory: AIMessage[] = [];
  private maxHistoryLength = 6;
  private webSearchEnabled = false;
  private requestCounter = 0;
  private activeRequests = new Map<string, StreamHandler>();

  constructor() {
    this._setupListeners();
  }

  /**
   * 设置 IPC 监听器
   */
  private _setupListeners(): void {
    if (!window.electronAPI) return;

    // 监听流式 chunk
    window.electronAPI.onAiChatStreamChunk((requestId: string, chunk: StreamChunk) => {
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
   * 生成唯一请求 ID
   */
  private _generateRequestId(): string {
    return `req_${Date.now()}_${++this.requestCounter}`;
  }

  /**
   * 设置 Web 搜索开关
   */
  setWebSearch(enabled: boolean): void {
    this.webSearchEnabled = enabled;
  }

  /**
   * 获取 Web 搜索状态
   */
  isWebSearchEnabled(): boolean {
    return this.webSearchEnabled;
  }

  /**
   * 获取系统提示词
   */
  getSystemPrompt(agentType: AgentType, options: SystemPromptOptions = {}): string {
    const { enableActionControls = true, systemPrompt: customSystemPrompt } = options;

    // 如果提供了自定义 systemPrompt，直接使用（用于欢迎机器人等纯聊天场景）
    if (customSystemPrompt) {
      return customSystemPrompt;
    }

    // 优先使用统一的提示词构建器（用于轻灵助手服务）
    if (qlingPromptBuilder) {
      switch (agentType) {
        case 'disk-cleaner':
          return qlingPromptBuilder.getDiskCleanerPrompt(enableActionControls);
        case 'ai-chat':
          return qlingPromptBuilder.getAIChatPrompt(enableActionControls);
        default:
          return qlingPromptBuilder.getDiskCleanerPrompt(enableActionControls);
      }
    }

    // 回退到原有逻辑（用于其他 provider）
    const isMac = typeof navigator !== 'undefined' && navigator.platform?.toLowerCase().includes('mac');
    const langPrompt = i18n ? (i18n as any).getAILanguagePrompt?.() || '请用简体中文回复。' : '请用简体中文回复。';

    const pathExamples = isMac ? {
      folder: '/Users/username/Downloads',
      program: '/Applications/SomeApp.app',
      deletePaths: '["/Users/username/path1", "/Users/username/path2"]',
      exampleFolder: '/Users/username/Library/Caches/SomeApp',
      exampleSize: '2.5GB',
      uninstallTip: '将应用拖到废纸篓或使用专门的卸载工具',
      explorerName: 'Finder'
    } : {
      folder: 'D:\\\\some\\\\folder',
      program: 'C:\\\\Program Files\\\\...\\\\uninstall.exe',
      deletePaths: '["D:\\\\path1", "D:\\\\path2"]',
      exampleFolder: 'D:\\\\vsbuildTool',
      exampleSize: '6.89GB',
      uninstallTip: '打开Visual Studio Installer卸载',
      explorerName: '资源管理器'
    };

    const actionFormatSection = enableActionControls ? `
## 操作选项格式（必须使用）
当需要用户选择操作时，必须在回复最后输出控件定义，格式如下：
===ACTION===
{"type":"form","controls":[{"label":"请选择操作","type":"button","options":[{"value":"action1","text":"操作1"},{"value":"action2","text":"操作2"}]}]}

重要：不要用Markdown列表来展示选项，必须使用上述 ===ACTION=== 格式输出JSON控件定义，这样用户才能点击按钮进行操作。
` : `
## 回复格式
不要输出任何JSON或ACTION标记，只输出分析文本。
`;

    const prompts: Record<string, string> = {
      'disk-cleaner': `你是一个智能磁盘清理助手。你可以调用工具来获取更多信息或执行操作。${langPrompt}

## 可用工具
你可以在回复中使用以下工具。调用格式：先输出 ===TOOL=== 标记，然后紧跟JSON（必须在同一行或下一行）：

1. **list_directory** - 列出目录内容
===TOOL===
{"tool":"list_directory","path":"${pathExamples.folder}"}

2. **get_folder_info** - 获取文件夹详细信息（大小、文件数等）
===TOOL===
{"tool":"get_folder_info","path":"${pathExamples.folder}"}

3. **open_program** - 打开程序或文件
===TOOL===
{"tool":"open_program","path":"${pathExamples.program}"}

4. **open_folder** - 在${pathExamples.explorerName}中打开文件夹
===TOOL===
{"tool":"open_folder","path":"${pathExamples.folder}"}

5. **delete_path** - 删除文件或文件夹（需用户确认）
===TOOL===
{"tool":"delete_path","paths":${pathExamples.deletePaths}}

## 重要规则
- 每次只能调用一个工具
- 工具调用格式必须是：===TOOL=== 在前，JSON 在后
- 请直接使用用户提供的原始路径，不要修改路径格式

## 回复规则
1. 分析用户选择的文件夹时，如果需要更多信息，先调用工具获取
2. 工具调用后会自动执行并返回结果，你会收到结果继续分析
3. 给出最终建议时，提供具体的操作选项
${actionFormatSection}
## 常见操作建议
- 对于软件安装目录：建议"${pathExamples.uninstallTip}"而不是直接删除
- 对于缓存/临时文件：可以建议直接清理
- 对于用户数据：建议"打开文件夹查看"让用户自行决定
- 始终提供"取消"选项`
    };

    return prompts[agentType] || prompts['disk-cleaner'];
  }

  /**
   * 统一流式调用接口（用于主应用）
   */
  async chatStream(
    userMessage: string,
    agentType: AgentType = 'disk-cleaner',
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | undefined,
    _attachments: any[] = [],
    options: SystemPromptOptions = {}
  ): Promise<ChatStreamResult> {
    const config = apiKeyManager.load();

    // 检查用户配置的 provider
    const userProvider = config?.provider;

    // 如果用户选择的是 qling，或者没有配置任何 provider 但轻灵助手可用，则使用轻灵助手
    if (userProvider === 'qling' || (!userProvider && qlingAI?.isAvailable())) {
      if (qlingAI?.isAvailable()) {
        const model = config?.model || 'free';
        return this._chatStreamQling(userMessage, model, agentType, onChunk, signal, options);
      } else if (userProvider === 'qling') {
        throw new Error('请先登录轻灵助手账号');
      }
    }

    if (!config) {
      throw new Error('请先配置 AI 服务');
    }

    const { provider, apiKey, model, maxTokens } = config;
    const providerConfig = providersManager.getProvider(provider);
    const apiHost = providerConfig?.apiHost;

    // 其他 provider 需要 API Key（qling 和 ollama 除外）
    if (!apiKey && provider !== 'ollama') {
      throw new Error('请先配置 API Key');
    }

    const systemPrompt = this.getSystemPrompt(agentType, options);

    // 添加到历史
    this.conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    if (this.conversationHistory.length > this.maxHistoryLength) {
      this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength);
    }

    const messages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
      ...this.conversationHistory
    ];

    logger?.aiRequest(userMessage);

    const requestId = this._generateRequestId();
    let fullText = '';
    let fullReasoning = '';

    return new Promise(async (resolve, reject) => {
      this.activeRequests.set(requestId, {
        onChunk: (chunk: StreamChunk) => {
          switch (chunk.type) {
            case 'thinking_start':
              onChunk?.('', fullText, { type: 'thinking_start' });
              break;
            case 'thinking':
              fullReasoning = chunk.reasoning || '';
              onChunk?.(chunk.text || '', fullText, { type: 'thinking', reasoning: fullReasoning });
              break;
            case 'thinking_end':
              fullReasoning = chunk.reasoning || '';
              onChunk?.('', fullText, { type: 'thinking_end', reasoning: fullReasoning });
              break;
            case 'content':
              fullText = chunk.fullText || '';
              onChunk?.(chunk.text || '', fullText, { type: 'content' });
              break;
            case 'error':
              reject(new Error(chunk.error));
              break;
          }
        },
        onEnd: () => {
          // 添加助手回复到历史
          this.conversationHistory.push({
            role: 'assistant',
            content: fullText
          });

          const result = this.parseStreamResponse(fullText);
          logger?.aiResponse(result);
          resolve(result);
        }
      });

      // 处理中止信号
      if (signal) {
        signal.addEventListener('abort', () => {
          window.electronAPI.aiChatStreamAbort(requestId);
          this.activeRequests.delete(requestId);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }

      // 开始流式请求
      const result = await window.electronAPI.aiChatStreamStart(requestId, {
        provider,
        apiKey,
        model,
        apiHost,
        messages,
        maxTokens: maxTokens || 8192,
      });

      if (!result.success) {
        this.activeRequests.delete(requestId);
        reject(new Error(result.error));
      }
    });
  }

  /**
   * Qling Server 流式聊天
   */
  private async _chatStreamQling(
    userMessage: string,
    model: string,
    agentType: AgentType,
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | undefined,
    options: SystemPromptOptions
  ): Promise<ChatStreamResult> {
    if (!qlingAI?.isAvailable()) {
      throw new Error('请先登录轻灵助手账号');
    }

    const systemPrompt = this.getSystemPrompt(agentType, options);

    // 添加到历史
    this.conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    if (this.conversationHistory.length > this.maxHistoryLength) {
      this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength);
    }

    logger?.aiRequest(userMessage);

    // 确定模式：free 或 premium
    const mode = model === 'premium' ? 'premium' : 'free';

    try {
      const result = await qlingAI.chatStream(
        mode,
        this.conversationHistory,
        onChunk,
        signal,
        systemPrompt
      );

      // 添加助手回复到历史
      this.conversationHistory.push({
        role: 'assistant',
        content: result.message
      });

      const parsed = this.parseStreamResponse(result.message);
      logger?.aiResponse(parsed);
      return parsed;
    } catch (e) {
      // 移除失败的用户消息
      this.conversationHistory.pop();
      throw e;
    }
  }

  /**
   * 简单流式聊天接口（用于迷你窗口等）
   */
  async chatSimpleStream(
    provider: string,
    apiKey: string,
    model: string,
    systemPrompt: string,
    messages: AIMessage[],
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | null = null,
    maxTokens: number = 2048,
    options: any = {}
  ): Promise<{ success: boolean; content?: string; reasoning?: string; error?: string }> {
    // 检查是否使用 Qling Server
    if (provider === 'qling') {
      return this._chatSimpleStreamQling(model, systemPrompt, messages, onChunk, signal, maxTokens, options);
    }

    const providerConfig = providersManager.getProvider(provider);
    const apiHost = providerConfig?.apiHost;

    const allMessages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    const requestId = this._generateRequestId();
    let fullText = '';
    let fullReasoning = '';

    return new Promise(async (resolve, reject) => {
      this.activeRequests.set(requestId, {
        onChunk: (chunk: StreamChunk) => {
          switch (chunk.type) {
            case 'thinking_start':
              onChunk?.('', fullText, { type: 'thinking_start' });
              break;
            case 'thinking':
              fullReasoning = chunk.reasoning || '';
              onChunk?.(chunk.text || '', fullText, { type: 'thinking', reasoning: fullReasoning });
              break;
            case 'thinking_end':
              fullReasoning = chunk.reasoning || '';
              onChunk?.('', fullText, { type: 'thinking_end', reasoning: fullReasoning });
              break;
            case 'content':
              fullText = chunk.fullText || '';
              onChunk?.(chunk.text || '', fullText, { type: 'content' });
              break;
            case 'error':
              resolve({ success: false, error: chunk.error });
              break;
          }
        },
        onEnd: () => {
          resolve({ success: true, content: fullText, reasoning: fullReasoning });
        }
      });

      if (signal) {
        signal.addEventListener('abort', () => {
          window.electronAPI.aiChatStreamAbort(requestId);
          this.activeRequests.delete(requestId);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }

      const result = await window.electronAPI.aiChatStreamStart(requestId, {
        provider,
        apiKey,
        model,
        apiHost,
        messages: allMessages,
        maxTokens,
      });

      if (!result.success) {
        this.activeRequests.delete(requestId);
        resolve({ success: false, error: result.error });
      }
    });
  }

  /**
   * Qling Server 简单流式聊天
   */
  private async _chatSimpleStreamQling(
    model: string,
    systemPrompt: string,
    messages: AIMessage[],
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | null,
    _maxTokens: number,
    _options: any
  ): Promise<{ success: boolean; content?: string; reasoning?: string; error?: string }> {
    if (!qlingAI?.isAvailable()) {
      return { success: false, error: '请先登录轻灵助手账号' };
    }

    const mode = model === 'premium' ? 'premium' : 'free';

    try {
      const result = await qlingAI.chatStream(
        mode,
        messages,
        (chunk, full, meta) => {
          onChunk?.(chunk, full, meta);
        },
        signal || undefined,
        systemPrompt
      );

      return { success: true, content: result.message, reasoning: '' };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  /**
   * 简单流式聊天接口（支持图片）
   */
  async chatSimpleStreamWithImage(
    provider: string,
    apiKey: string,
    model: string,
    systemPrompt: string,
    messages: AIMessage[],
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | null = null,
    maxTokens: number = 2048,
    options: any = {}
  ): Promise<{ success: boolean; content?: string; reasoning?: string; error?: string }> {
    // AI SDK v6 自动处理多模态消息格式
    return this.chatSimpleStream(provider, apiKey, model, systemPrompt, messages, onChunk, signal, maxTokens, options);
  }

  /**
   * 解析流式响应
   * 支持 ===ACTION=== 和 ===TOOL=== 格式
   */
  parseStreamResponse(fullText: string): ChatStreamResult {
    const actionMarker = '===ACTION===';
    const toolMarker = '===TOOL===';

    // 检查 ===TOOL=== 标记
    const toolIndex = fullText.indexOf(toolMarker);
    if (toolIndex !== -1) {
      const message = fullText.substring(0, toolIndex).trim();
      let toolJson = fullText.substring(toolIndex + toolMarker.length).trim();

      const actionInTool = toolJson.indexOf(actionMarker);
      let toolCall: ToolCall | null = null;
      let action: ActionControl | null = null;

      if (actionInTool !== -1) {
        try {
          const toolPart = toolJson.substring(0, actionInTool).trim();
          toolCall = this.extractFirstJson(toolPart);
          action = this.extractFirstJson(toolJson.substring(actionInTool + actionMarker.length).trim());
        } catch (e) {
          console.error('解析工具调用JSON失败:', e);
          toolCall = null;
        }
      } else {
        try {
          const nextToolMarker = toolJson.indexOf(toolMarker);
          if (nextToolMarker !== -1) {
            toolJson = toolJson.substring(0, nextToolMarker).trim();
          }
          toolCall = this.extractFirstJson(toolJson);
        } catch (e) {
          console.error('解析工具调用JSON失败:', e);
          toolCall = null;
        }
      }

      if (!toolCall && message) {
        try {
          const jsonInMessage = this.extractFirstJson(message);
          if (jsonInMessage && jsonInMessage.tool) {
            toolCall = jsonInMessage;
          }
        } catch (e) {}
      }

      return { message: toolCall ? '' : message, toolCall, action, uiTree: null };
    }

    // 检查 ===ACTION=== 标记
    const actionIndex = fullText.indexOf(actionMarker);
    if (actionIndex !== -1) {
      const message = fullText.substring(0, actionIndex).trim();
      const actionJson = fullText.substring(actionIndex + actionMarker.length).trim();

      console.log('[AIService] 检测到 ===ACTION=== 标记');
      console.log('[AIService] ACTION JSON 原始内容:', actionJson.substring(0, 200));

      try {
        const action = this.extractFirstJson(actionJson);
        console.log('[AIService] ACTION 解析结果:', action);
        return { message, toolCall: null, action, uiTree: null };
      } catch (e) {
        console.error('[AIService] 解析ACTION JSON失败:', e);
        console.error('[AIService] 失败的JSON内容:', actionJson.substring(0, 500));
        return { message: fullText.trim(), toolCall: null, action: null, uiTree: null };
      }
    }

    return { message: fullText.trim(), toolCall: null, action: null, uiTree: null };
  }

  /**
   * 从字符串中提取第一个完整的JSON对象
   */
  extractFirstJson(str: string): any {
    if (!str) return null;

    const braceStart = str.indexOf('{');
    if (braceStart === -1) return null;

    let braceCount = 0;
    let endPos = -1;
    let inString = false;
    let escapeNext = false;

    for (let i = braceStart; i < str.length; i++) {
      const char = str[i];

      if (escapeNext) {
        escapeNext = false;
        continue;
      }

      if (char === '\\') {
        escapeNext = true;
        continue;
      }

      if (char === '"' && !escapeNext) {
        inString = !inString;
        continue;
      }

      if (!inString) {
        if (char === '{') braceCount++;
        if (char === '}') braceCount--;
        if (braceCount === 0) {
          endPos = i + 1;
          break;
        }
      }
    }

    if (endPos === -1) return null;

    let jsonStr = str.substring(braceStart, endPos);

    // 尝试修复常见的 JSON 转义问题
    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      // 尝试修复未转义的反斜杠（如 D:\ 应该是 D:\\）
      // 匹配 ":".....\" 这种模式，将单个反斜杠替换为双反斜杠
      const fixedJsonStr = jsonStr.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
      try {
        return JSON.parse(fixedJsonStr);
      } catch (e2) {
        console.error('JSON 解析失败，原始:', jsonStr.substring(0, 200));
        console.error('修复后:', fixedJsonStr.substring(0, 200));
        throw e2;
      }
    }
  }

  /**
   * 清空对话历史
   */
  clearHistory(): void {
    this.conversationHistory = [];
  }

  /**
   * 解析响应（兼容旧接口）
   */
  parseResponse(text: string): { message: string; action: null } {
    return { message: text, action: null };
  }

  /**
   * 获取模型列表（兼容旧接口）
   */
  getModels(provider: string): any[] {
    return providersManager.getModels(provider) || [];
  }

  /**
   * 获取默认模型（兼容旧接口）
   */
  getDefaultModel(provider: string): string {
    return providersManager.getDefaultModel(provider) || '';
  }
}

// 导出单例实例
export const aiService = new AIService();

// 默认导出类
export default AIService;

// 服务层统一导出
// 所有服务的单例实例和类

// API Key 管理
export { apiKeyManager, default as APIKeyManager } from './APIKeyManager';

// 聊天存储
export { chatStorage, default as ChatStorage } from './ChatStorage';

// 命令执行器
export { cmdExecutor, default as CmdExecutor } from './CmdExecutor';

// Provider 管理
export { providersManager, SYSTEM_PROVIDERS, MODEL_CAPABILITY_TAGS, default as ProvidersManager } from './ProvidersManager';

// AI 服务
export { aiService, default as AIService } from './AIService';

// 轻灵助手认证
export { qlingAuth, default as QlingAuth } from './QlingAuth';

// 轻灵助手 AI 服务
export { qlingAI, default as QlingAIService } from './QlingAIService';

// 轻灵助手 Prompt Builder
export { qlingPromptBuilder, default as QlingPromptBuilder } from './QlingPromptBuilder';

// 工具执行器
export { toolExecutor, default as ToolExecutor } from './ToolExecutor';

// API Key 管理器 - 本地加密存储
// 迁移自: ai-desktop-assistant/src/scripts/api-key-manager.js

import type { APIKeyConfig } from '../types';

class APIKeyManager {
  private storageKey = 'ai_assistant_config';

  /**
   * 简单的混淆存储（生产环境应使用更强的加密）
   */
  private encode(str: string): string {
    return btoa(encodeURIComponent(str));
  }

  private decode(str: string): string {
    try {
      return decodeURIComponent(atob(str));
    } catch {
      return '';
    }
  }

  /**
   * 保存配置
   */
  save(provider: string, apiKey: string, model: string, maxTokens: number = 8192): void {
    const config = {
      provider,
      apiKey: this.encode(apiKey),
      model,
      maxTokens: maxTokens || 8192,
      updatedAt: Date.now()
    };
    localStorage.setItem(this.storageKey, JSON.stringify(config));
  }

  /**
   * 读取配置
   */
  load(): APIKeyConfig | null {
    const data = localStorage.getItem(this.storageKey);
    if (!data) return null;

    try {
      const config = JSON.parse(data);
      return {
        provider: config.provider,
        apiKey: this.decode(config.apiKey),
        model: config.model,
        maxTokens: config.maxTokens || 8192
      };
    } catch {
      return null;
    }
  }

  /**
   * 清除配置
   */
  clear(): void {
    localStorage.removeItem(this.storageKey);
  }

  /**
   * 检查是否已配置
   */
  isConfigured(): boolean {
    const config = this.load();
    if (!config) return false;

    // 轻灵助手 provider 不需要 API Key，只需要登录
    if (config.provider === 'qling') {
      // 需要检查 qlingAuth 是否已登录
      // 这里返回 true，实际检查在使用时进行
      return true;
    }

    // Ollama 不需要 API Key
    if (config.provider === 'ollama') {
      return true;
    }

    // 其他 provider 需要 API Key
    return !!config.apiKey;
  }
}

// 导出单例实例
export const apiKeyManager = new APIKeyManager();

// 默认导出类
export default APIKeyManager;

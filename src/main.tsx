import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.tsx'
import { registerBuiltinApps } from './qapps'
import { aiService } from './services'
import './index.css'

// 注册内置应用
registerBuiltinApps()

// 初始化全局 aiService（用于 AppCreator 等组件）
declare global {
  interface Window {
    aiService?: {
      chatStream: (
        prompt: string,
        sessionId: string,
        onChunk: (chunk: string) => void
      ) => Promise<void>;
    };
  }
}

window.aiService = {
  chatStream: async (prompt: string, sessionId: string, onChunk: (chunk: string) => void) => {
    try {
      // 导入配置管理器
      const { apiKeyManager, qlingAI } = await import('./services');

      // 先检查用户配置的 provider
      const config = apiKeyManager.load();
      const userProvider = config?.provider;

      // 如果用户选择的是 qling，或者没有配置任何 provider 但轻灵助手可用，则使用轻灵助手
      if (userProvider === 'qling' || (!userProvider && qlingAI.isAvailable())) {
        if (qlingAI.isAvailable()) {
          const model = config?.model || 'free';
          await qlingAI.chatStream(
            model === 'premium' ? 'premium' : 'free',
            [{ role: 'user', content: prompt }],
            (chunk, _fullText, _meta) => {
              onChunk(chunk);
            },
            undefined,
            ''
          );
          return;
        } else if (userProvider === 'qling') {
          throw new Error('请先登录轻灵助手账号');
        }
      }

      // 使用用户配置的 provider
      if (!config) {
        throw new Error('请先配置 AI 服务或登录轻灵助手账号');
      }

      const { provider, apiKey, model } = config;

      const result = await aiService.chatSimpleStream(
        provider,
        apiKey || '',
        model,
        '',
        [{ role: 'user', content: prompt }],
        (chunk, _fullText, _meta) => {
          onChunk(chunk);
        },
        null,
        8192
      );

      if (!result.success) {
        throw new Error(result.error || '生成失败');
      }
    } catch (error: any) {
      console.error('[window.aiService] chatStream error:', error);
      throw error;
    }
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)

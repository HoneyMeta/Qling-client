import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import * as aiService from './ai-service';

// Store active stream controllers
const activeStreams = new Map<string, AbortController>();

/**
 * Qling Server 流式请求处理
 */
async function* qlingChatStream(options: {
  serverUrl: string;
  accessToken: string;
  mode: 'free' | 'premium';
  messages: any[];
  systemPrompt: string;
  signal?: AbortSignal;
}) {
  const { serverUrl, accessToken, mode, messages, systemPrompt, signal } = options;
  const endpoint = mode === 'premium' ? '/api/ai/chat/premium' : '/api/ai/chat/free';
  const requestId = `qling_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const response = await fetch(`${serverUrl}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      messages,
      systemPrompt,
      requestId,
    }),
    signal,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({})) as { message?: string };
    throw new Error(errorData.message || `请求失败: ${response.status}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        if (data === '[DONE]') continue;

        try {
          const chunk = JSON.parse(data);

          switch (chunk.type) {
            case 'answer_start':
              yield { type: 'content', text: '', fullText };
              break;
            case 'answer':
              fullText += chunk.content;
              yield { type: 'content', text: chunk.content, fullText };
              break;
            case 'done':
              yield { type: 'finish' };
              break;
            case 'error':
              yield { type: 'error', error: chunk.content || '服务器错误' };
              break;
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    }
  }
}

/**
 * Register AI related IPC handlers
 */
export function registerAIHandlers() {

  // Check if provider is supported
  ipcMain.handle('ai-is-provider-supported', async (_event, providerId: string) => {
    if (providerId === 'qling') return true;
    return aiService.isProviderSupported(providerId);
  });

  // Get supported providers list
  ipcMain.handle('ai-get-supported-providers', async () => {
    return ['qling', ...aiService.getSupportedProviders()];
  });

  // Qling 专用流式请求
  ipcMain.handle('qling-chat-stream-start', async (event: IpcMainInvokeEvent, requestId: string, options: any) => {
    const { serverUrl, accessToken, mode, messages, systemPrompt } = options;

    console.log(`[AI IPC] Qling stream start - mode: ${mode}`);

    const abortController = new AbortController();
    activeStreams.set(requestId, abortController);

    try {
      const stream = qlingChatStream({
        serverUrl,
        accessToken,
        mode,
        messages,
        systemPrompt,
        signal: abortController.signal,
      });

      (async () => {
        try {
          for await (const chunk of stream) {
            if (event.sender.isDestroyed()) break;
            event.sender.send('ai-chat-stream-chunk', requestId, chunk);
          }
        } catch (error: any) {
          if (error.name !== 'AbortError' && !event.sender.isDestroyed()) {
            event.sender.send('ai-chat-stream-chunk', requestId, {
              type: 'error',
              error: error.message
            });
          }
        } finally {
          activeStreams.delete(requestId);
          if (!event.sender.isDestroyed()) {
            event.sender.send('ai-chat-stream-end', requestId);
          }
        }
      })();

      return { success: true, requestId };
    } catch (error: any) {
      activeStreams.delete(requestId);
      return { success: false, error: error.message };
    }
  });

  // Start stream chat
  ipcMain.handle('ai-chat-stream-start', async (event: IpcMainInvokeEvent, requestId: string, options: any) => {
    const { provider, apiKey, model, apiHost, messages, maxTokens } = options;

    console.log(`[AI IPC] Stream start - provider: ${provider}, model: ${model}, apiHost: ${apiHost || '(none)'}`);

    if (!aiService.isProviderSupported(provider)) {
      return { success: false, error: `Unsupported Provider: ${provider}` };
    }

    // Create AbortController
    const abortController = new AbortController();
    activeStreams.set(requestId, abortController);

    try {
      // Start stream
      const stream = aiService.chatStream({
        provider,
        apiKey,
        model,
        apiHost,
        messages,
        maxTokens,
        signal: abortController.signal,
      });

      // Handle stream asynchronously
      (async () => {
        try {
          for await (const chunk of stream) {
            if (event.sender.isDestroyed()) {
              break;
            }
            event.sender.send('ai-chat-stream-chunk', requestId, chunk);
          }
        } catch (error: any) {
          if (error.name !== 'AbortError' && !event.sender.isDestroyed()) {
            event.sender.send('ai-chat-stream-chunk', requestId, {
              type: 'error',
              error: error.message
            });
          }
        } finally {
          activeStreams.delete(requestId);
          if (!event.sender.isDestroyed()) {
            event.sender.send('ai-chat-stream-end', requestId);
          }
        }
      })();

      return { success: true, requestId };

    } catch (error: any) {
      activeStreams.delete(requestId);
      return { success: false, error: error.message };
    }
  });

  // Abort stream chat
  ipcMain.handle('ai-chat-stream-abort', async (_event, requestId: string) => {
    const controller = activeStreams.get(requestId);
    if (controller) {
      controller.abort();
      activeStreams.delete(requestId);
      return { success: true };
    }
    return { success: false, error: 'Stream not found' };
  });

  // Non-stream chat
  ipcMain.handle('ai-chat', async (_event, options: any) => {
    const { provider, apiKey, model, apiHost, messages, maxTokens } = options;

    if (!aiService.isProviderSupported(provider)) {
      return { success: false, error: `Unsupported Provider: ${provider}` };
    }

    try {
      let fullText = '';
      let fullReasoning = '';

      const stream = aiService.chatStream({
        provider,
        apiKey,
        model,
        apiHost,
        messages,
        maxTokens,
      });

      for await (const chunk of stream) {
        if (chunk.type === 'content') {
          fullText = chunk.fullText || '';
        } else if (chunk.type === 'thinking') {
          fullReasoning = chunk.reasoning || '';
        }
      }

      return { success: true, content: fullText, reasoning: fullReasoning };

    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });
}

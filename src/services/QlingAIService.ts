// 杞荤伒鍔╂墜 AI 鏈嶅姟
// 杩佺Щ鑷? ai-desktop-assistant/src/scripts/qling-ai-service.js

import { qlingAuth } from './QlingAuth';
import type { AIMessage, AIMessageContent } from '../types';

interface QlingChatResult {
  message: string;
  imageDescription: string;
  toolCall: null;
  action: null;
}

interface StreamChunkMeta {
  type: string;
  content?: string;
  imageDescription?: string;
  answer?: string;
}

type OnChunkCallback = (chunk: string, fullText: string, meta: StreamChunkMeta) => void;

interface StreamHandler {
  onChunk: (chunk: any) => void;
  onEnd: () => void;
}

class QlingAIService {
  private activeRequests = new Map<string, StreamHandler>();
  private requestCounter = 0;
  private _listenersSetup = false;

  constructor() {
    this._setupListeners();
  }

  /**
   * 璁剧疆 IPC 鐩戝惉鍣?   */
  private _setupListeners(): void {
    if (this._listenersSetup) return;
    if (!window.electronAPI) return;

    // 鐩戝惉娴佸紡 chunk
    window.electronAPI.onAiChatStreamChunk((requestId: string, chunk: any) => {
      const handler = this.activeRequests.get(requestId);
      if (handler) {
        handler.onChunk(chunk);
      }
    });

    // 鐩戝惉娴佸紡缁撴潫
    window.electronAPI.onAiChatStreamEnd((requestId: string) => {
      const handler = this.activeRequests.get(requestId);
      if (handler) {
        handler.onEnd();
        this.activeRequests.delete(requestId);
      }
    });

    this._listenersSetup = true;
  }

  /**
   * 鐢熸垚璇锋眰 ID
   */
  private _generateRequestId(): string {
    return `qling_${Date.now()}_${++this.requestCounter}`;
  }

  /**
   * 妫€鏌ユ槸鍚﹀彲浠ヤ娇鐢ㄨ交鐏靛姪鎵嬫湇鍔?   */
  isAvailable(): boolean {
    return qlingAuth.isLoggedIn();
  }

  /**
   * 鑾峰彇鏈嶅姟鍣?URL
   */
  getServerUrl(): string {
    return qlingAuth.getServerUrl() || import.meta.env.VITE_API_URL || 'http://localhost:4000';
  }

  /**
   * 鏋勫缓娑堟伅鍐呭 - 缁熶竴澶勭悊鏂囨湰鍜屽浘鐗?   */
  private _buildMessageContent(content: string | AIMessageContent[]): string | AIMessageContent[] {
    // 濡傛灉鏄瓧绗︿覆锛岀洿鎺ヨ繑鍥?    if (typeof content === 'string') {
      return content;
    }

    // 濡傛灉鏄暟缁勶紙澶氭ā鎬佸唴瀹癸級锛岀‘淇濇牸寮忔纭?    if (Array.isArray(content)) {
      return content.map(part => {
        if (part.type === 'text') {
          return { type: 'text' as const, text: part.text || '' };
        }
        if (part.type === 'image_url' && part.image_url?.url) {
          return {
            type: 'image_url' as const,
            image_url: { url: part.image_url.url }
          };
        }
        // 澶勭悊 Gemini 鏍煎紡鐨勫浘鐗?        if ((part as any).type === 'image' && (part as any).source?.data) {
          const mimeType = (part as any).source.media_type || 'image/png';
          return {
            type: 'image_url' as const,
            image_url: { url: `data:${mimeType};base64,${(part as any).source.data}` }
          };
        }
        return part;
      });
    }

    return content;
  }

  /**
   * 鏋勫缓璇锋眰娑堟伅鏁扮粍
   */
  private _buildMessages(messages: AIMessage[]): AIMessage[] {
    return messages.map(msg => ({
      role: msg.role,
      content: this._buildMessageContent(msg.content)
    }));
  }

  /**
   * 娴佸紡鑱婂ぉ璇锋眰 - 閫氳繃 Electron IPC
   */
  async chatStream(
    mode: 'free' | 'premium',
    messages: AIMessage[],
    onChunk: OnChunkCallback | undefined,
    signal: AbortSignal | undefined,
    systemPrompt: string
  ): Promise<QlingChatResult> {
    if (!this.isAvailable()) {
      throw new Error('璇峰厛鐧诲綍杞荤伒鍔╂墜璐﹀彿');
    }

    const requestId = this._generateRequestId();
    const serverUrl = this.getServerUrl();
    const accessToken = qlingAuth.getAccessToken();

    // 鏋勫缓璇锋眰娑堟伅
    const formattedMessages = this._buildMessages(messages);

    // 璋冭瘯鏃ュ織
    console.log('[杞荤伒鍔╂墜] chatStream called:', {
      mode,
      messageCount: messages.length,
      messagesPreview: formattedMessages.map(m => ({
        role: m.role,
        contentType: typeof m.content,
        isArray: Array.isArray(m.content),
        hasImage: Array.isArray(m.content) && m.content.some((p: any) => p.type === 'image_url'),
      })),
    });

    let fullText = '';
    let imageDescription = '';

    return new Promise(async (resolve, reject) => {
      // 璁剧疆澶勭悊鍣?      this.activeRequests.set(requestId, {
        onChunk: (chunk: any) => {
          switch (chunk.type) {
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
          resolve({
            message: fullText,
            imageDescription,
            toolCall: null,
            action: null,
          });
        }
      });

      // 澶勭悊涓淇″彿
      if (signal) {
        signal.addEventListener('abort', () => {
          window.electronAPI?.aiChatStreamAbort(requestId);
          this.activeRequests.delete(requestId);
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }

      // 閫氳繃 IPC 鍙戣捣璇锋眰
      try {
        const result = await window.electronAPI?.qlingChatStreamStart(requestId, {
          serverUrl,
          accessToken,
          mode,
          messages: formattedMessages,
          systemPrompt,
        });

        if (!result?.success) {
          this.activeRequests.delete(requestId);
          reject(new Error(result?.error || '璇锋眰澶辫触'));
        }
      } catch (e: any) {
        this.activeRequests.delete(requestId);
        reject(e);
      }
    });
  }

  /**
   * 鑾峰彇 AI 浣跨敤閲?   */
  async getUsage(): Promise<any> {
    if (!this.isAvailable()) {
      return null;
    }

    try {
      const data = await qlingAuth.getAIUsage();
      return data.data;
    } catch (e) {
      console.error('鑾峰彇浣跨敤閲忓け璐?', e);
      return null;
    }
  }
}

// 瀵煎嚭鍗曚緥瀹炰緥
export const qlingAI = new QlingAIService();

// 榛樿瀵煎嚭绫?export default QlingAIService;


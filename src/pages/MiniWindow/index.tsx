// 迷你窗口组件

import { useState, useRef, useEffect, useCallback } from 'react';
import { providersManager, chatStorage } from '../../services';
import { markdownRenderer, t } from '../../utils';
import './MiniWindow.css';

// 统一使用 'ai-chat' 作为 agentId，与主窗口同步
const AGENT_ID = 'ai-chat';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
}

interface AIPreset {
  id: string;
  type: 'builtin' | 'custom';
  name: string;
  icon: string;
  systemPrompt: string;
}

const BUILTIN_PRESETS: AIPreset[] = [
  { id: 'default', type: 'builtin', name: '默认助手', icon: '🤖', systemPrompt: 'You are a helpful AI assistant. Please respond in Chinese.' },
  { id: 'doctor', type: 'builtin', name: '医生', icon: '👨‍⚕️', systemPrompt: 'You are a professional medical consultant. Please respond in Chinese.' },
  { id: 'lawyer', type: 'builtin', name: '律师', icon: '⚖️', systemPrompt: 'You are a legal consultant. Please respond in Chinese.' },
  { id: 'tutor', type: 'builtin', name: '习题解答', icon: '📚', systemPrompt: 'You are a helpful tutor. Please respond in Chinese.' },
  { id: 'english', type: 'builtin', name: '英语老师', icon: '🇬🇧', systemPrompt: 'You are an English teacher. Please respond in Chinese when explaining.' },
  { id: 'psychologist', type: 'builtin', name: '心理咨询师', icon: '🧠', systemPrompt: 'You are an empathetic listener. Please respond in Chinese.' },
];

export function MiniWindow() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [currentAI, setCurrentAI] = useState<AIPreset>(BUILTIN_PRESETS[0]);
  const [showAIDropdown, setShowAIDropdown] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [reasoningEnabled, setReasoningEnabled] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, []);

  // 加载最近的会话
  const loadRecentConversation = useCallback(async () => {
    try {
      const conversations = await chatStorage.getConversations();
      // 找到 ai-chat 的最近对话
      const recentConv = conversations.find(c => c.agentId === AGENT_ID);

      if (recentConv) {
        setConversationId(recentConv.id);
        const storedMessages = await chatStorage.getMessages(recentConv.id);
        const formattedMessages: Message[] = storedMessages.map(m => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          content: typeof m.content === 'string' ? m.content : '',
          imageUrl: undefined as string | undefined
        }));
        setMessages(formattedMessages);
        if (formattedMessages.length > 0) {
          setIsExpanded(true);
        }
        setTimeout(scrollToBottom, 100);
      }
    } catch (e) {
      console.error('加载对话历史失败:', e);
    }
  }, [scrollToBottom]);

  // 初始化时加载最近会话
  useEffect(() => {
    loadRecentConversation();
  }, [loadRecentConversation]);

  // 监听主窗口更新
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ai_chat_update') {
        // 主窗口发送了消息，重新加载对话
        loadRecentConversation();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [loadRecentConversation]);

  // 加载 AI 选择
  useEffect(() => {
    const saved = localStorage.getItem('mini-window-selected-ai');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const preset = BUILTIN_PRESETS.find(p => p.id === parsed.id);
        if (preset) setCurrentAI(preset);
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // 保存 AI 选择
  useEffect(() => {
    localStorage.setItem('mini-window-selected-ai', JSON.stringify(currentAI));
  }, [currentAI]);

  // 监听截图 - 直接发送图片进行分析
  const screenshotHandlerRef = useRef<((imageDataUrl: string) => Promise<void>) | null>(null);

  useEffect(() => {
    if (!window.electronAPI?.onScreenshotToAnalyze) return;

    // 如果已经有处理器，不重复注册
    if (screenshotHandlerRef.current) return;

    const handleScreenshotAnalyze = async (imageDataUrl: string) => {
      // 设置状态用于显示
      setPendingImage(imageDataUrl);
      setInputValue('请分析这张图片');
      setIsExpanded(true);

      // 直接发送消息，传入图片参数
      const text = '请分析这张图片';
      const userMsgId = `screenshot-user-${Date.now()}`;
      const assistantMsgId = `screenshot-assistant-${Date.now()}`;

      // 添加用户消息
      const userMessage: Message = {
        id: userMsgId,
        role: 'user',
        content: text,
        imageUrl: imageDataUrl
      };
      setMessages(prev => [...prev, userMessage]);
      setPendingImage(null);
      setInputValue('');

      // 创建会话
      let convId: string | null = null;
      try {
        const conv = await chatStorage.createConversation(
          text.substring(0, 20) || 'AI Chat',
          AGENT_ID
        );
        convId = conv.id;
        setConversationId(convId);
      } catch (e) {
        console.error('创建会话失败:', e);
      }

      // 保存用户消息
      if (convId) {
        try {
          await chatStorage.addMessage(convId, {
            role: 'user',
            content: text
          });
        } catch (e) {
          console.error('保存消息失败:', e);
        }
      }

      // 开始生成
      setIsGenerating(true);
      setMessages(prev => [...prev, {
        id: assistantMsgId,
        role: 'assistant',
        content: ''
      }]);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const userMsgObj = {
          role: 'user',
          content: [
            { type: 'text', text: text },
            { type: 'image_url', image_url: { url: imageDataUrl } }
          ]
        };

        const apiMessages = [
          { role: 'system', content: BUILTIN_PRESETS[0].systemPrompt },
          userMsgObj
        ];

        let fullResponse = '';

        await providersManager.chatCompletion({
          messages: apiMessages,
          stream: true,
          onUpdate: (chunk: string) => {
            fullResponse += chunk;
            setMessages(prev => prev.map(m =>
              m.id === assistantMsgId ? { ...m, content: fullResponse } : m
            ));
          },
          signal: abortController.signal
        });

        // 保存助手消息
        if (convId) {
          try {
            await chatStorage.addMessage(convId, {
              role: 'assistant',
              content: fullResponse
            });
          } catch (e) {
            console.error('保存消息失败:', e);
          }
        }

        // 通知主窗口更新
        localStorage.setItem('ai_chat_update', Date.now().toString());

      } catch (error: any) {
        if (error.name !== 'AbortError') {
          setMessages(prev => prev.map(m =>
            m.id === assistantMsgId ? { ...m, content: `错误: ${error.message}` } : m
          ));
        }
      } finally {
        setIsGenerating(false);
        abortControllerRef.current = null;
      }
    };

    screenshotHandlerRef.current = handleScreenshotAnalyze;
    window.electronAPI.onScreenshotToAnalyze(handleScreenshotAnalyze);
  }, []);

  // 隐藏窗口
  const hideWindow = useCallback(() => {
    window.electronAPI?.hideMiniWindow?.();
  }, []);

  // 打开主窗口
  const openMainWindow = useCallback(() => {
    window.electronAPI?.openMainWindow?.();
  }, []);

  // 截图
  const startScreenshot = useCallback(() => {
    window.electronAPI?.startScreenshot?.();
  }, []);

  // 清空对话
  const clearChat = useCallback(() => {
    setMessages([]);
    setPendingImage(null);
    setIsExpanded(false);
    setConversationId(null);
  }, []);

  // 处理粘贴
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            setPendingImage(event.target?.result as string);
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  }, []);

  // 处理文件选择
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPendingImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  }, []);

  // 移除图片
  const removeImage = useCallback(() => {
    setPendingImage(null);
  }, []);

  // 发送消息 - 支持直接传入图片参数
  const handleSend = useCallback(async (overrideImage?: string) => {
    const text = inputValue.trim();
    const imageToSend = overrideImage || pendingImage;
    if (!text && !imageToSend) return;

    setIsExpanded(true);
    setInputValue('');

    // 使用唯一ID
    const userMsgId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const assistantMsgId = `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // 添加用户消息
    const userMessage: Message = {
      id: userMsgId,
      role: 'user',
      content: text,
      imageUrl: imageToSend || undefined
    };
    setMessages(prev => [...prev, userMessage]);
    setPendingImage(null);

    // 创建会话 - 使用统一的 AGENT_ID 与主窗口同步
    let convId = conversationId;
    if (!convId) {
      try {
        const conv = await chatStorage.createConversation(
          text.substring(0, 20) || 'AI Chat',
          AGENT_ID
        );
        convId = conv.id;
        setConversationId(convId);
      } catch (e) {
        console.error('创建会话失败:', e);
      }
    }

    // 保存用户消息
    if (convId) {
      try {
        await chatStorage.addMessage(convId, {
          role: 'user',
          content: text
        });
      } catch (e) {
        console.error('保存消息失败:', e);
      }
    }

    // 开始生成
    setIsGenerating(true);
    setMessages(prev => [...prev, {
      id: assistantMsgId,
      role: 'assistant',
      content: ''
    }]);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const history = messages.slice(-10).map(m => ({
        role: m.role,
        content: m.content
      }));

      // 构建用户消息 - 确保格式正确且可序列化
      let userMsgObj: any = { role: 'user', content: text };
      if (imageToSend) {
        userMsgObj = {
          role: 'user',
          content: [
            { type: 'text', text: text || '请分析这张图片' },
            { type: 'image_url', image_url: { url: String(imageToSend) } }
          ]
        };
      }

      const apiMessages = [
        { role: 'system', content: currentAI.systemPrompt },
        ...history,
        userMsgObj
      ];

      let fullResponse = '';

      await providersManager.chatCompletion({
        messages: apiMessages,
        stream: true,
        onUpdate: (chunk: string) => {
          fullResponse += chunk;
          setMessages(prev => prev.map(m =>
            m.id === assistantMsgId ? { ...m, content: fullResponse } : m
          ));
          scrollToBottom();
        },
        signal: abortControllerRef.current?.signal
      });

      // 保存助手消息
      if (convId) {
        try {
          await chatStorage.addMessage(convId, {
            role: 'assistant',
            content: fullResponse
          });
        } catch (e) {
          console.error('保存消息失败:', e);
        }
      }

      // 通知主窗口更新
      localStorage.setItem('ai_chat_update', Date.now().toString());

    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setMessages(prev => prev.map(m =>
          m.id === assistantMsgId ? { ...m, content: `错误: ${error.message}` } : m
        ));
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  }, [inputValue, pendingImage, messages, currentAI, conversationId, scrollToBottom]);

  // 停止生成
  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  // 处理键盘事件
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating) {
        handleSend();
      }
    }
    if (e.key === 'Escape') {
      hideWindow();
    }
  }, [isGenerating, handleSend, hideWindow]);

  // 复制文本
  const copyText = useCallback((content: string) => {
    navigator.clipboard.writeText(content).then(() => {
      // 可以添加提示
    });
  }, []);

  // 选择 AI
  const selectAI = useCallback((preset: AIPreset) => {
    setCurrentAI(preset);
    setShowAIDropdown(false);
    clearChat();
  }, [clearChat]);

  // 获取模型能力
  const capabilities = providersManager.getCurrentModelCapabilities();

  return (
    <div className="mini-window">
      <div className={`mini-card ${isExpanded ? 'expanded' : ''}`}>
        {/* 收起状态下的关闭按钮 */}
        <button className="mini-close-compact" onClick={hideWindow} title={t('close') || '关闭'}>
          ✕
        </button>

        {/* 头部工具栏 - 展开时显示 */}
        <div className="mini-header">
          <div className="mini-header-left">
            <button
              className="mini-model-btn"
              onClick={() => setShowAIDropdown(!showAIDropdown)}
            >
              <span className="model-icon">{currentAI.icon}</span>
              <span className="model-name">{currentAI.name}</span>
              <span className="model-arrow">▼</span>
            </button>
          </div>
          <div className="mini-header-right">
            <button className="mini-btn" onClick={clearChat} title={t('clear_chat') || '清空'}>
              🗑️
            </button>
            <button className="mini-btn" onClick={openMainWindow} title={t('open_main_window') || '展开'}>
              ↗️
            </button>
            <button className="mini-btn close" onClick={hideWindow} title={t('close') || '关闭'}>
              ✕
            </button>
          </div>
        </div>

        {/* AI 选择下拉 */}
        {showAIDropdown && isExpanded && (
          <div className="mini-ai-dropdown">
            <div className="mini-ai-section">
              <div className="mini-ai-title">{t('agent_preset_builtin') || '内置预设'}</div>
              {BUILTIN_PRESETS.map(preset => (
                <div
                  key={preset.id}
                  className={`mini-ai-item ${currentAI.id === preset.id ? 'active' : ''}`}
                  onClick={() => selectAI(preset)}
                >
                  <span className="mini-ai-icon">{preset.icon}</span>
                  <span className="mini-ai-name">{preset.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 聊天区域 - 始终渲染，通过CSS控制显示 */}
        <div className="mini-chat" ref={chatRef}>
          {messages.map(msg => (
            <div key={msg.id} className={`chat-message ${msg.role}`}>
              {msg.imageUrl && (
                <img className="message-image" src={msg.imageUrl} alt="" />
              )}
              {msg.role === 'user' ? (
                <div className="message-content">
                  {msg.content}
                </div>
              ) : (
                <div
                  className="message-content"
                  dangerouslySetInnerHTML={{ __html: markdownRenderer.render(msg.content) || '<span class="loading-dots"><span></span><span></span><span></span></span>' }}
                />
              )}
              {msg.role === 'assistant' && msg.content && (
                <div className="message-actions">
                  <button
                    className="msg-action-btn"
                    onClick={() => copyText(msg.content)}
                    title={t('copy') || '复制'}
                  >
                    📋
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 图片预览 */}
        {pendingImage && (
          <div className="image-preview show">
            <img src={pendingImage} alt="" />
            <button className="remove-image-btn" onClick={removeImage}>✕</button>
          </div>
        )}

        {/* 输入区域 */}
        <div className="mini-input-area">
          <div className="mini-input-box">
            <textarea
              ref={inputRef}
              className="mini-input"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={t('mini_placeholder') || '和AI助手说点什么...'}
              rows={1}
            />
            <div className="mini-input-row">
              <div className="mini-toolbar">
                {capabilities.vision && (
                  <>
                    <button
                      className="toolbar-btn"
                      onClick={() => fileInputRef.current?.click()}
                      title={t('attach') || '附件'}
                    >
                      📎
                    </button>
                    <button
                      className="toolbar-btn"
                      onClick={startScreenshot}
                      title={t('screenshot') || '截图'}
                    >
                      📷
                    </button>
                  </>
                )}
                {capabilities.webSearch && (
                  <button
                    className={`toolbar-btn ${webSearchEnabled ? 'active' : ''}`}
                    onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                    title={t('web_search') || '联网搜索'}
                  >
                    🌐
                  </button>
                )}
                {capabilities.reasoning && !capabilities.isNativeReasoning && (
                  <button
                    className={`toolbar-btn ${reasoningEnabled ? 'active' : ''}`}
                    onClick={() => setReasoningEnabled(!reasoningEnabled)}
                    title={t('deep_thinking') || '深度思考'}
                  >
                    🧠
                  </button>
                )}
              </div>

              <button
                className={`mini-send-btn ${isGenerating ? 'loading' : ''}`}
                onClick={isGenerating ? stopGeneration : () => handleSend()}
              >
                {isGenerating ? '⏹' : '➤'}
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
        </div>

        {/* 底部提示 */}
        <div className="mini-footer">
          {t('ai_content_note') || '内容由AI生成，仅供参考'}
        </div>
      </div>
    </div>
  );
}

export default MiniWindow;

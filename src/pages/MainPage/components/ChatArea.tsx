// 聊天区域组件

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../../../contexts';
import { markdownRenderer } from '../../../utils';
import { aiService, chatStorage, toolExecutor } from '../../../services';
import { t } from '../../../utils';
import type { Conversation } from '../../../types';
import './ChatArea.css';

/**
 * 清理AI消息内容，移除 ===ACTION===, ===TOOL=== 等标记及其后的JSON
 */
function cleanAIMessageContent(content: string): string {
  if (!content) return content;

  // 移除 ===ACTION===, ===TOOL=== 标记及其后的内容
  const markers = ['===ACTION===', '===TOOL==='];
  let cleanedContent = content;

  for (const marker of markers) {
    const markerIndex = cleanedContent.indexOf(marker);
    if (markerIndex !== -1) {
      cleanedContent = cleanedContent.substring(0, markerIndex).trim();
    }
  }

  // 移除末尾可能的不完整标记（如 ===ACT 或 ===TO）
  cleanedContent = cleanedContent.replace(/={1,3}(T(O(O(L)?)?)?|A(C(T(I(O(N)?)?)?)?)?)?={0,3}$/g, '');

  // 移除末尾可能的不完整JSON
  cleanedContent = cleanedContent.replace(/\{"type"[\s\S]*$/g, '');

  return cleanedContent.trim();
}

/**
 * 解析消息中的 ACTION 控件
 */
function parseActionFromContent(content: string): { cleanContent: string; action: any | null } {
  // 使用 [\s\S] 来匹配包括换行符在内的所有字符
  const actionMatch = content.match(/<!--ACTION:([\s\S]*?)-->/);
  if (actionMatch) {
    try {
      const action = JSON.parse(actionMatch[1]);
      const cleanContent = content.replace(/<!--ACTION:[\s\S]*?-->/, '').trim();
      console.log('[ChatArea] 解析 ACTION 成功:', action);
      return { cleanContent, action };
    } catch (e) {
      console.error('[ChatArea] 解析 ACTION 失败:', e, 'JSON:', actionMatch[1]?.substring(0, 200));
    }
  }
  return { cleanContent: content, action: null };
}

interface ActionControl {
  type: string;
  label?: string;
  options?: Array<{ value: string; text: string; style?: string }>;
}

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: number;
  action?: { controls: ActionControl[] } | null;
}

interface Attachment {
  type: 'image' | 'file';
  name: string;
  data: string;
  mimeType?: string;
}

export function ChatArea() {
  const { currentAppId, closeApp, initializeApp, apps } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  console.log('[ChatArea] Component rendered:', { currentAppId, messagesCount: messages.length });

  const messagesRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const initializedAppRef = useRef<string | null>(null); // 跟踪已初始化的应用

  // 拖拽调整面板大小的状态
  const [chatPanelFlex, setChatPanelFlex] = useState(35); // 聊天面板的 flex 值（百分比）
  const isDraggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartFlexRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // 获取当前应用的 manifest
  const currentAppManifest = apps.find(app => app.id === currentAppId);
  const shouldShowHistory = !currentAppManifest?.noHistory;
  // AI对话应用不需要控件区域和拖拽条
  const needsControlsArea = currentAppId !== 'ai-chat';

  // 拖拽处理函数
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingRef.current = true;
    dragStartYRef.current = e.clientY;
    dragStartFlexRef.current = chatPanelFlex;
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
  }, [chatPanelFlex]);

  // 监听全局鼠标事件进行拖拽
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !containerRef.current) return;

      const containerHeight = containerRef.current.offsetHeight;
      const deltaY = e.clientY - dragStartYRef.current;
      // 向下拖拽增加 flex，向上拖拽减少 flex
      const deltaPercent = (deltaY / containerHeight) * 100;
      const newFlex = Math.min(70, Math.max(15, dragStartFlexRef.current + deltaPercent));
      setChatPanelFlex(newFlex);
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, []);

  // 加载会话列表
  const loadConversationList = useCallback(async () => {
    try {
      const allConversations = await chatStorage.getConversations();
      // 过滤当前应用的会话
      const appConversations = allConversations.filter(c => c.agentId === currentAppId);
      setConversations(appConversations);
    } catch (e) {
      console.error('加载会话列表失败:', e);
    }
  }, [currentAppId]);

  // 加载指定会话的消息
  const loadMessages = useCallback(async (convId: string) => {
    try {
      const storedMessages = await chatStorage.getMessages(convId);
      const formattedMessages: Message[] = storedMessages.map(m => ({
        id: m.id,
        content: typeof m.content === 'string' ? m.content : '',
        isUser: m.role === 'user',
        timestamp: m.timestamp
      }));
      setMessages(formattedMessages);
      setConversationId(convId);
      setTimeout(scrollToBottom, 100);
    } catch (e) {
      console.error('加载消息失败:', e);
    }
  }, [scrollToBottom]);

  // 加载最近的对话
  const loadRecentConversation = useCallback(async () => {
    await loadConversationList();
    try {
      const allConversations = await chatStorage.getConversations();
      // 找到当前 agentId 的最近对话
      const recentConv = allConversations.find(c => c.agentId === currentAppId);

      if (recentConv) {
        await loadMessages(recentConv.id);
      }
    } catch (e) {
      console.error('加载对话历史失败:', e);
    }
  }, [currentAppId, loadConversationList, loadMessages]);

  // 切换会话
  const switchConversation = useCallback(async (convId: string) => {
    if (convId === conversationId) return;
    await loadMessages(convId);
  }, [conversationId, loadMessages]);

  // 新建对话
  const createNewChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    aiService.clearHistory();
  }, []);

  // 监听小窗更新
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ai_chat_update') {
        // 小窗发送了消息，重新加载对话
        loadRecentConversation();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [loadRecentConversation]);

  // 监听自定义应用的返回按钮
  useEffect(() => {
    const handleCloseQApp = () => {
      closeApp();
    };
    window.addEventListener('close-qapp', handleCloseQApp);
    return () => window.removeEventListener('close-qapp', handleCloseQApp);
  }, [closeApp]);

  // 添加消息到 UI
  const addMessageToUI = useCallback((content: string, isUser: boolean) => {
    const message: Message = {
      id: Date.now().toString(),
      content,
      isUser,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, message]);
    setTimeout(scrollToBottom, 0);
    return message.id;
  }, [scrollToBottom]);

  // 更新消息
  const updateMessage = useCallback((id: string, content: string) => {
    setMessages(prev =>
      prev.map(msg => (msg.id === id ? { ...msg, content } : msg))
    );
  }, []);

  // 发送消息的核心逻辑（可直接传入消息文本）
  const sendMessage = useCallback(async (text: string, currentAttachments: Attachment[] = []) => {
    if (!text && currentAttachments.length === 0) return;
    if (isGenerating) return;

    console.log('[ChatArea] sendMessage called:', { text, currentAppId, attachments: currentAttachments });

    // 添加用户消息到 UI
    addMessageToUI(text, true);
    setInputValue('');
    setIsGenerating(true);

    // 创建或获取会话
    let convId = conversationId;
    if (!convId) {
      try {
        const conv = await chatStorage.createConversation(
          text.substring(0, 20) || 'AI Chat',
          currentAppId || 'ai-chat'
        );
        convId = conv.id;
        setConversationId(convId);
        console.log('[ChatArea] Created conversation:', convId);
      } catch (e) {
        console.error('创建会话失败:', e);
      }
    }

    // 保存用户消息到存储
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

    // 创建 AI 消息占位
    const aiMessageId = addMessageToUI('', false);
    console.log('[ChatArea] Created AI message placeholder:', aiMessageId);

    // 创建 AbortController
    abortControllerRef.current = new AbortController();

    let fullResponse = '';
    const MAX_TOOL_ITERATIONS = 10; // 最大工具调用次数，防止无限循环

    try {
      console.log('[ChatArea] Calling aiService.chatStream...');

      let currentPrompt = text;
      let iteration = 0;
      let toolExecutionLog = ''; // 累积工具执行日志

      // 多步工具调用循环
      while (iteration < MAX_TOOL_ITERATIONS) {
        iteration++;
        console.log(`[ChatArea] 迭代 ${iteration}/${MAX_TOOL_ITERATIONS}`);

        let iterationResponse = '';
        const result = await aiService.chatStream(
          currentPrompt,
          currentAppId as any,
          (_chunk, full) => {
            iterationResponse = full;
            // 显示当前响应 + 之前的工具执行日志
            const displayContent = toolExecutionLog + cleanAIMessageContent(full);
            updateMessage(aiMessageId, displayContent);
            scrollToBottom();
          },
          abortControllerRef.current.signal,
          iteration === 1 ? currentAttachments : [], // 只在第一次迭代时传递附件
          {}
        );

        fullResponse = iterationResponse;
        console.log(`[ChatArea] 迭代 ${iteration} 完成:`, fullResponse.substring(0, 200));

        // 检查是否有工具调用
        if (result.toolCall) {
          console.log('[ChatArea] 检测到工具调用:', result.toolCall);

          // 更新显示：添加工具执行状态
          const cleanedResponse = cleanAIMessageContent(fullResponse);
          toolExecutionLog += (cleanedResponse ? cleanedResponse + '\n\n' : '') + `🔧 正在执行: ${result.toolCall.tool}...\n`;
          updateMessage(aiMessageId, toolExecutionLog);
          scrollToBottom();

          // 给 React 一个渲染的机会，避免 UI 卡死
          await new Promise(resolve => setTimeout(resolve, 50));

          try {
            const toolResult = await toolExecutor.execute(result.toolCall);
            console.log('[ChatArea] 工具执行结果:', toolResult);
            console.log('[ChatArea] 工具执行成功:', toolResult.success);
            console.log('[ChatArea] 工具返回内容:', typeof toolResult.result === 'string' ? toolResult.result.substring(0, 500) : toolResult.result);

            if (!toolResult.success) {
              // 工具执行返回失败
              console.error('[ChatArea] 工具执行返回失败:', toolResult.error);
              toolExecutionLog = toolExecutionLog.replace(
                `🔧 正在执行: ${result.toolCall.tool}...`,
                `❌ ${result.toolCall.tool} 执行失败: ${toolResult.error}`
              );
              updateMessage(aiMessageId, toolExecutionLog);

              currentPrompt = `工具 ${result.toolCall.tool} 执行失败: ${toolResult.error}\n\n请直接使用 ===TOOL=== 格式尝试其他方式，或者直接告知用户无法完成该操作。`;
              continue;
            }

            // 更新工具执行日志
            toolExecutionLog = toolExecutionLog.replace(
              `🔧 正在执行: ${result.toolCall.tool}...`,
              `✅ ${result.toolCall.tool} 执行完成`
            );
            toolExecutionLog += '\n';
            updateMessage(aiMessageId, toolExecutionLog);

            // 构建下一轮的 prompt，包含工具执行结果
            const resultPreview = typeof toolResult.result === 'string'
              ? toolResult.result.substring(0, 2000)
              : JSON.stringify(toolResult.result).substring(0, 2000);

            currentPrompt = `工具 ${result.toolCall.tool} 执行完成。

执行结果:
${resultPreview}

请根据上述结果继续完成用户的任务。
- 如果任务还没完成，请直接使用 ===TOOL=== 格式调用下一个工具继续执行
- 如果任务已完成，请直接给用户清晰完整的回答
- 不要让用户点击按钮来继续，除非确实需要用户做选择`;

            // 继续下一轮迭代
            continue;
          } catch (toolError: any) {
            console.error('[ChatArea] 工具执行失败:', toolError);
            toolExecutionLog = toolExecutionLog.replace(
              `🔧 正在执行: ${result.toolCall.tool}...`,
              `❌ ${result.toolCall.tool} 执行失败: ${toolError.message}`
            );
            updateMessage(aiMessageId, toolExecutionLog);

            // 工具执行失败，让 AI 知道并尝试其他方式
            currentPrompt = `工具 ${result.toolCall.tool} 执行失败: ${toolError.message}\n\n请直接使用 ===TOOL=== 格式尝试其他方式，或者直接告知用户无法完成该操作（不要说"让我尝试"之类的话，要么调用工具要么直接回答）。`;
            continue;
          }
        } else {
          // 没有工具调用，AI 给出了最终回答
          console.log('[ChatArea] 无工具调用，迭代结束');
          console.log('[ChatArea] 检查 ACTION:', result.action);

          // 显示最终回答（包含之前的工具执行日志）
          const finalDisplay = toolExecutionLog + cleanAIMessageContent(fullResponse);
          updateMessage(aiMessageId, finalDisplay);

          // 如果有 ACTION，处理按钮点击
          if (result.action && result.action.controls) {
            console.log('[ChatArea] 检测到 ACTION 控件:', result.action.controls);
            // ACTION 控件会在消息渲染时通过 button-action 事件处理
            // 这里需要把 action 信息存储起来，以便渲染
            // 暂时通过在消息内容中添加特殊标记来传递
            const actionJson = JSON.stringify(result.action);
            const displayWithAction = `${finalDisplay}\n\n<!--ACTION:${actionJson}-->`;
            updateMessage(aiMessageId, displayWithAction);
          }

          // 保存助手消息到存储
          if (convId && finalDisplay) {
            try {
              await chatStorage.addMessage(convId, {
                role: 'assistant',
                content: finalDisplay
              });
              loadConversationList();
            } catch (e) {
              console.error('保存消息失败:', e);
            }
          }
          break; // 退出循环
        }
      }

      if (iteration >= MAX_TOOL_ITERATIONS) {
        console.warn('[ChatArea] 达到最大工具调用次数限制');
        updateMessage(aiMessageId, toolExecutionLog + '\n\n⚠️ 达到最大工具调用次数限制，请重新提问。');
      }

      // 清空附件
      setAttachments([]);
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('AI 响应错误:', error);
        updateMessage(aiMessageId, `错误: ${error.message}`);
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  }, [isGenerating, currentAppId, conversationId, addMessageToUI, updateMessage, scrollToBottom, loadConversationList]);

  // 发送消息（从输入框）
  const handleSend = useCallback(async () => {
    const text = inputValue.trim();
    await sendMessage(text, attachments);
  }, [inputValue, attachments, sendMessage]);

  // 停止生成
  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // 处理键盘事件
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  // 处理文件选择
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const attachment: Attachment = {
          type: file.type.startsWith('image/') ? 'image' : 'file',
          name: file.name,
          data: reader.result as string,
          mimeType: file.type
        };
        setAttachments(prev => [...prev, attachment]);
      };
      reader.readAsDataURL(file);
    });

    // 清空 input
    e.target.value = '';
  }, []);

  // 移除附件
  const removeAttachment = useCallback((index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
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
          reader.onload = () => {
            const attachment: Attachment = {
              type: 'image',
              name: `粘贴的图片_${Date.now()}.png`,
              data: reader.result as string,
              mimeType: file.type
            };
            setAttachments(prev => [...prev, attachment]);
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  }, []);

  // 返回主页
  const handleBack = useCallback(() => {
    closeApp();
  }, [closeApp]);

  // 删除当前对话
  const handleDeleteChat = useCallback(async () => {
    if (conversationId) {
      try {
        await chatStorage.deleteConversation(conversationId);
        await loadConversationList();
      } catch (e) {
        console.error('删除对话失败:', e);
      }
    }
    setMessages([]);
    setConversationId(null);
    aiService.clearHistory();
  }, [conversationId, loadConversationList]);

  // 初始化时聚焦输入框
  useEffect(() => {
    // 延迟聚焦，确保DOM已完全渲染
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 200);
    return () => clearTimeout(focusTimer);
  }, [currentAppId]);

  // 处理来自欢迎页面的待发送消息
  const pendingMessageHandledRef = useRef(false);
  useEffect(() => {
    // 只在 ai-chat 应用且未在生成中时处理
    if (currentAppId === 'ai-chat' && !isGenerating && !pendingMessageHandledRef.current) {
      const pendingMessage = sessionStorage.getItem('pending_ai_message');
      if (pendingMessage) {
        // 标记为已处理，避免重复发送
        pendingMessageHandledRef.current = true;
        // 清除存储的消息
        sessionStorage.removeItem('pending_ai_message');
        // 延迟发送，确保组件已完全初始化
        setTimeout(() => {
          sendMessage(pendingMessage);
        }, 500);
      }
    }
    // 当切换到其他应用时，重置标记
    if (currentAppId !== 'ai-chat') {
      pendingMessageHandledRef.current = false;
    }
  }, [currentAppId, isGenerating, sendMessage]);

  // 当应用切换时重置并初始化
  useEffect(() => {
    // 如果是同一个应用，不需要重新初始化
    if (initializedAppRef.current === currentAppId) {
      return;
    }

    // 重置状态
    setMessages([]);
    setConversationId(null);
    setConversations([]);
    aiService.clearHistory();

    // 如果有当前应用，初始化
    // 注意：对于 AI 对话应用，controlsRef 不会被渲染，所以不需要检查它
    if (currentAppId && messagesRef.current && (controlsRef.current || !needsControlsArea)) {
      // 标记为已初始化
      initializedAppRef.current = currentAppId;

      // 初始化应用 - 对于 ai-chat，传递 null 作为 controlsArea
      initializeApp(currentAppId, messagesRef.current, needsControlsArea ? controlsRef.current : null)
        .then(() => {
          // 初始化完成后再次聚焦输入框
          setTimeout(() => {
            inputRef.current?.focus();
          }, 100);
        });

      // 加载历史（延迟执行，避免与初始化冲突）
      setTimeout(() => {
        loadRecentConversation();
      }, 100);
    } else if (!currentAppId) {
      // 清空已初始化标记
      initializedAppRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentAppId]); // 只依赖 currentAppId

  // 格式化日期
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  if (!currentAppId) {
    console.log('[ChatArea] No currentAppId, returning null');
    return null;
  }

  console.log('[ChatArea] Rendering with currentAppId:', currentAppId);

  return (
    <div className="chat-area">
      {/* 顶部栏 - 跨越整个宽度 */}
      <div className="chat-header">
        <button className="chat-back-btn" onClick={handleBack}>
          ← {t('back')}
        </button>
        <div className="chat-title">
          {/* 应用名称会在这里显示 */}
        </div>
        <button className="chat-clear-btn" onClick={handleDeleteChat} title={t('delete_chat')}>
          🗑️
        </button>
      </div>

      {/* 内容区域 */}
      <div className="chat-content">
        {/* 侧边栏 - 会话历史 */}
        {shouldShowHistory && (
          <div className="chat-sidebar">
            <div className="sidebar-header">
              <button className="btn-new-chat" onClick={createNewChat}>
                <span>+</span>
                <span>{t('new_chat')}</span>
              </button>
            </div>
            <div className="history-list">
              {conversations.map(conv => (
                <div
                  key={conv.id}
                  className={`history-item ${conv.id === conversationId ? 'active' : ''}`}
                  onClick={() => switchConversation(conv.id)}
                >
                  <div className="history-title">{conv.title}</div>
                  <div className="history-date">{formatDate(conv.updated_at)}</div>
                </div>
              ))}
              {conversations.length === 0 && (
                <div className="history-empty">{t('no_history')}</div>
              )}
            </div>
          </div>
        )}

        {/* 主聊天区域 */}
        <div className="chat-main">

        {/* 根据应用类型选择布局 */}
        {needsControlsArea ? (
          // 工具类应用：使用可调整大小的面板组
          <div className="chat-panel-group" ref={containerRef}>
            {/* 消息列表面板 */}
            <div className="chat-panel" style={{ flex: `${chatPanelFlex} 1 0` }}>
              <div className="chat-messages" ref={messagesRef} id="chat-messages">
                {messages.map(msg => (
                  <div key={msg.id} className={`message ${msg.isUser ? 'user' : 'ai'}`}>
                    {!msg.isUser && (
                      <div className="message-avatar">
                        <img src="/src/assets/logo.png" alt="AI" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
                      </div>
                    )}
                    <div className="message-content-wrapper">
                      {msg.isUser ? (
                        <div className="message-content">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="message-content markdown">
                          {(() => {
                            const textContent = cleanAIMessageContent(msg.content).trim();
                            if (textContent) {
                              return <div dangerouslySetInnerHTML={{ __html: markdownRenderer.render(textContent) }} />;
                            } else if (isGenerating) {
                              // 正在生成且内容为空，显示加载动画
                              return (
                                <div className="loading">
                                  <div className="loading-dots">
                                    <span></span><span></span><span></span>
                                  </div>
                                  <span>{t('thinking') || '思考中'}...</span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 调整大小手柄 */}
            <div
              className="panel-resize-handle"
              onMouseDown={handleDragStart}
            />

            {/* 控件区域面板 */}
            <div className="controls-panel" style={{ flex: `${100 - chatPanelFlex} 1 0` }}>
              <div className="controls-area" id="controls-area" ref={controlsRef}></div>
            </div>
          </div>
        ) : (
          // AI对话应用：不使用面板，直接显示消息列表
          <div className="chat-messages-full" ref={messagesRef} id="chat-messages">
            {messages.map(msg => {
              // 解析消息中的 ACTION
              const { cleanContent, action } = parseActionFromContent(msg.content);
              if (!msg.isUser) {
                console.log('[ChatArea] 渲染AI消息:', {
                  id: msg.id,
                  hasAction: !!action,
                  actionControls: action?.controls,
                  contentPreview: msg.content.substring(0, 100),
                  hasActionMarker: msg.content.includes('<!--ACTION:')
                });
              }
              return (
                <div key={msg.id} className={`message ${msg.isUser ? 'user' : 'ai'}`}>
                  {!msg.isUser && (
                    <div className="message-avatar">
                      <img src="/src/assets/logo.png" alt="AI" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
                    </div>
                  )}
                  <div className="message-content-wrapper">
                    {msg.isUser ? (
                      <div className="message-content">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="message-content markdown">
                        {/* 如果有内容则渲染，否则如果有 action 则显示默认提示，否则如果正在生成则显示加载动画 */}
                        {(() => {
                          const textContent = cleanAIMessageContent(cleanContent).trim();
                          if (textContent) {
                            return <div dangerouslySetInnerHTML={{ __html: markdownRenderer.render(textContent) }} />;
                          } else if (action) {
                            return <div style={{ color: 'var(--text-secondary, #64748B)' }}>请选择一个操作：</div>;
                          } else if (isGenerating) {
                            // 正在生成且内容为空，显示加载动画
                            return (
                              <div className="loading">
                                <div className="loading-dots">
                                  <span></span><span></span><span></span>
                                </div>
                                <span>{t('thinking') || '思考中'}...</span>
                              </div>
                            );
                          }
                          return null;
                        })()}
                        {/* 渲染 ACTION 按钮 */}
                        {action && action.controls && (
                          <div className="message-actions">
                            {action.controls.map((control: ActionControl, idx: number) => {
                              console.log('[ChatArea] 渲染控件:', control);
                              // 支持 button 类型控件
                              if (control.type === 'button' && control.options) {
                                return (
                                  <div key={idx} className="action-button-group">
                                    {control.options.map((opt, optIdx) => (
                                      <button
                                        key={optIdx}
                                        className={`action-btn ${opt.style === 'primary' ? 'primary' : opt.style === 'danger' ? 'danger' : ''}`}
                                        onClick={() => {
                                          console.log('[ChatArea] ACTION 按钮点击:', opt.value);
                                          sendMessage(opt.text);
                                        }}
                                      >
                                        {opt.text}
                                      </button>
                                    ))}
                                  </div>
                                );
                              }
                              return null;
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 附件预览 */}
        {attachments.length > 0 && (
          <div className="attachments-preview">
            {attachments.map((att, index) => (
              <div key={index} className="attachment-item">
                {att.type === 'image' ? (
                  <img src={att.data} alt={att.name} />
                ) : (
                  <span className="attachment-file">📄 {att.name}</span>
                )}
                <button
                  className="attachment-remove"
                  onClick={() => removeAttachment(index)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 输入区域 */}
        <div className="chat-input-area">
          <div className="input-toolbar">
            <button
              className="toolbar-btn"
              onClick={() => {
                console.log('[ChatArea] Toolbar button clicked!');
                fileInputRef.current?.click();
              }}
              title={t('attach') || '添加附件'}
            >
              📎
            </button>
            <button
              className={`toolbar-btn ${webSearchEnabled ? 'active' : ''}`}
              onClick={() => {
                console.log('[ChatArea] Web search button clicked!');
                setWebSearchEnabled(prev => !prev);
              }}
              title={t('web_search') || '网络搜索'}
            >
              🌐
            </button>
          </div>

          <textarea
            ref={inputRef}
            className="chat-input"
            value={inputValue}
            onChange={e => {
              console.log('[ChatArea] Input changed:', e.target.value);
              setInputValue(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={t('ai_chat_placeholder') || '输入消息，可粘贴图片...'}
            rows={1}
          />

          {/* 磁盘清理应用的特殊按钮 */}
          {currentAppId === 'disk-cleaner' && (
            <>
              <button
                className="disk-action-btn primary"
                id="btn-analyze"
                disabled
                title={t('disk_btn_analyze') || 'AI分析'}
              >
                {t('disk_btn_analyze') || 'AI分析'}
              </button>
              <button
                className="disk-action-btn danger"
                id="btn-delete"
                disabled
                title={t('disk_btn_delete') || '删除'}
              >
                {t('disk_btn_delete') || '删除'}
              </button>
            </>
          )}

          {isGenerating ? (
            <button className="send-btn stop" onClick={handleStop}>
              ⏹️ {t('stop') || '停止'}
            </button>
          ) : (
            <button
              className="send-btn"
              onClick={(e) => {
                console.log('[ChatArea] Send button clicked!', { inputValue, disabled: !inputValue.trim() && attachments.length === 0 });
                handleSend();
              }}
              disabled={!inputValue.trim() && attachments.length === 0}
            >
              {t('send') || '发送'}
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,.pdf,.txt,.md"
            multiple
            onChange={handleFileSelect}
          />
        </div>
      </div>
      </div>
    </div>
  );
}

export default ChatArea;

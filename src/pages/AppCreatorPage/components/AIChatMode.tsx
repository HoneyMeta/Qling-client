// AI 聊天模式组件

import { useState, useRef, useEffect } from 'react';
import { t } from '../../../utils/i18n';
import { markdownRenderer } from '../../../utils/MarkdownRenderer';
import { useCreator } from '../CreatorContext';
import { extractAppInfo } from '../utils';
import './AIChatMode.css';

export function AIChatMode() {
  const { state, dispatch, generateHtml } = useCreator();
  const [inputValue, setInputValue] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 滚动到底部
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [state.chatHistory]);

  const handleSend = async () => {
    const message = inputValue.trim();
    if (!message || state.isGenerating) return;

    setInputValue('');

    // 添加用户消息
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { content: message, isUser: true } });

    // 判断是首次生成还是修改
    const isModifying = !!state.generatedHtml;

    try {
      const html = await generateHtml(message, isModifying);

      if (html) {
        const appInfo = extractAppInfo(html);
        let successMsg: string;

        if (isModifying) {
          successMsg = t('creator_ui_updated') || '✅ 界面已更新！请查看右侧预览。';
        } else {
          successMsg =
            t('creator_ui_generated', {
              name: appInfo.name || t('creator_app_name'),
              desc: appInfo.description || '',
            }) ||
            `✅ 界面已生成！\n应用名称：${appInfo.name || '未命名'}\n${
              appInfo.description ? `描述：${appInfo.description}` : ''
            }`;
        }

        dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { content: successMsg, isUser: false } });
      }
    } catch (err: any) {
      const actionText = isModifying
        ? t('creator_modify') || '修改'
        : t('creator_generate') || '生成';
      const errorMsg =
        t('creator_generate_failed', { action: actionText, error: err.message }) ||
        `❌ ${actionText}失败：${err.message}`;
      dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { content: errorMsg, isUser: false } });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const welcomeMessage =
    t('creator_welcome') ||
    `👋 你好！我是Q应用创建助手。

告诉我你想创建什么样的应用，我会帮你生成界面。

例如：
• "创建一个待办事项应用"
• "做一个简单的计算器"
• "生成一个天气查询工具"

你也可以上传设计图或描述具体的界面需求。`;

  return (
    <div className="creator-chat-area">
      <div className="creator-chat-messages" ref={messagesRef}>
        {/* 欢迎消息 */}
        {state.chatHistory.length === 0 && (
          <div className="message ai">
            <div 
              className="message-content"
              dangerouslySetInnerHTML={{ __html: markdownRenderer.render(welcomeMessage) }}
            />
          </div>
        )}

        {/* 聊天历史 */}
        {state.chatHistory.map((msg, index) => (
          <div key={index} className={`message ${msg.isUser ? 'user' : 'ai'}`}>
            {msg.isUser ? (
              <div className="message-content">
                {msg.content}
              </div>
            ) : (
              <div
                className="message-content"
                dangerouslySetInnerHTML={{ __html: markdownRenderer.render(msg.content) }}
              />
            )}
          </div>
        ))}

        {/* 生成中状态 */}
        {state.isGenerating && (
          <div className="message ai loading">
            <div className="message-content">
              <div className="ai-thinking-status">
                <div className="thinking-animation">
                  <div className="thinking-dot"></div>
                  <div className="thinking-dot"></div>
                  <div className="thinking-dot"></div>
                </div>
                <div className="thinking-text">
                  <span className="thinking-main">
                    {t('creator_writing_code') || '正在编写代码...'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="creator-chat-input">
        <textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('creator_input_placeholder') || '描述你想要的应用...'}
          rows={2}
          disabled={state.isGenerating}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={state.isGenerating || !inputValue.trim()}
        >
          {state.isGenerating ? t('generating') || '生成中...' : t('send') || '发送'}
        </button>
      </div>
    </div>
  );
}

export default AIChatMode;

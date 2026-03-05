// 计划先行模式组件

import { useState, useRef, useEffect } from 'react';
import { t } from '../../../utils/i18n';
import { markdownRenderer } from '../../../utils/MarkdownRenderer';
import { useCreator } from '../CreatorContext';
import './AIPlanMode.css';

export function AIPlanMode() {
  const { state, dispatch, generatePlan, executePlan, setMode } = useCreator();
  const [inputValue, setInputValue] = useState('');
  const [planMessages, setPlanMessages] = useState<Array<{ content: string; isUser: boolean }>>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [planMessages, streamingContent]);

  const handleSend = async () => {
    const message = inputValue.trim();
    if (!message || state.isGenerating) return;

    setInputValue('');
    setPlanMessages((prev) => [...prev, { content: message, isUser: true }]);
    setStreamingContent('');

    try {
      const plan = await generatePlan(message);

      if (plan) {
        setPlanMessages((prev) => [
          ...prev,
          {
            content: '✅ 计划已生成！请查看右侧的实施计划，确认后点击"确认执行"开始生成界面。',
            isUser: false,
          },
        ]);
      } else {
        setPlanMessages((prev) => [
          ...prev,
          { content: '❌ 生成计划失败，请重试。', isUser: false },
        ]);
      }
    } catch (err: any) {
      setPlanMessages((prev) => [
        ...prev,
        { content: `❌ 生成计划失败：${err.message}`, isUser: false },
      ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleModifyPlan = () => {
    setPlanMessages((prev) => [
      ...prev,
      { content: '请告诉我你想修改哪些部分？', isUser: false },
    ]);
  };

  const handleExecutePlan = async () => {
    if (!state.currentPlan) return;

    dispatch({ type: 'SET_GENERATING', payload: true });
    setPlanMessages((prev) => [
      ...prev,
      { content: '⏳ 正在根据计划生成界面...', isUser: false },
    ]);

    try {
      const html = await executePlan(state.currentPlan);

      if (html) {
        setPlanMessages((prev) => [
          ...prev,
          { content: '✅ 界面已生成！正在切换到预览模式...', isUser: false },
        ]);

        setTimeout(() => {
          setMode('ai-chat');
        }, 1000);
      } else {
        setPlanMessages((prev) => [
          ...prev,
          { content: '❌ 生成失败，请重试。', isUser: false },
        ]);
      }
    } catch (err: any) {
      setPlanMessages((prev) => [
        ...prev,
        { content: `❌ 生成失败：${err.message}`, isUser: false },
      ]);
    }
  };

  const welcomeMessage =
    t('creator_ai_plan_welcome') ||
    `📋 **计划先行模式**

在这个模式下，我会先帮你制定详细的应用开发计划，你确认后再开始生成界面。

请描述你想要创建的应用：`;

  return (
    <div className="creator-plan-mode">
      <div className="plan-chat-area">
        <div className="creator-chat-messages" ref={messagesRef}>
          {/* 欢迎消息 */}
          {planMessages.length === 0 && (
            <div className="message ai">
              <div 
                className="message-content"
                dangerouslySetInnerHTML={{ __html: markdownRenderer.render(welcomeMessage) }}
              />
            </div>
          )}

          {/* 消息历史 */}
          {planMessages.map((msg, index) => (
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
                      {t('creator_making_plan') || '正在制定计划...'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="creator-chat-input">
          <textarea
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
            {t('send') || '发送'}
          </button>
        </div>
      </div>

      <div className="plan-preview-area">
        <div className="plan-header">
          <h4>{t('creator_plan_title') || '实施计划'}</h4>
        </div>

        <div className="plan-container">
          {state.currentPlan ? (
            <div className="plan-content">
              <div className="plan-header-info">
                <h3>{state.currentPlan.appName || '未命名应用'}</h3>
                <p>{state.currentPlan.appDesc || ''}</p>
              </div>

              <div className="plan-section">
                <h4>📋 功能清单</h4>
                <ul className="plan-features">
                  {(state.currentPlan.features || []).map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="plan-section">
                <h4>🎨 界面布局</h4>
                <p>{state.currentPlan.layout || '待定'}</p>
              </div>

              <div className="plan-section">
                <h4>📝 实施步骤</h4>
                <ol className="plan-steps">
                  {(state.currentPlan.steps || []).map((s, i) => (
                    <li key={i}>
                      <strong>{s.title}</strong>
                      <br />
                      <span>{s.desc}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="plan-actions">
                <button
                  className="action-btn secondary"
                  onClick={handleModifyPlan}
                  disabled={state.isGenerating}
                >
                  📝 修改计划
                </button>
                <button
                  className="action-btn primary"
                  onClick={handleExecutePlan}
                  disabled={state.isGenerating}
                >
                  ✅ 确认执行
                </button>
              </div>
            </div>
          ) : state.isGenerating && streamingContent ? (
            <div className="plan-streaming">
              <div className="plan-streaming-header">
                <div className="thinking-animation">
                  <div className="thinking-dot"></div>
                  <div className="thinking-dot"></div>
                  <div className="thinking-dot"></div>
                </div>
                <span>{t('creator_making_plan') || '正在制定计划...'}</span>
              </div>
              <div className="plan-streaming-content">
                <pre>{streamingContent}</pre>
              </div>
            </div>
          ) : (
            <div className="plan-placeholder">
              <span className="plan-icon">📝</span>
              <p>{t('creator_plan_placeholder') || '计划将在这里展示'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIPlanMode;

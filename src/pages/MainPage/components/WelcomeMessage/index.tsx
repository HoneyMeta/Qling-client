// 欢迎消息组件 - 重构版本，支持 AI 生成和简约动态机器人

import { useState, useEffect, useCallback, useRef } from 'react';
import { t, i18n } from '../../../../utils/i18n';
import { markdownRenderer } from '../../../../utils/MarkdownRenderer';
import { useApp, useAuth } from '../../../../contexts';
import { useAIWelcomeMessage } from './useAIWelcomeMessage';
import { SimpleMascot } from './SimpleMascot';
import { aiService } from '../../../../services';
import type { RobotAnimationState, WelcomeAction } from '../../../../types/welcome';
import './WelcomeMessage.css';

// 对话消息类型
interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function WelcomeMessage() {
  const { startApp } = useApp();
  const { user, isLoggedIn } = useAuth();

  // 对话状态
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([]);
  const [isReplying, setIsReplying] = useState(false);
  const [currentReply, setCurrentReply] = useState('');
  const [replyActions, setReplyActions] = useState<WelcomeAction[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Robot animation state
  const [animationState, setAnimationState] = useState<RobotAnimationState>({
    isIdle: true,
    isHovered: false,
    isGenerating: false,
    isClicked: false,
  });

  // AI welcome message hook
  const {
    message,
    actions,
    isGenerating,
    error,
    refresh,
    canGenerate
  } = useAIWelcomeMessage({
    username: user?.username || null,
    isLoggedIn,
    language: i18n.currentLanguage,
  });

  // Sync generating state with robot animation
  useEffect(() => {
    setAnimationState(prev => ({ ...prev, isGenerating }));
  }, [isGenerating]);

  // Handle refresh button click
  const handleRefresh = useCallback(async () => {
    setAnimationState(prev => ({ ...prev, isClicked: true }));
    await refresh();
    setTimeout(() => {
      setAnimationState(prev => ({ ...prev, isClicked: false }));
    }, 500);
  }, [refresh]);

  // Handle action click (from AI-generated actions)
  const handleActionClick = useCallback(async (value: string, text: string) => {
    if (value.startsWith('app:')) {
      // Open app
      const appId = value.substring(4);
      startApp(appId);
    } else {
      // 在当前页面处理对话，流式响应
      const userChoice = value.startsWith('reply:') ? value.substring(6) : text;

      // 构建对话历史
      const newHistory: ConversationMessage[] = [
        ...conversationHistory,
        { role: 'assistant', content: message },
        { role: 'user', content: userChoice }
      ];
      setConversationHistory(newHistory);

      // 清空当前选项，开始生成
      setReplyActions([]);
      setIsReplying(true);
      setCurrentReply('');
      setAnimationState(prev => ({ ...prev, isGenerating: true }));

      // 创建 AbortController
      abortControllerRef.current = new AbortController();

      try {
        // 构建系统提示 - 欢迎机器人是纯聊天机器人，不需要工具调用能力
        const systemPrompt = `你是轻灵助手（QingBot），一个友好的桌面助手。用户正在与你进行对话。
请根据对话历史和用户的选择继续对话。
回复要简洁友好（1-3句话），可以提供新的选项供用户选择。

【重要规则】
- 你是一个纯聊天机器人，不要输出任何 ===TOOL===、===UI=== 标记
- 不要尝试执行任何代码或调用任何工具
- 只能使用 ===ACTION=== 格式提供按钮选项

如果需要提供选项，请在回复末尾使用以下格式：
===ACTION===
{"type":"form","controls":[{"label":"选项","type":"button","options":[{"value":"reply:选项内容","text":"显示文字"}]}]}

选项value格式：
- "reply:xxx" - 继续对话
- "app:ai-chat" - 打开AI对话
- "app:disk-cleaner" - 打开磁盘清理
- "app:memory-cleaner" - 打开内存清理`;

        // 构建消息
        const messagesForAI = newHistory.map(m => `${m.role === 'user' ? '用户' : 'AI'}: ${m.content}`).join('\n\n');

        let fullResponse = '';
        await aiService.chatStream(
          messagesForAI,
          'general',
          (_chunk, full) => {
            fullResponse = full;
            // 解析并显示消息（移除 ACTION 标记）
            const actionMarker = '===ACTION===';
            const actionIndex = full.indexOf(actionMarker);
            if (actionIndex !== -1) {
              setCurrentReply(full.substring(0, actionIndex).trim());
            } else {
              setCurrentReply(full);
            }
          },
          abortControllerRef.current.signal,
          [],
          { systemPrompt }
        );

        // 解析最终响应中的 actions
        const actionMarker = '===ACTION===';
        const actionIndex = fullResponse.indexOf(actionMarker);
        if (actionIndex !== -1) {
          const actionJson = fullResponse.substring(actionIndex + actionMarker.length).trim();
          try {
            // 提取 JSON
            const jsonMatch = actionJson.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const actionData = JSON.parse(jsonMatch[0]);
              if (actionData.controls) {
                const newActions: WelcomeAction[] = [];
                for (const control of actionData.controls) {
                  if (control.type === 'button' && control.options) {
                    for (const opt of control.options) {
                      newActions.push({
                        value: opt.value,
                        text: opt.text,
                        style: opt.style
                      });
                    }
                  }
                }
                setReplyActions(newActions);
              }
            }
          } catch (e) {
            console.error('解析 action 失败:', e);
          }
        }

        // 更新对话历史
        const cleanReply = actionIndex !== -1
          ? fullResponse.substring(0, actionIndex).trim()
          : fullResponse;
        setConversationHistory([...newHistory, { role: 'assistant', content: cleanReply }]);

      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('AI 响应错误:', error);
          setCurrentReply('抱歉，出现了一些问题，请稍后再试。');
        }
      } finally {
        setIsReplying(false);
        setAnimationState(prev => ({ ...prev, isGenerating: false }));
        abortControllerRef.current = null;
      }
    }
  }, [startApp, message, conversationHistory]);

  // Handle robot click (triggers refresh)
  const handleRobotClick = useCallback(() => {
    if (canGenerate && !isGenerating) {
      handleRefresh();
    }
  }, [canGenerate, isGenerating, handleRefresh]);

  return (
    <div className="welcome-message">
      {/* 简约动态机器人 */}
      <div
        className="welcome-avatar-container"
        onMouseEnter={() => setAnimationState(prev => ({ ...prev, isHovered: true }))}
        onMouseLeave={() => setAnimationState(prev => ({ ...prev, isHovered: false }))}
        style={{ cursor: canGenerate ? 'pointer' : 'default' }}
        title={canGenerate ? t('welcome_click_robot') : ''}
      >
        <SimpleMascot
          animationState={animationState}
          onInteraction={handleRobotClick}
        />
      </div>

      <div className="welcome-content">
        <div className="welcome-text-container">
          {/* 显示当前回复或欢迎消息，或加载动画 */}
          {(() => {
            // 正在回复且还没有内容时显示加载动画
            if (isReplying && !currentReply) {
              return (
                <div className="welcome-text-loading">
                  <span className="loading-dot"></span>
                  <span className="loading-dot"></span>
                  <span className="loading-dot"></span>
                </div>
              );
            }
            // 正在生成欢迎消息且还没有内容时显示加载动画
            if (isGenerating && !message) {
              return (
                <div className="welcome-text-loading">
                  <span className="loading-dot"></span>
                  <span className="loading-dot"></span>
                  <span className="loading-dot"></span>
                </div>
              );
            }
            // 正常显示内容（回复内容优先）
            const displayText = currentReply || message;
            return (
              <div
                className={`welcome-text ${isGenerating || isReplying ? 'generating' : ''}`}
                dangerouslySetInnerHTML={{
                  __html: markdownRenderer.render(displayText)
                }}
              />
            );
          })()}

          {/* Refresh Button (only show if AI is configured and not in conversation) */}
          {canGenerate && !currentReply && (
            <button
              className="welcome-refresh-btn"
              onClick={handleRefresh}
              disabled={isGenerating || isReplying}
              title={t('welcome_refresh')}
            >
              <span className={`refresh-icon ${isGenerating ? 'spinning' : ''}`}>
                🔄
              </span>
            </button>
          )}
        </div>

        {/* 显示当前可用的选项（回复选项优先，否则显示初始选项） */}
        {((currentReply ? replyActions : actions).length > 0 && !isReplying) && (
          <div className="welcome-actions">
            {(currentReply ? replyActions : actions).map((action, index) => (
              <button
                key={index}
                className="welcome-action-btn"
                onClick={() => handleActionClick(action.value, action.text)}
              >
                {action.text}
              </button>
            ))}
          </div>
        )}

        {/* Error message (if any) */}
        {error && (
          <div className="welcome-error" style={{ fontSize: '12px', color: '#999', marginTop: '8px' }}>
            {t('welcome_error')}
          </div>
        )}
      </div>
    </div>
  );
}

export default WelcomeMessage;

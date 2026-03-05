// 模式选择侧边栏组件

import { t } from '../../../utils/i18n';
import { useCreator } from '../CreatorContext';
import type { CreatorMode } from '../types';
import './ModeSidebar.css';

interface ModeItem {
  id: CreatorMode;
  icon: string;
  name: () => string;
  desc: () => string;
}

const MODES: ModeItem[] = [
  {
    id: 'ai-chat',
    icon: '💬',
    name: () => t('creator_ai_chat') || 'AI 对话生成',
    desc: () => t('creator_ai_chat_desc') || '通过对话描述需求，AI自动生成界面',
  },
  {
    id: 'ai-plan',
    icon: '📋',
    name: () => t('creator_ai_plan') || '计划先行',
    desc: () => t('creator_ai_plan_desc') || '先制定计划，确认后再生成',
  },
  {
    id: 'upload',
    icon: '📁',
    name: () => t('creator_upload') || '上传HTML',
    desc: () => t('creator_upload_desc') || '上传已有的HTML文件',
  },
  {
    id: 'agent',
    icon: '🔧',
    name: () => t('creator_agent') || '自定义AI逻辑',
    desc: () => t('creator_agent_desc') || '可视化编排AI对话流程',
  },
  {
    id: 'no-ui',
    icon: '🚫',
    name: () => t('creator_no_ui') || '不使用自定义界面',
    desc: () => t('creator_no_ui_desc') || '仅配置AI提示词，使用默认聊天界面',
  },
];

interface ModeSidebarProps {
  disabled?: boolean;
}

export function ModeSidebar({ disabled = false }: ModeSidebarProps) {
  const { state, setMode } = useCreator();

  const handleModeClick = (mode: CreatorMode) => {
    if (disabled || state.mode === mode) return;
    setMode(mode);
  };

  return (
    <div className={`creator-mode-sidebar ${disabled ? 'disabled' : ''}`}>
      <div className="mode-section">
        <h4>{t('creator_mode') || '创建模式'}</h4>
        <div className="mode-list">
          {MODES.map((mode) => (
            <div
              key={mode.id}
              className={`creator-mode-btn ${state.mode === mode.id ? 'active' : ''}`}
              onClick={() => handleModeClick(mode.id)}
            >
              <span className="mode-icon">{mode.icon}</span>
              <div className="mode-info">
                <span className="mode-name">{mode.name()}</span>
                <span className="mode-desc">{mode.desc()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ModeSidebar;

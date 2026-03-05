// 无 UI 模式组件

import { useState, useEffect } from 'react';
import { t } from '../../../utils/i18n';
import './NoUIMode.css';

interface NoUIModeProps {
  onSave?: (data: {
    name: string;
    icon: string;
    description: string;
    systemPrompt: string;
    prologue: string;
  }) => void;
}

export function NoUIMode({ onSave }: NoUIModeProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🤖');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState(
    t('creator_default_system_prompt') || '你是一个智能助手，请友好地回答用户的问题。'
  );
  const [prologue, setPrologue] = useState(
    t('creator_default_prologue') || '你好！有什么可以帮你的？'
  );

  // 更新预览
  const [previewName, setPreviewName] = useState(
    t('creator_noui_preview_name') || '智能问答助手'
  );
  const [previewIcon, setPreviewIcon] = useState('🤖');
  const [previewPrologue, setPreviewPrologue] = useState(
    t('creator_default_prologue') || '你好！有什么可以帮你的？'
  );

  useEffect(() => {
    setPreviewName(name || t('creator_noui_preview_name') || '智能问答助手');
    setPreviewIcon(icon || '🤖');
    setPreviewPrologue(prologue || t('creator_default_prologue') || '你好！有什么可以帮你的？');
  }, [name, icon, prologue]);

  const handleSave = () => {
    if (!name.trim()) {
      alert(t('creator_enter_app_name') || '请输入应用名称');
      return;
    }
    if (!systemPrompt.trim()) {
      alert(t('creator_enter_system_prompt') || '请输入系统提示词');
      return;
    }

    onSave?.({
      name: name.trim(),
      icon: icon.trim() || '🤖',
      description: description.trim(),
      systemPrompt: systemPrompt.trim(),
      prologue: prologue.trim() || '你好！有什么可以帮你的？',
    });
  };

  return (
    <div className="creator-noui-mode">
      <div className="creator-noui-area">
        <div className="noui-config">
          <div className="noui-header">
            <span className="noui-icon">💬</span>
            <h3>{t('creator_no_ui') || '不使用自定义界面'}</h3>
          </div>
          <p className="noui-desc">
            {t('creator_no_ui_desc') || '仅配置AI提示词，使用默认聊天界面'}
          </p>

          <div className="form-group">
            <label>{t('creator_app_name') || '应用名称'} *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('creator_noui_name_placeholder') || '例如：智能问答助手'}
            />
          </div>

          <div className="form-group">
            <label>{t('creator_icon') || '图标'}</label>
            <div className="icon-picker-mini">
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={2}
              />
              <div className="icon-presets-mini">
                <span onClick={() => setIcon('🤖')}>🤖</span>
                <span onClick={() => setIcon('💬')}>💬</span>
                <span onClick={() => setIcon('📝')}>📝</span>
                <span onClick={() => setIcon('🎯')}>🎯</span>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>{t('creator_app_desc') || '应用描述'}</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('creator_noui_desc_placeholder') || '简要描述应用功能'}
            />
          </div>

          <div className="form-group">
            <label>{t('creator_system_prompt') || '系统提示词'} *</label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder={t('creator_system_prompt_placeholder') || '定义AI的角色和行为...'}
              rows={8}
            />
          </div>

          <div className="form-group">
            <label>{t('creator_prologue') || '开场白'}</label>
            <textarea
              value={prologue}
              onChange={(e) => setPrologue(e.target.value)}
              placeholder={t('creator_prologue_placeholder') || '应用启动时显示的欢迎消息'}
              rows={3}
            />
          </div>

          <div className="form-group">
            <button className="save-btn" onClick={handleSave}>
              💾 {t('save') || '保存'}
            </button>
          </div>
        </div>
      </div>

      <div className="creator-preview-area noui-preview-wrapper">
        <div className="preview-header">
          <h4>{t('creator_preview_title') || '预览'}</h4>
        </div>
        <div className="noui-preview">
          <div className="noui-preview-header">
            <span className="preview-app-icon">{previewIcon}</span>
            <span className="preview-app-name">{previewName}</span>
          </div>
          <div className="noui-preview-chat">
            <div className="message ai">
              <div className="message-content">{previewPrologue}</div>
            </div>
          </div>
          <div className="noui-preview-input">
            <input type="text" placeholder={t('input_placeholder') || '输入消息...'} disabled />
            <button disabled>{t('send') || '发送'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default NoUIMode;

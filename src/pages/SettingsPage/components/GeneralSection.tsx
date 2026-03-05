// 通用设置区块

import { useState, useEffect } from 'react';
import { t } from '../../../utils';

interface GeneralSectionProps {
  onMarkUnsaved: (changes: any) => void;
}

export function GeneralSection({ onMarkUnsaved }: GeneralSectionProps) {
  const [maxTokens, setMaxTokens] = useState(8192);
  const [autoStart, setAutoStart] = useState(false);
  const [minimizeToTray, setMinimizeToTray] = useState(true);

  useEffect(() => {
    // 加载设置
    const savedMaxTokens = localStorage.getItem('ai_max_tokens');
    if (savedMaxTokens) {
      setMaxTokens(parseInt(savedMaxTokens));
    }

    const savedAutoStart = localStorage.getItem('auto_start');
    setAutoStart(savedAutoStart === 'true');

    const savedMinimizeToTray = localStorage.getItem('minimize_to_tray');
    setMinimizeToTray(savedMinimizeToTray !== 'false');
  }, []);

  const handleMaxTokensChange = (value: number) => {
    setMaxTokens(value);
    onMarkUnsaved({ maxTokens: value });
  };

  const handleAutoStartChange = (enabled: boolean) => {
    setAutoStart(enabled);
    localStorage.setItem('auto_start', enabled.toString());
    // 通知主进程
    window.electronAPI?.setAutoStart?.(enabled);
  };

  const handleMinimizeToTrayChange = (enabled: boolean) => {
    setMinimizeToTray(enabled);
    localStorage.setItem('minimize_to_tray', enabled.toString());
  };

  return (
    <div className="general-section">
      <div className="settings-section">
        <h3 className="section-title">{t('ai_settings') || 'AI 设置'}</h3>

        <div className="setting-item">
          <div className="setting-label">
            <span className="setting-label-text">{t('max_tokens') || '最大 Token 数'}</span>
            <span className="setting-label-desc">{t('max_tokens_desc') || '单次对话的最大 Token 限制'}</span>
          </div>
          <div className="setting-control">
            <input
              type="number"
              className="setting-input"
              value={maxTokens}
              min={1024}
              max={128000}
              step={1024}
              onChange={e => handleMaxTokensChange(parseInt(e.target.value) || 8192)}
            />
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="section-title">{t('app_settings') || '应用设置'}</h3>

        <div className="setting-item">
          <div className="setting-label">
            <span className="setting-label-text">{t('auto_start') || '开机自启动'}</span>
            <span className="setting-label-desc">{t('auto_start_desc') || '系统启动时自动运行应用'}</span>
          </div>
          <label className="setting-switch">
            <input
              type="checkbox"
              checked={autoStart}
              onChange={e => handleAutoStartChange(e.target.checked)}
            />
            <span className="switch-slider"></span>
          </label>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <span className="setting-label-text">{t('minimize_to_tray') || '最小化到托盘'}</span>
            <span className="setting-label-desc">{t('minimize_to_tray_desc') || '关闭窗口时最小化到系统托盘'}</span>
          </div>
          <label className="setting-switch">
            <input
              type="checkbox"
              checked={minimizeToTray}
              onChange={e => handleMinimizeToTrayChange(e.target.checked)}
            />
            <span className="switch-slider"></span>
          </label>
        </div>
      </div>
    </div>
  );
}

export default GeneralSection;

// 快捷键设置区块

import { useState, useEffect, useCallback } from 'react';
import { t } from '../../../utils';

export function ShortcutsSection() {
  const [mainShortcut, setMainShortcut] = useState('Alt+Space');
  const [screenshotShortcut, setScreenshotShortcut] = useState('Alt+S');
  const [isRecording, setIsRecording] = useState<'main' | 'screenshot' | null>(null);

  useEffect(() => {
    // 加载快捷键设置
    const loadShortcuts = async () => {
      try {
        const main = await window.electronAPI?.getShortcut?.();
        const screenshot = await window.electronAPI?.getScreenshotShortcut?.();
        if (main) setMainShortcut(main);
        if (screenshot) setScreenshotShortcut(screenshot);
      } catch (e) {
        console.error('加载快捷键设置失败:', e);
      }
    };
    loadShortcuts();
  }, []);

  // 录制快捷键
  const handleRecordShortcut = useCallback((type: 'main' | 'screenshot') => {
    setIsRecording(type);
  }, []);

  // 处理键盘事件
  useEffect(() => {
    if (!isRecording) return;

    const handleKeyDown = async (e: KeyboardEvent) => {
      e.preventDefault();

      const keys: string[] = [];
      if (e.ctrlKey) keys.push('Ctrl');
      if (e.altKey) keys.push('Alt');
      if (e.shiftKey) keys.push('Shift');
      if (e.metaKey) keys.push('Meta');

      // 添加主键
      if (e.key && !['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) {
        keys.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
      }

      if (keys.length >= 2) {
        const shortcut = keys.join('+');

        if (isRecording === 'main') {
          setMainShortcut(shortcut);
          await window.electronAPI?.setShortcut?.(shortcut);
        } else {
          setScreenshotShortcut(shortcut);
          await window.electronAPI?.setScreenshotShortcut?.(shortcut);
        }

        setIsRecording(null);
      }
    };

    const handleKeyUp = () => {
      // 如果没有录制到有效快捷键，取消录制
      setTimeout(() => {
        setIsRecording(null);
      }, 3000);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isRecording]);

  return (
    <div className="shortcuts-section">
      <div className="settings-section">
        <h3 className="section-title">{t('global_shortcuts') || '全局快捷键'}</h3>

        <div className="setting-item">
          <div className="setting-label">
            <span className="setting-label-text">{t('show_main_window') || '显示主窗口'}</span>
            <span className="setting-label-desc">{t('show_main_window_desc') || '快速唤起应用主窗口'}</span>
          </div>
          <div className="setting-control">
            <button
              className={`shortcut-btn ${isRecording === 'main' ? 'recording' : ''}`}
              onClick={() => handleRecordShortcut('main')}
            >
              {isRecording === 'main' ? (t('press_keys') || '请按下快捷键...') : mainShortcut}
            </button>
          </div>
        </div>

        <div className="setting-item">
          <div className="setting-label">
            <span className="setting-label-text">{t('screenshot') || '截图'}</span>
            <span className="setting-label-desc">{t('screenshot_desc') || '快速截取屏幕区域'}</span>
          </div>
          <div className="setting-control">
            <button
              className={`shortcut-btn ${isRecording === 'screenshot' ? 'recording' : ''}`}
              onClick={() => handleRecordShortcut('screenshot')}
            >
              {isRecording === 'screenshot' ? (t('press_keys') || '请按下快捷键...') : screenshotShortcut}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .shortcut-btn {
          padding: 8px 16px;
          border: 1px solid #E2E8F0;
          background: #F8FAFC;
          border-radius: 8px;
          font-size: 14px;
          font-family: monospace;
          cursor: pointer;
          min-width: 150px;
          transition: all 0.2s;
          color: #1E293B;
        }

        .shortcut-btn:hover {
          border-color: #6366F1;
        }

        .shortcut-btn.recording {
          border-color: #6366F1;
          background: rgba(99, 102, 241, 0.08);
          animation: pulse 1s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
}

export default ShortcutsSection;

// 设置页面组件

import { useState, useCallback } from 'react';
import {
  Bot,
  Settings,
  Keyboard,
  Globe,
  Info,
  Minus,
  Square,
  X,
  Settings2
} from 'lucide-react';
import { ProvidersSection } from './components/ProvidersSection';
import { GeneralSection } from './components/GeneralSection';
import { ShortcutsSection } from './components/ShortcutsSection';
import { LanguageSection } from './components/LanguageSection';
import { AboutSection } from './components/AboutSection';
import { providersManager, apiKeyManager } from '../../services';
import { t } from '../../utils';
import './SettingsPage.css';

type Section = 'providers' | 'general' | 'shortcuts' | 'language' | 'about';

interface PendingChanges {
  providers?: Record<string, any>;
  defaultModel?: { provider: string; model: string };
  maxTokens?: number;
  [key: string]: any;
}

export function SettingsPage() {
  const [currentSection, setCurrentSection] = useState<Section>('providers');
  const [pendingChanges, setPendingChanges] = useState<PendingChanges>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // 标记有未保存的更改
  const markUnsaved = useCallback((changes: Partial<PendingChanges>) => {
    setPendingChanges(prev => ({ ...prev, ...changes }));
    setHasUnsavedChanges(true);
  }, []);

  // 保存所有更改
  const saveAllChanges = useCallback(() => {
    // 保存 Provider 相关更改
    if (pendingChanges.providers) {
      Object.entries(pendingChanges.providers).forEach(([providerId, changes]) => {
        providersManager.updateProvider(providerId, changes);
      });
    }

    // 保存默认模型
    if (pendingChanges.defaultModel) {
      const { provider, model } = pendingChanges.defaultModel;
      const providerConfig = providersManager.getProvider(provider);
      if (providerConfig && apiKeyManager) {
        const maxTokens = pendingChanges.maxTokens ?? 8192;
        apiKeyManager.save(provider, providerConfig.apiKey || '', model, maxTokens);
      }
    } else if (pendingChanges.maxTokens !== undefined) {
      localStorage.setItem('ai_max_tokens', pendingChanges.maxTokens.toString());
    }

    // 清空待保存更改
    setPendingChanges({});
    setHasUnsavedChanges(false);
  }, [pendingChanges]);

  // 取消更改
  const cancelChanges = useCallback(() => {
    setPendingChanges({});
    setHasUnsavedChanges(false);
  }, []);

  // 窗口控制
  const handleMinimize = () => window.electronAPI?.minimizeWindow?.();
  const handleMaximize = () => window.electronAPI?.maximizeWindow?.();
  const handleClose = () => window.electronAPI?.closeWindow?.();

  const navItems: { section: Section; label: string; icon: React.ReactNode }[] = [
    { section: 'providers', label: t('settings_providers') || '模型服务', icon: <Bot size={20} /> },
    { section: 'general', label: t('settings_general') || '通用设置', icon: <Settings size={20} /> },
    { section: 'shortcuts', label: t('settings_shortcuts') || '快捷键', icon: <Keyboard size={20} /> },
    { section: 'language', label: t('settings_language') || '语言设置', icon: <Globe size={20} /> },
    { section: 'about', label: t('settings_about') || '关于', icon: <Info size={20} /> },
  ];

  return (
    <div className="settings-page">
      {/* 标题栏 */}
      <div className="settings-titlebar draggable">
        <div className="settings-title">
          <Settings2 size={16} />
          <span>{t('settings') || '设置'}</span>
        </div>
        <div className="titlebar-buttons no-drag">
          <button className="titlebar-btn minimize" onClick={handleMinimize}>
            <Minus size={14} />
          </button>
          <button className="titlebar-btn maximize" onClick={handleMaximize}>
            <Square size={12} />
          </button>
          <button className="titlebar-btn close" onClick={handleClose}>
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="settings-container">
        {/* 侧边导航 */}
        <nav className="settings-nav">
          {navItems.map(item => (
            <div
              key={item.section}
              className={`nav-item ${currentSection === item.section ? 'active' : ''}`}
              onClick={() => setCurrentSection(item.section)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </div>
          ))}
        </nav>

        {/* 主内容区 */}
        <main className={`settings-main ${hasUnsavedChanges ? 'has-footer' : ''}`}>
          {currentSection === 'providers' && (
            <ProvidersSection onMarkUnsaved={markUnsaved} pendingChanges={pendingChanges} />
          )}
          {currentSection === 'general' && (
            <GeneralSection onMarkUnsaved={markUnsaved} />
          )}
          {currentSection === 'shortcuts' && (
            <ShortcutsSection />
          )}
          {currentSection === 'language' && (
            <LanguageSection />
          )}
          {currentSection === 'about' && (
            <AboutSection />
          )}
        </main>
      </div>

      {/* 保存栏 */}
      {hasUnsavedChanges && (
        <footer className="settings-footer visible">
          <span className="footer-hint">{t('unsaved_changes') || '有未保存的更改'}</span>
          <div className="footer-actions">
            <button className="btn-cancel" onClick={cancelChanges}>
              {t('cancel') || '取消'}
            </button>
            <button className="btn-save" onClick={saveAllChanges}>
              {t('save') || '保存'}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

export default SettingsPage;

// AI 服务提供商设置区块

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Eye,
  Brain,
  Wrench,
  Search,
  ExternalLink,
  Check,
  Star,
  Loader2
} from 'lucide-react';
import { providersManager, apiKeyManager } from '../../../services';
import type { Provider, Model } from '../../../types';
import { t } from '../../../utils';
import { ProviderLogo } from './ProviderLogos';
import './ProvidersSection.css';

interface ProvidersSectionProps {
  onMarkUnsaved: (changes: any) => void;
  pendingChanges: any;
}

export function ProvidersSection({ onMarkUnsaved, pendingChanges }: ProvidersSectionProps) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [currentProvider, setCurrentProvider] = useState<Provider | null>(null);
  const [defaultModel, setDefaultModel] = useState<{ provider: string; model: string } | null>(null);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState<string>('');
  const apiKeyInputRef = useRef<HTMLInputElement>(null);

  // 加载 Provider 列表 - 每次组件挂载时重新加载
  useEffect(() => {
    // 重新从 providersManager 加载最新配置
    providersManager.loadUserConfig();
    const allProviders = providersManager.getAllProviders();
    setProviders(allProviders);
    if (allProviders.length > 0) {
      setCurrentProvider(allProviders[0]);
    }

    // 加载默认模型设置 - 优先从 apiKeyManager 读取
    const config = apiKeyManager.load();
    if (config && config.provider && config.model) {
      setDefaultModel({ provider: config.provider, model: config.model });
    } else {
      // 回退到旧的 localStorage 键
      const savedProvider = localStorage.getItem('ai_provider');
      const savedModel = localStorage.getItem('ai_model');
      if (savedProvider && savedModel) {
        setDefaultModel({ provider: savedProvider, model: savedModel });
      }
    }
  }, []);

  // 选择 Provider - 从本地 providers 状态中获取最新数据
  const handleSelectProvider = useCallback((provider: Provider) => {
    // 从 providers 状态中找到最新的 provider 数据
    const latestProvider = providers.find(p => p.id === provider.id);
    setCurrentProvider(latestProvider || provider);
  }, [providers]);

  // 切换启用状态
  const handleToggleEnabled = useCallback((providerId: string, enabled: boolean) => {
    // 更新本地状态
    setProviders(prev => prev.map(p =>
      p.id === providerId ? { ...p, enabled } : p
    ));

    // 如果当前选中的是这个 provider，也更新 currentProvider
    setCurrentProvider(prev => {
      if (prev?.id === providerId) {
        return { ...prev, enabled };
      }
      return prev;
    });

    // 标记未保存的更改
    onMarkUnsaved({
      providers: {
        ...pendingChanges.providers,
        [providerId]: {
          ...pendingChanges.providers?.[providerId],
          enabled
        }
      }
    });
  }, [onMarkUnsaved, pendingChanges]);

  // 更新 API Key
  const handleApiKeyChange = useCallback((providerId: string, apiKey: string) => {
    // 更新本地状态，确保切换 Provider 时能显示正确的值
    setProviders(prev => prev.map(p =>
      p.id === providerId ? { ...p, apiKey } : p
    ));

    // 如果当前选中的是这个 provider，也更新 currentProvider
    setCurrentProvider(prev => {
      if (prev?.id === providerId) {
        return { ...prev, apiKey };
      }
      return prev;
    });

    onMarkUnsaved({
      providers: {
        ...pendingChanges.providers,
        [providerId]: {
          ...pendingChanges.providers?.[providerId],
          apiKey
        }
      }
    });
  }, [onMarkUnsaved, pendingChanges]);

  // 更新 API Host
  const handleApiHostChange = useCallback((providerId: string, apiHost: string) => {
    // 更新本地状态，确保切换 Provider 时能显示正确的值
    setProviders(prev => prev.map(p =>
      p.id === providerId ? { ...p, apiHost } : p
    ));

    // 如果当前选中的是这个 provider，也更新 currentProvider
    setCurrentProvider(prev => {
      if (prev?.id === providerId) {
        return { ...prev, apiHost };
      }
      return prev;
    });

    onMarkUnsaved({
      providers: {
        ...pendingChanges.providers,
        [providerId]: {
          ...pendingChanges.providers?.[providerId],
          apiHost
        }
      }
    });
  }, [onMarkUnsaved, pendingChanges]);

  // 设置默认模型
  const handleSetDefaultModel = useCallback((providerId: string, modelId: string) => {
    // 更新本地状态
    setDefaultModel({ provider: providerId, model: modelId });

    // 获取 provider 的 API Key（如果有）
    const provider = providers.find(p => p.id === providerId);
    const apiKey = provider?.apiKey || '';

    // 使用 apiKeyManager 保存配置（这是 AI 服务读取的配置）
    apiKeyManager.save(providerId, apiKey, modelId, 8192);

    // 同时保存到 localStorage（用于 UI 显示）
    localStorage.setItem('ai_provider', providerId);
    localStorage.setItem('ai_model', modelId);

    // 标记未保存的更改（用于其他需要保存的设置）
    onMarkUnsaved({
      defaultModel: { provider: providerId, model: modelId }
    });
  }, [onMarkUnsaved, providers]);

  // 测试连接
  const handleTestConnection = useCallback(async () => {
    if (!currentProvider) return;

    const apiKey = apiKeyInputRef.current?.value || pendingChanges.providers?.[currentProvider.id]?.apiKey || currentProvider.apiKey;
    if (!apiKey) {
      setTestStatus('error');
      setTestMessage(t('please_enter_api_key') || '请输入 API Key');
      setTimeout(() => setTestStatus('idle'), 3000);
      return;
    }

    setTestStatus('testing');
    setTestMessage(t('testing') || '测试中...');

    try {
      const models = providersManager.getModels(currentProvider.id);
      const testModel = models[0]?.id || 'gpt-4o-mini';
      const apiHost = pendingChanges.providers?.[currentProvider.id]?.apiHost || currentProvider.apiHost;

      // 通过 Electron IPC 测试连接
      if (window.electronAPI?.aiChatStreamStart) {
        const requestId = 'test_' + Date.now();
        const result = await window.electronAPI.aiChatStreamStart(requestId, {
          provider: currentProvider.id,
          apiKey,
          model: testModel,
          apiHost,
          messages: [{ role: 'user', content: 'Hi' }],
          maxTokens: 10,
          temperature: 0.7
        });

        if (result.success) {
          // 立即中止，我们只是测试连接
          window.electronAPI.aiChatStreamAbort?.(requestId);
          setTestStatus('success');
          setTestMessage(t('connection_success') || '连接成功');
        } else {
          setTestStatus('error');
          setTestMessage(result.error || t('connection_failed') || '连接失败');
        }
      } else {
        setTestStatus('error');
        setTestMessage('Electron API 不可用');
      }
    } catch (error: any) {
      setTestStatus('error');
      setTestMessage(error.message || t('connection_failed') || '连接失败');
    }

    // 3秒后重置状态
    setTimeout(() => setTestStatus('idle'), 3000);
  }, [currentProvider, pendingChanges]);

  // 获取模型能力标签
  const getCapabilityTags = (model: Model) => {
    const tags: { label: string; icon: React.ReactNode; color: string }[] = [];
    if (model.capabilities?.includes('vision')) {
      tags.push({ label: '视觉', icon: <Eye size={12} />, color: '#10b981' });
    }
    if (model.capabilities?.includes('reasoning')) {
      tags.push({ label: '推理', icon: <Brain size={12} />, color: '#8b5cf6' });
    }
    if (model.capabilities?.includes('function_calling')) {
      tags.push({ label: '工具', icon: <Wrench size={12} />, color: '#f59e0b' });
    }
    if (model.capabilities?.includes('web_search')) {
      tags.push({ label: '搜索', icon: <Search size={12} />, color: '#3b82f6' });
    }
    return tags;
  };

  // 检查是否是默认模型
  const isDefaultModel = (providerId: string, modelId: string) => {
    return defaultModel?.provider === providerId && defaultModel?.model === modelId;
  };

  return (
    <div className="providers-section">
      <div className="providers-layout">
        {/* Provider 列表 */}
        <div className="providers-list">
          <h3 className="list-title">{t('ai_providers') || 'AI 服务商'}</h3>
          {providers.map(provider => (
            <div
              key={provider.id}
              className={`provider-item ${currentProvider?.id === provider.id ? 'active' : ''} ${provider.enabled ? '' : 'disabled'}`}
              onClick={() => handleSelectProvider(provider)}
            >
              <span className="provider-logo">
                <ProviderLogo providerId={provider.id} size={24} />
              </span>
              <span className="provider-name">{provider.name}</span>
              <label className="setting-switch" onClick={e => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={provider.enabled}
                  onChange={e => handleToggleEnabled(provider.id, e.target.checked)}
                />
                <span className="switch-slider"></span>
              </label>
            </div>
          ))}
        </div>

        {/* Provider 详情 */}
        <div className="provider-detail">
          {currentProvider ? (
            <>
              <div className="detail-header">
                <span className="detail-logo">
                  <ProviderLogo providerId={currentProvider.id} size={48} />
                </span>
                <div className="detail-info">
                  <h3 className="detail-name">{currentProvider.name}</h3>
                  {currentProvider.website && (
                    <a
                      href={currentProvider.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="detail-link"
                    >
                      <span>{t('visit_website') || '访问官网'}</span>
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>

              {/* API 配置 - requiresApiKey 默认为 true，只有明确设为 false 时才不显示 */}
              {currentProvider.requiresApiKey !== false && (
                <div className="detail-section">
                  <h4 className="section-subtitle">{t('api_config') || 'API 配置'}</h4>
                  <div className="setting-item">
                    <div className="setting-label">
                      <span className="setting-label-text">API Key</span>
                      <span className="setting-label-desc">{t('api_key_desc') || '用于身份验证的密钥'}</span>
                    </div>
                    <div className="setting-input-row">
                      <input
                        key={`apikey-${currentProvider.id}`}
                        ref={apiKeyInputRef}
                        type="password"
                        className="setting-input"
                        placeholder="sk-..."
                        defaultValue={currentProvider.apiKey || ''}
                        onChange={e => handleApiKeyChange(currentProvider.id, e.target.value)}
                      />
                      <button
                        className={`btn-test-connection ${testStatus}`}
                        onClick={handleTestConnection}
                        disabled={testStatus === 'testing'}
                      >
                        {testStatus === 'testing' ? (
                          <>
                            <Loader2 size={14} className="spin" />
                            <span>{t('testing') || '测试中'}</span>
                          </>
                        ) : testStatus === 'success' ? (
                          <>
                            <Check size={14} />
                            <span>{testMessage}</span>
                          </>
                        ) : testStatus === 'error' ? (
                          <span>{testMessage}</span>
                        ) : (
                          <span>{t('test_connection') || '测试连接'}</span>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="setting-item">
                    <div className="setting-label">
                      <span className="setting-label-text">API Host</span>
                      <span className="setting-label-desc">{t('api_host_desc') || '自定义 API 地址（可选）'}</span>
                    </div>
                    <input
                      key={`apihost-${currentProvider.id}`}
                      type="text"
                      className="setting-input"
                      placeholder={currentProvider.apiHost || 'https://api.openai.com'}
                      defaultValue={currentProvider.apiHost || ''}
                      onChange={e => handleApiHostChange(currentProvider.id, e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* 模型列表 */}
              <div className="detail-section">
                <h4 className="section-subtitle">{t('available_models') || '可用模型'}</h4>
                <div className="models-grid">
                  {currentProvider.models?.map(model => {
                    const isDefault = isDefaultModel(currentProvider.id, model.id);
                    return (
                      <div key={model.id} className={`model-card ${isDefault ? 'is-default' : ''}`}>
                        <div className="model-header">
                          <div className="model-name-wrapper">
                            <span className="model-name">{model.name}</span>
                            {isDefault && (
                              <span className="default-badge">
                                <Star size={12} />
                                <span>默认</span>
                              </span>
                            )}
                          </div>
                          <button
                            className={`model-set-default ${isDefault ? 'is-active' : ''}`}
                            onClick={() => handleSetDefaultModel(currentProvider.id, model.id)}
                            disabled={isDefault}
                          >
                            {isDefault ? (
                              <>
                                <Check size={14} />
                                <span>已设为默认</span>
                              </>
                            ) : (
                              <span>{t('set_default') || '设为默认'}</span>
                            )}
                          </button>
                        </div>
                        <div className="model-tags">
                          {getCapabilityTags(model).map((tag, i) => (
                            <span
                              key={i}
                              className="model-tag"
                              style={{ background: tag.color + '20', color: tag.color }}
                            >
                              {tag.icon}
                              <span>{tag.label}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="no-provider">
              <p>{t('select_provider') || '请选择一个服务商'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProvidersSection;

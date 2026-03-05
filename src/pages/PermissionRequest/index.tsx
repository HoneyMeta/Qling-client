/**
 * 权限请求弹窗页面
 * 用于显示Q应用的权限请求，替代原生Electron对话框
 */

import { useState, useEffect } from 'react';
import { t } from '../../utils';
import './PermissionRequest.css';

interface Permission {
  id: string;
  name: string;
  description: string;
  level: 'safe' | 'moderate' | 'dangerous';
}

interface PermissionRequestData {
  requestId: string;
  appId: string;
  appName: string;
  permission: Permission;  // 后端发送的是单个权限对象
  codeSnippet: string;
  canRemember: boolean;
}

type ResponseType = 'allow_remember' | 'allow_once' | 'deny';

export function PermissionRequestPage() {
  const [requestData, setRequestData] = useState<PermissionRequestData | null>(null);

  useEffect(() => {
    // 监听权限请求数据
    const unsubscribe = window.electronAPI?.onPermissionRequest?.((data: any) => {
      setRequestData(data);
    });

    // 请求初始数据（如果窗口已经打开）
    window.electronAPI?.getPermissionRequestData?.().then((data: any) => {
      if (data) {
        setRequestData(data);
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, []);

  const handleResponse = (response: ResponseType) => {
    if (requestData) {
      window.electronAPI?.respondPermissionRequest?.(requestData.requestId, response);
    }
  };

  if (!requestData) {
    return (
      <div className="permission-request-container">
        <div className="permission-request-loading">
          {t('loading') || '加载中...'}
        </div>
      </div>
    );
  }

  const { appName, permission, codeSnippet, canRemember } = requestData;

  // 当前权限的风险级别
  const highestLevel = permission.level;

  const levelColors = {
    safe: '#52c41a',
    moderate: '#faad14',
    dangerous: '#ff4d4f'
  };
  const levelLabels = {
    safe: t('permission_level_safe') || '安全',
    moderate: t('permission_level_moderate') || '中等风险',
    dangerous: t('permission_level_dangerous') || '⚠️ 高风险'
  };

  return (
    <div className="permission-request-container">
      <div className="permission-request-card">
        {/* 头部 */}
        <div className="permission-request-header">
          <div className="permission-request-icon" style={{
            backgroundColor: highestLevel === 'dangerous' ? '#fff2f0' : '#f6ffed',
            color: levelColors[highestLevel]
          }}>
            {highestLevel === 'dangerous' ? '⚠️' : '🔐'}
          </div>
          <div className="permission-request-title">
            <h2>{t('permission_request_title') || '权限请求'}</h2>
            <p className="permission-request-subtitle">
              {t('app_requesting_permission', { appName }) || `应用 "${appName}" 请求权限`}
            </p>
          </div>
        </div>

        {/* 权限信息 */}
        <div className="permission-request-info">
          <div className="permission-item">
            <div className="permission-info-row">
              <span className="permission-info-label">{permission.name}</span>
              <span
                className="permission-level-badge"
                style={{
                  backgroundColor: `${levelColors[permission.level]}20`,
                  color: levelColors[permission.level]
                }}
              >
                {levelLabels[permission.level]}
              </span>
            </div>
            <div className="permission-description">
              {permission.description}
            </div>
          </div>

          {/* 代码片段预览 */}
          {codeSnippet && (
            <div className="permission-item">
              <div className="permission-info-row">
                <span className="permission-info-label">{t('code_snippet') || '代码预览'}</span>
              </div>
              <div className="permission-code-snippet">
                <pre>{codeSnippet.length > 200 ? codeSnippet.substring(0, 200) + '...' : codeSnippet}</pre>
              </div>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="permission-request-actions">
          {canRemember && (
            <button
              className="permission-btn permission-btn-primary"
              onClick={() => handleResponse('allow_remember')}
            >
              {t('allow_and_remember') || '允许并记住'}
            </button>
          )}
          <button
            className={canRemember ? "permission-btn permission-btn-secondary" : "permission-btn permission-btn-primary"}
            onClick={() => handleResponse('allow_once')}
          >
            {t('allow_once') || '仅此次允许'}
          </button>
          <button
            className="permission-btn permission-btn-danger"
            onClick={() => handleResponse('deny')}
          >
            {t('deny') || '拒绝'}
          </button>
        </div>

        {/* 提示信息 */}
        {highestLevel === 'dangerous' && (
          <div className="permission-warning">
            <span className="warning-icon">⚠️</span>
            <span>{t('dangerous_permission_warning') || '此操作具有较高风险，请确认您信任此应用'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default PermissionRequestPage;

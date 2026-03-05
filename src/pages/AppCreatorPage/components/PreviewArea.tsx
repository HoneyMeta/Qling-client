// 预览区域组件

import { useState, useRef, useEffect } from 'react';
import { t } from '../../../utils/i18n';
import { useCreator } from '../CreatorContext';
import { useApp } from '../../../contexts/AppContext';
import { appLoader } from '../../../qapp';
import { PRESET_TAGS, DEFAULT_ICONS } from '../constants';
import { extractAppInfo, cropImageToSquare } from '../utils';
import type { IconType } from '../types';
import './PreviewArea.css';

interface PreviewAreaProps {
  onPublish?: (appName: string, appDesc: string, icon: string, iconType: 'emoji' | 'upload', uploadedIconData: string | null) => void;
}

// 临时测试应用的 ID 前缀
const TEST_APP_PREFIX = 'test-preview-';

export function PreviewArea({ onPublish }: PreviewAreaProps) {
  const { state, dispatch } = useCreator();
  const { startApp, loadApps } = useApp();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [appName, setAppName] = useState('');
  const [appDesc, setAppDesc] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('📦');
  const [iconType, setIconType] = useState<IconType>('emoji');
  const [uploadedIconUrl, setUploadedIconUrl] = useState<string | null>(null);

  // 当 HTML 变化时，更新预览和提取信息
  useEffect(() => {
    const html = state.generatedHtml || state.customHtml;
    if (html && iframeRef.current) {
      iframeRef.current.srcdoc = html;

      // 提取应用信息
      const info = extractAppInfo(html);
      setAppName(info.name);
      setAppDesc(info.description);
    }
  }, [state.generatedHtml, state.customHtml]);

  const handleRefresh = async () => {
    // 如果有源文件路径，从文件重新读取
    if (window.electronAPI?.readFile && state.generatedHtml) {
      // 这里可以实现从文件刷新的逻辑
    }
    // 否则直接刷新 iframe
    if (iframeRef.current) {
      const html = state.generatedHtml || state.customHtml;
      if (html) {
        iframeRef.current.srcdoc = html;
      }
    }
  };

  const handleExport = () => {
    const html = state.generatedHtml || state.customHtml;
    if (!html) {
      alert(t('creator_no_html_export') || '没有可导出的HTML');
      return;
    }

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appName || 'app'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenSource = async () => {
    const html = state.generatedHtml || state.customHtml;
    if (!html) {
      alert(t('creator_no_html') || '没有HTML内容');
      return;
    }

    try {
      const tempDir = (await window.electronAPI?.getTempPath?.()) || 'C:\\Temp';
      const folderPath = `${tempDir}\\qapp_temp`;
      const fileName = `${(appName || 'app').replace(/[\\/:*?"<>|]/g, '_')}_edit.html`;
      const filePath = `${folderPath}\\${fileName}`;

      await window.electronAPI?.ensureDir?.(folderPath);
      await window.electronAPI?.writeFile?.(filePath, html);
      await window.electronAPI?.openFolder?.(folderPath);
    } catch (err) {
      console.error('打开源文件失败:', err);
    }
  };

  const handleIconTypeChange = (type: IconType) => {
    setIconType(type);
    dispatch({ type: 'SET_ICON_TYPE', payload: type });
  };

  const handleEmojiSelect = (emoji: string) => {
    setSelectedIcon(emoji);
    setIconType('emoji');
    setUploadedIconUrl(null);
    dispatch({ type: 'SET_ICON_TYPE', payload: 'emoji' });
    dispatch({ type: 'SET_UPLOADED_ICON_DATA', payload: null });
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 512 * 1024) {
      alert(t('creator_icon_too_large') || '图片大小不能超过0.5MB');
      e.target.value = '';
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert(t('creator_icon_invalid_type') || '请选择图片文件');
      e.target.value = '';
      return;
    }

    try {
      const croppedData = await cropImageToSquare(file);
      setIconType('upload');
      setUploadedIconUrl(croppedData);
      dispatch({ type: 'SET_ICON_TYPE', payload: 'upload' });
      dispatch({ type: 'SET_UPLOADED_ICON_DATA', payload: croppedData });
    } catch (err) {
      console.error('处理图片失败:', err);
      alert(t('creator_icon_process_failed') || '处理图片失败');
    }

    e.target.value = '';
  };

  const handleTagToggle = (tagId: string) => {
    dispatch({ type: 'TOGGLE_TAG', payload: tagId });
  };

  // 测试运行应用（真正加载，支持 QApp API）
  const handleTestRun = async () => {
    const html = state.generatedHtml || state.customHtml;
    if (!html) {
      alert(t('creator_no_html') || '没有HTML内容');
      return;
    }

    try {
      // 创建临时测试应用 ID
      const testAppId = TEST_APP_PREFIX + Date.now();
      const testAppName = appName || t('creator_test_app') || '测试应用';

      // 创建临时应用数据
      // 测试运行时给予所有常用权限，方便开发者测试
      const testAppData = {
        id: testAppId,
        name: testAppName,
        icon: selectedIcon,
        description: appDesc || t('creator_test_app_desc') || '预览测试中的应用',
        author: 'Preview',
        useCustomUI: true,
        customHtml: html,
        isTestPreview: true, // 标记为测试预览
        permissions: ['ai', 'storage', 'fs', 'fs.read', 'fs.delete', 'system.open'], // 测试时给予所有权限
      };

      // 保存到 localStorage（临时）
      const customApps = JSON.parse(localStorage.getItem('custom-apps') || '[]');
      // 清理之前的测试应用
      const filteredApps = customApps.filter((app: any) => !app.id?.startsWith(TEST_APP_PREFIX));
      filteredApps.push(testAppData);
      localStorage.setItem('custom-apps', JSON.stringify(filteredApps));

      // 重新加载应用列表以注册新应用
      await loadApps();

      // 启动测试应用
      startApp(testAppId);

      // 监听应用关闭事件，清理测试应用
      const cleanupHandler = async () => {
        window.removeEventListener('close-qapp', cleanupHandler);
        // 延迟清理，确保应用已完全关闭
        setTimeout(async () => {
          const apps = JSON.parse(localStorage.getItem('custom-apps') || '[]');
          const cleaned = apps.filter((app: any) => !app.id?.startsWith(TEST_APP_PREFIX));
          localStorage.setItem('custom-apps', JSON.stringify(cleaned));
          // 从 appLoader 中移除
          appLoader.registeredApps.delete(testAppId);
        }, 100);
      };
      window.addEventListener('close-qapp', cleanupHandler);

    } catch (err: any) {
      console.error('测试运行失败:', err);
      alert((t('creator_test_run_failed') || '测试运行失败: ') + err.message);
    }
  };

  const hasHtml = !!(state.generatedHtml || state.customHtml);

  return (
    <div className="creator-preview-area">
      <div className="preview-header">
        <h4>{t('creator_preview_title') || '预览'}</h4>
        <div className="preview-actions">
          <button
            className="small-btn"
            onClick={handleRefresh}
            title={t('creator_refresh') || '刷新'}
          >
            🔄
          </button>
          <button
            className="small-btn"
            onClick={handleOpenSource}
            title={t('creator_edit_source') || '编辑源码'}
          >
            {t('creator_edit_source') || '编辑源码'}
          </button>
          <button
            className="small-btn"
            onClick={handleExport}
            title={t('creator_export') || '导出'}
          >
            💾
          </button>
        </div>
      </div>

      <div className="preview-container">
        {hasHtml ? (
          <>
            <iframe
              ref={iframeRef}
              id="preview-iframe"
              sandbox="allow-scripts"
              title="Preview"
            />
            <div className="preview-test-hint">
              <span>{t('creator_preview_hint') || '静态预览无法使用 QApp API'}</span>
              <button className="test-run-btn" onClick={handleTestRun}>
                ▶️ {t('creator_test_run') || '测试运行'}
              </button>
            </div>
          </>
        ) : (
          <div className="preview-placeholder">
            <span className="preview-icon">🖼️</span>
            <p>{t('creator_preview_placeholder') || '生成的界面将在这里预览'}</p>
          </div>
        )}
      </div>

      {hasHtml && (
        <div className="preview-info">
          <div className="info-item">
            <label>{t('creator_app_name') || '应用名称'}</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder={t('creator_from_html') || '从HTML提取'}
            />
          </div>

          <div className="info-item">
            <label>{t('creator_app_desc') || '应用描述'}</label>
            <input
              type="text"
              value={appDesc}
              onChange={(e) => setAppDesc(e.target.value)}
              placeholder={t('creator_from_html') || '从HTML提取'}
            />
          </div>

          <div className="info-item">
            <label>{t('creator_icon') || '图标'}</label>
            <div className="icon-picker-wrapper">
              <div className="icon-preview">
                {iconType === 'emoji' ? (
                  <span className="icon-preview-emoji">{selectedIcon}</span>
                ) : uploadedIconUrl ? (
                  <img src={uploadedIconUrl} alt="icon" className="icon-preview-img" />
                ) : (
                  <span className="icon-preview-emoji">📦</span>
                )}
              </div>
              <div className="icon-options">
                <div className="icon-type-tabs">
                  <button
                    className={`icon-tab ${iconType === 'emoji' ? 'active' : ''}`}
                    onClick={() => handleIconTypeChange('emoji')}
                  >
                    {t('creator_icon_emoji') || '表情'}
                  </button>
                  <button
                    className={`icon-tab ${iconType === 'upload' ? 'active' : ''}`}
                    onClick={() => handleIconTypeChange('upload')}
                  >
                    {t('creator_icon_upload') || '上传'}
                  </button>
                </div>

                {iconType === 'emoji' && (
                  <div className="icon-emoji-panel">
                    <div className="icon-presets-grid">
                      {DEFAULT_ICONS.map((emoji) => (
                        <span
                          key={emoji}
                          className={`icon-preset ${selectedIcon === emoji ? 'selected' : ''}`}
                          onClick={() => handleEmojiSelect(emoji)}
                        >
                          {emoji}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {iconType === 'upload' && (
                  <div className="icon-upload-panel">
                    <input
                      type="file"
                      id="icon-file-input"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleIconUpload}
                    />
                    <button
                      className="icon-upload-btn"
                      onClick={() => document.getElementById('icon-file-input')?.click()}
                    >
                      📤 {t('creator_select_image') || '选择图片'}
                    </button>
                    <span className="icon-upload-hint">
                      {t('creator_icon_hint') || '最大0.5MB，自动裁剪为方形'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="info-item">
            <label>
              {t('creator_tags') || '标签'}{' '}
              <span className="tag-count-hint">
                ({t('creator_max_tags') || '最多4个'})
              </span>
            </label>
            <div className="tags-selector">
              {PRESET_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  className={`preset-tag-btn ${
                    state.selectedTags.includes(tag.id) ? 'selected' : ''
                  }`}
                  onClick={() => handleTagToggle(tag.id)}
                >
                  <span className="tag-icon">{tag.icon}</span>
                  <span className="tag-name">{tag.name()}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="info-item publish-section">
            <button
              className="publish-btn"
              onClick={() => onPublish?.(appName, appDesc, selectedIcon, iconType, uploadedIconUrl)}
              disabled={state.publishStatus === 'PENDING_REVIEW' || state.isPublishing}
            >
              {state.isPublishing
                ? '⏳ ' + (t('status_submitting') || '正在提交...')
                : state.publishStatus === 'PENDING_REVIEW'
                  ? '⏳ ' + (t('status_pending_review') || '正在审核')
                  : state.publishStatus === 'APPROVED'
                    ? '🔄 ' + (t('creator_publish_update') || '发布新版本')
                    : '🚀 ' + (t('creator_publish') || '发布到广场')
              }
            </button>
            <span className="publish-hint">
              {state.isPublishing
                ? (t('creator_submitting_hint') || '正在提交审核，请稍候...')
                : state.publishStatus === 'PENDING_REVIEW'
                  ? (t('creator_under_review_hint') || '应用正在审核中，请等待审核结果')
                  : state.publishStatus === 'APPROVED'
                    ? (t('creator_approved_hint') || '应用已上架，可发布新版本')
                    : state.publishStatus === 'REJECTED'
                      ? (t('creator_rejected_hint') || '应用审核未通过，请修改后重新提交')
                      : (t('creator_publish_hint') || '发布后需审核通过才能在广场显示')
              }
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default PreviewArea;

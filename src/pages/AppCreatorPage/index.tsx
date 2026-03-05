// AppCreator 主页面组件

import { t } from '../../utils/i18n';
import { CreatorProvider, useCreator } from './CreatorContext';
import {
  ModeSidebar,
  PreviewArea,
  AIChatMode,
  AIPlanMode,
  UploadMode,
  AgentMode,
  NoUIMode,
} from './components';
import { useAuth } from '../../contexts/AuthContext';
import { useApp } from '../../contexts/AppContext';
import { qlingAuth } from '../../services';
import './AppCreatorPage.css';

interface AppCreatorPageProps {
  onBack?: () => void;
  editingAppId?: string | null;
}

function AppCreatorContent({ onBack }: AppCreatorPageProps) {
  const { state, saveApp, dispatch } = useCreator();
  const { isLoggedIn, user } = useAuth();
  const { loadApps } = useApp();

  const handleSave = async () => {
    const appData = saveApp();
    if (appData) {
      alert(t('creator_app_saved', { name: appData.name, action: t('creator_saved') || '保存' }) || `应用"${appData.name}"已保存！`);
      // 重新加载应用列表
      await loadApps();
      onBack?.();
    }
  };

  const handlePreview = () => {
    // 预览功能
    const html = state.generatedHtml || state.customHtml;
    if (!html) {
      alert(t('creator_no_html_preview') || '请先生成或上传HTML');
      return;
    }
    const previewWin = window.open('', '_blank', 'width=800,height=600');
    if (previewWin) {
      previewWin.document.write(html);
    }
  };

  const handlePublish = async (appName: string, appDesc: string, icon: string, iconType: 'emoji' | 'upload', uploadedIconData: string | null) => {
    // 检查登录状态
    if (!isLoggedIn) {
      alert(t('creator_login_required') || '请先登录后再发布应用');
      return;
    }

    // 获取 HTML 内容
    const html = state.generatedHtml || state.customHtml;
    if (!html) {
      alert(t('creator_no_html_publish') || '请先生成或上传HTML');
      return;
    }

    // 验证必填字段
    if (!appName.trim()) {
      alert(t('creator_name_required') || '请输入应用名称');
      return;
    }

    if (!appDesc.trim()) {
      alert(t('creator_desc_required') || '请输入应用描述');
      return;
    }

    // 检查是否重名（仅对新应用，编辑时允许保持原名）
    const savedApps = JSON.parse(localStorage.getItem('custom-apps') || '[]');
    const isDuplicate = savedApps.some((app: any) =>
      app.name === appName.trim() && app.id !== state.editingAppId
    );
    if (isDuplicate) {
      alert(t('creator_name_exists') || `应用名称"${appName}"已存在，请使用其他名称`);
      return;
    }

    // 设置正在发布状态
    dispatch({ type: 'SET_PUBLISHING', payload: true });

    try {
      // 准备图标数据
      const finalIcon = iconType === 'upload' && uploadedIconData ? uploadedIconData : icon;

      // 检查是否是更新已发布的应用
      const existingApp = state.editingAppId
        ? savedApps.find((a: any) => a.id === state.editingAppId)
        : null;
      const isUpdate = existingApp && existingApp.publishedStoreId;

      let qappId: string;
      let qappData: any;
      let submitResult: any;

      if (isUpdate) {
        // 更新已发布的应用
        const updateResult = await qlingAuth.updateQApp(existingApp.publishedStoreId, {
          name: appName,
          icon: finalIcon,
          description: appDesc,
          htmlContent: html,
          tags: state.selectedTags,
          platforms: ['windows', 'macos'],
          permissions: [],
        });

        if (!updateResult.success) {
          throw new Error(updateResult.message || '更新应用失败');
        }

        qappData = updateResult.data;
        qappId = existingApp.publishedStoreId;

        // 重新提交审核
        submitResult = await qlingAuth.submitQAppForReview(qappId);

        if (!submitResult.success) {
          throw new Error(submitResult.message || '提交审核失败');
        }
      } else {
        // 创建新应用
        const appId = 'app-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

        const createResult = await qlingAuth.createQApp({
          appId,
          name: appName,
          icon: finalIcon,
          description: appDesc,
          htmlContent: html,
          tags: state.selectedTags,
          platforms: ['windows', 'macos'],
          permissions: [],
        });

        if (!createResult.success) {
          throw new Error(createResult.message || '创建应用失败');
        }

        qappData = createResult.data;
        qappId = qappData.id;

        // 提交审核
        submitResult = await qlingAuth.submitQAppForReview(qappId);

        if (!submitResult.success) {
          throw new Error(submitResult.message || '提交审核失败');
        }
      }

      // 获取 AI 审核结果
      const reviewData = submitResult.data;
      const aiReviewResult = reviewData?.aiReviewResult;
      const finalStatus = reviewData?.status || 'PENDING_REVIEW';

      // 保存到本地，包含发布状态信息
      const localAppId = state.editingAppId || 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

      // 保留原有的author和authorId，如果是编辑模式
      const existingAuthor = state.originalAppData?.author;
      const existingAuthorId = state.originalAppData?.authorId;

      const appDataToSave: any = {
        id: localAppId,
        name: appName,
        icon: finalIcon,
        description: appDesc,
        author: existingAuthor || user?.username || 'User',
        authorId: existingAuthorId || user?.id,
        useCustomUI: true,
        customHtml: html,
        enableCustomAgent: state.enableCustomAgent,
        nodes: state.enableCustomAgent ? Array.from(state.nodes.entries()) : [],
        connections: state.enableCustomAgent ? state.connections : [],
        tags: state.selectedTags,
        // 发布状态信息
        publishedStoreId: qappId,
        publishStatus: finalStatus,
        publishedVersion: qappData.version || '1.0.0',
        publishedAt: new Date().toISOString(),
      };

      // 如果被拒绝，保存拒绝原因
      if (finalStatus === 'REJECTED' && reviewData?.rejectReason) {
        appDataToSave.rejectReason = reviewData.rejectReason;
      }

      // 保存到 localStorage
      const updatedApps = JSON.parse(localStorage.getItem('custom-apps') || '[]');
      const existingIndex = updatedApps.findIndex((a: any) => a.id === localAppId);
      if (existingIndex !== -1) {
        updatedApps[existingIndex] = appDataToSave;
      } else {
        updatedApps.push(appDataToSave);
      }
      localStorage.setItem('custom-apps', JSON.stringify(updatedApps));

      // 根据审核结果显示不同消息
      let message: string;
      if (aiReviewResult) {
        if (aiReviewResult.approved) {
          message = t('creator_review_approved') || '应用已通过审核，将在广场显示';
        } else {
          message = (t('creator_review_rejected') || '应用审核未通过') + '\n' +
            (t('creator_reject_reason', { reason: aiReviewResult.reason }) || `拒绝原因：${aiReviewResult.reason}`);
        }
      } else if (finalStatus === 'PENDING_REVIEW') {
        message = t('creator_review_pending') || '应用已提交，等待人工审核';
      } else if (finalStatus === 'APPROVED') {
        message = t('creator_review_approved') || '应用已通过审核，将在广场显示';
      } else {
        message = isUpdate
          ? (t('creator_update_success') || '应用更新已提交审核，审核通过后将在广场显示')
          : (t('creator_publish_success') || '应用已提交审核，审核通过后将在广场显示');
      }
      alert(message);

      // 重新加载应用列表
      await loadApps();
      onBack?.();
    } catch (error: any) {
      console.error('发布失败:', error);

      // 处理特定错误
      if (error.code === 'APP_ID_EXISTS') {
        alert(t('creator_app_id_exists') || '应用ID已存在，请重试');
      } else if (error.code === 'INVALID_HTML_CONTENT') {
        alert(t('creator_invalid_html') || 'HTML内容包含危险元素，请检查后重试');
      } else if (error.status === 401) {
        alert(t('creator_login_expired') || '登录已过期，请重新登录');
      } else {
        alert(t('creator_publish_failed', { error: error.message }) || `发布失败: ${error.message}`);
      }
    } finally {
      // 重置发布状态
      dispatch({ type: 'SET_PUBLISHING', payload: false });
    }
  };

  const handleNoUISave = async (data: {
    name: string;
    icon: string;
    description: string;
    systemPrompt: string;
    prologue: string;
  }) => {
    // 保存无 UI 模式的应用
    const appId = 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const appData = {
      id: appId,
      name: data.name,
      icon: data.icon,
      description: data.description,
      author: user?.username || 'User',
      authorId: user?.id,
      useCustomUI: false,
      systemPrompt: data.systemPrompt,
      prologue: data.prologue,
      nodes: [] as [string, unknown][],
      connections: [] as unknown[],
    };

    // 保存到 localStorage
    const savedApps = JSON.parse(localStorage.getItem('custom-apps') || '[]');
    savedApps.push(appData);
    localStorage.setItem('custom-apps', JSON.stringify(savedApps));

    alert(t('creator_app_saved', { name: data.name, action: t('creator_saved') || '保存' }) || `应用"${data.name}"已保存！`);
    // 重新加载应用列表
    await loadApps();
    onBack?.();
  };

  const renderModeContent = () => {
    switch (state.mode) {
      case 'ai-chat':
        return (
          <>
            <AIChatMode />
            <PreviewArea onPublish={handlePublish} />
          </>
        );
      case 'ai-plan':
        return <AIPlanMode />;
      case 'upload':
        return (
          <>
            <UploadMode />
            <PreviewArea onPublish={handlePublish} />
          </>
        );
      case 'agent':
        return <AgentMode />;
      case 'no-ui':
        return <NoUIMode onSave={handleNoUISave} />;
      default:
        return null;
    }
  };

  return (
    <div className="app-creator-page">
      <div className="creator-header">
        <div className="header-left">
          <button className="back-btn" onClick={onBack}>
            ← {t('back') || '返回'}
          </button>
          <h2>{t('creator_title') || '创建 Q 应用'}</h2>
        </div>
        <div className="header-right">
          <button className="header-btn secondary" onClick={handlePreview}>
            👁️ {t('creator_preview') || '预览'}
          </button>
          <button className="header-btn primary" onClick={handleSave}>
            💾 {t('save') || '保存'}
          </button>
        </div>
      </div>

      <div className="creator-body">
        <ModeSidebar disabled={state.isGenerating} />
        <div className="creator-main">
          {renderModeContent()}
        </div>
      </div>
    </div>
  );
}

export function AppCreatorPage(props: AppCreatorPageProps) {
  return (
    <CreatorProvider editingAppId={props.editingAppId}>
      <AppCreatorContent {...props} />
    </CreatorProvider>
  );
}

export default AppCreatorPage;

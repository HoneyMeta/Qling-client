// 上传 HTML 模式组件

import { useState, useRef } from 'react';
import { t } from '../../../utils/i18n';
import { useCreator } from '../CreatorContext';
import './UploadMode.css';

export function UploadMode() {
  const { dispatch } = useCreator();
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.html') || file.name.endsWith('.htm'))) {
      loadHtmlFile(file);
    } else {
      alert(t('creator_upload_file_type') || '请上传 .html 或 .htm 文件');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadHtmlFile(file);
    }
  };

  const loadHtmlFile = async (file: File) => {
    try {
      const text = await file.text();
      dispatch({ type: 'SET_GENERATED_HTML', payload: text });
      dispatch({ type: 'SET_CUSTOM_HTML', payload: text });
      alert(t('creator_file_loaded', { name: file.name }) || `已加载 ${file.name}`);
    } catch (err) {
      console.error('读取文件失败:', err);
      alert(t('creator_file_load_failed') || '读取文件失败');
    }
  };

  const handleSelectClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="creator-upload-area">
      <div
        className={`upload-zone ${isDragOver ? 'dragover' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="upload-icon">📁</div>
        <h3>{t('creator_upload') || '上传HTML文件'}</h3>
        <p>{t('creator_upload_hint') || '拖拽文件到这里或点击选择'}</p>
        <button className="action-btn primary" onClick={handleSelectClick}>
          {t('creator_select_file') || '选择文件'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,.htm"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />
      </div>

      <div className="upload-tips">
        <h4>💡 {t('tip') || '提示'}</h4>
        <ul>
          <li>{t('creator_upload_tip1') || '支持 .html 和 .htm 文件'}</li>
          <li>{t('creator_upload_tip2') || 'HTML 可以使用 QApp API 调用 AI、存储等功能'}</li>
          <li>{t('creator_upload_tip3') || '在 <title> 标签中设置应用名称'}</li>
        </ul>
      </div>
    </div>
  );
}

export default UploadMode;

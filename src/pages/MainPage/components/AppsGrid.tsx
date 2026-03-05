// 应用网格组件

import { useState, useCallback } from 'react';
import { useApp } from '../../../contexts';
import { AppCard, AddAppCard, StoreCard } from './AppCard';
import { ContextMenu } from './ContextMenu';
import { AppDetailsModal } from './AppDetailsModal';
import type { QAppManifest } from '../../../types';
import { t } from '../../../utils';
import './AppsGrid.css';

interface AppsGridProps {
  onShowCreator: () => void;
  onShowStore: () => void;
  onEditApp?: (appId: string) => void;
}

export function AppsGrid({ onShowCreator, onShowStore, onEditApp }: AppsGridProps) {
  const { getSortedApps, startApp, togglePin, reorderApps, appData, deleteApp } = useApp();
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    app: QAppManifest;
  } | null>(null);
  const [detailsModal, setDetailsModal] = useState<QAppManifest | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const apps = getSortedApps().map(app => ({
    ...app,
    isPinned: appData.pinned.includes(app.id)
  }));

  const handleStartApp = useCallback((appId: string) => {
    startApp(appId);
  }, [startApp]);

  const handleContextMenu = useCallback((e: React.MouseEvent, app: QAppManifest) => {
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      app
    });
  }, []);

  const handleCloseContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const handleTogglePin = useCallback(() => {
    if (contextMenu?.app) {
      togglePin(contextMenu.app.id);
    }
    setContextMenu(null);
  }, [contextMenu, togglePin]);

  const handleDragStart = useCallback((_e: React.DragEvent, index: number) => {
    setDragIndex(index);
  }, []);

  const handleDragOver = useCallback((_e: React.DragEvent, index: number) => {
    if (dragIndex !== null && dragIndex !== index) {
      reorderApps(dragIndex, index);
      setDragIndex(index);
    }
  }, [dragIndex, reorderApps]);

  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
  }, []);

  const handleDelete = useCallback(async () => {
    if (contextMenu?.app) {
      const confirmed = window.confirm(t('confirm_delete_app', { name: contextMenu.app.name }) || `确定要删除应用"${contextMenu.app.name}"吗？`);
      if (confirmed) {
        try {
          await deleteApp(contextMenu.app.id);
        } catch (e) {
          alert(t('delete_app_failed') || '删除应用失败');
        }
      }
    }
    setContextMenu(null);
  }, [contextMenu, deleteApp]);

  const handleViewDetails = useCallback(() => {
    if (contextMenu?.app) {
      setDetailsModal(contextMenu.app);
    }
    setContextMenu(null);
  }, [contextMenu]);

  const handleEdit = useCallback(() => {
    if (contextMenu?.app && onEditApp) {
      onEditApp(contextMenu.app.id);
    }
    setContextMenu(null);
  }, [contextMenu, onEditApp]);

  const handleCloseDetailsModal = useCallback(() => {
    setDetailsModal(null);
  }, []);

  return (
    <div className="apps-grid-container">
      <div className="apps-grid-header">
        <span className="apps-count">{t('app_count', { count: apps.length })}</span>
      </div>

      <div className="apps-grid">
        {apps.map((app, index) => (
          <AppCard
            key={app.id}
            app={app}
            index={index}
            onStart={handleStartApp}
            onContextMenu={handleContextMenu}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          />
        ))}
        <AddAppCard onClick={onShowCreator} />
        <StoreCard onClick={onShowStore} />
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          app={contextMenu.app}
          isPinned={appData.pinned.includes(contextMenu.app.id)}
          onClose={handleCloseContextMenu}
          onTogglePin={handleTogglePin}
          onStart={() => {
            handleStartApp(contextMenu.app.id);
            setContextMenu(null);
          }}
          onDelete={handleDelete}
          onViewDetails={handleViewDetails}
          onEdit={handleEdit}
        />
      )}

      {detailsModal && (
        <AppDetailsModal
          app={detailsModal}
          onClose={handleCloseDetailsModal}
        />
      )}
    </div>
  );
}

export default AppsGrid;

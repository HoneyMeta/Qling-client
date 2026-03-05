// 截图页面组件

import { useState, useRef, useEffect, useCallback } from 'react';
import './ScreenshotPage.css';

interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se' | null;

export function ScreenshotPage() {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<ResizeDirection>(null);
  const [hasSelection, setHasSelection] = useState(false);
  const [selectionRect, setSelectionRect] = useState<SelectionRect>({ x: 0, y: 0, width: 0, height: 0 });
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const startPosRef = useRef({ x: 0, y: 0 });
  const moveStartRectRef = useRef<SelectionRect | null>(null);

  // 监听截图图片
  useEffect(() => {
    if (window.electronAPI?.onScreenshotImage) {
      window.electronAPI.onScreenshotImage((imageData: string) => {
        setImageDataUrl(imageData);
        // 获取图像实际尺寸
        const img = new Image();
        img.onload = () => {
          setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
        };
        img.src = imageData;
      });
    }
  }, []);

  // 键盘事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancel();
      } else if (e.key === 'Enter' && hasSelection) {
        copy();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [hasSelection]);

  const cancel = useCallback(() => {
    window.electronAPI?.screenshotCancel?.();
  }, []);

  const getSelectedImage = useCallback(async (): Promise<string | null> => {
    if (!imageDataUrl || selectionRect.width < 1 || selectionRect.height < 1) return null;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const img = new Image();
    img.src = imageDataUrl;

    await new Promise<void>(resolve => {
      if (img.complete) resolve();
      else img.onload = () => resolve();
    });

    // 计算缩放比例
    const scaleX = img.naturalWidth / window.innerWidth;
    const scaleY = img.naturalHeight / window.innerHeight;

    canvas.width = Math.round(selectionRect.width * scaleX);
    canvas.height = Math.round(selectionRect.height * scaleY);

    ctx.drawImage(
      img,
      Math.round(selectionRect.x * scaleX),
      Math.round(selectionRect.y * scaleY),
      Math.round(selectionRect.width * scaleX),
      Math.round(selectionRect.height * scaleY),
      0, 0, canvas.width, canvas.height
    );

    return canvas.toDataURL('image/png');
  }, [imageDataUrl, selectionRect]);

  const copy = useCallback(async () => {
    const imageData = await getSelectedImage();
    if (imageData) {
      window.electronAPI?.screenshotCopy?.(imageData);
    }
  }, [getSelectedImage]);

  const save = useCallback(async () => {
    const imageData = await getSelectedImage();
    if (imageData) {
      window.electronAPI?.screenshotSave?.(imageData);
    }
  }, [getSelectedImage]);

  const analyzeWithAI = useCallback(async () => {
    const imageData = await getSelectedImage();
    if (imageData) {
      window.electronAPI?.screenshotAnalyze?.(imageData);
    }
  }, [getSelectedImage]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.toolbar')) return;

    setIsDrawing(true);
    startPosRef.current = { x: e.clientX, y: e.clientY };
    setHasSelection(false);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDrawing) {
      const x = Math.min(startPosRef.current.x, e.clientX);
      const y = Math.min(startPosRef.current.y, e.clientY);
      const width = Math.abs(e.clientX - startPosRef.current.x);
      const height = Math.abs(e.clientY - startPosRef.current.y);
      setSelectionRect({ x, y, width, height });
    } else if (isMoving && moveStartRectRef.current) {
      const dx = e.clientX - startPosRef.current.x;
      const dy = e.clientY - startPosRef.current.y;
      let newX = moveStartRectRef.current.x + dx;
      let newY = moveStartRectRef.current.y + dy;
      newX = Math.max(0, Math.min(newX, window.innerWidth - selectionRect.width));
      newY = Math.max(0, Math.min(newY, window.innerHeight - selectionRect.height));
      setSelectionRect(prev => ({ ...prev, x: newX, y: newY }));
    } else if (isResizing && resizeDirection && moveStartRectRef.current) {
      const rect = moveStartRectRef.current;
      const dx = e.clientX - startPosRef.current.x;
      const dy = e.clientY - startPosRef.current.y;
      let newRect = { ...rect };

      if (resizeDirection.includes('e')) {
        newRect.width = Math.max(20, rect.width + dx);
      }
      if (resizeDirection.includes('w')) {
        const newWidth = Math.max(20, rect.width - dx);
        newRect.x = rect.x + rect.width - newWidth;
        newRect.width = newWidth;
      }
      if (resizeDirection.includes('s')) {
        newRect.height = Math.max(20, rect.height + dy);
      }
      if (resizeDirection.includes('n')) {
        const newHeight = Math.max(20, rect.height - dy);
        newRect.y = rect.y + rect.height - newHeight;
        newRect.height = newHeight;
      }

      // 边界限制
      newRect.x = Math.max(0, newRect.x);
      newRect.y = Math.max(0, newRect.y);
      if (newRect.x + newRect.width > window.innerWidth) {
        newRect.width = window.innerWidth - newRect.x;
      }
      if (newRect.y + newRect.height > window.innerHeight) {
        newRect.height = window.innerHeight - newRect.y;
      }

      setSelectionRect(newRect);
    }
  }, [isDrawing, isMoving, isResizing, resizeDirection, selectionRect.width, selectionRect.height]);

  const handleMouseUp = useCallback(() => {
    if (isDrawing && selectionRect.width > 10 && selectionRect.height > 10) {
      setHasSelection(true);
    }
    setIsDrawing(false);
    setIsMoving(false);
    setIsResizing(false);
    setResizeDirection(null);
  }, [isDrawing, selectionRect.width, selectionRect.height]);

  const handleSelectionMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMoving(true);
    startPosRef.current = { x: e.clientX, y: e.clientY };
    moveStartRectRef.current = { ...selectionRect };
  }, [selectionRect]);

  const handleResizeMouseDown = useCallback((e: React.MouseEvent, direction: ResizeDirection) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    startPosRef.current = { x: e.clientX, y: e.clientY };
    moveStartRectRef.current = { ...selectionRect };
  }, [selectionRect]);

  // 计算工具栏位置，确保不超出屏幕
  const getToolbarStyle = useCallback((): React.CSSProperties => {
    const toolbarWidth = 200;
    const toolbarHeight = 48;
    let left = selectionRect.x + selectionRect.width - toolbarWidth;
    let top = selectionRect.y + selectionRect.height + 10;

    // 确保不超出右边界
    if (left + toolbarWidth > window.innerWidth) {
      left = window.innerWidth - toolbarWidth - 10;
    }
    // 确保不超出左边界
    if (left < 10) {
      left = 10;
    }
    // 如果下方空间不足，显示在选择框上方
    if (top + toolbarHeight > window.innerHeight - 10) {
      top = selectionRect.y - toolbarHeight - 10;
    }

    return { left, top };
  }, [selectionRect]);

  return (
    <div
      ref={containerRef}
      className="screenshot-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {imageDataUrl && (
        <img
          className="screenshot-bg"
          src={imageDataUrl}
          alt=""
        />
      )}

      {(isDrawing || hasSelection) && (
        <div
          className="selection-area"
          style={{
            left: selectionRect.x,
            top: selectionRect.y,
            width: selectionRect.width,
            height: selectionRect.height,
          }}
          onMouseDown={handleSelectionMouseDown}
        >
          <div className="size-tip">
            {Math.round(selectionRect.width)} × {Math.round(selectionRect.height)}
          </div>
          {hasSelection && (
            <>
              {/* 四角手柄 */}
              <div className="resize-handle nw" onMouseDown={(e) => handleResizeMouseDown(e, 'nw')} />
              <div className="resize-handle ne" onMouseDown={(e) => handleResizeMouseDown(e, 'ne')} />
              <div className="resize-handle sw" onMouseDown={(e) => handleResizeMouseDown(e, 'sw')} />
              <div className="resize-handle se" onMouseDown={(e) => handleResizeMouseDown(e, 'se')} />
              {/* 四边手柄 */}
              <div className="resize-handle n" onMouseDown={(e) => handleResizeMouseDown(e, 'n')} />
              <div className="resize-handle s" onMouseDown={(e) => handleResizeMouseDown(e, 's')} />
              <div className="resize-handle w" onMouseDown={(e) => handleResizeMouseDown(e, 'w')} />
              <div className="resize-handle e" onMouseDown={(e) => handleResizeMouseDown(e, 'e')} />
            </>
          )}
        </div>
      )}

      {hasSelection && (
        <div className="toolbar" style={getToolbarStyle()}>
          <button className="toolbar-btn danger" onClick={cancel} title="取消 (Esc)">✕</button>
          <div className="toolbar-divider" />
          <button className="toolbar-btn" onClick={save} title="保存">💾</button>
          <button className="toolbar-btn" onClick={analyzeWithAI} title="AI分析">🤖</button>
          <button className="toolbar-btn primary" onClick={copy} title="复制 (Enter)">✓</button>
        </div>
      )}

      {!hasSelection && !isDrawing && (
        <div className="shortcut-tip">
          <div className="shortcut-item">
            <span className="shortcut-key">Esc</span>
            <span>取消</span>
          </div>
          <div className="shortcut-item">
            <span className="shortcut-key">Enter</span>
            <span>复制</span>
          </div>
          <div className="shortcut-item">
            <span>拖动选择区域</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScreenshotPage;

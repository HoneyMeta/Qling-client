// Agent 模式组件 - 自定义 AI 逻辑

import React from 'react';
import { t } from '../../../utils/i18n';
import { useCreator } from '../CreatorContext';
import { BUILTIN_PRESETS, NODE_TYPES } from '../constants';
import { getSavedCustomLogics } from '../utils';
import './AgentMode.css';

export function AgentMode() {
  const { state, setAgentViewMode, selectBuiltinPreset, selectCustomLogic, deleteCustomLogic } =
    useCreator();

  const customLogics = getSavedCustomLogics();
  
  // 删除确认对话框状态
  const [deleteConfirm, setDeleteConfirm] = React.useState<{ logicId: string; name: string } | null>(null);

  const handleUsePreset = (presetKey: string) => {
    selectBuiltinPreset(presetKey);
  };

  const handleEditPreset = (presetKey: string) => {
    selectBuiltinPreset(presetKey);
    setAgentViewMode('editor');
  };

  const handleUseCustomLogic = (logicId: string) => {
    selectCustomLogic(logicId);
  };

  const handleEditCustomLogic = (logicId: string) => {
    selectCustomLogic(logicId);
    setAgentViewMode('editor');
  };

  const handleDeleteCustomLogic = (logicId: string) => {
    const logic = customLogics.find((l) => l.id === logicId);
    if (!logic) return;
    
    // 显示删除确认对话框
    setDeleteConfirm({ logicId, name: logic.name });
  };
  
  const confirmDelete = () => {
    if (deleteConfirm) {
      deleteCustomLogic(deleteConfirm.logicId);
      setDeleteConfirm(null);
    }
  };

  const handleCreateNew = () => {
    setAgentViewMode('editor');
  };

  if (state.agentViewMode === 'editor') {
    return <AgentEditor />;
  }

  return (
    <div className="creator-agent-list-main">
      <div className="agent-list-header">
        <h3>{t('agent_preset_title') || 'AI 角色预设'}</h3>
        <p>{t('agent_preset_desc') || '选择一个预设角色或创建自定义 AI 逻辑'}</p>
      </div>

      <div className="agent-list-content">
        {/* 内置预设 */}
        <div className="agent-section">
          <h4 className="agent-section-title">
            <span className="section-icon">⭐</span>
            {t('agent_preset_builtin') || '内置预设'}
          </h4>
          <div className="agent-preset-grid">
            {Object.entries(BUILTIN_PRESETS).map(([key, preset]) => {
              const isSelected =
                state.selectedPreset?.type === 'builtin' && state.selectedPreset?.key === key;
              return (
                <div
                  key={key}
                  className={`agent-preset-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleUsePreset(key)}
                >
                  <div className="preset-icon">{preset.icon}</div>
                  <div className="preset-info">
                    <div className="preset-name">{preset.name()}</div>
                    <div className="preset-desc">{preset.description()}</div>
                  </div>
                  <div className="preset-actions">
                    <button
                      className={`preset-use-btn ${isSelected ? 'active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUsePreset(key);
                      }}
                    >
                      {isSelected ? '✓ ' : ''}
                      {t('agent_use_preset') || '使用'}
                    </button>
                    <button
                      className="preset-edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditPreset(key);
                      }}
                      title={t('agent_edit_logic') || '编辑'}
                    >
                      ✏️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 自定义逻辑 */}
        <div className="agent-section">
          <h4 className="agent-section-title">
            <span className="section-icon">🔧</span>
            {t('agent_preset_custom') || '自定义逻辑'}
          </h4>

          {customLogics.length > 0 ? (
            <div className="agent-custom-list">
              {customLogics.map((logic) => {
                const isSelected =
                  state.selectedPreset?.type === 'custom' && state.selectedPreset?.id === logic.id;
                return (
                  <div
                    key={logic.id}
                    className={`agent-custom-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleUseCustomLogic(logic.id)}
                  >
                    <div className="custom-icon">{logic.icon || '🤖'}</div>
                    <div className="custom-info">
                      <div className="custom-name">{logic.name}</div>
                      <div className="custom-desc">{logic.description || ''}</div>
                    </div>
                    <div className="custom-actions">
                      <button
                        className={`custom-action-btn use ${isSelected ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseCustomLogic(logic.id);
                        }}
                        title={t('agent_use_preset') || '使用'}
                      >
                        ▶️
                      </button>
                      <button
                        className="custom-action-btn edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditCustomLogic(logic.id);
                        }}
                        title={t('agent_edit_logic') || '编辑'}
                      >
                        ✏️
                      </button>
                      <button
                        className="custom-action-btn delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCustomLogic(logic.id);
                        }}
                        title={t('agent_delete_logic') || '删除'}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="agent-empty-hint">
              <span className="empty-icon">📭</span>
              <p>{t('agent_no_custom_logic') || '暂无自定义逻辑'}</p>
            </div>
          )}

          <button className="agent-create-btn" onClick={handleCreateNew}>
            <span className="create-icon">➕</span>
            <span>{t('agent_create_new') || '创建新逻辑'}</span>
          </button>
        </div>
      </div>
      
      {/* 删除确认对话框 */}
      {deleteConfirm && (
        <div className="save-dialog-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="save-dialog delete-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="save-dialog-header">
              <h3>{t('agent_delete_logic') || '删除逻辑'}</h3>
              <button className="close-btn" onClick={() => setDeleteConfirm(null)}>×</button>
            </div>
            <div className="save-dialog-body">
              <div className="delete-confirm-message">
                <span className="warning-icon">⚠️</span>
                <p>{t('agent_confirm_delete_logic', { name: deleteConfirm.name }) || `确定要删除"${deleteConfirm.name}"吗？`}</p>
              </div>
            </div>
            <div className="save-dialog-footer">
              <button className="cancel-btn" onClick={() => setDeleteConfirm(null)}>
                {t('cancel') || '取消'}
              </button>
              <button className="confirm-btn delete-btn" onClick={confirmDelete}>
                {t('delete') || '删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Agent 编辑器组件
function AgentEditor() {
  const { state, dispatch, setAgentViewMode, addNode, deleteNode, selectNode, updateNodeConfig, saveCurrentLogic } =
    useCreator();
  
  // 连接线状态
  const [draggingConnection, setDraggingConnection] = React.useState<{
    fromNode: string;
    fromPort: string;
    toX: number;
    toY: number;
  } | null>(null);
  const canvasRef = React.useRef<HTMLDivElement>(null);
  
  // 保存对话框状态
  const [showSaveDialog, setShowSaveDialog] = React.useState(false);
  const [saveFormData, setSaveFormData] = React.useState({
    name: '',
    icon: '🤖',
    description: '',
  });

  const handleBackToList = () => {
    setAgentViewMode('list');
  };

  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    dispatch({
      type: 'UPDATE_NODE',
      payload: { id: nodeId, data: { x, y } },
    });
  };

  const handleSaveLogic = () => {
    if (state.nodes.size === 0) {
      // 使用简单的提示，不使用 alert
      return;
    }

    // 打开保存对话框
    setSaveFormData({
      name: state.selectedPreset?.name || '',
      icon: state.selectedPreset?.icon || '🤖',
      description: state.selectedPreset?.description || '',
    });
    setShowSaveDialog(true);
  };
  
  const handleConfirmSave = () => {
    if (!saveFormData.name.trim()) {
      return;
    }
    
    saveCurrentLogic(saveFormData.name, saveFormData.icon, saveFormData.description);
    setShowSaveDialog(false);
    
    // 显示成功提示（可以用更好的 toast 组件替代）
    setTimeout(() => {
      setAgentViewMode('list');
    }, 100);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const nodeType = e.dataTransfer.getData('text/plain');
    if (nodeType) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / state.scale - 80;
      const y = (e.clientY - rect.top) / state.scale - 20;
      addNode(nodeType, Math.max(10, x), Math.max(10, y));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // 开始拖拽连接线
  const handlePortMouseDown = (e: React.MouseEvent, nodeId: string, port: string, isOutput: boolean) => {
    if (!isOutput) return; // 只允许从输出端口开始拖拽
    
    e.stopPropagation();
    e.preventDefault();
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    setDraggingConnection({
      fromNode: nodeId,
      fromPort: port,
      toX: (e.clientX - rect.left) / state.scale,
      toY: (e.clientY - rect.top) / state.scale,
    });
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!rect) return;
      setDraggingConnection(prev => prev ? {
        ...prev,
        toX: (moveEvent.clientX - rect.left) / state.scale,
        toY: (moveEvent.clientY - rect.top) / state.scale,
      } : null);
    };
    
    const handleMouseUp = (upEvent: MouseEvent) => {
      // 检查是否释放在输入端口上
      const target = upEvent.target as HTMLElement;
      const inputPort = target.closest('.node-port.input');
      
      if (inputPort) {
        const toNode = inputPort.closest('.canvas-node')?.getAttribute('data-node-id');
        const toPort = inputPort.getAttribute('data-port');
        
        if (toNode && toPort && toNode !== nodeId) {
          // 创建连接
          dispatch({
            type: 'ADD_CONNECTION',
            payload: {
              from: { nodeId, port },
              to: { nodeId: toNode, port: toPort },
            },
          });
        }
      }
      
      setDraggingConnection(null);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // 获取节点端口的位置
  const getPortPosition = (nodeId: string, port: string, isOutput: boolean) => {
    const node = state.nodes.get(nodeId);
    if (!node) return { x: 0, y: 0 };
    
    const nodeType = NODE_TYPES[node.type];
    if (!nodeType) return { x: 0, y: 0 };
    
    const nodeWidth = 160;
    const nodeHeight = 40;
    const portSize = 12;
    
    let x = node.x;
    let y = node.y + nodeHeight / 2;
    
    if (isOutput) {
      x += nodeWidth + portSize / 2;
      const outputIndex = nodeType.outputs.indexOf(port);
      if (outputIndex >= 0 && nodeType.outputs.length > 1) {
        y += (outputIndex - (nodeType.outputs.length - 1) / 2) * 20;
      }
    } else {
      x -= portSize / 2;
      const inputIndex = nodeType.inputs.indexOf(port);
      if (inputIndex >= 0 && nodeType.inputs.length > 1) {
        y += (inputIndex - (nodeType.inputs.length - 1) / 2) * 20;
      }
    }
    
    return { x, y };
  };

  return (
    <div className="creator-agent-main">
      <div className="agent-current-preset">
        {state.selectedPreset ? (
          <span className="preset-badge">
            {state.selectedPreset.icon} {state.selectedPreset.name}
          </span>
        ) : (
          <span className="preset-badge">🆕 {t('agent_create_new') || '创建新逻辑'}</span>
        )}
        <button className="back-to-list-btn" onClick={handleBackToList}>
          {t('agent_back_to_list') || '返回列表'}
        </button>
      </div>

      <div className="agent-editor-area">
        <div className="agent-node-panel">
          <h4>{t('creator_node_types') || '节点类型'}</h4>

          <div className="node-category">
            <div className="category-title">{t('creator_node_basic') || '基础'}</div>
            <NodeItem type="start" icon="▶️" name={t('creator_node_start') || '开始'} />
            <NodeItem type="llm" icon="🤖" name={t('creator_node_llm') || 'LLM对话'} />
            <NodeItem type="message" icon="💬" name={t('creator_node_message') || '消息输出'} />
          </div>

          <div className="node-category">
            <div className="category-title">{t('creator_node_flow') || '流程控制'}</div>
            <NodeItem type="condition" icon="🔀" name={t('creator_node_condition') || '条件判断'} />
            <NodeItem type="loop" icon="🔄" name={t('creator_node_loop') || '循环'} />
          </div>

          <div className="node-category">
            <div className="category-title">{t('creator_node_tools') || '工具'}</div>
            <NodeItem type="tool-fs" icon="📂" name={t('creator_node_fs') || '文件操作'} />
            <NodeItem type="tool-web" icon="🌐" name={t('creator_node_web') || '网页搜索'} />
            <NodeItem type="tool-code" icon="💻" name={t('creator_node_code') || '代码执行'} />
          </div>

          <div className="node-category save-section">
            <button className="save-logic-btn" onClick={handleSaveLogic}>
              <span>💾</span>
              <span>{t('agent_save_logic') || '保存逻辑'}</span>
            </button>
          </div>
        </div>

        <div className="agent-canvas-wrapper">
          <div className="canvas-toolbar">
            <button className="canvas-tool-btn" title={t('creator_zoom_in') || '放大'}>
              ➕
            </button>
            <button className="canvas-tool-btn" title={t('creator_zoom_out') || '缩小'}>
              ➖
            </button>
            <button className="canvas-tool-btn" title={t('creator_fit_view') || '适应视图'}>
              ⊡
            </button>
            <span className="canvas-zoom-level">{Math.round(state.scale * 100)}%</span>
            <div className="canvas-toolbar-spacer"></div>
            <button className="canvas-tool-btn" title={t('creator_clear') || '清空'}>
              🗑️
            </button>
          </div>

          <div
            className="agent-canvas"
            ref={canvasRef}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                selectNode(null);
              }
            }}
          >
            <svg className="canvas-connections" style={{ width: '100%', height: '100%', position: 'absolute', pointerEvents: 'none' }}>
              {/* 渲染已有的连接线 */}
              {state.connections.map((conn, index) => {
                const fromPos = getPortPosition(conn.from.nodeId, conn.from.port, true);
                const toPos = getPortPosition(conn.to.nodeId, conn.to.port, false);
                
                const path = `M ${fromPos.x} ${fromPos.y} C ${fromPos.x + 50} ${fromPos.y}, ${toPos.x - 50} ${toPos.y}, ${toPos.x} ${toPos.y}`;
                
                return (
                  <path
                    key={index}
                    d={path}
                    stroke="#667eea"
                    strokeWidth="2"
                    fill="none"
                    opacity="0.6"
                  />
                );
              })}
              
              {/* 渲染正在拖拽的连接线 */}
              {draggingConnection && (() => {
                const fromPos = getPortPosition(draggingConnection.fromNode, draggingConnection.fromPort, true);
                const path = `M ${fromPos.x} ${fromPos.y} C ${fromPos.x + 50} ${fromPos.y}, ${draggingConnection.toX - 50} ${draggingConnection.toY}, ${draggingConnection.toX} ${draggingConnection.toY}`;
                
                return (
                  <path
                    d={path}
                    stroke="#667eea"
                    strokeWidth="2"
                    fill="none"
                    opacity="0.4"
                    strokeDasharray="5,5"
                  />
                );
              })()}
            </svg>
            <div
              className="canvas-nodes"
              style={{ transform: `scale(${state.scale})`, transformOrigin: 'top left' }}
            >
              {Array.from(state.nodes.values()).map((node) => (
                <CanvasNode
                  key={node.id}
                  node={node}
                  isSelected={state.selectedNode === node.id}
                  onSelect={() => selectNode(node.id)}
                  onDelete={() => deleteNode(node.id)}
                  onMove={handleMoveNode}
                  onPortMouseDown={handlePortMouseDown}
                  scale={state.scale}
                />
              ))}
            </div>

            {state.nodes.size === 0 && (
              <div className="canvas-placeholder">
                <p>{t('creator_canvas_hint') || '从左侧拖拽节点开始构建'}</p>
                <p className="hint">{t('creator_canvas_hint2') || '自定义 AI 响应逻辑'}</p>
              </div>
            )}
          </div>
        </div>

        <div className="agent-property-panel">
          {state.selectedNode ? (
            <PropertyPanel
              nodeId={state.selectedNode}
              node={state.nodes.get(state.selectedNode)!}
              onUpdate={updateNodeConfig}
            />
          ) : (
            <div className="property-placeholder">
              <p>{t('creator_select_node') || '选择节点查看属性'}</p>
            </div>
          )}
        </div>
      </div>
      
      {/* 保存逻辑对话框 */}
      {showSaveDialog && (
        <div className="save-dialog-overlay" onClick={() => setShowSaveDialog(false)}>
          <div className="save-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="save-dialog-header">
              <h3>{t('agent_save_logic') || '保存逻辑'}</h3>
              <button className="close-btn" onClick={() => setShowSaveDialog(false)}>×</button>
            </div>
            <div className="save-dialog-body">
              {state.nodes.size === 0 && (
                <div className="save-error-hint">
                  ⚠️ {t('creator_enable_agent_first') || '请先添加节点'}
                </div>
              )}
              <div className="save-form-item">
                <label>{t('agent_logic_name') || '逻辑名称'} *</label>
                <input
                  type="text"
                  value={saveFormData.name}
                  onChange={(e) => setSaveFormData({ ...saveFormData, name: e.target.value })}
                  placeholder={t('agent_logic_name') || '请输入逻辑名称'}
                  autoFocus
                />
              </div>
              <div className="save-form-item">
                <label>{t('creator_icon') || '图标'}</label>
                <input
                  type="text"
                  value={saveFormData.icon}
                  onChange={(e) => setSaveFormData({ ...saveFormData, icon: e.target.value })}
                  placeholder="🤖"
                  maxLength={2}
                />
              </div>
              <div className="save-form-item">
                <label>{t('creator_app_desc') || '描述'}</label>
                <textarea
                  value={saveFormData.description}
                  onChange={(e) => setSaveFormData({ ...saveFormData, description: e.target.value })}
                  placeholder={t('creator_app_desc') || '请输入描述'}
                  rows={3}
                />
              </div>
            </div>
            <div className="save-dialog-footer">
              <button className="cancel-btn" onClick={() => setShowSaveDialog(false)}>
                {t('cancel') || '取消'}
              </button>
              <button 
                className="confirm-btn" 
                onClick={handleConfirmSave}
                disabled={!saveFormData.name.trim() || state.nodes.size === 0}
              >
                {t('confirm') || '确定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 节点项组件
interface NodeItemProps {
  type: string;
  icon: string;
  name: string;
}

function NodeItem({ type, icon, name }: NodeItemProps) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="node-item" draggable onDragStart={handleDragStart}>
      <span className="node-icon">{icon}</span>
      <span>{name}</span>
    </div>
  );
}

// 画布节点组件
interface CanvasNodeProps {
  node: any;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onMove: (nodeId: string, x: number, y: number) => void;
  onPortMouseDown: (e: React.MouseEvent, nodeId: string, port: string, isOutput: boolean) => void;
  scale: number;
}

function CanvasNode({ node, isSelected, onSelect, onDelete, onMove, onPortMouseDown, scale }: CanvasNodeProps) {
  const nodeType = NODE_TYPES[node.type];
  const isDraggingRef = React.useRef(false);
  const dragStartRef = React.useRef({ x: 0, y: 0, nodeX: 0, nodeY: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.node-delete') || (e.target as HTMLElement).closest('.node-port')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      nodeX: node.x,
      nodeY: node.y,
    };
    onSelect();

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = (moveEvent.clientX - dragStartRef.current.x) / scale;
      const dy = (moveEvent.clientY - dragStartRef.current.y) / scale;
      const newX = Math.max(0, dragStartRef.current.nodeX + dx);
      const newY = Math.max(0, dragStartRef.current.nodeY + dy);
      onMove(node.id, newX, newY);
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  if (!nodeType) return null;

  return (
    <div
      className={`canvas-node ${isSelected ? 'selected' : ''}`}
      data-node-id={node.id}
      style={{
        left: node.x,
        top: node.y,
        borderColor: nodeType.color,
        cursor: 'grab',
      }}
      onMouseDown={handleMouseDown}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <div className="node-header" style={{ background: nodeType.color }}>
        <span>{nodeType.icon}</span>
        <span className="node-title">{nodeType.name}</span>
        <button
          className="node-delete"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          ×
        </button>
      </div>
      <div className="node-ports-left">
        {nodeType.inputs.map((port: string) => (
          <div 
            key={port} 
            className="node-port input" 
            data-port={port}
            title={port}
          ></div>
        ))}
      </div>
      <div className="node-ports-right">
        {nodeType.outputs.map((port: string) => (
          <div 
            key={port} 
            className="node-port output" 
            data-port={port}
            onMouseDown={(e) => onPortMouseDown(e, node.id, port, true)}
            title={port}
          >
            <span className="port-label">{port}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// 属性面板组件
interface PropertyPanelProps {
  nodeId: string;
  node: any;
  onUpdate: (nodeId: string, key: string, value: any) => void;
}

function PropertyPanel({ nodeId, node, onUpdate }: PropertyPanelProps) {
  const nodeType = NODE_TYPES[node.type];

  if (!nodeType) return null;

  return (
    <div className="property-content">
      <div className="property-header">
        <span className="property-icon" style={{ background: nodeType.color }}>
          {nodeType.icon}
        </span>
        <span className="property-title">{nodeType.name}</span>
      </div>

      {Object.entries(nodeType.config).map(([key, cfg]: [string, any]) => {
        const value = node.config[key] ?? cfg.default;

        return (
          <div key={key} className="property-item">
            <label>{cfg.label}</label>
            {cfg.type === 'text' && (
              <input
                type="text"
                className="property-input"
                value={value}
                onChange={(e) => onUpdate(nodeId, key, e.target.value)}
              />
            )}
            {cfg.type === 'textarea' && (
              <textarea
                className="property-textarea"
                rows={4}
                value={value}
                onChange={(e) => onUpdate(nodeId, key, e.target.value)}
              />
            )}
            {cfg.type === 'number' && (
              <input
                type="number"
                className="property-input"
                value={value}
                min={cfg.min}
                max={cfg.max}
                onChange={(e) => onUpdate(nodeId, key, parseFloat(e.target.value) || 0)}
              />
            )}
            {cfg.type === 'select' && (
              <select
                className="property-select"
                value={value}
                onChange={(e) => onUpdate(nodeId, key, e.target.value)}
              >
                {(cfg.options || []).map((opt: any) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default AgentMode;

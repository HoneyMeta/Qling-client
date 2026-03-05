// AppCreator Context - 管理应用创建器的状态

import React, { createContext, useContext, useReducer, useCallback } from 'react';
import type { ReactNode } from 'react';
import type {
  CreatorMode,
  AgentViewMode,
  IconType,
  ChatMessage,
  AppPlan,
  NodeData,
  Connection,
  SelectedPreset,
  CustomAppData,
  PublishStatus,
  CreatorState,
} from './types';
import { BUILTIN_PRESETS, NODE_TYPES } from './constants';
import {
  extractAppInfo,
  extractHtmlCode,
  getSavedCustomLogics,
  saveCustomLogic,
  deleteCustomLogic as deleteLogic,
  getSavedCustomApps,
  saveCustomApp,
  getHtmlGenerationPrompt,
  getHtmlModificationPrompt,
  getPlanGenerationPrompt,
} from './utils';
import { qlingAuth } from '../../services';

// 初始状态
const initialState: CreatorState = {
  mode: 'ai-chat',
  chatHistory: [],
  generatedHtml: '',
  customHtml: '',
  isGenerating: false,
  planSteps: [],
  planConfirmed: false,
  currentPlan: null,

  agentViewMode: 'list',
  editingLogicId: null,
  selectedPreset: null,
  enableCustomAgent: false,
  nodes: new Map(),
  connections: [],
  selectedNode: null,
  nodeIdCounter: 0,
  scale: 1,

  selectedTags: [],
  iconType: 'emoji',
  uploadedIconData: null,

  editingAppId: null,
  originalAppData: null,
  useCustomUI: true,

  publishedStoreId: null,
  publishStatus: null,
  publishedVersion: null,
  isPublishing: false,
};

// Action 类型
type Action =
  | { type: 'SET_MODE'; payload: CreatorMode }
  | { type: 'SET_AGENT_VIEW_MODE'; payload: AgentViewMode }
  | { type: 'SET_GENERATING'; payload: boolean }
  | { type: 'SET_GENERATED_HTML'; payload: string }
  | { type: 'SET_CUSTOM_HTML'; payload: string }
  | { type: 'ADD_CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'CLEAR_CHAT_HISTORY' }
  | { type: 'SET_PLAN'; payload: AppPlan | null }
  | { type: 'SET_PLAN_CONFIRMED'; payload: boolean }
  | { type: 'SET_SELECTED_PRESET'; payload: SelectedPreset | null }
  | { type: 'SET_ENABLE_CUSTOM_AGENT'; payload: boolean }
  | { type: 'SET_NODES'; payload: Map<string, NodeData> }
  | { type: 'ADD_NODE'; payload: NodeData }
  | { type: 'UPDATE_NODE'; payload: { id: string; data: Partial<NodeData> } }
  | { type: 'DELETE_NODE'; payload: string }
  | { type: 'SET_CONNECTIONS'; payload: Connection[] }
  | { type: 'ADD_CONNECTION'; payload: Connection }
  | { type: 'DELETE_CONNECTION'; payload: number }
  | { type: 'SET_SELECTED_NODE'; payload: string | null }
  | { type: 'SET_NODE_ID_COUNTER'; payload: number }
  | { type: 'SET_SCALE'; payload: number }
  | { type: 'SET_SELECTED_TAGS'; payload: string[] }
  | { type: 'TOGGLE_TAG'; payload: string }
  | { type: 'SET_ICON_TYPE'; payload: IconType }
  | { type: 'SET_UPLOADED_ICON_DATA'; payload: string | null }
  | { type: 'SET_EDITING_APP_ID'; payload: string | null }
  | { type: 'SET_ORIGINAL_APP_DATA'; payload: CustomAppData | null }
  | { type: 'SET_USE_CUSTOM_UI'; payload: boolean }
  | { type: 'SET_EDITING_LOGIC_ID'; payload: string | null }
  | { type: 'SET_PUBLISH_STATUS'; payload: { storeId: string | null; status: PublishStatus | null; version: string | null } }
  | { type: 'SET_PUBLISHING'; payload: boolean }
  | { type: 'RESET' }
  | { type: 'LOAD_FOR_EDIT'; payload: CustomAppData };

// Reducer
function creatorReducer(state: CreatorState, action: Action): CreatorState {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.payload };

    case 'SET_AGENT_VIEW_MODE':
      return { ...state, agentViewMode: action.payload };

    case 'SET_GENERATING':
      return { ...state, isGenerating: action.payload };

    case 'SET_GENERATED_HTML':
      return { ...state, generatedHtml: action.payload };

    case 'SET_CUSTOM_HTML':
      return { ...state, customHtml: action.payload };

    case 'ADD_CHAT_MESSAGE':
      return { ...state, chatHistory: [...state.chatHistory, action.payload] };

    case 'CLEAR_CHAT_HISTORY':
      return { ...state, chatHistory: [] };

    case 'SET_PLAN':
      return { ...state, currentPlan: action.payload };

    case 'SET_PLAN_CONFIRMED':
      return { ...state, planConfirmed: action.payload };

    case 'SET_SELECTED_PRESET':
      return { ...state, selectedPreset: action.payload };

    case 'SET_ENABLE_CUSTOM_AGENT':
      return { ...state, enableCustomAgent: action.payload };

    case 'SET_NODES':
      return { ...state, nodes: action.payload };

    case 'ADD_NODE': {
      const newNodes = new Map(state.nodes);
      newNodes.set(action.payload.id, action.payload);
      return { ...state, nodes: newNodes };
    }

    case 'UPDATE_NODE': {
      const newNodes = new Map(state.nodes);
      const existing = newNodes.get(action.payload.id);
      if (existing) {
        newNodes.set(action.payload.id, { ...existing, ...action.payload.data });
      }
      return { ...state, nodes: newNodes };
    }

    case 'DELETE_NODE': {
      const newNodes = new Map(state.nodes);
      newNodes.delete(action.payload);
      const newConnections = state.connections.filter(
        (c) => c.from.nodeId !== action.payload && c.to.nodeId !== action.payload
      );
      return {
        ...state,
        nodes: newNodes,
        connections: newConnections,
        selectedNode: state.selectedNode === action.payload ? null : state.selectedNode,
      };
    }

    case 'SET_CONNECTIONS':
      return { ...state, connections: action.payload };

    case 'ADD_CONNECTION': {
      // 检查是否已存在相同的连接
      const exists = state.connections.some(
        (c) => c.from.nodeId === action.payload.from.nodeId && 
               c.from.port === action.payload.from.port &&
               c.to.nodeId === action.payload.to.nodeId && 
               c.to.port === action.payload.to.port
      );
      if (exists) return state;
      return { ...state, connections: [...state.connections, action.payload] };
    }

    case 'DELETE_CONNECTION': {
      const newConnections = [...state.connections];
      newConnections.splice(action.payload, 1);
      return { ...state, connections: newConnections };
    }

    case 'SET_SELECTED_NODE':
      return { ...state, selectedNode: action.payload };

    case 'SET_NODE_ID_COUNTER':
      return { ...state, nodeIdCounter: action.payload };

    case 'SET_SCALE':
      return { ...state, scale: Math.max(0.5, Math.min(2, action.payload)) };

    case 'SET_SELECTED_TAGS':
      return { ...state, selectedTags: action.payload };

    case 'TOGGLE_TAG': {
      const index = state.selectedTags.indexOf(action.payload);
      if (index === -1) {
        if (state.selectedTags.length >= 4) {
          return state; // 最多4个标签
        }
        return { ...state, selectedTags: [...state.selectedTags, action.payload] };
      } else {
        const newTags = [...state.selectedTags];
        newTags.splice(index, 1);
        return { ...state, selectedTags: newTags };
      }
    }

    case 'SET_ICON_TYPE':
      return { ...state, iconType: action.payload };

    case 'SET_UPLOADED_ICON_DATA':
      return { ...state, uploadedIconData: action.payload };

    case 'SET_EDITING_APP_ID':
      return { ...state, editingAppId: action.payload };

    case 'SET_ORIGINAL_APP_DATA':
      return { ...state, originalAppData: action.payload };

    case 'SET_USE_CUSTOM_UI':
      return { ...state, useCustomUI: action.payload };

    case 'SET_EDITING_LOGIC_ID':
      return { ...state, editingLogicId: action.payload };

    case 'SET_PUBLISH_STATUS':
      return {
        ...state,
        publishedStoreId: action.payload.storeId,
        publishStatus: action.payload.status,
        publishedVersion: action.payload.version,
      };

    case 'SET_PUBLISHING':
      return { ...state, isPublishing: action.payload };

    case 'RESET':
      return {
        ...initialState,
        nodes: new Map(),
      };

    case 'LOAD_FOR_EDIT': {
      const appData = action.payload;
      return {
        ...state,
        editingAppId: appData.id,
        originalAppData: JSON.parse(JSON.stringify(appData)),
        enableCustomAgent: appData.enableCustomAgent || false,
        publishedStoreId: appData.publishedStoreId || null,
        publishStatus: (appData.publishStatus as PublishStatus) || null,
        publishedVersion: appData.publishedVersion || null,
        selectedTags: appData.tags ? [...appData.tags] : [],
        mode: appData.useCustomUI && appData.customHtml ? 'ai-chat' : appData.systemPrompt ? 'no-ui' : 'ai-chat',
        generatedHtml: appData.customHtml || '',
        customHtml: appData.customHtml || '',
        nodes: appData.nodes ? new Map(appData.nodes) : new Map(),
        connections: appData.connections || [],
      };
    }

    default:
      return state;
  }
}

// Context 类型
interface CreatorContextType {
  state: CreatorState;
  dispatch: React.Dispatch<Action>;

  // 便捷方法
  setMode: (mode: CreatorMode) => void;
  setAgentViewMode: (mode: AgentViewMode) => void;
  reset: () => void;
  loadForEdit: (appData: CustomAppData) => void;

  // AI 生成相关
  generateHtml: (userMessage: string, isModifying?: boolean) => Promise<string | null>;
  generatePlan: (userMessage: string) => Promise<AppPlan | null>;
  executePlan: (plan: AppPlan) => Promise<string | null>;

  // 节点操作
  addNode: (type: string, x: number, y: number) => string | null;
  deleteNode: (nodeId: string) => void;
  selectNode: (nodeId: string | null) => void;
  updateNodeConfig: (nodeId: string, key: string, value: any) => void;

  // 连接操作
  addConnection: (from: string, fromPort: string, to: string, toPort: string) => void;
  deleteConnection: (index: number) => void;

  // 预设操作
  selectBuiltinPreset: (presetKey: string) => void;
  selectCustomLogic: (logicId: string) => void;
  saveCurrentLogic: (name: string, icon: string, description: string) => void;
  deleteCustomLogic: (logicId: string) => void;

  // 保存和发布
  saveApp: () => CustomAppData | null;
  publishApp: () => Promise<boolean>;
}

const CreatorContext = createContext<CreatorContextType | null>(null);

// Provider 组件
interface CreatorProviderProps {
  children: ReactNode;
  editingAppId?: string | null;
}

export function CreatorProvider({ children, editingAppId }: CreatorProviderProps) {
  const [state, dispatch] = useReducer(creatorReducer, {
    ...initialState,
    nodes: new Map(),
  });

  // 在组件挂载时加载编辑数据
  React.useEffect(() => {
    if (editingAppId) {
      const customAppsJson = localStorage.getItem('custom-apps');
      if (customAppsJson) {
        try {
          const customApps = JSON.parse(customAppsJson);
          const appData = customApps.find((app: any) => app.id === editingAppId);
          if (appData) {
            dispatch({ type: 'LOAD_FOR_EDIT', payload: appData });

            // 如果应用已发布，从服务器获取最新状态
            if (appData.publishedStoreId) {
              qlingAuth.getQAppById(appData.publishedStoreId)
                .then((result) => {
                  if (result.success && result.data) {
                    const serverStatus = result.data.status as PublishStatus;
                    // 更新本地状态
                    dispatch({
                      type: 'SET_PUBLISH_STATUS',
                      payload: {
                        storeId: appData.publishedStoreId,
                        status: serverStatus,
                        version: result.data.version || appData.publishedVersion,
                      },
                    });

                    // 同时更新 localStorage 中的状态
                    if (serverStatus !== appData.publishStatus) {
                      const updatedApps = customApps.map((app: any) =>
                        app.id === editingAppId
                          ? { ...app, publishStatus: serverStatus, publishedVersion: result.data.version }
                          : app
                      );
                      localStorage.setItem('custom-apps', JSON.stringify(updatedApps));
                    }
                  }
                })
                .catch((err) => {
                  console.error('获取应用状态失败:', err);
                });
            }
          }
        } catch (e) {
          console.error('加载应用数据失败:', e);
        }
      }
    }
  }, [editingAppId]);

  // 便捷方法
  const setMode = useCallback((mode: CreatorMode) => {
    dispatch({ type: 'SET_MODE', payload: mode });
  }, []);

  const setAgentViewMode = useCallback((mode: AgentViewMode) => {
    dispatch({ type: 'SET_AGENT_VIEW_MODE', payload: mode });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const loadForEdit = useCallback((appData: CustomAppData) => {
    dispatch({ type: 'LOAD_FOR_EDIT', payload: appData });
  }, []);

  // AI 生成相关
  const generateHtml = useCallback(
    async (userMessage: string, isModifying = false): Promise<string | null> => {
      dispatch({ type: 'SET_GENERATING', payload: true });

      try {
        const systemPrompt = isModifying && state.generatedHtml
          ? getHtmlModificationPrompt()
          : getHtmlGenerationPrompt();

        let context = systemPrompt + '\n\n';

        if (isModifying && state.generatedHtml) {
          context += `【当前HTML代码】\n\`\`\`html\n${state.generatedHtml}\n\`\`\`\n\n`;
        }

        // 添加历史对话
        const recentHistory = state.chatHistory.slice(-6);
        recentHistory.forEach((msg) => {
          context += msg.isUser ? `用户：${msg.content}\n` : `助手：${msg.content}\n`;
        });
        context += `用户：${userMessage}\n助手：`;

        let html = '';

        // 调用 AI 服务
        if (window.aiService) {
          await window.aiService.chatStream(context, 'creator-ai-chat', (chunk: string) => {
            html += chunk;
          });
        }

        const extractedHtml = extractHtmlCode(html);
        if (extractedHtml) {
          dispatch({ type: 'SET_GENERATED_HTML', payload: extractedHtml });
          dispatch({ type: 'SET_CUSTOM_HTML', payload: extractedHtml });
        }

        return extractedHtml || null;
      } catch (err) {
        console.error('生成 HTML 失败:', err);
        return null;
      } finally {
        dispatch({ type: 'SET_GENERATING', payload: false });
      }
    },
    [state.generatedHtml, state.chatHistory]
  );

  const generatePlan = useCallback(
    async (userMessage: string): Promise<AppPlan | null> => {
      dispatch({ type: 'SET_GENERATING', payload: true });

      try {
        const systemPrompt = getPlanGenerationPrompt();
        let response = '';

        if (window.aiService) {
          await window.aiService.chatStream(
            systemPrompt + '\n\n用户需求：' + userMessage,
            'creator-plan',
            (chunk: string) => {
              response += chunk;
            }
          );
        }

        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const plan = JSON.parse(jsonMatch[0]) as AppPlan;
          dispatch({ type: 'SET_PLAN', payload: plan });
          return plan;
        }

        return null;
      } catch (err) {
        console.error('生成计划失败:', err);
        return null;
      } finally {
        dispatch({ type: 'SET_GENERATING', payload: false });
      }
    },
    []
  );

  const executePlan = useCallback(
    async (plan: AppPlan): Promise<string | null> => {
      dispatch({ type: 'SET_GENERATING', payload: true });

      try {
        const prompt = `${getHtmlGenerationPrompt()}\n\n根据以下计划生成HTML界面：\n应用名称：${plan.appName}\n应用描述：${plan.appDesc}\n功能：${(plan.features || []).join('、')}\n布局：${plan.layout}`;

        let html = '';

        if (window.aiService) {
          await window.aiService.chatStream(prompt, 'creator-execute-plan', (chunk: string) => {
            html += chunk;
          });
        }

        const extractedHtml = extractHtmlCode(html);
        if (extractedHtml) {
          dispatch({ type: 'SET_GENERATED_HTML', payload: extractedHtml });
          dispatch({ type: 'SET_CUSTOM_HTML', payload: extractedHtml });
          dispatch({ type: 'SET_PLAN_CONFIRMED', payload: true });
        }

        return extractedHtml || null;
      } catch (err) {
        console.error('执行计划失败:', err);
        return null;
      } finally {
        dispatch({ type: 'SET_GENERATING', payload: false });
      }
    },
    []
  );

  // 节点操作
  const addNode = useCallback(
    (type: string, x: number, y: number): string | null => {
      const nodeType = NODE_TYPES[type];
      if (!nodeType) return null;

      const nodeId = `node_${state.nodeIdCounter + 1}`;
      const nodeData: NodeData = {
        id: nodeId,
        type,
        x,
        y,
        config: {},
      };

      // 设置默认配置
      Object.entries(nodeType.config).forEach(([key, cfg]) => {
        nodeData.config[key] = cfg.default;
      });

      dispatch({ type: 'ADD_NODE', payload: nodeData });
      dispatch({ type: 'SET_NODE_ID_COUNTER', payload: state.nodeIdCounter + 1 });
      dispatch({ type: 'SET_SELECTED_NODE', payload: nodeId });

      return nodeId;
    },
    [state.nodeIdCounter]
  );

  const deleteNode = useCallback((nodeId: string) => {
    dispatch({ type: 'DELETE_NODE', payload: nodeId });
  }, []);

  const selectNode = useCallback((nodeId: string | null) => {
    dispatch({ type: 'SET_SELECTED_NODE', payload: nodeId });
  }, []);

  const updateNodeConfig = useCallback((nodeId: string, key: string, value: any) => {
    const node = state.nodes.get(nodeId);
    if (node) {
      dispatch({
        type: 'UPDATE_NODE',
        payload: {
          id: nodeId,
          data: {
            config: { ...node.config, [key]: value },
          },
        },
      });
    }
  }, [state.nodes]);

  // 连接操作
  const addConnection = useCallback(
    (from: string, fromPort: string, to: string, toPort: string) => {
      // 检查是否已存在
      const exists = state.connections.some(
        (c) => c.from.nodeId === from && c.from.port === fromPort && 
               c.to.nodeId === to && c.to.port === toPort
      );
      if (!exists) {
        dispatch({
          type: 'ADD_CONNECTION',
          payload: { 
            from: { nodeId: from, port: fromPort }, 
            to: { nodeId: to, port: toPort } 
          },
        });
      }
    },
    [state.connections]
  );

  const deleteConnection = useCallback((index: number) => {
    dispatch({ type: 'DELETE_CONNECTION', payload: index });
  }, []);

  // 预设操作
  const selectBuiltinPreset = useCallback((presetKey: string) => {
    const preset = BUILTIN_PRESETS[presetKey];
    if (!preset) return;

    const selectedPreset: SelectedPreset = {
      type: 'builtin',
      key: presetKey,
      name: preset.name(),
      icon: preset.icon,
      description: preset.description(),
      systemPrompt: preset.systemPrompt(),
      prologue: preset.prologue(),
    };

    dispatch({ type: 'SET_SELECTED_PRESET', payload: selectedPreset });
    dispatch({ type: 'SET_ENABLE_CUSTOM_AGENT', payload: true });

    // 创建节点
    const newNodes = new Map<string, NodeData>();
    const startNode: NodeData = {
      id: 'node_1',
      type: 'start',
      x: 50,
      y: 100,
      config: { prologue: selectedPreset.prologue },
    };
    const llmNode: NodeData = {
      id: 'node_2',
      type: 'llm',
      x: 300,
      y: 100,
      config: { systemPrompt: selectedPreset.systemPrompt, temperature: 0.7 },
    };

    newNodes.set('node_1', startNode);
    newNodes.set('node_2', llmNode);

    dispatch({ type: 'SET_NODES', payload: newNodes });
    dispatch({
      type: 'SET_CONNECTIONS',
      payload: [{ 
        from: { nodeId: 'node_1', port: 'next' }, 
        to: { nodeId: 'node_2', port: 'input' } 
      }],
    });
    dispatch({ type: 'SET_NODE_ID_COUNTER', payload: 2 });
  }, []);

  const selectCustomLogic = useCallback((logicId: string) => {
    const logics = getSavedCustomLogics();
    const logic = logics.find((l) => l.id === logicId);
    if (!logic) return;

    const selectedPreset: SelectedPreset = {
      type: 'custom',
      id: logicId,
      name: logic.name,
      icon: logic.icon,
      description: logic.description,
    };

    dispatch({ type: 'SET_SELECTED_PRESET', payload: selectedPreset });
    dispatch({ type: 'SET_ENABLE_CUSTOM_AGENT', payload: true });
    dispatch({ type: 'SET_EDITING_LOGIC_ID', payload: logicId });
    dispatch({ type: 'SET_NODES', payload: new Map(logic.nodes || []) });
    dispatch({ type: 'SET_CONNECTIONS', payload: logic.connections || [] });
    dispatch({ type: 'SET_NODE_ID_COUNTER', payload: logic.nodeIdCounter || 0 });
  }, []);

  const saveCurrentLogic = useCallback(
    (name: string, icon: string, description: string) => {
      const logicId = state.editingLogicId || 'logic-' + Date.now();
      const existingLogics = getSavedCustomLogics();
      const existing = existingLogics.find((l) => l.id === logicId);

      const logicData = {
        id: logicId,
        name,
        icon,
        description,
        nodes: Array.from(state.nodes.entries()),
        connections: state.connections,
        nodeIdCounter: state.nodeIdCounter,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now(),
      };

      saveCustomLogic(logicData);
      dispatch({ type: 'SET_EDITING_LOGIC_ID', payload: logicId });
    },
    [state.editingLogicId, state.nodes, state.connections, state.nodeIdCounter]
  );

  const deleteCustomLogicHandler = useCallback((logicId: string) => {
    deleteLogic(logicId);
  }, []);

  // 保存和发布
  const saveApp = useCallback((): CustomAppData | null => {
    let appData: CustomAppData | null = null;

    if (state.mode === 'ai-chat' || state.mode === 'ai-plan' || state.mode === 'upload') {
      const html = state.generatedHtml || state.customHtml;
      if (!html) return null;

      const appInfo = extractAppInfo(html);
      const appId = state.editingAppId || 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

      // 保留原有的author，如果是编辑模式
      const existingAuthor = state.originalAppData?.author;

      appData = {
        id: appId,
        name: appInfo.name || '未命名应用',
        icon: appInfo.icon || '📦',
        description: appInfo.description || '',
        author: existingAuthor || 'User',
        useCustomUI: true,
        customHtml: html,
        enableCustomAgent: state.enableCustomAgent,
        nodes: state.enableCustomAgent ? Array.from(state.nodes.entries()) : [],
        connections: state.enableCustomAgent ? state.connections : [],
        tags: state.selectedTags,
      };
    } else if (state.mode === 'agent') {
      if (state.agentViewMode === 'editor' && state.nodes.size > 0) {
        let systemPrompt = '';
        let prologue = '';

        for (const [_id, node] of state.nodes) {
          if (node.type === 'start' && node.config.prologue) {
            prologue = node.config.prologue;
          }
          if (node.type === 'llm' && node.config.systemPrompt) {
            systemPrompt = node.config.systemPrompt;
          }
        }

        const appId = state.editingAppId || 'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

        // 保留原有的author，如果是编辑模式
        const existingAuthor = state.originalAppData?.author;

        appData = {
          id: appId,
          name: state.selectedPreset?.name || '未命名应用',
          icon: state.selectedPreset?.icon || '🤖',
          description: state.selectedPreset?.description || '',
          author: existingAuthor || 'User',
          useCustomUI: false,
          systemPrompt: systemPrompt || '你是一个智能助手。',
          prologue: prologue || '你好！有什么可以帮你的？',
          enableCustomAgent: true,
          nodes: Array.from(state.nodes.entries()),
          connections: state.connections,
          tags: state.selectedTags,
        };
      }
    } else if (state.mode === 'no-ui') {
      // 需要从表单获取数据，这里返回 null，由组件处理
      return null;
    }

    if (appData) {
      saveCustomApp(appData);
    }

    return appData;
  }, [state]);

  const publishApp = useCallback(async (): Promise<boolean> => {
    // 发布逻辑需要调用后端 API
    // 这里只是占位，实际实现需要在组件中处理
    return false;
  }, []);

  const value: CreatorContextType = {
    state,
    dispatch,
    setMode,
    setAgentViewMode,
    reset,
    loadForEdit,
    generateHtml,
    generatePlan,
    executePlan,
    addNode,
    deleteNode,
    selectNode,
    updateNodeConfig,
    addConnection,
    deleteConnection,
    selectBuiltinPreset,
    selectCustomLogic,
    saveCurrentLogic,
    deleteCustomLogic: deleteCustomLogicHandler,
    saveApp,
    publishApp,
  };

  return <CreatorContext.Provider value={value}>{children}</CreatorContext.Provider>;
}

// Hook
export function useCreator() {
  const context = useContext(CreatorContext);
  if (!context) {
    throw new Error('useCreator must be used within a CreatorProvider');
  }
  return context;
}

// 声明全局类型
declare global {
  interface Window {
    aiService?: {
      chatStream: (
        prompt: string,
        sessionId: string,
        onChunk: (chunk: string) => void
      ) => Promise<void>;
    };
  }
}

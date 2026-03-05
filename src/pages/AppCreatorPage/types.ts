// AppCreator 类型定义

export type CreatorMode = 'ai-chat' | 'ai-plan' | 'upload' | 'agent' | 'no-ui';
export type AgentViewMode = 'list' | 'editor';
export type IconType = 'emoji' | 'upload';

export interface PresetTag {
  id: string;
  name: () => string;
  icon: string;
}

export interface ChatMessage {
  content: string;
  isUser: boolean;
}

export interface PlanStep {
  title: string;
  desc: string;
}

export interface AppPlan {
  appName: string;
  appDesc: string;
  steps: PlanStep[];
  features: string[];
  layout: string;
  message?: string;
}

export interface NodeConfig {
  [key: string]: any;
}

export interface NodeData {
  id: string;
  type: string;
  x: number;
  y: number;
  config: NodeConfig;
}

export interface Connection {
  from: {
    nodeId: string;
    port: string;
  };
  to: {
    nodeId: string;
    port: string;
  };
}

export interface NodeTypeConfig {
  type: 'text' | 'textarea' | 'number' | 'select';
  label: string;
  default: any;
  min?: number;
  max?: number;
  options?: Array<{ value: string; label: string }>;
}

export interface NodeType {
  name: string;
  icon: string;
  color: string;
  category: string;
  inputs: string[];
  outputs: string[];
  config: Record<string, NodeTypeConfig>;
}

export interface BuiltinPreset {
  id: string;
  name: () => string;
  icon: string;
  description: () => string;
  systemPrompt: () => string;
  prologue: () => string;
}

export interface CustomLogic {
  id: string;
  name: string;
  icon: string;
  description: string;
  nodes: [string, NodeData][];
  connections: Connection[];
  nodeIdCounter: number;
  createdAt: number;
  updatedAt: number;
}

export interface SelectedPreset {
  type: 'builtin' | 'custom';
  key?: string;
  id?: string;
  name: string;
  icon: string;
  description: string;
  systemPrompt?: string;
  prologue?: string;
}

export interface AppInfo {
  name: string;
  description: string;
  icon: string;
}

export interface CustomAppData {
  id: string;
  name: string;
  icon: string;
  description: string;
  author?: string;
  authorId?: string;
  useCustomUI: boolean;
  customHtml?: string;
  systemPrompt?: string;
  prologue?: string;
  enableCustomAgent?: boolean;
  nodes?: [string, NodeData][];
  connections?: Connection[];
  tags?: string[];
  publishedStoreId?: string;
  publishStatus?: string;
  publishedVersion?: string;
  publishedAt?: string;
  storeId?: string;
  version?: string;
  createdAt?: string;
  updatedAt?: string;
  platforms?: string[];
}

export type PublishStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export interface CreatorState {
  mode: CreatorMode;
  chatHistory: ChatMessage[];
  generatedHtml: string;
  customHtml: string;
  isGenerating: boolean;
  planSteps: PlanStep[];
  planConfirmed: boolean;
  currentPlan: AppPlan | null;

  // Agent 模式状态
  agentViewMode: AgentViewMode;
  editingLogicId: string | null;
  selectedPreset: SelectedPreset | null;
  enableCustomAgent: boolean;
  nodes: Map<string, NodeData>;
  connections: Connection[];
  selectedNode: string | null;
  nodeIdCounter: number;
  scale: number;

  // 标签和图标
  selectedTags: string[];
  iconType: IconType;
  uploadedIconData: string | null;

  // 编辑模式
  editingAppId: string | null;
  originalAppData: CustomAppData | null;
  useCustomUI: boolean;

  // 发布状态
  publishedStoreId: string | null;
  publishStatus: PublishStatus | null;
  publishedVersion: string | null;
  isPublishing: boolean;
}

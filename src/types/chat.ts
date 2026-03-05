// 聊天相关类型定义
import type { UITree } from '@json-render/core';

export interface Conversation {
  id: string;
  title: string;
  agentId: string;
  created_at: number;
  updated_at: number;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string | MessageContent[];
  timestamp: number;
}

export interface MessageContent {
  type: 'text' | 'image_url' | 'image';
  text?: string;
  image_url?: {
    url: string;
  };
  source?: {
    data: string;
    media_type: string;
  };
}

export interface ImageData {
  id: string;
  blob: Blob;
  created_at: number;
}

export interface ChatStreamOptions {
  messages: Message[];
  model?: string;
  stream?: boolean;
  onUpdate?: (chunk: string) => void;
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatStreamResult {
  message: string;
  toolCall: ToolCall | null;
  action: ActionControl | null;
  uiTree: UITree | null; // json-render UI tree
}

export interface ToolCall {
  tool: string;
  path?: string;
  paths?: string[];
  [key: string]: any;
}

export interface ActionControl {
  type: 'form';
  controls: ActionControlItem[];
}

export interface ActionControlItem {
  label: string;
  type: 'button' | 'input';
  options?: ActionOption[];
  placeholder?: string;
}

export interface ActionOption {
  value: string;
  text: string;
}

export interface StreamChunk {
  type: 'thinking_start' | 'thinking' | 'thinking_end' | 'content' | 'error' | 'finish' | 'image_desc_start' | 'image_desc' | 'image_desc_end' | 'answer_start' | 'done';
  text?: string;
  reasoning?: string;
  fullText?: string;
  error?: string;
  content?: string;
  imageDescription?: string;
  answer?: string;
}

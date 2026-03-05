/**
 * json-render 使用示例
 *
 * 这个文件展示了如何在你的应用中使用 json-render
 */

import type { UITree } from '@json-render/core';

/**
 * 示例 1: 简单的按钮组
 */
export const simpleButtonGroupExample: UITree = {
  root: 'buttons',
  elements: {
    buttons: {
      key: 'buttons',
      type: 'ButtonGroup',
      props: { label: '请选择操作' },
      children: ['btn-confirm', 'btn-cancel'],
    },
    'btn-confirm': {
      key: 'btn-confirm',
      type: 'Button',
      props: {
        label: '确认',
        action: 'confirm',
        variant: 'primary',
      },
    },
    'btn-cancel': {
      key: 'btn-cancel',
      type: 'Button',
      props: {
        label: '取消',
        action: 'cancel',
        variant: 'secondary',
      },
    },
  },
};

/**
 * 示例 2: 带卡片的复杂布局
 */
export const complexLayoutExample: UITree = {
  root: 'root',
  elements: {
    root: {
      key: 'root',
      type: 'Stack',
      props: { direction: 'vertical', gap: 4 },
      children: ['card-info', 'card-actions'],
    },
    'card-info': {
      key: 'card-info',
      type: 'Card',
      props: {
        title: '磁盘清理分析',
        description: '以下是分析结果',
      },
      children: ['metrics', 'divider', 'alert'],
    },
    metrics: {
      key: 'metrics',
      type: 'Grid',
      props: { columns: 2, gap: 4 },
      children: ['metric-1', 'metric-2'],
    },
    'metric-1': {
      key: 'metric-1',
      type: 'Metric',
      props: {
        label: '可清理空间',
        value: 1.5,
        unit: 'GB',
      },
    },
    'metric-2': {
      key: 'metric-2',
      type: 'Metric',
      props: {
        label: '文件数量',
        value: 1234,
      },
    },
    divider: {
      key: 'divider',
      type: 'Divider',
      props: {},
    },
    alert: {
      key: 'alert',
      type: 'Alert',
      props: {
        title: '注意',
        message: '清理前请确认这些文件不再需要',
        variant: 'warning',
      },
    },
    'card-actions': {
      key: 'card-actions',
      type: 'Card',
      props: { title: '操作选项' },
      children: ['action-buttons'],
    },
    'action-buttons': {
      key: 'action-buttons',
      type: 'ButtonGroup',
      props: {},
      children: ['btn-clean', 'btn-view', 'btn-cancel'],
    },
    'btn-clean': {
      key: 'btn-clean',
      type: 'Button',
      props: {
        label: '开始清理',
        action: 'clean',
        variant: 'primary',
      },
    },
    'btn-view': {
      key: 'btn-view',
      type: 'Button',
      props: {
        label: '查看详情',
        action: 'view_details',
        variant: 'secondary',
      },
    },
    'btn-cancel': {
      key: 'btn-cancel',
      type: 'Button',
      props: {
        label: '取消',
        action: 'cancel',
        variant: 'ghost',
      },
    },
  },
};

/**
 * 示例 3: 进度显示
 */
export const progressExample: UITree = {
  root: 'root',
  elements: {
    root: {
      key: 'root',
      type: 'Stack',
      props: { direction: 'vertical', gap: 3 },
      children: ['heading', 'progress', 'text'],
    },
    heading: {
      key: 'heading',
      type: 'Heading',
      props: {
        content: '清理进度',
        level: 'h3',
      },
    },
    progress: {
      key: 'progress',
      type: 'Progress',
      props: {
        label: '正在清理文件',
        value: 65,
        showPercentage: true,
      },
    },
    text: {
      key: 'text',
      type: 'Text',
      props: {
        content: '已清理 650MB / 1000MB',
        variant: 'caption',
      },
    },
  },
};

/**
 * 示例 4: AI 应该输出的 JSON 格式（作为字符串）
 */
export const aiOutputExample = `
这是我的分析结果。发现了 1.5GB 的可清理空间，包含 1234 个临时文件。

===UI===
{
  "root": "root",
  "elements": {
    "root": {
      "key": "root",
      "type": "Stack",
      "props": { "direction": "vertical", "gap": 4 },
      "children": ["card-1", "buttons"]
    },
    "card-1": {
      "key": "card-1",
      "type": "Card",
      "props": { "title": "清理建议" },
      "children": ["text-1", "list-1"]
    },
    "text-1": {
      "key": "text-1",
      "type": "Text",
      "props": { "content": "建议清理以下类型的文件：" }
    },
    "list-1": {
      "key": "list-1",
      "type": "List",
      "props": {
        "items": ["临时文件 (800MB)", "缓存文件 (500MB)", "日志文件 (200MB)"],
        "ordered": false
      }
    },
    "buttons": {
      "key": "buttons",
      "type": "ButtonGroup",
      "props": { "label": "请选择操作" },
      "children": ["btn-1", "btn-2", "btn-3"]
    },
    "btn-1": {
      "key": "btn-1",
      "type": "Button",
      "props": {
        "label": "开始清理",
        "action": "start_clean",
        "variant": "primary"
      }
    },
    "btn-2": {
      "key": "btn-2",
      "type": "Button",
      "props": {
        "label": "查看详情",
        "action": "view_details",
        "variant": "secondary"
      }
    },
    "btn-3": {
      "key": "btn-3",
      "type": "Button",
      "props": {
        "label": "取消",
        "action": "cancel",
        "variant": "ghost"
      }
    }
  }
}
`;

/**
 * 如何在代码中使用这些示例：
 *
 * ```typescript
 * import { simpleButtonGroupExample } from './json-render-examples';
 *
 * // 在 QApp 中渲染
 * ctx.ui.renderUITree(simpleButtonGroupExample);
 *
 * // 监听按钮点击
 * window.addEventListener('qapp-control-action', (event) => {
 *   const { value } = event.detail;
 *   console.log('Button clicked:', value);
 * });
 * ```
 */

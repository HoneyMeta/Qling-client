# json-render 集成文档

本项目已集成 Vercel 的 [json-render](https://github.com/vercel-labs/json-render) 库，用于替代原有的自定义 `===ACTION===` 标记系统。

## 概述

json-render 是一个由 Vercel 开发的库，允许 AI 模型通过输出结构化的 JSON 来生成 UI 组件。它提供了类型安全、可预测的 UI 生成方式。

## 主要变更

### 1. 新的标记格式

**旧格式（已弃用但仍支持）：**
```
===ACTION===
{"type":"form","controls":[...]}
```

**新格式（推荐）：**
```
===UI===
{
  "root": "root-id",
  "elements": {
    "root-id": { ... },
    "btn-1": { ... }
  }
}
```

### 2. 文件结构

```
src/json-render/
├── catalog.ts          # 组件目录定义（AI 可以生成哪些组件）
├── components.tsx      # React 组件实现
├── registry.ts         # 组件注册表
├── JsonRenderUI.ts     # 非 React 环境的渲染器
└── index.ts           # 导出文件
```

### 3. 核心文件修改

#### AIService.ts
- 添加了 `===UI===` 标记解析
- 保留了向后兼容的 `===ACTION===` 支持
- 新增 `uiTree` 字段到 `ChatStreamResult`

#### QlingPromptBuilder.ts
- 新增 `getUIFormatPrompt()` 方法
- 添加 `useJsonRender` 选项（默认为 true）
- 保留旧的 `getActionFormatPrompt()` 方法（标记为 deprecated）

#### AppContext.ts
- 新增 `renderUITree()` 方法
- 保留 `renderControls()` 方法以保持向后兼容
- 集成 `JsonRenderUI` 渲染器

#### types/chat.ts
- 添加 `UITree` 类型导入
- 在 `ChatStreamResult` 中添加 `uiTree` 字段

#### types/ai.ts
- 在 `PromptBuilderOptions` 中添加 `useJsonRender` 选项

## 可用组件

### 布局组件
- **Card**: 卡片容器，支持标题和描述
- **Stack**: 堆叠布局（水平/垂直）
- **Grid**: 网格布局（1-4列）

### 交互组件
- **Button**: 按钮，支持多种样式和大小
- **ButtonGroup**: 按钮组容器

### 数据显示
- **Text**: 文本段落
- **Heading**: 标题（h1-h4）
- **List**: 列表（有序/无序）
- **Metric**: 指标显示

### 状态组件
- **Badge**: 徽章标签
- **Alert**: 警告/通知框
- **Progress**: 进度条

### 工具组件
- **Divider**: 分隔线
- **Spacer**: 间距

## 使用示例

### AI 提示词示例

```typescript
const prompt = qlingPromptBuilder.buildSystemPrompt({
  role: '你是一个智能助手',
  enableTools: true,
  enableActionControls: true,
  useJsonRender: true  // 使用 json-render 格式
});
```

### AI 输出示例

```
这是分析结果...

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
      "children": ["text-1"]
    },
    "text-1": {
      "key": "text-1",
      "type": "Text",
      "props": { "content": "发现 500MB 可清理空间" }
    },
    "buttons": {
      "key": "buttons",
      "type": "ButtonGroup",
      "children": ["btn-clean", "btn-cancel"]
    },
    "btn-clean": {
      "key": "btn-clean",
      "type": "Button",
      "props": {
        "label": "开始清理",
        "action": "clean",
        "variant": "primary"
      }
    },
    "btn-cancel": {
      "key": "btn-cancel",
      "type": "Button",
      "props": {
        "label": "取消",
        "action": "cancel",
        "variant": "secondary"
      }
    }
  }
}
```

### 在应用中使用

```typescript
// 解析 AI 响应
const result = aiService.parseStreamResponse(fullText);

// 渲染 UI
if (result.uiTree) {
  ctx.ui.renderUITree(result.uiTree);
}
// 向后兼容
else if (result.action) {
  ctx.ui.renderControls(result.action.controls);
}
```

### 处理按钮点击

按钮点击会触发 `qapp-control-action` 事件：

```typescript
window.addEventListener('qapp-control-action', (event) => {
  const { value, element } = event.detail;

  switch (value) {
    case 'clean':
      // 执行清理操作
      break;
    case 'cancel':
      // 取消操作
      break;
  }
});
```

## 迁移指南

### 从旧格式迁移

如果你的应用使用旧的 `===ACTION===` 格式：

1. **无需立即迁移**：系统保持向后兼容
2. **推荐迁移**：使用新的 `===UI===` 格式获得更好的类型安全和组件支持
3. **迁移步骤**：
   - 更新提示词，将 `===ACTION===` 改为 `===UI===`
   - 将旧的 JSON 格式转换为 UITree 格式
   - 使用 `renderUITree()` 替代 `renderControls()`

### 示例对比

**旧格式：**
```json
{
  "type": "form",
  "controls": [{
    "label": "请选择操作",
    "type": "button",
    "options": [
      {"value": "clean", "text": "清理"},
      {"value": "cancel", "text": "取消"}
    ]
  }]
}
```

**新格式：**
```json
{
  "root": "buttons",
  "elements": {
    "buttons": {
      "key": "buttons",
      "type": "ButtonGroup",
      "props": { "label": "请选择操作" },
      "children": ["btn-1", "btn-2"]
    },
    "btn-1": {
      "key": "btn-1",
      "type": "Button",
      "props": { "label": "清理", "action": "clean", "variant": "primary" }
    },
    "btn-2": {
      "key": "btn-2",
      "type": "Button",
      "props": { "label": "取消", "action": "cancel", "variant": "secondary" }
    }
  }
}
```

## 自定义组件

如果需要添加新组件：

1. **更新 catalog.ts**：添加组件定义和 Zod schema
2. **实现组件**：在 components.tsx 中添加 React 组件
3. **注册组件**：在 registry.ts 中注册组件
4. **更新提示词**：在 `getUIFormatPrompt()` 中添加组件文档

示例：

```typescript
// catalog.ts
export const catalog = createCatalog({
  components: {
    MyComponent: {
      props: z.object({
        title: z.string(),
        value: z.number(),
      }),
      hasChildren: false,
    },
  },
});

// components.tsx
export function MyComponent({ element }: ComponentRenderProps) {
  const { title, value } = element.props as { title: string; value: number };
  return <div>{title}: {value}</div>;
}

// registry.ts
export const registry: ComponentRegistry = {
  MyComponent: Components.MyComponent,
  // ... 其他组件
};
```

## 优势

1. **类型安全**：使用 Zod 进行 schema 验证
2. **可预测**：AI 只能生成预定义的组件
3. **可扩展**：轻松添加新组件
4. **标准化**：使用业界标准的 json-render 格式
5. **更好的 UI**：支持更丰富的组件类型和样式

## 参考资源

- [json-render GitHub](https://github.com/vercel-labs/json-render)
- [json-render 文档](https://json-render.dev/)
- [Zod 文档](https://zod.dev/)

## 故障排除

### 常见问题

**Q: AI 仍然输出旧格式怎么办？**
A: 确保在 `buildSystemPrompt()` 中设置 `useJsonRender: true`，并检查提示词是否正确。

**Q: 组件不显示？**
A: 检查浏览器控制台是否有错误，确保 UITree 格式正确，所有引用的 key 都存在。

**Q: 如何调试 UITree？**
A: 在 `renderUITree()` 调用前添加 `console.log(uiTree)` 查看结构。

**Q: 可以混用新旧格式吗？**
A: 可以，系统会自动检测并使用相应的渲染方法。但建议统一使用新格式。

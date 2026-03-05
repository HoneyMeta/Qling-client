import { createCatalog } from '@json-render/core';
import { z } from 'zod';

/**
 * Catalog definition for json-render
 * Defines what UI components the AI can generate
 */
export const catalog = createCatalog({
  components: {
    // Layout Components
    Card: {
      props: z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        className: z.string().optional(),
      }),
      hasChildren: true,
    },
    Stack: {
      props: z.object({
        direction: z.enum(['horizontal', 'vertical']).default('vertical'),
        gap: z.number().default(4),
        className: z.string().optional(),
      }),
      hasChildren: true,
    },
    Grid: {
      props: z.object({
        columns: z.number().min(1).max(4).default(2),
        gap: z.number().default(4),
        className: z.string().optional(),
      }),
      hasChildren: true,
    },

    // Interactive Components
    Button: {
      props: z.object({
        label: z.string(),
        action: z.string(),
        variant: z.enum(['primary', 'secondary', 'danger', 'ghost']).default('primary'),
        size: z.enum(['sm', 'md', 'lg']).default('md'),
        disabled: z.boolean().default(false),
        className: z.string().optional(),
      }),
    },
    ButtonGroup: {
      props: z.object({
        label: z.string().optional(),
        className: z.string().optional(),
      }),
      hasChildren: true,
    },

    // Data Display
    Text: {
      props: z.object({
        content: z.string(),
        variant: z.enum(['body', 'caption', 'label']).default('body'),
        className: z.string().optional(),
      }),
    },
    Heading: {
      props: z.object({
        content: z.string(),
        level: z.enum(['h1', 'h2', 'h3', 'h4']).default('h2'),
        className: z.string().optional(),
      }),
    },
    List: {
      props: z.object({
        items: z.array(z.string()),
        ordered: z.boolean().default(false),
        className: z.string().optional(),
      }),
    },
    Metric: {
      props: z.object({
        label: z.string(),
        value: z.union([z.string(), z.number()]),
        unit: z.string().optional(),
        className: z.string().optional(),
      }),
    },

    // Status Components
    Badge: {
      props: z.object({
        label: z.string(),
        variant: z.enum(['default', 'success', 'warning', 'danger', 'info']).default('default'),
        className: z.string().optional(),
      }),
    },
    Alert: {
      props: z.object({
        title: z.string().optional(),
        message: z.string(),
        variant: z.enum(['info', 'success', 'warning', 'danger']).default('info'),
        className: z.string().optional(),
      }),
    },
    Progress: {
      props: z.object({
        label: z.string().optional(),
        value: z.number().min(0).max(100),
        showPercentage: z.boolean().default(true),
        className: z.string().optional(),
      }),
    },

    // Utility Components
    Divider: {
      props: z.object({
        className: z.string().optional(),
      }),
    },
    Spacer: {
      props: z.object({
        size: z.number().default(4),
      }),
    },
  },

  actions: {
    // File operations
    scan_files: {
      description: 'Scan files in a directory',
    },
    delete_files: {
      description: 'Delete selected files',
    },
    clean_cache: {
      description: 'Clean cache files',
    },

    // System operations
    optimize_system: {
      description: 'Optimize system performance',
    },
    free_memory: {
      description: 'Free up memory',
    },

    // Generic actions
    confirm: {
      description: 'Confirm an action',
    },
    cancel: {
      description: 'Cancel an action',
    },
    refresh: {
      description: 'Refresh data',
    },
    export: {
      description: 'Export data',
    },
  },
});

export type Catalog = typeof catalog;

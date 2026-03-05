import React from 'react';
import type { ComponentRenderProps } from '@json-render/react';

// Layout Components
export function Card({ element, children }: ComponentRenderProps) {
  const { title, description } = element.props as {
    title?: string;
    description?: string;
  };

  return (
    <div style={{
      borderRadius: '8px',
      border: '1px solid #E2E8F0',
      backgroundColor: '#FFFFFF',
      padding: '16px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
    }}>
      {title && <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E293B', marginBottom: '8px' }}>{title}</h3>}
      {description && <p style={{ fontSize: '14px', color: '#64748B', marginBottom: '12px' }}>{description}</p>}
      <div>{children}</div>
    </div>
  );
}

export function Stack({ element, children }: ComponentRenderProps) {
  const { direction, gap } = element.props as {
    direction: 'horizontal' | 'vertical';
    gap: number;
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: direction === 'horizontal' ? 'row' : 'column',
      gap: `${gap * 4}px`
    }}>
      {children}
    </div>
  );
}

export function Grid({ element, children }: ComponentRenderProps) {
  const { columns, gap } = element.props as {
    columns: number;
    gap: number;
  };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: `${gap * 4}px`
    }}>
      {children}
    </div>
  );
}

// Interactive Components
export function Button({ element }: ComponentRenderProps) {
  const { label, action, variant = 'primary', size = 'md', disabled } = element.props as {
    label: string;
    action: string;
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    primary: { backgroundColor: '#3B82F6', color: '#FFFFFF', border: 'none' },
    secondary: { backgroundColor: '#F1F5F9', color: '#1E293B', border: '1px solid #E2E8F0' },
    danger: { backgroundColor: '#EF4444', color: '#FFFFFF', border: 'none' },
    ghost: { backgroundColor: 'transparent', color: '#64748B', border: '1px solid #E2E8F0' },
  };

  const sizeStyles: Record<string, React.CSSProperties> = {
    sm: { padding: '6px 12px', fontSize: '13px' },
    md: { padding: '8px 16px', fontSize: '14px' },
    lg: { padding: '12px 24px', fontSize: '16px' },
  };

  const handleClick = () => {
    // Dispatch both event types for compatibility
    window.dispatchEvent(
      new CustomEvent('json-render-action', {
        detail: { action, element },
      })
    );
    // Also dispatch button-action for Q-app compatibility
    window.dispatchEvent(
      new CustomEvent('button-action', {
        detail: { type: 'button', value: action },
      })
    );
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      style={{
        borderRadius: '8px',
        fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.15s',
        ...variantStyles[variant],
        ...sizeStyles[size],
      }}
    >
      {label}
    </button>
  );
}

export function ButtonGroup({ element, children }: ComponentRenderProps) {
  const { label } = element.props as {
    label?: string;
  };

  return (
    <div style={{ marginTop: '8px' }}>
      {label && <p style={{ fontSize: '14px', fontWeight: 500, color: '#64748B', marginBottom: '8px' }}>{label}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{children}</div>
    </div>
  );
}

// Data Display Components
export function Text({ element }: ComponentRenderProps) {
  const { content, variant = 'body' } = element.props as {
    content: string;
    variant?: 'body' | 'caption' | 'label';
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    body: { fontSize: '14px', color: '#1E293B' },
    caption: { fontSize: '13px', color: '#64748B' },
    label: { fontSize: '13px', fontWeight: 500, color: '#64748B' },
  };

  return <p style={variantStyles[variant]}>{content}</p>;
}

export function Heading({ element }: ComponentRenderProps) {
  const { content, level = 'h3' } = element.props as {
    content: string;
    level?: 'h1' | 'h2' | 'h3' | 'h4';
  };

  const levelStyles: Record<string, React.CSSProperties> = {
    h1: { fontSize: '24px', fontWeight: 700, color: '#1E293B' },
    h2: { fontSize: '20px', fontWeight: 600, color: '#1E293B' },
    h3: { fontSize: '18px', fontWeight: 600, color: '#1E293B' },
    h4: { fontSize: '16px', fontWeight: 500, color: '#1E293B' },
  };

  const Component = level;
  return <Component style={levelStyles[level]}>{content}</Component>;
}

export function List({ element }: ComponentRenderProps) {
  const { items, ordered } = element.props as {
    items: string[];
    ordered?: boolean;
  };

  const Component = ordered ? 'ol' : 'ul';

  return (
    <Component style={{ paddingLeft: '20px', margin: '8px 0', color: '#1E293B' }}>
      {items.map((item, index) => (
        <li key={index} style={{ marginBottom: '4px' }}>{item}</li>
      ))}
    </Component>
  );
}

export function Metric({ element }: ComponentRenderProps) {
  const { label, value, unit } = element.props as {
    label: string;
    value: string | number;
    unit?: string;
  };

  return (
    <div>
      <p style={{ fontSize: '13px', color: '#64748B' }}>{label}</p>
      <p style={{ fontSize: '24px', fontWeight: 700, color: '#1E293B' }}>
        {value}
        {unit && <span style={{ fontSize: '16px', color: '#64748B', marginLeft: '4px' }}>{unit}</span>}
      </p>
    </div>
  );
}

// Status Components
export function Badge({ element }: ComponentRenderProps) {
  const { label, variant = 'default' } = element.props as {
    label: string;
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    default: { backgroundColor: '#F1F5F9', color: '#64748B' },
    success: { backgroundColor: '#D1FAE5', color: '#065F46' },
    warning: { backgroundColor: '#FEF3C7', color: '#92400E' },
    danger: { backgroundColor: '#FEE2E2', color: '#991B1B' },
    info: { backgroundColor: '#DBEAFE', color: '#1E40AF' },
  };

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '2px 10px',
      borderRadius: '9999px',
      fontSize: '12px',
      fontWeight: 500,
      ...variantStyles[variant]
    }}>
      {label}
    </span>
  );
}

export function Alert({ element }: ComponentRenderProps) {
  const { title, message, variant = 'info' } = element.props as {
    title?: string;
    message: string;
    variant?: 'info' | 'success' | 'warning' | 'danger';
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    info: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', color: '#1E40AF' },
    success: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', color: '#166534' },
    warning: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', color: '#92400E' },
    danger: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', color: '#991B1B' },
  };

  return (
    <div style={{
      borderRadius: '8px',
      border: '1px solid',
      padding: '12px',
      ...variantStyles[variant]
    }}>
      {title && <h4 style={{ fontWeight: 600, marginBottom: '4px' }}>{title}</h4>}
      <p style={{ fontSize: '14px' }}>{message}</p>
    </div>
  );
}

export function Progress({ element }: ComponentRenderProps) {
  const { label, value, showPercentage } = element.props as {
    label?: string;
    value: number;
    showPercentage?: boolean;
  };

  return (
    <div>
      {label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <p style={{ fontSize: '14px', fontWeight: 500, color: '#64748B' }}>{label}</p>
          {showPercentage && <span style={{ fontSize: '14px', color: '#64748B' }}>{value}%</span>}
        </div>
      )}
      <div style={{ width: '100%', backgroundColor: '#E2E8F0', borderRadius: '9999px', height: '8px' }}>
        <div style={{
          backgroundColor: '#3B82F6',
          height: '8px',
          borderRadius: '9999px',
          transition: 'width 0.3s',
          width: `${value}%`
        }} />
      </div>
    </div>
  );
}

// Utility Components
export function Divider(_props: ComponentRenderProps) {
  return <hr style={{ border: 'none', borderTop: '1px solid #E2E8F0', margin: '16px 0' }} />;
}

export function Spacer({ element }: ComponentRenderProps) {
  const { size } = element.props as { size: number };
  return <div style={{ height: `${size * 4}px` }} />;
}

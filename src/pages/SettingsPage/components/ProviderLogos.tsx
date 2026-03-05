// AI Provider Logo 组件
// 为每个 AI 服务商提供专业的 SVG 图标

import { Bot, Sparkles, Zap, Wind, Search, Cpu, Users, CircleDot } from 'lucide-react';

interface ProviderLogoProps {
  providerId: string;
  size?: number;
  className?: string;
}

// Provider 图标映射
const PROVIDER_ICONS: Record<string, React.FC<{ size?: number; className?: string }>> = {
  qling: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <img src="/src/assets/logo.png" alt="QingBot" style={{ width: size, height: size, borderRadius: '4px' }} />
    </div>
  ),

  openai: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#10A37F"/>
        <path d="M12 6L12 18M6 12L18 12M8 8L16 16M16 8L8 16" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    </div>
  ),

  anthropic: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#D4A574"/>
        <path d="M8 16L12 8L16 16M9.5 14H14.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  ),

  gemini: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Sparkles size={size} className="text-blue-500" style={{ color: '#4285F4' }} />
    </div>
  ),

  deepseek: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#5B6EE1"/>
        <circle cx="12" cy="12" r="4" stroke="white" strokeWidth="2"/>
        <circle cx="12" cy="12" r="1.5" fill="white"/>
      </svg>
    </div>
  ),

  groq: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Zap size={size} style={{ color: '#F97316' }} />
    </div>
  ),

  mistral: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Wind size={size} style={{ color: '#FF7000' }} />
    </div>
  ),

  perplexity: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Search size={size} style={{ color: '#20B2AA' }} />
    </div>
  ),

  grok: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" fill="#000000"/>
        <text x="12" y="16" textAnchor="middle" fill="white" fontSize="12" fontWeight="bold">X</text>
      </svg>
    </div>
  ),

  together: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Users size={size} style={{ color: '#6366F1' }} />
    </div>
  ),

  ollama: ({ size = 24, className }) => (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CircleDot size={size} style={{ color: '#FFFFFF', background: '#000', borderRadius: '50%' }} />
    </div>
  ),
};

// 默认图标
const DefaultIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className }) => (
  <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <Bot size={size} style={{ color: '#64748B' }} />
  </div>
);

export function ProviderLogo({ providerId, size = 24, className }: ProviderLogoProps) {
  const IconComponent = PROVIDER_ICONS[providerId] || DefaultIcon;
  return <IconComponent size={size} className={className} />;
}

export default ProviderLogo;

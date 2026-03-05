// 简约动态机器人吉祥物
// 使用 SVG + CSS 动画替代 Three.js 3D 模型

import React from 'react';
import type { RobotAnimationState } from '../../../../types/welcome';
import './SimpleMascot.css';

interface SimpleMascotProps {
  animationState: RobotAnimationState;
  onInteraction?: () => void;
}

export function SimpleMascot({ animationState, onInteraction }: SimpleMascotProps) {
  const { isGenerating, isHovered } = animationState;

  return (
    <div
      className={`simple-mascot ${isHovered ? 'hovered' : ''} ${isGenerating ? 'generating' : ''}`}
      onClick={onInteraction}
    >
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        fill="none"
        className="mascot-svg"
      >
        {/* 背景光晕 */}
        <circle
          cx="40"
          cy="40"
          r="36"
          className="mascot-glow"
        />

        {/* 身体 - 圆角矩形 */}
        <rect
          x="16"
          y="20"
          width="48"
          height="44"
          rx="12"
          className="mascot-body"
        />

        {/* 头部装饰 - 天线 */}
        <g className="mascot-antenna">
          <line x1="40" y1="20" x2="40" y2="10" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="8" r="4" className="mascot-antenna-tip" />
        </g>

        {/* 眼睛容器 */}
        <g className="mascot-eyes">
          {/* 左眼 */}
          <ellipse cx="30" cy="38" rx="6" ry="7" className="mascot-eye" />
          <circle cx="30" cy="37" r="2.5" className="mascot-pupil" />

          {/* 右眼 */}
          <ellipse cx="50" cy="38" rx="6" ry="7" className="mascot-eye" />
          <circle cx="50" cy="37" r="2.5" className="mascot-pupil" />
        </g>

        {/* 嘴巴 - 微笑 */}
        <path
          d="M32 52 Q40 58 48 52"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          className="mascot-mouth"
        />

        {/* 脸颊红晕 */}
        <circle cx="22" cy="46" r="4" className="mascot-blush left" />
        <circle cx="58" cy="46" r="4" className="mascot-blush right" />

        {/* 生成中的加载动画 */}
        {isGenerating && (
          <g className="mascot-loading">
            <circle cx="32" cy="70" r="3" className="loading-dot dot-1" />
            <circle cx="40" cy="70" r="3" className="loading-dot dot-2" />
            <circle cx="48" cy="70" r="3" className="loading-dot dot-3" />
          </g>
        )}
      </svg>
    </div>
  );
}

// 静态回退 - 用于非交互场景
export function StaticMascot() {
  return (
    <div className="simple-mascot static">
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
        <rect x="16" y="20" width="48" height="44" rx="12" fill="#10B981" />
        <ellipse cx="30" cy="38" rx="6" ry="7" fill="white" />
        <ellipse cx="50" cy="38" rx="6" ry="7" fill="white" />
        <circle cx="30" cy="37" r="2.5" fill="#1E293B" />
        <circle cx="50" cy="37" r="2.5" fill="#1E293B" />
        <path d="M32 52 Q40 58 48 52" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export default SimpleMascot;

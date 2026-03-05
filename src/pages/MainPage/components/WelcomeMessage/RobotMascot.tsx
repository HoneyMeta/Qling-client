import React, { useRef, useMemo, Suspense, Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { Group, Mesh } from 'three';
import type { RobotAnimationState } from '../../../../types/welcome';
import { useRobotAnimations } from './robotAnimations';
import './RobotMascot.css';

/**
 * Error Boundary for Canvas to handle WebGL context loss
 */
interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_error: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('[RobotMascot] WebGL error caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Robot 3D Model Component
 * Built with procedural geometry using Three.js primitives
 */
function Robot3DModel({ animationState }: { animationState: RobotAnimationState }) {
  const groupRef = useRef<Group>(null);
  const leftEyeRef = useRef<Mesh>(null);
  const rightEyeRef = useRef<Mesh>(null);

  // Apply all animations
  useRobotAnimations(groupRef, [leftEyeRef, rightEyeRef], animationState);

  // Create materials
  const materials = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({
      color: '#10B981',
      metalness: 0.3,
      roughness: 0.4,
    }),
    accent: new THREE.MeshStandardMaterial({
      color: '#14B8A6',
      metalness: 0.5,
      roughness: 0.3,
    }),
    eye: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FFFFFF',
      emissiveIntensity: 0.5,
    }),
    antenna: new THREE.MeshStandardMaterial({
      color: '#34D399',
      emissive: '#34D399',
      emissiveIntensity: 0.8,
    }),
  }), []);

  return (
    <group ref={groupRef}>
      {/* Head */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <primitive object={materials.body} attach="material" />
      </mesh>

      {/* Left Eye */}
      <mesh ref={leftEyeRef} position={[-0.2, 0.6, 0.4]} castShadow>
        <sphereGeometry args={[0.1, 16, 16]} />
        <primitive object={materials.eye} attach="material" />
      </mesh>

      {/* Right Eye */}
      <mesh ref={rightEyeRef} position={[0.2, 0.6, 0.4]} castShadow>
        <sphereGeometry args={[0.1, 16, 16]} />
        <primitive object={materials.eye} attach="material" />
      </mesh>

      {/* Antenna */}
      <group position={[0, 0.9, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
          <primitive object={materials.accent} attach="material" />
        </mesh>
        <mesh position={[0, 0.35, 0]} castShadow>
          <sphereGeometry args={[0.08, 16, 16]} />
          <primitive object={materials.antenna} attach="material" />
        </mesh>
      </group>

      {/* Body */}
      <mesh position={[0, -0.2, 0]} castShadow>
        <boxGeometry args={[0.6, 0.7, 0.5]} />
        <primitive object={materials.body} attach="material" />
      </mesh>

      {/* Left Arm */}
      <mesh position={[-0.45, -0.1, 0]} rotation={[0, 0, 0.3]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 8]} />
        <primitive object={materials.accent} attach="material" />
      </mesh>

      {/* Right Arm */}
      <mesh position={[0.45, -0.1, 0]} rotation={[0, 0, -0.3]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 8]} />
        <primitive object={materials.accent} attach="material" />
      </mesh>

      {/* Base (floating ring) */}
      <mesh position={[0, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.3, 0.05, 16, 32]} />
        <primitive object={materials.accent} attach="material" />
      </mesh>
    </group>
  );
}

/**
 * Lighting setup for the robot (enhanced to replace Environment)
 */
function Lighting() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[5, 5, 5]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-5, 5, 5]} intensity={0.6} color="#87CEEB" />
      <pointLight position={[0, -3, 3]} intensity={0.3} color="#FFE4B5" />
    </>
  );
}

/**
 * Loading fallback component
 */
function LoadingFallback() {
  return (
    <div className="robot-loading-fallback">
      🤖
    </div>
  );
}

/**
 * Static robot fallback (when WebGL is unavailable)
 */
export function StaticRobotFallback() {
  return (
    <div className="static-robot-fallback">
      <img src="/src/assets/logo.png" alt="Robot" style={{ width: '48px', height: '48px', borderRadius: '12px' }} />
    </div>
  );
}

/**
 * Check if WebGL is available
 */
export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}

/**
 * RobotMascot Component
 * Main component that renders the 3D robot with animations
 */
interface RobotMascotProps {
  animationState: RobotAnimationState;
  onInteraction?: () => void;
}

export function RobotMascot({ animationState, onInteraction }: RobotMascotProps) {
  return (
    <div className="robot-mascot-canvas" onClick={onInteraction}>
      <CanvasErrorBoundary fallback={<StaticRobotFallback />}>
        <Canvas
          camera={{ position: [0, 0, 3], fov: 50 }}
          shadows
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            // Handle WebGL context loss gracefully
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              console.warn('[RobotMascot] WebGL context lost');
            });
          }}
        >
          <Suspense fallback={null}>
            <Robot3DModel animationState={animationState} />
            <Lighting />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}

export default RobotMascot;

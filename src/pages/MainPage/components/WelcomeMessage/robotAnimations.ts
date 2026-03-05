import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';

/**
 * Animation configuration
 */
export const ANIMATION_CONFIG = {
  floating: {
    amplitude: 0.1,
    frequency: 1.5,
  },
  breathing: {
    scaleMin: 0.98,
    scaleMax: 1.02,
    duration: 2000,
  },
  blink: {
    interval: 3000,
    duration: 150,
  },
  hover: {
    tiltAngle: 0.1,
    smoothing: 0.1,
  },
  bounce: {
    height: 0.3,
    duration: 500,
  },
  generating: {
    rotationSpeed: Math.PI * 2, // Full rotation per second
  },
};

/**
 * Floating animation hook
 * Creates a gentle up/down bobbing motion
 */
export function useFloatingAnimation(groupRef: React.RefObject<Group>, enabled: boolean = true) {
  useFrame((state) => {
    if (!groupRef.current || !enabled) return;

    const time = state.clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(time * ANIMATION_CONFIG.floating.frequency) * ANIMATION_CONFIG.floating.amplitude;
  });
}

/**
 * Breathing animation hook
 * Creates a subtle scale pulsing effect
 */
export function useBreathingAnimation(groupRef: React.RefObject<Group>, enabled: boolean = true) {
  useFrame((state) => {
    if (!groupRef.current || !enabled) return;

    const time = state.clock.getElapsedTime();
    const breathCycle = Math.sin(time * (Math.PI * 2 / (ANIMATION_CONFIG.breathing.duration / 1000)));
    const scale = ANIMATION_CONFIG.breathing.scaleMin +
                  (breathCycle + 1) / 2 * (ANIMATION_CONFIG.breathing.scaleMax - ANIMATION_CONFIG.breathing.scaleMin);

    groupRef.current.scale.setScalar(scale);
  });
}

/**
 * Eye blink animation hook
 * Creates periodic blink animation for eyes
 */
export function useBlinkAnimation(eyeRefs: React.RefObject<Mesh>[], enabled: boolean = true) {
  const lastBlinkTime = useRef(0);
  const isBlinking = useRef(false);
  const blinkStartTime = useRef(0);

  useFrame((state) => {
    if (!enabled) return;

    const time = state.clock.getElapsedTime() * 1000; // Convert to milliseconds

    // Check if it's time to blink
    if (!isBlinking.current && time - lastBlinkTime.current > ANIMATION_CONFIG.blink.interval) {
      isBlinking.current = true;
      blinkStartTime.current = time;
      lastBlinkTime.current = time;
    }

    // Perform blink
    if (isBlinking.current) {
      const blinkProgress = (time - blinkStartTime.current) / ANIMATION_CONFIG.blink.duration;

      if (blinkProgress >= 1) {
        // Blink complete
        isBlinking.current = false;
        eyeRefs.forEach(ref => {
          if (ref.current) {
            ref.current.scale.y = 1;
          }
        });
      } else {
        // Blink in progress (scale down and back up)
        const scaleY = blinkProgress < 0.5
          ? 1 - (blinkProgress * 2)
          : (blinkProgress - 0.5) * 2;

        eyeRefs.forEach(ref => {
          if (ref.current) {
            ref.current.scale.y = scaleY;
          }
        });
      }
    }
  });
}

/**
 * Hover tilt animation hook
 * Tilts the robot slightly when hovered
 */
export function useHoverTilt(groupRef: React.RefObject<Group>, isHovered: boolean) {
  const targetRotation = useRef(0);

  useEffect(() => {
    targetRotation.current = isHovered ? ANIMATION_CONFIG.hover.tiltAngle : 0;
  }, [isHovered]);

  useFrame(() => {
    if (!groupRef.current) return;

    // Smooth interpolation
    groupRef.current.rotation.z += (targetRotation.current - groupRef.current.rotation.z) * ANIMATION_CONFIG.hover.smoothing;
  });
}

/**
 * Bounce animation hook
 * Creates a bounce effect when triggered
 */
export function useBounceAnimation(groupRef: React.RefObject<Group>, trigger: boolean) {
  const bounceStartTime = useRef<number | null>(null);
  const isBouncing = useRef(false);

  useEffect(() => {
    if (trigger && !isBouncing.current) {
      isBouncing.current = true;
      bounceStartTime.current = Date.now();
    }
  }, [trigger]);

  useFrame(() => {
    if (!groupRef.current || !isBouncing.current || bounceStartTime.current === null) return;

    const elapsed = Date.now() - bounceStartTime.current;
    const progress = elapsed / ANIMATION_CONFIG.bounce.duration;

    if (progress >= 1) {
      // Bounce complete
      isBouncing.current = false;
      bounceStartTime.current = null;
      groupRef.current.position.y = 0;
    } else {
      // Bounce in progress (parabolic motion)
      const bounceHeight = Math.sin(progress * Math.PI) * ANIMATION_CONFIG.bounce.height;
      groupRef.current.position.y = bounceHeight;
    }
  });
}

/**
 * Generating spin animation hook
 * Spins the robot when AI is generating
 */
export function useGeneratingAnimation(groupRef: React.RefObject<Group>, isGenerating: boolean) {
  useFrame((state, delta) => {
    if (!groupRef.current || !isGenerating) return;

    groupRef.current.rotation.y += ANIMATION_CONFIG.generating.rotationSpeed * delta;
  });
}

/**
 * Combined animation hook
 * Combines multiple animations based on state
 */
export function useRobotAnimations(
  groupRef: React.RefObject<Group>,
  eyeRefs: React.RefObject<Mesh>[],
  animationState: {
    isIdle: boolean;
    isHovered: boolean;
    isGenerating: boolean;
    isClicked: boolean;
  }
) {
  // Apply animations based on state
  useFloatingAnimation(groupRef, animationState.isIdle && !animationState.isGenerating);
  useBreathingAnimation(groupRef, animationState.isIdle && !animationState.isGenerating);
  useBlinkAnimation(eyeRefs, !animationState.isGenerating);
  useHoverTilt(groupRef, animationState.isHovered);
  useBounceAnimation(groupRef, animationState.isClicked);
  useGeneratingAnimation(groupRef, animationState.isGenerating);
}

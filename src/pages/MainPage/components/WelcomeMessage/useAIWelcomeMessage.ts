import { useState, useEffect, useCallback, useRef } from 'react';
import { getWelcomeMessageService, type WelcomeAction } from '../../../../services/WelcomeMessageService';
import type { AIWelcomeMessageOptions } from '../../../../types/welcome';

/**
 * Return type for useAIWelcomeMessage hook
 */
export interface UseAIWelcomeMessageReturn {
  message: string;
  actions: WelcomeAction[];
  isGenerating: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  canGenerate: boolean;
}

/**
 * Custom hook for AI-generated welcome messages
 */
export function useAIWelcomeMessage(options: AIWelcomeMessageOptions): UseAIWelcomeMessageReturn {
  const [message, setMessage] = useState<string>('');
  const [actions, setActions] = useState<WelcomeAction[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [canGenerate, setCanGenerate] = useState<boolean>(false);

  const service = getWelcomeMessageService();
  const isGeneratingRef = useRef<boolean>(false); // 防止重复调用

  // Check if AI is configured
  useEffect(() => {
    // Always enable the refresh button - the service will handle fallback
    setCanGenerate(true);
  }, []);

  // Generate initial message
  useEffect(() => {
    // 防止重复调用
    if (isGeneratingRef.current) {
      return;
    }

    const generateInitialMessage = async () => {
      try {
        // Try to get cached message first
        const cached = service.getCachedMessage(options);
        if (cached) {
          setMessage(cached.message);
          setActions(cached.actions || []);
          return;
        }

        // 标记为正在生成
        isGeneratingRef.current = true;

        // If no cache, generate new message
        setIsGenerating(true);
        const result = await service.generateWelcomeMessage(options);
        setMessage(result.message);
        setActions(result.actions || []);
        setError(null);
      } catch (err) {
        console.error('Failed to generate initial welcome message:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        // Use fallback message
        const fallback = await service.generateWelcomeMessage({ ...options, forceRefresh: false });
        setMessage(fallback.message);
        setActions(fallback.actions || []);
      } finally {
        setIsGenerating(false);
        isGeneratingRef.current = false;
      }
    };

    generateInitialMessage();
  }, [options.username, options.language, options.isLoggedIn]);

  // Refresh message
  const refresh = useCallback(async () => {
    if (isGenerating) return;

    try {
      setIsGenerating(true);
      setError(null);

      const result = await service.generateWelcomeMessage({
        ...options,
        forceRefresh: true
      });

      setMessage(result.message);
      setActions(result.actions || []);
    } catch (err) {
      console.error('Failed to refresh welcome message:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');

      // Try to use cached message as fallback
      const cached = service.getCachedMessage(options);
      if (cached) {
        setMessage(cached.message);
        setActions(cached.actions || []);
      }
    } finally {
      setIsGenerating(false);
    }
  }, [options, isGenerating, service]);

  return {
    message,
    actions,
    isGenerating,
    error,
    refresh,
    canGenerate
  };
}

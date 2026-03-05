/**
 * Welcome message type definitions
 */

/**
 * Welcome action option
 */
export interface WelcomeAction {
  value: string;
  text: string;
  style?: string;
}

/**
 * Welcome message cache structure
 */
export interface WelcomeMessageCache {
  message: string;
  actions?: WelcomeAction[];
  timestamp: number;
  username: string | null;
  language: string;
}

/**
 * Options for AI welcome message generation
 */
export interface AIWelcomeMessageOptions {
  username: string | null;
  isLoggedIn: boolean;
  language: string;
  forceRefresh?: boolean;
}

/**
 * Robot animation state
 */
export interface RobotAnimationState {
  isIdle: boolean;
  isHovered: boolean;
  isGenerating: boolean;
  isClicked: boolean;
}

/**
 * Time of day enum
 */
export type TimeOfDay = 'night' | 'morning' | 'noon' | 'afternoon' | 'evening';

/**
 * Day of week enum
 */
export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

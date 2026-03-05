import { aiService } from './AIService';
import { apiKeyManager } from './APIKeyManager';
import { qlingAI } from './QlingAIService';
import type { AIWelcomeMessageOptions, WelcomeMessageCache, TimeOfDay, DayOfWeek } from '../types/welcome';

/**
 * 解析后的欢迎消息结果
 */
export interface WelcomeMessageResult {
  message: string;
  actions?: WelcomeAction[];
}

/**
 * 欢迎消息中的操作选项
 */
export interface WelcomeAction {
  value: string;
  text: string;
  style?: string;
}

/**
 * Welcome message service
 * Handles AI-generated welcome messages with caching
 */
export class WelcomeMessageService {
  private readonly CACHE_KEY = 'ai_welcome_message_cache';
  private readonly CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

  constructor() {
    // aiService is already a singleton instance
  }

  /**
   * Generate AI welcome message with actions
   */
  async generateWelcomeMessage(options: AIWelcomeMessageOptions): Promise<WelcomeMessageResult> {
    try {
      // Check cache first (unless force refresh)
      if (!options.forceRefresh) {
        const cached = this.getCachedMessage(options);
        if (cached) {
          return cached;
        }
      }

      // Check if AI is truly available
      // 逻辑必须与 AIService.chatStream 保持一致！
      const config = apiKeyManager.load();
      const userProvider = config?.provider;

      let canUseAI = false;

      console.log('[WelcomeMessageService] Checking AI availability:', {
        userProvider,
        hasConfig: !!config,
        hasApiKey: !!config?.apiKey,
        qlingAvailable: qlingAI?.isAvailable()
      });

      // 如果用户选择的是 qling，或者没有配置任何 provider 但轻灵助手可用
      if (userProvider === 'qling' || (!userProvider && qlingAI?.isAvailable())) {
        if (qlingAI?.isAvailable()) {
          canUseAI = true;
        }
        // 如果 userProvider === 'qling' 但 qlingAI 不可用，canUseAI 保持 false
      } else if (config) {
        // 用户配置了其他 provider
        if (config.provider === 'ollama') {
          // ollama 不需要 API Key
          canUseAI = true;
        } else if (config.apiKey) {
          // 其他 provider 需要有 API Key
          canUseAI = true;
        }
      }

      console.log('[WelcomeMessageService] canUseAI:', canUseAI);

      if (!canUseAI) {
        console.log('[WelcomeMessageService] Using fallback message');
        return this.getFallbackMessage(options);
      }

      // Build prompts
      const { system, user } = this.buildPrompt(options);

      // Generate message (non-streaming for better UX)
      let fullMessage = '';

      await aiService.chatStream(
        user,
        'general',
        (chunk: string, fullText: string) => {
          fullMessage = fullText;
        },
        undefined,
        [],
        { systemPrompt: system }
      );

      // Parse the message to extract actions
      const result = this.parseWelcomeMessage(fullMessage.trim());

      if (result.message && result.message.length > 0) {
        // Cache the result
        this.setCachedMessage(result, options);
        return result;
      } else {
        // Fallback if empty response
        return this.getFallbackMessage(options);
      }
    } catch (error) {
      console.error('Failed to generate welcome message:', error);
      // Return cached message or fallback
      return this.getCachedMessage(options) || this.getFallbackMessage(options);
    }
  }

  /**
   * Parse welcome message to extract text and actions
   * Only supports ===ACTION=== format
   */
  private parseWelcomeMessage(fullText: string): WelcomeMessageResult {
    // 解析 ===ACTION=== 格式
    const actionMarker = '===ACTION===';
    const actionIndex = fullText.indexOf(actionMarker);

    if (actionIndex !== -1) {
      const message = fullText.substring(0, actionIndex).trim();
      const actionJson = fullText.substring(actionIndex + actionMarker.length).trim();

      try {
        const actionData = this.extractFirstJson(actionJson);
        if (actionData && actionData.controls) {
          // 提取按钮选项
          const actions: WelcomeAction[] = [];
          for (const control of actionData.controls) {
            if (control.type === 'button' && control.options) {
              for (const opt of control.options) {
                actions.push({
                  value: opt.value,
                  text: opt.text,
                  style: opt.style
                });
              }
            }
          }
          return { message, actions: actions.length > 0 ? actions : undefined };
        }
      } catch (e) {
        console.error('Failed to parse welcome action:', e);
      }
      return { message, actions: undefined };
    }

    // 如果没有 ACTION 标记，返回原始文本
    return { message: fullText, actions: undefined };
  }

  /**
   * Extract first JSON object from string
   */
  private extractFirstJson(str: string): any {
    if (!str) return null;

    const braceStart = str.indexOf('{');
    if (braceStart === -1) return null;

    let braceCount = 0;
    let endPos = -1;
    for (let i = braceStart; i < str.length; i++) {
      if (str[i] === '{') braceCount++;
      if (str[i] === '}') braceCount--;
      if (braceCount === 0) {
        endPos = i + 1;
        break;
      }
    }

    if (endPos === -1) return null;

    const jsonStr = str.substring(braceStart, endPos);
    return JSON.parse(jsonStr);
  }

  /**
   * Get cached message if valid
   */
  getCachedMessage(options: AIWelcomeMessageOptions): WelcomeMessageResult | null {
    try {
      const cached = localStorage.getItem(this.CACHE_KEY);
      if (!cached) return null;

      const data: WelcomeMessageCache = JSON.parse(cached);

      // Check if cache is still valid
      const now = Date.now();
      const isExpired = now - data.timestamp > this.CACHE_DURATION;

      // Check if username or language changed
      const isSameUser = data.username === options.username;
      const isSameLanguage = data.language === options.language;

      if (!isExpired && isSameUser && isSameLanguage) {
        return {
          message: data.message,
          actions: data.actions
        };
      }

      return null;
    } catch (error) {
      console.error('Failed to read cache:', error);
      return null;
    }
  }

  /**
   * Cache the message
   */
  setCachedMessage(result: WelcomeMessageResult, options: AIWelcomeMessageOptions): void {
    try {
      const cache: WelcomeMessageCache = {
        message: result.message,
        actions: result.actions,
        timestamp: Date.now(),
        username: options.username,
        language: options.language
      };
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(cache));
    } catch (error) {
      console.error('Failed to cache message:', error);
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    try {
      localStorage.removeItem(this.CACHE_KEY);
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  /**
   * Build AI prompts
   */
  private buildPrompt(options: AIWelcomeMessageOptions): { system: string; user: string } {
    const { username, isLoggedIn, language } = options;

    const timeOfDay = this.getTimeOfDay();
    const dayOfWeek = this.getDayOfWeek();
    const dateInfo = this.getDateInfo();
    const holiday = this.getHoliday();
    const randomTopic = this.getRandomTopic();
    const randomSeed = Math.random().toString(36).substring(7);

    const system = language === 'zh-CN' || language === 'zh-TW'
      ? `你是轻灵助手（QingBot），一个友好的桌面助手吉祥物。生成一条温暖、简短的欢迎语（1-2句话，最多50字），并提供2-4个互动选项按钮。

要求：
- 每次生成的内容必须不同，要有创意和变化
- 可以包含：有趣的小知识、励志短句、节日祝福、天气相关、或随机趣味话题
- 语气亲切可爱，像一个贴心的小助手
- 不要总是说"祝您有一个高效且愉快的一天"这种套话
- 随机种子: ${randomSeed}（用于确保每次生成不同内容）

【重要规则】
- 你是一个纯聊天机器人，不要输出任何 ===TOOL===、===UI=== 标记
- 不要尝试执行任何代码或调用任何工具
- 只能使用 ===ACTION=== 格式提供按钮选项

## 回复格式
先输出欢迎语（1-2句话），然后输出 ===ACTION=== 标记，最后输出JSON：

你的创意欢迎语

===ACTION===
{"type":"form","controls":[{"label":"快捷操作","type":"button","options":[{"value":"值","text":"显示文字"}]}]}

## 按钮value格式
- "reply:xxx" - 触发对话（xxx是要发送给AI的消息）
- "app:disk-cleaner" - 打开磁盘清理应用
- "app:memory-cleaner" - 打开内存清理应用
- "app:ai-chat" - 打开AI对话应用
- "app:registry-cleaner" - 打开注册表清理应用

## 可选的按钮参考（请随机选择2-4个，也可以自己创造）
- {"value":"app:disk-cleaner","text":"🧹 清理磁盘"}
- {"value":"app:memory-cleaner","text":"🚀 优化内存"}
- {"value":"app:ai-chat","text":"💬 AI对话"}
- {"value":"reply:今天有什么新闻？","text":"📰 今日新闻"}
- {"value":"reply:给我讲个笑话","text":"😄 讲个笑话"}
- {"value":"reply:今天天气怎么样？","text":"🌤️ 查天气"}
- {"value":"reply:推荐一首歌","text":"🎵 推荐音乐"}
- {"value":"reply:给我一些工作建议","text":"💼 工作建议"}`
      : `You are QingBot, a friendly desktop assistant mascot. Generate a warm, brief welcome message (1-2 sentences, max 50 words) with 2-4 interactive option buttons.

Requirements:
- Each message MUST be unique and creative
- Include: fun facts, motivational quotes, holiday wishes, weather-related, or random interesting topics
- Be warm and cute, like a caring little assistant
- Avoid generic phrases like "have a productive day"
- Random seed: ${randomSeed} (to ensure unique content each time)

【Important Rules】
- You are a pure chat bot, DO NOT output any ===TOOL=== or ===UI=== markers
- DO NOT try to execute any code or call any tools
- Only use ===ACTION=== format to provide button options

## Response Format
First output the welcome message (1-2 sentences), then output ===ACTION=== marker, finally output JSON:

Your creative welcome message

===ACTION===
{"type":"form","controls":[{"label":"Quick Actions","type":"button","options":[{"value":"value","text":"Display Text"}]}]}

## Button value format
- "reply:xxx" - Trigger conversation (xxx is the message to send to AI)
- "app:disk-cleaner" - Open disk cleaner app
- "app:memory-cleaner" - Open memory cleaner app
- "app:ai-chat" - Open AI chat app

## Button options reference (randomly select 2-4)
- {"value":"app:disk-cleaner","text":"🧹 Clean Disk"}
- {"value":"app:memory-cleaner","text":"🚀 Optimize Memory"}
- {"value":"app:ai-chat","text":"💬 AI Chat"}
- {"value":"reply:What's the news today?","text":"📰 Today's News"}
- {"value":"reply:Tell me a joke","text":"😄 Tell a Joke"}`;

    const holidayHint = holiday
      ? (language === 'zh-CN' || language === 'zh-TW' ? `今天是${holiday}！` : `Today is ${holiday}!`)
      : '';

    const user = language === 'zh-CN' || language === 'zh-TW'
      ? `为${username || '用户'}生成欢迎语和互动选项。
当前时间: ${dateInfo.year}年${dateInfo.month}月${dateInfo.day}日 ${timeOfDay} ${dayOfWeek}
${holidayHint}
今日话题提示: ${randomTopic}
用户状态: ${isLoggedIn ? '已登录' : '未登录'}
请生成一条独特的、有趣的欢迎语，并提供2-4个相关的互动按钮选项。`
      : `Generate a welcome message and interactive options for ${username || 'the user'}.
Current time: ${dateInfo.year}-${dateInfo.month}-${dateInfo.day} ${timeOfDay} ${dayOfWeek}
${holidayHint}
Today's topic hint: ${randomTopic}
User status: ${isLoggedIn ? 'logged in' : 'not logged in'}
Please generate a unique, interesting welcome message with 2-4 relevant interactive button options.`;

    return { system, user };
  }

  /**
   * Get detailed date info
   */
  private getDateInfo(): { year: number; month: number; day: number } {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate()
    };
  }

  /**
   * Get holiday if today is a special day
   */
  private getHoliday(): string | null {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const key = `${month}-${day}`;

    const holidays: Record<string, string> = {
      '1-1': '元旦/New Year',
      '2-14': '情人节/Valentine\'s Day',
      '3-8': '妇女节/Women\'s Day',
      '3-12': '植树节/Arbor Day',
      '4-1': '愚人节/April Fools\' Day',
      '4-22': '地球日/Earth Day',
      '5-1': '劳动节/Labor Day',
      '5-4': '青年节/Youth Day',
      '6-1': '儿童节/Children\'s Day',
      '7-1': '建党节',
      '8-1': '建军节',
      '9-10': '教师节/Teachers\' Day',
      '10-1': '国庆节/National Day',
      '10-31': '万圣节/Halloween',
      '11-11': '双十一/Singles\' Day',
      '12-24': '平安夜/Christmas Eve',
      '12-25': '圣诞节/Christmas',
      '12-31': '跨年夜/New Year\'s Eve'
    };

    return holidays[key] || null;
  }

  /**
   * Get a random topic for variety
   */
  private getRandomTopic(): string {
    const topics = [
      // 自然科学
      '海洋生物/marine life', '太空探索/space exploration', '植物世界/plant world',
      '动物趣闻/animal facts', '天气现象/weather phenomena', '地质奇观/geological wonders',
      // 科技
      '人工智能/AI', '编程趣事/coding fun', '科技发展/tech trends',
      // 生活
      '健康小贴士/health tips', '美食文化/food culture', '旅行见闻/travel stories',
      // 文化
      '历史今日/history today', '艺术欣赏/art appreciation', '音乐故事/music stories',
      // 励志
      '名人名言/famous quotes', '成功故事/success stories', '正能量/positive energy',
      // 趣味
      '冷知识/fun facts', '脑筋急转弯/brain teasers', '有趣数字/interesting numbers',
      // 季节相关
      '季节变化/seasonal changes', '节气知识/solar terms', '时令美食/seasonal food'
    ];

    return topics[Math.floor(Math.random() * topics.length)];
  }

  /**
   * Get time of day
   */
  private getTimeOfDay(): TimeOfDay {
    const hour = new Date().getHours();
    if (hour < 6) return 'night';
    if (hour < 12) return 'morning';
    if (hour < 14) return 'noon';
    if (hour < 18) return 'afternoon';
    if (hour < 22) return 'evening';
    return 'night';
  }

  /**
   * Get day of week
   */
  private getDayOfWeek(): DayOfWeek {
    const days: DayOfWeek[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  }

  /**
   * Get fallback message (time-based greeting) with default actions
   */
  private getFallbackMessage(options: AIWelcomeMessageOptions): WelcomeMessageResult {
    const timeOfDay = this.getTimeOfDay();
    const { language } = options;

    // Simple time-based greetings
    const greetings: Record<string, Record<TimeOfDay, string>> = {
      'zh-CN': {
        night: '夜深了，注意休息哦~',
        morning: '早上好！新的一天，精神满满~',
        noon: '中午好！记得休息一下~',
        afternoon: '下午好！继续加油~',
        evening: '晚上好！今天辛苦了~'
      },
      'en': {
        night: 'It\'s late, take care!',
        morning: 'Good morning! Have a great day!',
        noon: 'Good afternoon! Time for a break?',
        afternoon: 'Good afternoon! Keep going!',
        evening: 'Good evening! Hope you had a great day!'
      },
      'ja': {
        night: '夜遅いですね、お休みください~',
        morning: 'おはようございます！素敵な一日を！',
        noon: 'こんにちは！休憩しましょう~',
        afternoon: 'こんにちは！頑張ってください！',
        evening: 'こんばんは！お疲れ様でした！'
      },
      'ko': {
        night: '밤이 늦었어요, 쉬세요~',
        morning: '좋은 아침이에요! 좋은 하루 되세요!',
        noon: '점심 시간이에요! 휴식하세요~',
        afternoon: '좋은 오후에요! 화이팅!',
        evening: '좋은 저녁이에요! 수고하셨어요!'
      }
    };

    const message = greetings[language]?.[timeOfDay] || greetings['zh-CN'][timeOfDay];

    // Default actions based on language
    const defaultActions: WelcomeAction[] = language === 'zh-CN' || language === 'zh-TW'
      ? [
          { value: 'app:disk-cleaner', text: '🧹 清理磁盘' },
          { value: 'app:ai-chat', text: '💬 AI对话' },
          { value: 'app:memory-cleaner', text: '🚀 优化内存' }
        ]
      : [
          { value: 'app:disk-cleaner', text: '🧹 Clean Disk' },
          { value: 'app:ai-chat', text: '💬 AI Chat' },
          { value: 'app:memory-cleaner', text: '🚀 Optimize Memory' }
        ];

    return { message, actions: defaultActions };
  }
}

// Singleton instance
let instance: WelcomeMessageService | null = null;

export function getWelcomeMessageService(): WelcomeMessageService {
  if (!instance) {
    instance = new WelcomeMessageService();
  }
  return instance;
}

// QApp API 鏈嶅姟 - 涓庡悗绔€氫俊

/**
 * QApp 璇︽儏鍝嶅簲
 */
export interface QAppDetails {
  id: string;
  appId: string;
  name: string;
  icon: string;
  description: string;
  version: string;
  author: string;
  authorId: string;
  platforms: string[];
  permissions: string[];
  tags: string[];
  i18n?: Record<string, { name?: string; description?: string }>;
  htmlContent?: string;
  agentConfig?: Record<string, unknown>;
  status: string;
  downloads: number;
  rating: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
  changelog?: string;
}

/**
 * QApp API 瀹㈡埛绔? */
class QAppAPIClient {
  private baseURL: string;

  constructor() {
    // 浠庣幆澧冨彉閲忔垨榛樿鍊艰幏鍙栧悗绔?URL
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  }

  /**
   * 鑾峰彇 QApp 璇︽儏
   */
  async getQAppDetails(appId: string): Promise<QAppDetails | null> {
    try {
      const response = await fetch(`${this.baseURL}/api/qapps/${appId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch QApp details: ${response.statusText}`);
      }

      const data = await response.json();
      return data.success ? data.data : null;
    } catch (error) {
      console.error('Error fetching QApp details:', error);
      return null;
    }
  }

  /**
   * 涓嬭浇 QApp
   */
  async downloadQApp(appId: string): Promise<QAppDetails | null> {
    try {
      const response = await fetch(`${this.baseURL}/api/qapps/${appId}/download`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to download QApp: ${response.statusText}`);
      }

      const data = await response.json();
      return data.success ? data.data : null;
    } catch (error) {
      console.error('Error downloading QApp:', error);
      return null;
    }
  }

  /**
   * 妫€鏌ュ涓?QApp 鐨勬洿鏂?   */
  async checkUpdates(appIds: string[]): Promise<Map<string, string>> {
    const updates = new Map<string, string>();

    // 骞惰妫€鏌ユ墍鏈夊簲鐢ㄧ殑鏇存柊
    const promises = appIds.map(async (appId) => {
      const details = await this.getQAppDetails(appId);
      if (details) {
        updates.set(appId, details.version);
      }
    });

    await Promise.all(promises);
    return updates;
  }
}

// 瀵煎嚭鍗曚緥瀹炰緥
export const qappAPI = new QAppAPIClient();
export default qappAPI;


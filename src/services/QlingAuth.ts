// 杞荤伒鍔╂墜璁よ瘉鏈嶅姟
// 杩佺Щ鑷? ai-desktop-assistant/src/scripts/qling-auth.js

import type { QlingUser, QlingAuthData, QlingLoginParams, QlingRegisterParams, QlingResetPasswordParams } from '../types';

interface JWTPayload {
  exp?: number;
  [key: string]: any;
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

class QlingAuthService {
  private serverUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private user: QlingUser | null = null;
  private tokenRefreshTimer: ReturnType<typeof setTimeout> | null = null;
  private _refreshPromise: Promise<any> | null = null;

  constructor() {
    // 浠庢湰鍦板瓨鍌ㄦ仮澶嶇櫥褰曠姸鎬?    this._restoreSession();
  }

  /**
   * 鑾峰彇鏈嶅姟鍣ㄥ湴鍧€锛堝唴閮ㄤ娇鐢級
   */
  getServerUrl(): string {
    return this.serverUrl;
  }

  /**
   * 浠庢湰鍦板瓨鍌ㄦ仮澶嶄細璇?   */
  private _restoreSession(): void {
    try {
      const saved = localStorage.getItem('qling_auth');
      if (saved) {
        const data: QlingAuthData = JSON.parse(saved);
        this.accessToken = data.accessToken;
        this.refreshToken = data.refreshToken;
        this.user = data.user;

        console.log('[杞荤伒鍔╂墜] 鎭㈠浼氳瘽鎴愬姛');

        // 妫€鏌?Token 鏄惁杩囨湡锛屽鏋滃凡杩囨湡鍒欑珛鍗冲埛鏂?        this._checkTokenExpiration();
      }
    } catch (e) {
      console.error('鎭㈠杞荤伒鍔╂墜浼氳瘽澶辫触:', e);
      this._clearSession();
    }
  }

  /**
   * 淇濆瓨浼氳瘽鍒版湰鍦板瓨鍌?   */
  private _saveSession(): void {
    try {
      localStorage.setItem('qling_auth', JSON.stringify({
        accessToken: this.accessToken,
        refreshToken: this.refreshToken,
        user: this.user,
      }));
    } catch (e) {
      console.error('淇濆瓨杞荤伒鍔╂墜浼氳瘽澶辫触:', e);
    }
  }

  /**
   * 娓呴櫎浼氳瘽
   */
  private _clearSession(): void {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    localStorage.removeItem('qling_auth');

    if (this.tokenRefreshTimer) {
      clearTimeout(this.tokenRefreshTimer);
      this.tokenRefreshTimer = null;
    }
  }

  /**
   * 瑙ｆ瀽 JWT Token
   */
  private _parseJwt(token: string): JWTPayload | null {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (e) {
      return null;
    }
  }

  /**
   * 妫€鏌?Token 杩囨湡鏃堕棿
   */
  private _checkTokenExpiration(): void {
    this._scheduleTokenRefresh(true);
  }

  /**
   * 瀹夋帓 Token 鑷姩鍒锋柊锛堝湪杩囨湡鍓?1 澶╁埛鏂帮級
   */
  private _scheduleTokenRefresh(_isInitialCheck: boolean = false): void {
    if (this.tokenRefreshTimer) {
      clearTimeout(this.tokenRefreshTimer);
      this.tokenRefreshTimer = null;
    }

    if (!this.accessToken) return;

    const payload = this._parseJwt(this.accessToken);
    if (!payload || !payload.exp) {
      // 瑙ｆ瀽澶辫触锛屽洖閫€鍒板浐瀹?12 澶╁悗鍒锋柊
      const twelveDays = 12 * 24 * 60 * 60 * 1000;
      console.log('[杞荤伒鍔╂墜] 鏃犳硶瑙ｆ瀽 Token 杩囨湡鏃堕棿锛屼娇鐢ㄩ粯璁?12 澶╁埛鏂板懆鏈?);
      this.tokenRefreshTimer = setTimeout(() => {
        this.refreshAccessToken().catch(e => console.error('鑷姩鍒锋柊 Token 澶辫触:', e));
      }, twelveDays);
      return;
    }

    const expTime = payload.exp * 1000;
    const currentTime = Date.now();
    const timeUntilExp = expTime - currentTime;
    const twoDays = 2 * 24 * 60 * 60 * 1000;

    // 濡傛灉 Token 宸茬粡杩囨湡鎴栧嵆灏嗚繃鏈燂紙2澶╁唴锛?    if (timeUntilExp <= twoDays) {
      // 濡傛灉 token 宸茶繃鏈燂紝灏濊瘯鐢?refresh token 鍒锋柊
      if (timeUntilExp <= 0) {
        if (this.refreshToken) {
          console.log('[杞荤伒鍔╂墜] Access Token 宸茶繃鏈燂紝灏濊瘯浣跨敤 Refresh Token 鍒锋柊');
          this.refreshAccessToken().catch(e => {
            console.error('鑷姩鍒锋柊 Token 澶辫触锛屾竻闄や細璇?', e);
            this._clearSession();
          });
        } else {
          console.log('[杞荤伒鍔╂墜] Token 宸茶繃鏈熶笖鏃?Refresh Token锛屾竻闄や細璇?);
          this._clearSession();
        }
        return;
      }

      console.log('[杞荤伒鍔╂墜] Token 宸茶繃鏈熸垨鍗冲皢杩囨湡锛?澶╁唴锛夛紝绔嬪嵆鍒锋柊');
      this.refreshAccessToken().catch(e => {
        console.error('鑷姩鍒锋柊 Token 澶辫触:', e);
      });
      return;
    }

    // 鎻愬墠 2 澶╁埛鏂?    const delay = timeUntilExp - twoDays;
    const expDate = new Date(expTime).toLocaleString('zh-CN');
    const refreshDate = new Date(currentTime + delay).toLocaleString('zh-CN');

    console.log(`[杞荤伒鍔╂墜] Token 灏嗕簬 ${expDate} 杩囨湡 (${Math.round(timeUntilExp/1000/60/60)}灏忔椂鍚?锛屽皢鍦?${refreshDate} 鍒锋柊`);

    this.tokenRefreshTimer = setTimeout(() => {
      this.refreshAccessToken().catch(e => {
        console.error('鑷姩鍒锋柊 Token 澶辫触:', e);
      });
    }, delay);
  }

  /**
   * 妫€鏌ユ槸鍚﹀凡鐧诲綍
   */
  isLoggedIn(): boolean {
    return !!this.accessToken && !!this.user;
  }

  /**
   * 鑾峰彇褰撳墠鐢ㄦ埛
   */
  getUser(): QlingUser | null {
    return this.user;
  }

  /**
   * 鑾峰彇 Access Token
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * 鍙戣捣 API 璇锋眰
   */
  private async _request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    // 鍦ㄨ姹傚墠妫€鏌?token 鏄惁闇€瑕佸埛鏂帮紙鍓╀綑鏃堕棿灏戜簬 2 澶╂椂鍒锋柊锛?    if (this.accessToken && !options.skipAuth && this.refreshToken) {
      const payload = this._parseJwt(this.accessToken);
      if (payload && payload.exp) {
        const expTime = payload.exp * 1000;
        const currentTime = Date.now();
        const timeUntilExp = expTime - currentTime;
        const twoDays = 2 * 24 * 60 * 60 * 1000;

        // 濡傛灉 token 鍓╀綑鏃堕棿灏戜簬 2 澶╋紝鍏堝埛鏂?        if (timeUntilExp < twoDays) {
          console.log('[杞荤伒鍔╂墜] Token 鍓╀綑鏃堕棿灏戜簬 2 澶╋紝璇锋眰鍓嶈嚜鍔ㄥ埛鏂?);
          try {
            await this.refreshAccessToken();
          } catch (e) {
            console.error('[杞荤伒鍔╂墜] 璇锋眰鍓嶅埛鏂?token 澶辫触:', e);
            // 鍒锋柊澶辫触锛岀户缁娇鐢ㄦ棫 token 灏濊瘯璇锋眰
          }
        }
      }
    }

    const url = `${this.serverUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.accessToken && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      // 濡傛灉杩斿洖 401 涓旀湁 refresh token锛屽皾璇曞埛鏂板悗閲嶈瘯
      if (response.status === 401 && this.refreshToken && !options.skipAuth) {
        console.log('[杞荤伒鍔╂墜] 鏀跺埌 401 鍝嶅簲锛屽皾璇曞埛鏂?token 鍚庨噸璇?);
        try {
          await this.refreshAccessToken();
          // 鍒锋柊鎴愬姛锛岄噸璇曡姹?          return this._request(endpoint, { ...options, skipAuth: false });
        } catch (e) {
          console.error('[杞荤伒鍔╂墜] 鍒锋柊 token 澶辫触锛屾棤娉曢噸璇曡姹?', e);
          // 鍒锋柊澶辫触锛屾姏鍑哄師濮嬮敊璇?        }
      }

      const error: any = new Error(data.message || `璇锋眰澶辫触: ${response.status}`);
      error.code = data.error;
      error.status = response.status;
      error.details = data.details;
      throw error;
    }

    return data;
  }

  /**
   * 娴嬭瘯鏈嶅姟鍣ㄨ繛鎺?   */
  async testConnection(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const data = await this._request('/health', { skipAuth: true });
      return { success: true, data };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  /**
   * 鍙戦€侀偖绠遍獙璇佺爜
   */
  async sendVerificationCode(email: string, type: string = 'REGISTER'): Promise<any> {
    const data = await this._request('/api/auth/code/send', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        identifier: email,
        type: type,
      }),
    });
    return data;
  }

  /**
   * 閲嶇疆瀵嗙爜
   */
  async resetPassword(params: QlingResetPasswordParams): Promise<any> {
    const data = await this._request('/api/auth/password/reset', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        email: params.email,
        verificationCode: params.verificationCode,
        newPassword: params.newPassword,
      }),
    });
    return data;
  }

  /**
   * 鐢ㄦ埛娉ㄥ唽
   */
  async register(params: QlingRegisterParams): Promise<any> {
    const data = await this._request('/api/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        phone: params.phone,
        email: params.email,
        username: params.username,
        password: params.password,
        verificationCode: params.verificationCode,
      }),
    });

    if (data.success) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      this.user = data.user;
      this._saveSession();
      this._scheduleTokenRefresh();
    }

    return data;
  }

  /**
   * 鐢ㄦ埛鐧诲綍
   */
  async login(params: QlingLoginParams): Promise<any> {
    const data = await this._request('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        identifier: params.identifier,
        password: params.password,
        deviceInfo: params.deviceInfo || navigator.userAgent,
        deviceId: params.deviceId || this._getDeviceId(),
      }),
    });

    if (data.success) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      this.user = data.user;
      this._saveSession();
      this._scheduleTokenRefresh();
    }

    return data;
  }

  /**
   * 鍒锋柊 Access Token
   */
  async refreshAccessToken(): Promise<any> {
    if (this._refreshPromise) {
      return this._refreshPromise;
    }

    if (!this.refreshToken) {
      this._clearSession();
      throw new Error('鐧诲綍宸茶繃鏈燂紝璇烽噸鏂扮櫥褰?);
    }

    this._refreshPromise = (async () => {
      try {
        const data = await this._request('/api/auth/refresh', {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({
            refreshToken: this.refreshToken,
          }),
        });

        if (data.success) {
          this.accessToken = data.accessToken;
          this.refreshToken = data.refreshToken;
          this.user = data.user;
          this._saveSession();
          this._scheduleTokenRefresh();
          console.log('[杞荤伒鍔╂墜] Token 鍒锋柊鎴愬姛');
        } else {
          // 鍒锋柊澶辫触锛屾竻闄や細璇?          this._clearSession();
          throw new Error('鐧诲綍宸茶繃鏈燂紝璇烽噸鏂扮櫥褰?);
        }
        return data;
      } catch (e: any) {
        // 鍒锋柊澶辫触锛屾竻闄や細璇?        this._clearSession();
        console.error('[杞荤伒鍔╂墜] Token 鍒锋柊澶辫触:', e);
        throw new Error('鐧诲綍宸茶繃鏈燂紝璇烽噸鏂扮櫥褰?);
      } finally {
        this._refreshPromise = null;
      }
    })();

    return this._refreshPromise;
  }

  /**
   * 鐢ㄦ埛鐧诲嚭
   */
  async logout(): Promise<void> {
    try {
      if (this.accessToken) {
        await this._request('/api/auth/logout', {
          method: 'POST',
          body: JSON.stringify({})
        });
      }
    } catch (e) {
      console.error('鐧诲嚭璇锋眰澶辫触:', e);
    } finally {
      this._clearSession();
    }
  }

  /**
   * 鑾峰彇 AI 浣跨敤閲?   */
  async getAIUsage(): Promise<any> {
    return this._request('/api/ai/usage');
  }

  /**
   * 鑾峰彇鐢ㄦ埛淇℃伅
   */
  async getUserProfile(): Promise<any> {
    const data = await this._request('/api/user/profile');
    if (data.success) {
      this.user = data.data;
      this._saveSession();
    }
    return data;
  }

  /**
   * 鍒涘缓 QApp
   */
  async createQApp(params: {
    appId: string;
    name: string;
    icon: string;
    description: string;
    htmlContent: string;
    agentConfig?: Record<string, unknown>;
    platforms?: string[];
    permissions?: string[];
    tags?: string[];
    i18n?: Record<string, unknown>;
  }): Promise<any> {
    return this._request('/api/developer/qapps', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * 鏇存柊 QApp
   */
  async updateQApp(id: string, params: {
    name?: string;
    icon?: string;
    description?: string;
    htmlContent?: string;
    agentConfig?: Record<string, unknown>;
    platforms?: string[];
    permissions?: string[];
    tags?: string[];
    i18n?: Record<string, unknown>;
    version?: string;
    changelog?: string;
  }): Promise<any> {
    return this._request(`/api/developer/qapps/${id}`, {
      method: 'PUT',
      body: JSON.stringify(params),
    });
  }

  /**
   * 鎻愪氦 QApp 瀹℃牳
   */
  async submitQAppForReview(id: string): Promise<any> {
    return this._request(`/api/developer/qapps/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  /**
   * 鑾峰彇寮€鍙戣€呯殑 QApp 鍒楄〃
   */
  async getDeveloperQApps(params?: {
    page?: number;
    pageSize?: number;
    status?: 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.pageSize) query.append('pageSize', params.pageSize.toString());
    if (params?.status) query.append('status', params.status);

    const queryString = query.toString();
    const endpoint = queryString ? `/api/developer/qapps?${queryString}` : '/api/developer/qapps';

    return this._request(endpoint);
  }

  /**
   * 鑾峰彇 QApp 璇︽儏锛堝叕寮€鎺ュ彛锛岀敤浜庤幏鍙栨渶鏂扮姸鎬侊級
   */
  async getQAppById(id: string): Promise<any> {
    return this._request(`/api/qapps/${id}`);
  }

  /**
   * 鐢熸垚璁惧 ID
   */
  private _getDeviceId(): string {
    let deviceId = localStorage.getItem('qling_device_id');
    if (!deviceId) {
      deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      localStorage.setItem('qling_device_id', deviceId);
    }
    return deviceId;
  }
}

// 瀵煎嚭鍗曚緥瀹炰緥
export const qlingAuth = new QlingAuthService();

// 榛樿瀵煎嚭绫?export default QlingAuthService;


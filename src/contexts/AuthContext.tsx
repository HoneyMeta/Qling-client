// 用户认证 Context
// 管理用户登录状态

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { qlingAuth } from '../services';
import type { QlingUser } from '../types';

/**
 * 认证状态
 */
interface AuthState {
  user: QlingUser | null;
  isLoggedIn: boolean;
  isLoading: boolean;
}

/**
 * 认证 Context 值
 */
interface AuthContextValue extends AuthState {
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (email: string, username: string, password: string, code: string) => Promise<boolean>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * AuthProvider 组件
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<QlingUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 刷新用户信息
  const refreshUser = useCallback(() => {
    const currentUser = qlingAuth.getUser();
    setUser(currentUser);
  }, []);

  // 登录
  const login = useCallback(async (identifier: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const result = await qlingAuth.login({ identifier, password });
      if (result?.success) {
        refreshUser();
        return true;
      }
      throw new Error(result?.message || '登录失败');
    } finally {
      setIsLoading(false);
    }
  }, [refreshUser]);

  // 注册
  const register = useCallback(async (email: string, username: string, password: string, code: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const result = await qlingAuth.register({
        email,
        username,
        password,
        verificationCode: code
      });
      if (result?.success) {
        refreshUser();
        return true;
      }
      throw new Error(result?.message || '注册失败');
    } finally {
      setIsLoading(false);
    }
  }, [refreshUser]);

  // 重置密码
  const resetPassword = useCallback(async (email: string, code: string, newPassword: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const result = await qlingAuth.resetPassword({
        email,
        verificationCode: code,
        newPassword
      });
      if (result?.success) {
        return true;
      }
      throw new Error(result?.message || '重置密码失败');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 登出
  const logout = useCallback(async () => {
    await qlingAuth.logout();
    setUser(null);
  }, []);

  // 初始化时检查登录状态
  useEffect(() => {
    // QlingAuth 在构造函数中已经恢复会话
    refreshUser();
    setIsLoading(false);
  }, [refreshUser]);

  const value: AuthContextValue = {
    user,
    isLoggedIn: !!user,
    isLoading,
    login,
    register,
    resetPassword,
    logout,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * 使用认证 Context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export default AuthContext;

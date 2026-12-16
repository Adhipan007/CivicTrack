import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UserDTO } from '../shared/civicDomain';
import { registerUnauthorizedHandler, setAuthToken } from '../services/api';
import { authService, LoginChallengeData } from '../services/civicService';

interface AuthContextValue {
  user: UserDTO | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginChallengeData>;
  verifyLoginOtp: (payload: { email: string; challengeToken: string; otp: string }) => Promise<UserDTO>;
  resendLoginOtp: (payload: { email: string; challengeToken: string }) => Promise<LoginChallengeData>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<UserDTO>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUserDirect: (user: UserDTO) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const handleUnauthorized = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized);
  }, [handleUnauthorized]);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await authService.session();
      if (data) {
        setAuthToken(data.token);
        setUser(data.user);
      } else {
        setAuthToken(null);
        setUser(null);
      }
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (email: string, password: string) => {
    return authService.login({ email, password });
  }, []);

  const verifyLoginOtp = useCallback(
    async (payload: { email: string; challengeToken: string; otp: string }) => {
      const data = await authService.verifyLoginOtp(payload);
      setAuthToken(data.token);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const resendLoginOtp = useCallback(
    async (payload: { email: string; challengeToken: string }) => {
      return authService.resendLoginOtp(payload);
    },
    []
  );

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string; phone?: string }) => {
      const createdUser = await authService.register(payload);
      setAuthToken(null);
      setUser(null);
      return createdUser;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const setUserDirect = useCallback((nextUser: UserDTO) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verifyLoginOtp,
        resendLoginOtp,
        register,
        logout,
        refreshProfile,
        setUserDirect,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

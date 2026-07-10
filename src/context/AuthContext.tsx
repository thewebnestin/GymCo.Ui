'use client';

import React, { createContext, useContext, useState, useLayoutEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tenantId: string | null;
  roles: string[];
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUserFromToken: (token: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Decode JWT token payload without external libraries
const decodeJwt = (token: string) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const setUserFromToken = (token: string) => {
    const payload = decodeJwt(token);
    if (!payload) return;

    // Resolve C# standard claim URI strings
    const id = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || '';
    const email = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || '';
    const firstName = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname'] || '';
    const lastName = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname'] || '';
    const tenantId = payload['tenant_id'] || payload['TenantId'] || null;
    
    // Roles can be a string (single) or string array (multiple)
    const rawRoles = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || [];
    const roles = Array.isArray(rawRoles) ? rawRoles : [rawRoles];

    const mappedUser: User = { id, email, firstName, lastName, tenantId, roles };
    setUser(mappedUser);
    setIsAuthenticated(true);
  };

  // useLayoutEffect runs synchronously before the browser paints.
  // This prevents any flash of unauthenticated content on protected pages.
  useLayoutEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      // Check if token is expired
      const payload = decodeJwt(token);
      if (payload && payload.exp) {
        const isExpired = Date.now() >= payload.exp * 1000;
        if (!isExpired) {
          setUserFromToken(token);
        } else {
          // Token expired — clear storage
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
        }
      } else {
        setUserFromToken(token);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await api.post('/api/Auth/login', { email, password });
      
      // Parse data key from standardized ApiResponse wrapper
      const authData = response.data.data;
      const accessToken = authData.accessToken;
      const refreshToken = authData.refreshToken;

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      setUserFromToken(accessToken);

      // Determine redirect URL based on roles
      const payload = decodeJwt(accessToken);
      const rawRoles = payload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || [];
      const roles = Array.isArray(rawRoles) ? rawRoles : [rawRoles];

      if (roles.includes('PlatformAdmin')) {
        router.push('/superadmin');
      } else if (roles.includes('TenantAdmin') || roles.includes('Trainer')) {
        router.push('/admin');
      } else {
        router.push('/member');
      }
    } catch (error: any) {
      setIsLoading(false);
      throw error.response?.data?.message || 'Login failed. Please check your credentials.';
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setIsAuthenticated(false);
    router.push('/auth/login');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, setUserFromToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

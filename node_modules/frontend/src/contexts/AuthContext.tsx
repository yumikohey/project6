import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => void;
  accessToken: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    // Check if user is already logged in
    const storedToken = localStorage.getItem('gmail_access_token');
    const storedUser = localStorage.getItem('gmail_user');

    if (storedToken && storedUser) {
      setAccessToken(storedToken);
      setUser(JSON.parse(storedUser));
      
      // Verify token is still valid
      verifyToken(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const verifyToken = async (token: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/verify`, {
        accessToken: token
      });

      if (response.data.success) {
        setUser(response.data.user);
        setAccessToken(token);
      } else {
        // Token is invalid, clear storage
        localStorage.removeItem('gmail_access_token');
        localStorage.removeItem('gmail_user');
        setUser(null);
        setAccessToken(null);
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      localStorage.removeItem('gmail_access_token');
      localStorage.removeItem('gmail_user');
      setUser(null);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async () => {
    try {
      setLoading(true);
      
      // Get OAuth URL from backend
      const response = await axios.get(`${API_BASE_URL}/auth/google`);
      const { authUrl } = response.data;

      // Open OAuth popup
      const popup = window.open(
        authUrl,
        'gmail-auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      // Listen for the OAuth callback
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          setLoading(false);
        }
      }, 1000);

      // Listen for messages from the popup
      const messageListener = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;

        if (event.data.type === 'GMAIL_AUTH_SUCCESS') {
          const { user: userData, tokens } = event.data;
          
          setUser(userData);
          setAccessToken(tokens.access_token);
          
          // Store in localStorage
          localStorage.setItem('gmail_access_token', tokens.access_token);
          localStorage.setItem('gmail_user', JSON.stringify(userData));
          
          popup?.close();
          clearInterval(checkClosed);
          setLoading(false);
          
          window.removeEventListener('message', messageListener);
        } else if (event.data.type === 'GMAIL_AUTH_ERROR') {
          console.error('Authentication error:', event.data.error);
          popup?.close();
          clearInterval(checkClosed);
          setLoading(false);
          
          window.removeEventListener('message', messageListener);
        }
      };

      window.addEventListener('message', messageListener);

    } catch (error) {
      console.error('Login error:', error);
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('gmail_access_token');
    localStorage.removeItem('gmail_user');
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    accessToken
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

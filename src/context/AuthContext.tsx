import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types';
import { queryClient } from '@/lib/queryClient';
interface AuthContextType {
  user: User | null;
  token: string | null;
  appId: { playstoreid?: string; appstoreID?: string } | null;
  appDetails: { icon?: string; title?: string; url?: string } | null;
  isAuthenticated: boolean;
  login: (email: string, userData: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [appId, setAppId] = useState<{ playstoreid?: string; appstoreID?: string } | null>(null);
  const [appDetails, setAppDetails] = useState<{ icon?: string; title?: string; url?: string } | null>(null);

  useEffect(() => {
    const storedToken = sessionStorage.getItem('access_token');
    const storedUser = sessionStorage.getItem('user');
    const storedAppId = sessionStorage.getItem('appId');
    const storedAppDetails = sessionStorage.getItem('appDetails');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      if (storedAppId) {
        setAppId(JSON.parse(storedAppId));
      }
      if (storedAppDetails) {
        setAppDetails(JSON.parse(storedAppDetails));
      }
    }
  }, []);

  const login = async (email: string, userData: any) => {
    const mockUser: User = {
      id: userData.customerId || email,
      email,
      name: email.split('@')[0],
    };
    const mockToken = 'mock-jwt-token-' + Date.now();

    sessionStorage.setItem('access_token', mockToken);
    sessionStorage.setItem('user', JSON.stringify(mockUser));
    if (userData.appId) {
      sessionStorage.setItem('appId', JSON.stringify(userData.appId));
      setAppId(userData.appId);
    }
    if (userData.appDetails) {
      sessionStorage.setItem('appDetails', JSON.stringify(userData.appDetails));
      setAppDetails(userData.appDetails);
    }
    setToken(mockToken);
    setUser(mockUser);
  };

  const logout = () => {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('appId');
    sessionStorage.removeItem('appDetails');
    // Clear the query cache on logout
    queryClient.clear();
    setToken(null);
    setUser(null);
    setAppId(null);
    setAppDetails(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      appId,
      appDetails,
      isAuthenticated: !!token,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

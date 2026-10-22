import React, { useEffect, useState, createContext, useContext } from 'react';
import { User, Role } from '@/lib/types';
import { currentUser as mockAdminUser } from '@/lib/mockData';
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => void;
  register: (name: string, email: string, password?: string) => void;
  logout: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthProvider({ children }: {children: React.ReactNode;}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('careeros-user');
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          console.error('Failed to parse stored user', e);
        }
      }
    } catch (e) {
      // storage can be unavailable (private mode, blocked cookies) -> never stay stuck on Loading...
      console.error('Failed to read stored user', e);
    } finally {
      setIsLoading(false);
    }
  }, []);
  const login = (email: string) => {
    // Mock login logic: if email matches admin, log in as admin. Otherwise, mock a regular user.
    let loggedInUser: User;
    if (email === mockAdminUser.email) {
      loggedInUser = mockAdminUser;
    } else {
      loggedInUser = {
        id: `usr_${Math.random().toString(36).substr(2, 9)}`,
        name: email.split('@')[0],
        email,
        role: Role.USER,
        timezone: 'UTC',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    }
    setUser(loggedInUser);
    try {
      localStorage.setItem('careeros-user', JSON.stringify(loggedInUser));
    } catch (e) {
      console.error('Failed to persist user', e);
    }
  };
  const register = (name: string, email: string) => {
    const newUser: User = {
      id: `usr_${Math.random().toString(36).substr(2, 9)}`,
      name,
      email,
      role: Role.USER,
      timezone: 'UTC',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    setUser(newUser);
    try {
      localStorage.setItem('careeros-user', JSON.stringify(newUser));
    } catch (e) {
      console.error('Failed to persist user', e);
    }
  };
  const logout = () => {
    setUser(null);
    localStorage.removeItem('careeros-user');
  };
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        Loading...
      </div>);

  }
  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === Role.ADMIN,
        isLoading,
        login,
        register,
        logout
      }}>
      
      {children}
    </AuthContext.Provider>);

}
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
import { createContext, useContext } from 'react';
import type { Notification, User } from '@/types';

export interface AppContextType {
  user: User | null;
  isLoggedIn: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User | void>;
  register: (data: { username: string; email: string; password: string; phone?: string; referralCode: string }) => Promise<{ requiresEmailVerification?: boolean; message?: string; email?: string } | void>;
  logout: () => void;
  notifications: Notification[];
  unreadCount: number;
  markRead: (id: string) => void;
  deleteNotification: (id: string) => void;
  clearNotifications: () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'read' | 'createdAt'> & { id?: string; read?: boolean; createdAt?: string }) => void;
  balance: number;
  updateBalance: (amount: number) => void;
  updateUser: (data: Partial<User>) => void;
  refreshUser: () => Promise<User | null>;
}

export const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

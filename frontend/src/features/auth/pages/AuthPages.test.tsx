import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppContext, type AppContextType } from '@/hooks/useApp';
import { LoginPage, RegisterPage } from './AuthPages';

const appContext: AppContextType = {
  user: null,
  isLoggedIn: false,
  isAdmin: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  notifications: [],
  unreadCount: 0,
  markRead: vi.fn(),
  deleteNotification: vi.fn(),
  clearNotifications: vi.fn(),
  addNotification: vi.fn(),
  balance: 0,
  updateBalance: vi.fn(),
  updateUser: vi.fn(),
};

const renderWithApp = (ui: ReactNode, overrides: Partial<AppContextType> = {}) => render(
  <MemoryRouter>
    <AppContext.Provider value={{ ...appContext, ...overrides }}>
      {ui}
    </AppContext.Provider>
  </MemoryRouter>,
);

describe('auth pages', () => {
  it('validates username/email before login submission reaches the API', async () => {
    const login = vi.fn();
    renderWithApp(<LoginPage />, { login });

    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/please enter your username or email/i)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('requires terms acceptance before registration', async () => {
    const register = vi.fn();
    renderWithApp(<RegisterPage />, { register });

    await userEvent.type(screen.getByPlaceholderText(/choose a username/i), 'marketuser');
    await userEvent.type(screen.getByPlaceholderText(/your@email.com/i), 'marketuser@example.com');
    await userEvent.type(screen.getByPlaceholderText(/min 8 chars/i), 'Password1!');
    await userEvent.type(screen.getByPlaceholderText(/confirm your password/i), 'Password1!');
    await userEvent.type(screen.getByPlaceholderText(/required referral code/i), 'MARKETFLOW');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/please agree to the terms of service/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });
});

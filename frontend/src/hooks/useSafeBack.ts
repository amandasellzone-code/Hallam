import { accountSessionStorage } from '@/services/account-context';
import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const CURRENT_ROUTE_KEY = 'mf_current_route';
const PREVIOUS_ROUTE_KEY = 'mf_previous_route';

export function getRoutePath(location: { pathname: string; search?: string; hash?: string }) {
  return `${location.pathname || '/'}${location.search || ''}${location.hash || ''}`;
}

export function storeInternalRoute(path: string) {
  try {
    const current = accountSessionStorage.getItem(CURRENT_ROUTE_KEY);
    if (current && current !== path) {
      accountSessionStorage.setItem(PREVIOUS_ROUTE_KEY, current);
    }
    accountSessionStorage.setItem(CURRENT_ROUTE_KEY, path);
  } catch {
    // Session storage can be unavailable in strict browser modes.
  }
}

export function useSafeBack(fallback = '/dashboard') {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(() => {
    const current = getRoutePath(location);
    let previous = '';
    try {
      previous = accountSessionStorage.getItem(PREVIOUS_ROUTE_KEY) || '';
    } catch {
      previous = '';
    }

    if (previous && previous !== current && !previous.startsWith('/login') && !previous.startsWith('/register')) {
      navigate(previous);
      return;
    }

    navigate(fallback, { replace: true });
  }, [fallback, location, navigate]);
}

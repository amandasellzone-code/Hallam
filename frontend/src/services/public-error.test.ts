import { afterEach, describe, expect, it } from 'vitest';
import { accountLocalStorage } from './account-context';
import { publicErrorMessage } from './public-error';

afterEach(() => accountLocalStorage.removeItem('mf_language'));

describe('customer-facing errors', () => {
  it('explains rejected credentials without implementation details', () => {
    expect(publicErrorMessage('Configured admin password mismatch', 401)).toBe('Incorrect email or password.');
  });
  it('hides database details and unexpected server failures', () => {
    expect(publicErrorMessage('QueryFailedError: password column missing', 500)).toBe('This service is temporarily unavailable. Please try again later.');
    expect(publicErrorMessage('Check backend settings in Render', 400)).toBe('Your request could not be completed. Please try again.');
  });
  it('preserves useful validation details', () => {
    expect(publicErrorMessage(['Insufficient balance', 'Minimum withdrawal is $50'], 400)).toBe('Insufficient balance Minimum withdrawal is $50');
  });
  it('uses the selected language with English as the default', () => {
    accountLocalStorage.setItem('mf_language', 'fr');
    expect(publicErrorMessage('Invalid credentials', 401)).toBe('Adresse e-mail ou mot de passe incorrect.');
    accountLocalStorage.setItem('mf_language', 'es');
    expect(publicErrorMessage('Invalid credentials', 401)).toBe('Correo electrónico o contraseña incorrectos.');
  });
});

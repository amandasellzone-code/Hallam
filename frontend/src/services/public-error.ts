import { accountLocalStorage } from './account-context';

const messages = {
  credentials: ['Incorrect email or password.', 'Adresse e-mail ou mot de passe incorrect.', 'Correo electrónico o contraseña incorrectos.'],
  session: ['Session expired. Please log in again.', 'Votre session a expiré. Veuillez vous reconnecter.', 'Tu sesión ha caducado. Vuelve a iniciar sesión.'],
  permission: ['You do not have permission to perform this action.', 'Vous ne pouvez pas effectuer cette action.', 'No tienes permiso para realizar esta acción.'],
  unavailable: ['This service is temporarily unavailable. Please try again later.', 'Ce service est temporairement indisponible. Veuillez réessayer plus tard.', 'Este servicio no está disponible temporalmente. Inténtalo más tarde.'],
  network: ['Unable to connect. Hallam Station may be temporarily unavailable. Please try again.', 'Connexion à Hallam Station impossible. Le service est peut-être temporairement indisponible. Réessayez.', 'No se pudo conectar. Hallam Station podría no estar disponible temporalmente. Inténtalo de nuevo.'],
  retry: ['Your request could not be completed. Please try again.', 'Votre demande n’a pas pu aboutir. Veuillez réessayer.', 'No se pudo completar tu solicitud. Inténtalo de nuevo.'],
  limit: ['Too many attempts. Please wait a moment before trying again.', 'Trop de tentatives. Patientez un instant avant de réessayer.', 'Demasiados intentos. Espera un momento antes de intentarlo de nuevo.'],
};

export function publicErrorMessage(value: unknown, status?: number): string {
  let language: string | null = 'en';
  try { language = accountLocalStorage.getItem('mf_language'); } catch { /* English by default. */ }
  const index = language === 'fr' ? 1 : language === 'es' ? 2 : 0;
  const text = typeof value === 'string' ? value : Array.isArray(value) ? value.filter(v => typeof v === 'string').join(' ') : '';
  const message = (key: keyof typeof messages) => messages[key][index];
  if (status && status >= 500) return message('unavailable');
  if (/invalid credentials|incorrect email or password|password mismatch|credentials rejected/i.test(text)) return message('credentials');
  if (/session.*expired|session refresh failed/i.test(text)) return message('session');
  if (status === 429) return message('limit');
  if (/unable to connect|failed to fetch|networkerror/i.test(text)) return message('network');
  if (/^forbidden$|access required|permission to perform/i.test(text)) return message('permission');
  // Unexpected implementation details must never become customer-facing copy.
  if (!text || /\b(admin(?:istrator|istration)?|backend|database|sql|postgres|typeorm|prisma|render|stack|exception|internal server error|csrf|jwt)\b|https?:\/\/|\bat \S+\.(?:ts|js):/i.test(text)) return message('retry');
  return text;
}

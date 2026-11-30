import { apiFetch } from '@/services/http';

export interface Mentor {
  id: string; name: string; experience: string; category?: string; rating: number; experienceYears: number; country: string;
  accountLabel: string; active: boolean; trainees: number; occupied: boolean; accountId?: string;
}
export interface TrainingSession {
  accessCode?: string | null;
  id: string; mentorId: string; accountId: string; studentId: string;
  status: 'pending' | 'approved' | 'active' | 'rejected' | 'closing' | 'completed';
  student?: { name: string; username: string; email: string };
}
export interface TrainingStatus { enabled: boolean; eligible?: boolean; completed: boolean; accessCode?: string | null; session: TrainingSession | null }
export const trainingApi = {
  status: () => apiFetch<TrainingStatus>('/training/status'),
  mentors: (admin = false) => apiFetch<Mentor[]>(`${admin ? '/admin' : ''}/training/mentors`, { admin }),
  request: (mentorId: string) => apiFetch(`/training/mentors/${mentorId}/request`, { method: 'POST' }),
  cancel: (id: string) => apiFetch<{ success: boolean }>(`/training/sessions/${id}/cancel`, { method: 'POST' }),
  action: (id: string, action: string, admin = false) => apiFetch<any>(`${admin ? '/admin' : ''}/training/sessions/${id}/${action}`, { method: 'POST', admin }),
  loginWithCode: (code: string) => apiFetch<any>('/training-auth/login', { method: 'POST', skipAuth: true, body: JSON.stringify({ code }) }),
  sessions: () => apiFetch<TrainingSession[]>('/admin/training/sessions', { admin: true }),
  save: (data: object, id?: string) => apiFetch<Mentor>(`/admin/training/mentors${id ? `/${id}` : ''}`, { admin: true, method: id ? 'PUT' : 'POST', body: JSON.stringify(data) }),
  payouts: (id: string) => apiFetch<any[]>(`/admin/training/mentors/${id}/payouts`, { admin: true }),
  addPayout: (id: string, data: object) => apiFetch(`/admin/training/mentors/${id}/payouts`, { admin: true, method: 'POST', body: JSON.stringify(data) }),
  globalPayouts: () => apiFetch<{ methods: any[]; mentors: number }>('/admin/training/payouts', { admin: true }),
  addGlobalPayout: (data: object) => apiFetch('/admin/training/payouts', { admin: true, method: 'POST', body: JSON.stringify(data) }),
};

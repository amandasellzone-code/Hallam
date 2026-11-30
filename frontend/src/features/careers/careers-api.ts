import type { CareerQuestion } from './career-questions';
import { apiFetch } from '@/services/http';

export type CareerJob = {
  questions?: CareerQuestion[];
  id: string; slug: string; title: string; department: string; location: string;
  contract: string; schedule: string; compensation: string; summary: string;
  responsibilities: string; requirements: string; conditions: string; process: string;
  status: 'draft' | 'published' | 'closed'; updatedAt?: string;
};
export type CareerApplication = {
  requestId: string; fullName: string; email: string; phone: string; country: string;
  availability: string; experience: string; consent: boolean; website: string;
  answers?: Record<string, string>;
  resumeName?: string; resumeBase64?: string;
};
export type CareerEmail = {
  id: string; submissionId: string; kind: string; state: string; attempts: number;
  fullName: string; providerId: string | null; error: string | null; attemptedAt: string | null;
};
export type CandidateTrainingAccess =
  | { state: 'invalid' | 'pending' | 'unavailable' | 'awaiting_session' }
  | { state: 'ready'; session: { name: string; url: string } };
export const careersApi = {
  trainingAccess: (code: string) => apiFetch('/forms/candidate-rater/training-access', {
    method: 'POST', skipAuth: true, body: JSON.stringify({ code }),
  }) as Promise<CandidateTrainingAccess>,
  jobs: () => apiFetch('/careers/jobs', { skipAuth: true }) as Promise<CareerJob[]>,
  job: (slug: string) => apiFetch(`/careers/jobs/${encodeURIComponent(slug)}`, { skipAuth: true }) as Promise<CareerJob>,
  apply: (slug: string, data: CareerApplication) => apiFetch(`/careers/jobs/${encodeURIComponent(slug)}/apply`, {
    method: 'POST', skipAuth: true, body: JSON.stringify(data),
  }) as Promise<{ applicationCode: string }>,
  adminJobs: () => apiFetch('/careers/admin/jobs', { admin: true }) as Promise<CareerJob[]>,
  saveJob: ({ id, updatedAt: _updatedAt, ...job }: CareerJob) => apiFetch(`/careers/admin/jobs${id ? `/${id}` : ''}`, {
    method: id ? 'PUT' : 'POST', admin: true, body: JSON.stringify(job),
  }) as Promise<CareerJob>,
  emails: () => apiFetch('/careers/admin/emails', { admin: true }) as Promise<{ configured: boolean; recipient: string; emails: CareerEmail[] }>,
  retryEmail: (id: string) => apiFetch(`/careers/admin/emails/${id}/retry`, { method: 'POST', admin: true }),
  resume: (id: string) => apiFetch(`/careers/admin/resumes/${id}`, { admin: true }) as Promise<{ filename: string; base64: string }>,
};

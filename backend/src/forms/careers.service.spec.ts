import { validateQuestions } from './career-questions';
import { validate } from 'class-validator';
import { createHash } from 'crypto';
import { CareerApplicationDto, CareerJobDto } from './careers.dto';
import { DEFAULT_CAREER_JOB, CAREERS_RECIPIENT } from './careers.defaults';
import { CareersService } from './careers.service';
import { CareersController } from './careers.controller';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

const application = (): CareerApplicationDto => ({ requestId: '550e8400-e29b-41d4-a716-446655440000', fullName: 'Alex Example', email: 'alex@example.com', country: 'France', availability: 'Weekdays, UTC+2', experience: 'Three years in customer service and vehicle sales support.', consent: true });
const jobRow = { id: 'job-1', slug: DEFAULT_CAREER_JOB.slug, content: DEFAULT_CAREER_JOB, status: 'published' };
const setup = (configured = false) => {
  const query = jest.fn().mockResolvedValue([]);
  const manager = { query };
  const db = { query: jest.fn().mockResolvedValue([[], 0]), transaction: jest.fn((fn: any) => fn(manager)) };
  const config = { get: jest.fn((key: string) => configured ? ({ RESEND_API_KEY: 'test-key', EMAIL_FROM: 'Hallam Station <hr@example.com>' } as Record<string, string>)[key] : undefined) };
  return { service: new CareersService(db as any, config as any), db, query };
};

describe('Careers applications', () => {
  afterEach(() => jest.restoreAllMocks());

  it('validates proposed copy and rejects missing/invalid application details', async () => {
    expect(await validate(Object.assign(new CareerJobDto(), DEFAULT_CAREER_JOB))).toHaveLength(0);
    expect(await validate(Object.assign(new CareerApplicationDto(), application()))).toHaveLength(0);
    const invalid = Object.assign(new CareerApplicationDto(), application(), { email: 'wrong', requestId: 'fixed', experience: 'short', consent: 'true' });
    const fields = (await validate(invalid)).map(error => error.property);
    expect(fields).toEqual(expect.arrayContaining(['email', 'requestId', 'consent']));
  });

  it('requires consent, rejects honeypots and rejects disguised or oversized CVs before persistence', async () => {
    const { service, db } = setup();
    await expect(service.apply('dealership-promoter', { ...application(), consent: false })).rejects.toThrow('privacy');
    await expect(service.apply('dealership-promoter', { ...application(), website: 'spam' })).rejects.toThrow();
    await expect(service.apply('dealership-promoter', { ...application(), resumeName: 'cv.pdf', resumeBase64: Buffer.from('<script>bad</script>').toString('base64') })).rejects.toThrow('PDF');
    const large = Buffer.alloc(2 * 1024 * 1024 + 1); large.write('%PDF-');
    await expect(service.apply('dealership-promoter', { ...application(), resumeName: 'cv.pdf', resumeBase64: large.toString('base64') })).rejects.toThrow('2 MB');
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('rejects closed vacancies without creating a submission or email', async () => {
    const { service, query } = setup();
    await expect(service.apply('closed-job', application())).rejects.toThrow('no longer accepting');
    expect(query.mock.calls.some(([sql]) => sql.includes('INSERT'))).toBe(false);
  });

  it('atomically saves the candidate, optional CV and HR/receipt outbox using server job terms', async () => {
    const { service, query, db } = setup();
    query.mockImplementation(async (sql: string) => sql.includes('SELECT * FROM career_jobs') ? [jobRow] : []);
    const data = { ...application(), resumeName: 'cv.pdf', resumeBase64: Buffer.from('%PDF-1.4\n%%EOF').toString('base64') };
    const result = await service.apply(DEFAULT_CAREER_JOB.slug, data);
    expect(result.applicationCode).toMatch(/^MFR-[A-F0-9]{24}$/);
    const submission = query.mock.calls.find(([sql]) => sql.includes('INSERT INTO form_submissions'));
    const payload = JSON.parse(submission![1][5]);
    expect(payload.jobTerms.compensation).toBe(DEFAULT_CAREER_JOB.compensation);
    expect(payload).not.toHaveProperty('resumeBase64');
    expect(payload.consent).toBe(true);
    const emails = query.mock.calls.filter(([sql]) => sql.includes('INSERT INTO career_emails'));
    expect(emails).toHaveLength(2);
    expect(JSON.parse(emails[0][1][3])).toMatchObject({ to: CAREERS_RECIPIENT, reply_to: data.email });
    expect(JSON.parse(emails[1][1][3])).toMatchObject({ to: data.email });
    expect(db.query).not.toHaveBeenCalled(); // Missing sender configuration leaves the outbox intact.
  });

  it('returns the same reference for a retry and prevents reusing a request for different details', async () => {
    const { service, query } = setup();
    const input = application();
    const fingerprint = createHash('sha256').update(JSON.stringify({ slug: DEFAULT_CAREER_JOB.slug, fullName: input.fullName, email: input.email, phone: '', country: input.country, availability: input.availability, experience: input.experience, cv: '' })).digest('hex');
    query.mockImplementation(async (sql: string) => sql.includes('SELECT a.fingerprint') ? [{ fingerprint, payload: JSON.stringify({ applicationCode: 'MFR-ORIGINAL' }) }] : []);
    await expect(service.apply(DEFAULT_CAREER_JOB.slug, input)).resolves.toEqual({ applicationCode: 'MFR-ORIGINAL' });
    await expect(service.apply(DEFAULT_CAREER_JOB.slug, { ...input, fullName: 'Different applicant' })).rejects.toThrow('different details');
    expect(query.mock.calls.some(([sql]) => sql.includes('INSERT'))).toBe(false);
  });

  it('reads TypeORM PostgreSQL UPDATE return values correctly when editing a vacancy', async () => {
    const { service, db } = setup();
    db.query.mockResolvedValueOnce([jobRow]).mockResolvedValueOnce([[{ ...jobRow, status: 'closed' }], 1]);
    await expect(service.saveJob({ ...DEFAULT_CAREER_JOB, status: 'closed' }, 'job-1')).resolves.toMatchObject({ status: 'closed', title: DEFAULT_CAREER_JOB.title });
    db.query.mockResolvedValueOnce([]).mockResolvedValueOnce([[], 0]);
    await expect(service.saveJob(DEFAULT_CAREER_JOB, 'missing')).rejects.toThrow('not found');
  });

  it('keeps email failures retryable and uses a stable provider idempotency key', async () => {
    const { service, db } = setup(true);
    const row = { id: 'email-1', message: { from: 'Hallam Station <hr@example.com>', to: CAREERS_RECIPIENT, subject: 'Application', text: 'Test' } };
    db.query.mockImplementation(async (sql: string) => sql.includes("state='sending',") ? (db.query.mock.calls.filter(([s]) => s.includes("state='sending',")).length === 1 ? [[row], 1] : [[], 0]) : [[], 0]);
    const send = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('timeout'));
    await service.flushEmails();
    expect(send).toHaveBeenCalledWith('https://api.resend.com/emails', expect.objectContaining({ headers: expect.objectContaining({ 'Idempotency-Key': 'career-email-1' }), body: JSON.stringify(row.message) }));
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('provider_id=$3'), ['email-1', 'failed', null, expect.stringContaining('unconfirmed')]);
  });

  it('records provider acceptance only with an acknowledged message ID', async () => {
    const { service, db } = setup(true);
    let claimed = false;
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes("state='sending',") && !claimed) { claimed = true; return [[{ id: 'email-2', message: {} }], 1]; }
      return [[], 0];
    });
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ id: 'provider-2' }) } as Response);
    await service.flushEmails();
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('provider_id=$3'), ['email-2', 'sent', 'provider-2', null]);
  });

  it('does not retry already sent or expired ambiguous messages', async () => {
    const { service, db } = setup(true);
    await expect(service.retryEmail('expired')).rejects.toThrow('cannot be retried safely');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("first_attempt_at > now()-interval '23 hours'"), ['expired']);
  });

  it('protects every administrative operation, including CV download and email retries', () => {
    for (const method of ['adminJobs', 'createJob', 'saveJob', 'resume', 'emails', 'retry']) {
      expect(Reflect.getMetadata(GUARDS_METADATA, CareersController.prototype[method])).toEqual([JwtAuthGuard, AdminGuard]);
    }
  });
});

describe('Configurable application questions', () => {
  const questions = [{ id: 'q_language', label: 'Language', type: 'select' as const, required: true, options: ['French', 'English'] }];
  it('validates choices and identifiers, including duplicate and reserved IDs', () => {
    expect(() => validateQuestions([...questions, ...questions])).toThrow('duplicate');
    expect(() => validateQuestions([{ ...questions[0], id: 'email' }])).toThrow('identifier');
    expect(() => validateQuestions([{ ...questions[0], options: [''] }])).toThrow('choices');
    expect(() => validateQuestions([{ ...questions[0], options: ['French', 'French'] }])).toThrow('unique');
    expect(validateQuestions([])).toEqual([]);
  });
  it('validates required answers on the server and never persists invalid choices', async () => {
    const { service, query } = setup();
    query.mockImplementation(async (sql: string) => sql.includes('SELECT * FROM career_jobs') ? [{ ...jobRow, content: { ...DEFAULT_CAREER_JOB, questions } }] : []);
    await expect(service.apply(jobRow.slug, application())).rejects.toThrow('Language');
    await expect(service.apply(jobRow.slug, { ...application(), answers: { q_language: 'Invalid' } })).rejects.toThrow('Language');
    await expect(service.apply(jobRow.slug, { ...application(), answers: { q_removed: 'French' } })).rejects.toThrow('form changed');
    expect(query.mock.calls.some(([sql]) => sql.includes('INSERT'))).toBe(false);
  });
  it('accepts removed legacy fields and snapshots the authoritative questions with the answers', async () => {
    const { service, query } = setup();
    query.mockImplementation(async (sql: string) => sql.includes('SELECT * FROM career_jobs') ? [{ ...jobRow, content: { ...DEFAULT_CAREER_JOB, questions } }] : []);
    await service.apply(jobRow.slug, { ...application(), country: undefined, availability: undefined, experience: undefined, answers: { q_language: 'French' } });
    const payload = JSON.parse(query.mock.calls.find(([sql]) => sql.includes('INSERT INTO form_submissions'))![1][5]);
    expect(payload.questionAnswers).toEqual([{ ...questions[0], answer: 'French' }]);
    expect(payload.country).toBe('');
    expect(payload.experience).toBe('');
    const hr = JSON.parse(query.mock.calls.find(([sql]) => sql.includes('INSERT INTO career_emails'))![1][3]);
    expect(hr.text).toContain('Language: French');
    questions[0].label = 'Updated label';
    expect(payload.questionAnswers[0].label).toBe('Language');
    questions[0].label = 'Language';
  });
  it('keeps legacy required questions for offers that have no configuration', async () => {
    const { service, query } = setup();
    query.mockImplementation(async (sql: string) => sql.includes('SELECT * FROM career_jobs') ? [jobRow] : []);
    await expect(service.apply(jobRow.slug, { ...application(), experience: '' })).rejects.toThrow('experience');
  });
  it('persists an empty question list instead of restoring defaults', async () => {
    const { service, db } = setup();
    db.query.mockResolvedValueOnce([[{ ...jobRow, content: { ...DEFAULT_CAREER_JOB, questions: [] } }], 1]);
    expect(await service.saveJob({ ...DEFAULT_CAREER_JOB, questions: [] }, 'job-1')).toMatchObject({ questions: [] });
    expect(JSON.parse(db.query.mock.calls[0][1][2]).questions).toEqual([]);
  });
  it('keeps custom questions when an older editor saves only the offer text', async () => {
    const { service, db } = setup();
    db.query.mockResolvedValueOnce([{ ...jobRow, content: { ...DEFAULT_CAREER_JOB, questions } }]).mockResolvedValueOnce([[jobRow], 1]);
    await service.saveJob(DEFAULT_CAREER_JOB, 'job-1');
    expect(JSON.parse(db.query.mock.calls[1][1][2]).questions).toEqual(questions);
  });
});

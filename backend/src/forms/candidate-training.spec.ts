import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FormsService } from './forms.service';
import { CandidateTrainingAccessDto } from './candidate-training.dto';

const code = 'MFR-0123456789ABCDEF01234567';
const groupId = '550e8400-e29b-41d4-a716-446655440000';
const group = { id: groupId, form_type: 'candidate-rater', resource_type: 'training-group', active: true,
  name: 'October session', metadata: JSON.stringify({ telegramUrl: 'https://t.me/+example' }), email: 'private@example.com' };

describe('Candidate training access', () => {
  let query: jest.Mock;
  let service: FormsService;
  beforeEach(() => {
    query = jest.fn();
    service = new FormsService({ query } as any, {} as any);
  });
  function application(status = 'approved', trainingGroupId: unknown = groupId) {
    query.mockResolvedValueOnce([{ status, payload: JSON.stringify({ applicationCode: code, trainingGroupId, fullName: 'Private applicant' }) }]);
  }
  it('returns only the assigned active session, never applicant or resource contact details', async () => {
    application(); query.mockResolvedValueOnce([group]);
    expect(await service.candidateTrainingAccess(` ${code.toLowerCase()} `)).toEqual({ state: 'ready', session: { name: 'October session', url: 'https://t.me/+example' } });
    expect(query.mock.calls[0][0]).toContain('LIMIT 2');
    expect(query.mock.calls[0][1]).toEqual([code]);
    expect(query.mock.calls[1][1]).toEqual([groupId]);
  });
  it('does not query for malformed references', async () => {
    expect(await service.candidateTrainingAccess("' OR 1=1 --")).toEqual({ state: 'invalid' });
    expect(query).not.toHaveBeenCalled();
  });
  it.each([{ rows: [] }, { rows: [{ status: 'approved' }, { status: 'approved' }] }])('does not accept missing or ambiguous references', async ({ rows }) => {
    query.mockResolvedValueOnce(rows);
    expect(await service.candidateTrainingAccess(code)).toEqual({ state: 'invalid' });
  });
  it.each(['new', 'reviewed', 'paid', 'pending_payment'])('never reveals a group for status %s', async status => {
    application(status);
    expect(await service.candidateTrainingAccess(code)).toEqual({ state: 'pending' });
    expect(query).toHaveBeenCalledTimes(1);
  });
  it('does not reveal a session for rejected candidates', async () => {
    application('rejected');
    expect(await service.candidateTrainingAccess(code)).toEqual({ state: 'unavailable' });
    expect(query).toHaveBeenCalledTimes(1);
  });
  it.each(['', 'not-a-uuid'])('waits when the assigned group id is %s', async id => {
    application('approved', id);
    expect(await service.candidateTrainingAccess(code)).toEqual({ state: 'awaiting_session' });
    expect(query).toHaveBeenCalledTimes(1);
  });
  it.each([
    [], [{ ...group, active: false }], [{ ...group, form_type: 'payslip-cars' }], [{ ...group, resource_type: 'receptionist' }],
    [{ ...group, metadata: '{}' }], [{ ...group, metadata: JSON.stringify({ telegramUrl: 'javascript:alert(1)' }) }],
    [{ ...group, metadata: JSON.stringify({ telegramUrl: 'https://user:secret@example.com/' }) }],
  ].map(rows => ({ rows })))('does not expose unavailable or unsafe group %j', async ({ rows }) => {
    application(); query.mockResolvedValueOnce(rows);
    expect(await service.candidateTrainingAccess(code)).toEqual({ state: 'awaiting_session' });
  });
  it('applies active-session restrictions to the existing status page too', async () => {
    (service as any).submissions.find = jest.fn().mockResolvedValue([{ status: 'approved', payload: JSON.stringify({ applicationCode: code, trainingGroupId: groupId }) }]);
    query.mockResolvedValueOnce([{ ...group, active: false }]);
    expect((await service.checkCandidateStatus(code)).trainingGroup).toBeNull();
  });
  it('normalises and validates request bodies, including legacy references', async () => {
    const dto = plainToInstance(CandidateTrainingAccessDto, { code: ' mfr-abcd2345 ' });
    expect(dto.code).toBe('MFR-ABCD2345');
    expect(await validate(dto)).toHaveLength(0);
    expect((await validate(plainToInstance(CandidateTrainingAccessDto, { code: {} }))).length).toBeGreaterThan(0);
  });
});

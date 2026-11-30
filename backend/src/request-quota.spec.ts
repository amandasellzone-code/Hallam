import { JwtService } from '@nestjs/jwt';
import { requestQuotaKey } from './request-quota';
describe('request quota isolation', () => {
  const secret = 'test-only-quota-key';
  const jwt = new JwtService({ secret });
  const key = requestQuotaKey(secret);
  const req = (token?: string) => ({ headers: { authorization: token ? `Bearer ${token}` : undefined }, ip: '192.0.2.1', socket: {} } as any);
  it('isolates signed accounts sharing a proxy', () => {
    expect(key(req(jwt.sign({ sub: 'a' })))).not.toBe(key(req(jwt.sign({ sub: 'b' }))));
  });
  it('does not allow a new token to reset an account quota', () => {
    expect(key(req(jwt.sign({ sub: 'a', extra: 1 })))).toBe(key(req(jwt.sign({ sub: 'a', extra: 2 }))));
  });
  it('rejects forged and expired identities', () => {
    expect(key(req(new JwtService({ secret: 'wrong' }).sign({ sub: 'a' })))).toBe(key(req()));
    expect(key(req(jwt.sign({ sub: 'a' }, { expiresIn: -1 })))).toBe(key(req()));
  });
});

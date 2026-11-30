import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  it('accepts a valid registration payload', async () => {
    const dto = new RegisterDto();
    dto.email = 'user@example.com';
    dto.password = 'Password1!';
    dto.username = 'marketuser';
    dto.referralCode = 'MFABC123';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects invalid email and short password', async () => {
    const dto = new RegisterDto();
    dto.email = 'invalid-email';
    dto.password = '123';

    const errors = await validate(dto);
    const properties = errors.map((error) => error.property);

    expect(properties).toContain('email');
    expect(properties).toContain('password');
    expect(properties).toContain('referralCode');
  });
});

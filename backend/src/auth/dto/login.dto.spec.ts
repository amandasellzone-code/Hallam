import { validate } from 'class-validator';
import { LoginDto } from './login.dto';

describe('LoginDto', () => {
  it('accepts email login identifiers', async () => {
    const dto = new LoginDto();
    dto.email = 'user@example.com';
    dto.password = 'Password1!';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('accepts username login identifiers', async () => {
    const dto = new LoginDto();
    dto.email = 'marketuser';
    dto.password = 'Password1!';

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects empty identifiers and passwords', async () => {
    const dto = new LoginDto();
    dto.email = '';
    dto.password = '';

    const properties = (await validate(dto)).map((error) => error.property);

    expect(properties).toContain('email');
    expect(properties).toContain('password');
  });
});

import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ApproveTransactionDto, DepositDto, WithdrawDto } from './wallet.dto';

describe('wallet DTO validation', () => {
  it('accepts a valid deposit request and converts numeric amount strings', async () => {
    const dto = plainToInstance(DepositDto, {
      amount: '125.50',
      method: 'USDT TRC20',
      details: 'Manual transfer',
      proofUrl: 'uploads/proof.png',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.amount).toBe(125.5);
  });

  it('rejects deposits below the minimum amount but no longer requires proof upload', async () => {
    const dto = plainToInstance(DepositDto, {
      amount: 5,
      method: 'USDT TRC20',
    });

    const errors = await validate(dto);
    const properties = errors.map((error) => error.property);

    expect(properties).toContain('amount');
    expect(properties).not.toContain('proofUrl');
  });

  it('accepts withdrawal amount, method, and an optional 2FA code', async () => {
    const dto = plainToInstance(WithdrawDto, {
      amount: '250',
      method: 'Bank transfer',
      twoFactorCode: '123456',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.amount).toBe(250);
  });

  it('allows withdrawals without a 2FA code so platform settings can decide enforcement', async () => {
    const dto = plainToInstance(WithdrawDto, {
      amount: '250',
      method: 'Bank transfer',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).not.toContain('twoFactorCode');
  });

  it('rejects invalid admin-approved transaction amounts', async () => {
    const dto = plainToInstance(ApproveTransactionDto, { amount: 0 });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('amount');
  });
});

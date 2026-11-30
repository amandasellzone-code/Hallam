import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class DepositDto {
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  amount: number;

  @IsString()
  @IsNotEmpty()
  method: string;

  @IsString()
  @IsOptional()
  details?: string;

  @IsString()
  @IsOptional()
  proofUrl?: string;
}

export class WithdrawDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  @IsNotEmpty()
  method: string;

  @IsString()
  @IsOptional()
  details?: string;

  @IsString()
  @IsOptional()
  twoFactorCode?: string;
}

export class ApproveTransactionDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  txHash?: string;
}

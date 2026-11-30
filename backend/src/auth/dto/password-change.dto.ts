import { IsOptional, IsString, MinLength } from 'class-validator';

export class RequestPasswordChangeDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(8)
  newPassword: string;

  @IsString()
  @IsOptional()
  twoFactorCode?: string;
}

export class RequestPasswordResetDto {
  @IsString()
  email: string;

  @IsString()
  @MinLength(8)
  newPassword: string;

  @IsString()
  @IsOptional()
  twoFactorCode?: string;
}

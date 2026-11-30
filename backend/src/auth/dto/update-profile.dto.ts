import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsString()
  @IsOptional()
  @MinLength(3)
  @MaxLength(40)
  username?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1500000)
  avatar?: string;
}

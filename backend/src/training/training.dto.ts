import { IsBoolean, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class MentorDto {
  @IsString() @Length(1, 100) name: string;
  @IsOptional() @IsString() @MaxLength(1000) experience?: string;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
  @IsOptional() rating?: number;
  @IsOptional() experienceYears?: number;
  @IsOptional() @IsString() @MaxLength(100) country?: string;
  @IsOptional() @IsIn(['principal', 'formation']) accountLabel?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class MentorPayoutDto {
  @IsString() @Length(1, 100) label: string;
  @IsString() @Length(1, 30) coin: string;
  @IsString() @Length(1, 60) network: string;
  @IsString() @Length(10, 300) address: string;
}

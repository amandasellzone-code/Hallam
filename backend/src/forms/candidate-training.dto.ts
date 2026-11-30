import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength } from 'class-validator';

export class CandidateTrainingAccessDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MaxLength(64)
  @Matches(/^MFR-[A-Z0-9]{8,32}$/)
  code: string;
}

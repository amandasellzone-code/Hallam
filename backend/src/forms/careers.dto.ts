import { CareerQuestion } from './career-questions';
import { IsArray, ArrayMaxSize, IsObject, IsBoolean, IsEmail, IsIn, IsNotIn, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';

export class CareerJobDto {
  @IsOptional() @IsArray() @ArrayMaxSize(30) questions?: CareerQuestion[];
  @IsString() @Length(3, 80) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @IsNotIn(['training']) slug: string;
  @IsString() @Length(3, 120) title: string;
  @IsString() @Length(2, 120) department: string;
  @IsString() @Length(2, 200) location: string;
  @IsString() @Length(2, 200) contract: string;
  @IsString() @Length(2, 200) schedule: string;
  @IsString() @Length(10, 2000) compensation: string;
  @IsString() @Length(20, 3000) summary: string;
  @IsString() @Length(10, 6000) responsibilities: string;
  @IsString() @Length(10, 6000) requirements: string;
  @IsString() @Length(10, 6000) conditions: string;
  @IsString() @Length(10, 6000) process: string;
  @IsIn(['draft', 'published', 'closed']) status: string;
}

export class CareerApplicationDto {
  @IsUUID('4') requestId: string;
  @IsString() @Length(2, 120) fullName: string;
  @IsEmail() @MaxLength(254) email: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) country?: string;
  @IsOptional() @IsString() @MaxLength(200) availability?: string;
  @IsOptional() @IsString() @MaxLength(4000) experience?: string;
  @IsOptional() @IsObject() answers?: Record<string, string>;
  @IsBoolean() consent: boolean;
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsString() @MaxLength(120) resumeName?: string;
  @IsOptional() @IsString() @MaxLength(2800000) resumeBase64?: string;
}

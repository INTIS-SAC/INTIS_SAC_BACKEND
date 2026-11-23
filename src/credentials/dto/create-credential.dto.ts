import { IsString, IsInt, Min, IsOptional } from 'class-validator';

export class CreateCredentialDto {
  @IsInt()
  resId: number;

  @IsString()
  user: string;

  @IsString()
  pass: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  expiryDays?: number;
}
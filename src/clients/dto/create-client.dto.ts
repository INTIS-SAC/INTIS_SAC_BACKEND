import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateClientDto {
  @IsString() @MinLength(2)
  name: string;

  @IsString()
  sector: string;

  @IsOptional() @IsString()
  areas?: string;
}
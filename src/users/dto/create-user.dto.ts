import {
  IsEmail, IsString, IsOptional, IsEnum, IsDateString, MinLength
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(4)
  password: string;

  @IsOptional() @IsString()
  clientName?: string;

  @IsOptional() @IsString()
  area?: string;

  @IsOptional() @IsString()
  cargo?: string;

  @IsEnum(['Administrador', 'Técnico', 'Auditor', 'Solicitante'])
  role: string;

  @IsDateString()
  date: string;
}
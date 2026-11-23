import { IsString, IsInt, IsEnum, MinLength } from 'class-validator';

export class CreateResourceDto {
  @IsString() @MinLength(2)
  name: string;

  @IsInt()
  clientId: number;

  @IsEnum(['Red', 'Sistemas', 'Correo', 'Cámaras', 'Impresoras', 'Carpetas compartidas'])
  type: string;

  @IsEnum(['Alta', 'Media', 'Baja'])
  crit: string;
}
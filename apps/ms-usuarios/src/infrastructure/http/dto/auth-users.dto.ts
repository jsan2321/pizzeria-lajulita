import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin' })
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({ example: 'julita2026' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'temporal123' })
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @ApiProperty({ example: 'MiClaveSegura2026' })
  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class CreateUserDto {
  @ApiProperty({ example: 'Luis Ramírez' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 'lramirez' })
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({ example: 'temporal123' })
  @IsString()
  @MinLength(8)
  tempPassword!: string;

  @ApiProperty({ enum: RolUsuario, example: RolUsuario.COCINA })
  @IsEnum(RolUsuario)
  rol!: RolUsuario;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Luis Ramírez' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nombre?: string;

  @ApiPropertyOptional({ enum: RolUsuario })
  @IsOptional()
  @IsEnum(RolUsuario)
  rol?: RolUsuario;
}

export class ToggleUserStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  activo!: boolean;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'temporal123' })
  @IsString()
  @MinLength(8)
  tempPassword!: string;
}

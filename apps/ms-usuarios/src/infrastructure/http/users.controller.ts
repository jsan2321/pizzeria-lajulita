import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { UsersUseCases } from '../../application/use-cases/users.use-cases';
import { TokenPayload } from '../../domain/ports/usuario.ports';
import {
  CreateUserDto,
  ResetPasswordDto,
  ToggleUserStatusDto,
  UpdateUserDto,
} from './dto/auth-users.dto';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('api/users')
export class UsersController {
  constructor(
    private readonly usersUseCases: UsersUseCases,
    private readonly jwtService: JwtService,
  ) {}

  private requireAdmin(authHeader?: string): string {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token Bearer requerido');
    }
    let payload: TokenPayload;
    try {
      payload = this.jwtService.verify<TokenPayload>(authHeader.slice(7).trim());
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
    if (payload.rol !== RolUsuario.ADMIN) {
      throw new ForbiddenException('Solo ADMIN puede gestionar usuarios');
    }
    return payload.sub;
  }

  @Get()
  @ApiOperation({ summary: 'Listar usuarios del personal' })
  @ApiQuery({ name: 'rol', enum: RolUsuario, required: false })
  @ApiQuery({ name: 'activo', type: Boolean, required: false })
  @ApiQuery({ name: 'q', type: String, required: false })
  list(
    @Headers('authorization') authHeader: string | undefined,
    @Query('rol') rol?: RolUsuario,
    @Query('activo') activo?: string,
    @Query('q') q?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    this.requireAdmin(authHeader);
    const parsedActivo =
      activo === undefined ? undefined : activo === 'true';
    return this.usersUseCases.list({
      rol,
      activo: parsedActivo,
      q,
      page: Number(page) || 1,
      limit: Number(limit) || 20,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Crear nuevo usuario de personal' })
  create(
    @Headers('authorization') authHeader: string | undefined,
    @Body() dto: CreateUserDto,
  ) {
    this.requireAdmin(authHeader);
    return this.usersUseCases.create(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar nombre o rol de usuario' })
  update(
    @Headers('authorization') authHeader: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    this.requireAdmin(authHeader);
    return this.usersUseCases.updateProfile(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activar o desactivar usuario' })
  toggleStatus(
    @Headers('authorization') authHeader: string | undefined,
    @Param('id') id: string,
    @Body() dto: ToggleUserStatusDto,
  ) {
    const actorUserId = this.requireAdmin(authHeader);
    return this.usersUseCases.toggleStatus(id, dto.activo, actorUserId);
  }

  @Post(':id/reset-password')
  @ApiOperation({ summary: 'Restablecer contraseña temporal' })
  resetPassword(
    @Headers('authorization') authHeader: string | undefined,
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    this.requireAdmin(authHeader);
    return this.usersUseCases.resetTempPassword(id, dto.tempPassword);
  }
}

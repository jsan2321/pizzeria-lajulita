import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { UsersUseCases } from '../../../application/use-cases/users.use-cases';
import { TokenPayload } from '../../../domain/ports/usuario.ports';
import { CurrentUser } from '../../security/decorators/current-user.decorator';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';
import {
  CreateUserDto,
  ResetPasswordDto,
  ToggleUserStatusDto,
  UpdateUserDto,
} from '../dto/auth-users.dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('api/users')
export class UsersController {
  constructor(private readonly usersUseCases: UsersUseCases) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuarios del personal con paginación y filtros' })
  @ApiQuery({ name: 'rol', enum: RolUsuario, required: false })
  @ApiQuery({ name: 'activo', type: Boolean, required: false })
  @ApiQuery({ name: 'q', type: String, required: false })
  list(
    @Query('rol') rol?: RolUsuario,
    @Query('activo') activo?: string,
    @Query('q') q?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const parsedActivo =
      activo === undefined ? undefined : activo === 'true';
    return this.usersUseCases.list({
      rol,
      activo: parsedActivo,
      q,
      page: Math.max(1, Number(page) || 1),
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
    });
  }

  @Post()
  @ApiOperation({ summary: 'Crear nuevo usuario de personal' })
  create(@Body() dto: CreateUserDto) {
    return this.usersUseCases.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar nombre o rol de usuario' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersUseCases.updateProfile(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activar o desactivar usuario' })
  toggleStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ToggleUserStatusDto,
    @CurrentUser() actor: TokenPayload,
  ) {
    return this.usersUseCases.toggleStatus(id, dto.activo, actor.sub);
  }

  @Post(':id/reset-password')
  @ApiOperation({ summary: 'Restablecer contraseña temporal' })
  resetPassword(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.usersUseCases.resetTempPassword(id, dto.tempPassword);
  }
}

import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUseCases } from '../../application/use-cases/auth.use-cases';
import { TokenPayload } from '../../domain/ports/usuario.ports';
import { ChangePasswordDto, LoginDto } from './dto/auth-users.dto';

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authUseCases: AuthUseCases,
    private readonly jwtService: JwtService,
  ) {}

  private extractUserId(authHeader?: string): string {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token Bearer requerido');
    }
    try {
      const payload = this.jwtService.verify<TokenPayload>(authHeader.slice(7).trim());
      return payload.sub;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y obtener JWT' })
  login(@Body() dto: LoginDto) {
    return this.authUseCases.login(dto.username, dto.password);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar la contraseña propia' })
  changePassword(
    @Headers('authorization') authHeader: string | undefined,
    @Body() dto: ChangePasswordDto,
  ) {
    const userId = this.extractUserId(authHeader);
    return this.authUseCases.changeOwnPassword(userId, dto.currentPassword, dto.newPassword);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
  me(@Headers('authorization') authHeader: string | undefined) {
    const userId = this.extractUserId(authHeader);
    return this.authUseCases.getMe(userId);
  }
}

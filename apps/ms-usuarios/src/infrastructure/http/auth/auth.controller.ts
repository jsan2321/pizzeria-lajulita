import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUseCases } from '../../../application/use-cases/auth.use-cases';
import { TokenPayload } from '../../../domain/ports/usuario.ports';
import { CurrentUser } from '../../security/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { ChangePasswordDto, LoginDto } from '../dto/auth-users.dto';

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authUseCases: AuthUseCases) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y obtener JWT' })
  login(@Body() dto: LoginDto) {
    return this.authUseCases.login(dto.username, dto.password);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar la contraseña propia' })
  changePassword(
    @CurrentUser() user: TokenPayload,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authUseCases.changeOwnPassword(
      user.sub,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
  me(@CurrentUser() user: TokenPayload) {
    return this.authUseCases.getMe(user.sub);
  }
}

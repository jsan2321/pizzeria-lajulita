import { All, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RolUsuario } from '@lajulita/shared-contracts';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { HttpProxyService } from './http-proxy.service';

@ApiTags('Gateway — Auth & Users')
@Controller('api')
export class AuthUsersProxyController {
  constructor(private readonly proxy: HttpProxyService) {}

  @Public()
  @Post('auth/login')
  @ApiOperation({ summary: 'Iniciar sesión (público, con rate limit)' })
  login(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msUsuariosUrl, req, res);
  }

  @ApiBearerAuth()
  @Post('auth/change-password')
  @ApiOperation({ summary: 'Cambiar contraseña propia' })
  changePassword(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msUsuariosUrl, req, res);
  }

  @ApiBearerAuth()
  @Get('auth/me')
  @ApiOperation({ summary: 'Perfil de usuario autenticado' })
  me(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msUsuariosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @All('users')
  @ApiOperation({ summary: 'Gestión de personal (ADMIN)' })
  usersRoot(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msUsuariosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @All('users/*')
  @ApiOperation({ summary: 'Gestión de personal por ID (ADMIN)' })
  usersSub(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msUsuariosUrl, req, res);
  }
}

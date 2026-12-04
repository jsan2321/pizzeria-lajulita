import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RolUsuario } from '@lajulita/shared-contracts';
import { Roles } from '../auth/decorators/roles.decorator';
import { TokenPayload } from '../auth/guards/jwt-auth.guard';
import { HttpProxyService } from './http-proxy.service';

@ApiTags('Gateway — Notifications')
@ApiBearerAuth()
@Controller('api/notifications')
export class NotificationsProxyController {
  constructor(private readonly proxy: HttpProxyService) {}

  @Roles(RolUsuario.CAJERO, RolUsuario.COCINA, RolUsuario.ADMIN)
  @Get('stream')
  @ApiOperation({ summary: 'Stream SSE de alertas en tiempo real' })
  stream(
    @Req() req: Request & { user?: TokenPayload },
    @Res() res: Response,
    @Query('role') role?: RolUsuario,
  ) {
    const targetRole = role ?? req.user?.rol ?? '';
    const url = `${this.proxy.msNotificacionesUrl}/internal/notifications/stream?role=${encodeURIComponent(targetRole)}`;
    return this.proxy.proxySse(url, req, res);
  }

  @Roles(RolUsuario.CAJERO, RolUsuario.COCINA, RolUsuario.ADMIN)
  @Get('recent')
  @ApiOperation({ summary: 'Alertas recientes' })
  recent(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msNotificacionesUrl, req, res);
  }

  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @Get('whatsapp-link/:orderId')
  @ApiOperation({ summary: 'Generar enlace wa.me para notificar al cliente' })
  whatsappLink(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msNotificacionesUrl, req, res);
  }
}

import {
  Controller,
  Get,
  Headers,
  Inject,
  MessageEvent,
  Param,
  ParseUUIDPipe,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { RolUsuario } from '@lajulita/shared-contracts';
import { GenerarWhatsAppLinkUseCase } from '../../application/whatsapp-link.use-case';
import {
  PROCESSED_EVENT_PORT,
  ProcessedEventPort,
} from '../../domain/ports/notificaciones.ports';
import { JwtAuthGuard, Roles, RolesGuard } from '../security/auth.guards';
import { AlertStreamService } from './sse/alert-stream.service';

@ApiTags('Notifications')
@Controller()
export class NotificationsController {
  constructor(
    private readonly alertStream: AlertStreamService,
    private readonly whatsappUseCase: GenerarWhatsAppLinkUseCase,
    @Inject(PROCESSED_EVENT_PORT) private readonly repo: ProcessedEventPort,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.CAJERO, RolUsuario.COCINA, RolUsuario.ADMIN)
  @Sse('api/notifications/stream')
  @ApiOperation({ summary: 'Stream SSE de alertas operativas en tiempo real' })
  @ApiQuery({ name: 'role', enum: RolUsuario, required: false })
  streamApi(@Query('role') role?: RolUsuario): Observable<MessageEvent> {
    return this.alertStream.stream(role);
  }

  @Sse('internal/notifications/stream')
  @ApiOperation({ summary: 'Stream SSE interno exclusivo de red Docker para API Gateway' })
  @ApiQuery({ name: 'role', enum: RolUsuario, required: false })
  streamInternal(@Query('role') role?: RolUsuario): Observable<MessageEvent> {
    return this.alertStream.stream(role);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.CAJERO, RolUsuario.COCINA, RolUsuario.ADMIN)
  @Get('api/notifications/recent')
  @ApiOperation({ summary: 'Listar alertas recientes por rol' })
  listRecent(@Query('role') role?: RolUsuario) {
    return this.repo.listRecentAlerts(role, 20);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @Get('api/notifications/whatsapp-link/:orderId')
  @ApiOperation({ summary: 'Generar enlace profundo wa.me según estado del pedido' })
  getWhatsAppLink(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.whatsappUseCase.execute(orderId, authHeader);
  }
}

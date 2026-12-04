import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { PedidoCommandsUseCases } from '../../../application/commands/pedido-commands.use-cases';
import { PedidoQueriesUseCases } from '../../../application/queries/pedido-queries.use-cases';
import {
  CurrentUser,
  TokenPayload,
} from '../../security/decorators/current-user.decorator';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';

@ApiTags('Orders Kitchen (KDS)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.COCINA, RolUsuario.ADMIN)
@Controller('api/orders')
export class OrdersKitchenController {
  constructor(
    private readonly commands: PedidoCommandsUseCases,
    private readonly queries: PedidoQueriesUseCases,
  ) {}

  @Get('kitchen/queue')
  @ApiOperation({
    summary: 'Cola FIFO de cocina (CONFIRMADO, EN_PREPARACION, LISTO)',
  })
  getKitchenQueue() {
    return this.queries.colaCocina();
  }

  @Post(':id/kitchen/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pasar pedido de CONFIRMADO a EN_PREPARACION' })
  startPreparation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.iniciarPreparacion(id, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':id/kitchen/ready')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pasar pedido de EN_PREPARACION a LISTO' })
  markReady(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.marcarListo(id, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }
}

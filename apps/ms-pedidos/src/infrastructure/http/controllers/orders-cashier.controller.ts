import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  EstadoPago,
  EstadoPedido,
  ModalidadAtencion,
  OrigenPedido,
  RolUsuario,
} from '@lajulita/shared-contracts';
import { PedidoCommandsUseCases } from '../../../application/commands/pedido-commands.use-cases';
import { PedidoQueriesUseCases } from '../../../application/queries/pedido-queries.use-cases';
import {
  CurrentUser,
  TokenPayload,
} from '../../security/decorators/current-user.decorator';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';
import {
  CreateCashierOrderDto,
  ReasonDto,
  UpdateOrderDto,
} from '../dto/pedidos.dto';

@ApiTags('Orders Cashier & Operations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
@Controller('api/orders')
export class OrdersCashierController {
  constructor(
    private readonly commands: PedidoCommandsUseCases,
    private readonly queries: PedidoQueriesUseCases,
  ) {}

  @Get('cashier/inbox')
  @ApiOperation({ summary: 'Bandeja operativa de caja agrupada por estado y cobro' })
  getInbox() {
    return this.queries.bandejaCaja();
  }

  @Post('cashier')
  @ApiOperation({ summary: 'Registrar pedido multicanal en caja (WHATSAPP, TELEFONO, LOCAL)' })
  createCashierOrder(
    @Body() dto: CreateCashierOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.crearPedidoCaja(dto, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Get('history')
  @ApiOperation({ summary: 'Historial paginado de pedidos con filtros operativos' })
  @ApiQuery({ name: 'codigo', required: false })
  @ApiQuery({ name: 'estado', enum: EstadoPedido, required: false })
  @ApiQuery({ name: 'estadoPago', enum: EstadoPago, required: false })
  @ApiQuery({ name: 'modalidad', enum: ModalidadAtencion, required: false })
  @ApiQuery({ name: 'origen', enum: OrigenPedido, required: false })
  @ApiQuery({ name: 'celular', required: false })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  getHistory(
    @Query('codigo') codigo?: string,
    @Query('estado') estado?: EstadoPedido,
    @Query('estadoPago') estadoPago?: EstadoPago,
    @Query('modalidad') modalidad?: ModalidadAtencion,
    @Query('origen') origen?: OrigenPedido,
    @Query('celular') celular?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.queries.historialPedidos({
      codigo,
      estado,
      estadoPago,
      modalidad,
      origen,
      celular,
      desde,
      hasta,
      page: Math.max(1, Number(page) || 1),
      limit: Math.min(100, Math.max(1, Number(limit) || 20)),
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle completo de pedido, snapshot, pagos y auditoría' })
  getDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.queries.detallePedido(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar pedido en estado PENDIENTE o CONFIRMADO' })
  updateOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.editarPedido(id, dto, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirmar pedido para pase a cocina (PENDIENTE -> CONFIRMADO)' })
  confirmOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.confirmarPedido(id, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':id/deliver')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar pedido LISTO como ENTREGADO' })
  deliverOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.entregarPedido(id, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancelar pedido con motivo obligatorio según jerarquía de rol' })
  cancelOrder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReasonDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.cancelarPedido(id, dto.motivo, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':id/revert-state')
  @Roles(RolUsuario.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Corrección excepcional 1 paso atrás por ADMIN con motivo' })
  revertState(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReasonDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.commands.revertirEstadoPedido(id, dto.motivo, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }
}

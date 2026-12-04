import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { PagoCommandsUseCases } from '../../../application/commands/pago-commands.use-cases';
import {
  CurrentUser,
  TokenPayload,
} from '../../security/decorators/current-user.decorator';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';
import {
  ConfirmPaymentDto,
  ReasonDto,
  VoidPaymentDto,
} from '../dto/pedidos.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
@Controller('api/payments/orders')
export class PaymentsController {
  constructor(private readonly pagoCommands: PagoCommandsUseCases) {}

  @Post(':orderId/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirmar cobro manual (Yape o Efectivo) del pedido' })
  confirmPayment(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Body() dto: ConfirmPaymentDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.pagoCommands.confirmarPago(orderId, dto.referenciaYape, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':orderId/void')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Anular pago PENDIENTE con motivo y opcionalmente registrar nuevo método',
  })
  voidPayment(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Body() dto: VoidPaymentDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.pagoCommands.anularPagoPendiente(orderId, dto, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }

  @Post(':orderId/refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Registrar devolución manual (DEVUELTO) sobre pedido CANCELADO cobrado',
  })
  refundPayment(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Body() dto: ReasonDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.pagoCommands.registrarDevolucion(orderId, dto.motivo, {
      id: user.sub,
      nombre: user.nombre,
      rol: user.rol,
    });
  }
}

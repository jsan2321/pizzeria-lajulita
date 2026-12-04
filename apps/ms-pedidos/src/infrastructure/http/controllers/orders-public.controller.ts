import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PedidoCommandsUseCases } from '../../../application/commands/pedido-commands.use-cases';
import { PedidoQueriesUseCases } from '../../../application/queries/pedido-queries.use-cases';
import { DomainException } from '../../../domain/exceptions/domain.exception';
import { CreatePublicOrderDto } from '../dto/pedidos.dto';

@ApiTags('Orders Public')
@Controller('api/orders')
export class OrdersPublicController {
  constructor(
    private readonly commands: PedidoCommandsUseCases,
    private readonly queries: PedidoQueriesUseCases,
  ) {}

  @Post('public')
  @ApiOperation({
    summary: 'Registrar pedido web público (recalcula en servidor contra ms-catalogo)',
  })
  createPublicOrder(@Body() dto: CreatePublicOrderDto) {
    return this.commands.crearPedidoWeb(dto);
  }

  @Get('public/track')
  @ApiOperation({
    summary: 'Seguimiento público de pedido por coincidencia exacta de código y celular',
  })
  @ApiQuery({ name: 'codigo', required: true })
  @ApiQuery({ name: 'celular', required: true })
  trackOrder(
    @Query('codigo') codigo?: string,
    @Query('celular') celular?: string,
  ) {
    if (!codigo || !celular) {
      throw new DomainException(
        'BAD_REQUEST',
        'Debe ingresar tanto el código de pedido como el número celular.',
        'TRACKING_PARAMS_REQUIRED',
      );
    }
    return this.queries.seguimientoPublico(codigo, celular);
  }
}

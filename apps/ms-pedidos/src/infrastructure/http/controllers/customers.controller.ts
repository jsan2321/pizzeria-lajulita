import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { PedidoQueriesUseCases } from '../../../application/queries/pedido-queries.use-cases';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/customers')
export class CustomersController {
  constructor(private readonly queries: PedidoQueriesUseCases) {}

  @Get(':celular/history')
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @ApiOperation({ summary: 'Ficha operativa e historial de pedidos por celular' })
  getCustomerHistory(@Param('celular') celular: string) {
    return this.queries.historialCliente(celular);
  }

  @Post(':celular/anonymize')
  @Roles(RolUsuario.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Anonimizar ficha operativa de cliente (Ley N.° 29733)' })
  anonymizeCustomer(@Param('celular') celular: string) {
    return this.queries.anonimizarCliente(celular);
  }
}

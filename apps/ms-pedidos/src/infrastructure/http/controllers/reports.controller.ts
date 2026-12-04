import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@lajulita/shared-contracts';
import { PedidoQueriesUseCases } from '../../../application/queries/pedido-queries.use-cases';
import { Roles } from '../../security/decorators/roles.decorator';
import { JwtAuthGuard } from '../../security/guards/jwt-auth.guard';
import { RolesGuard } from '../../security/guards/roles.guard';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('api/reports')
export class ReportsController {
  constructor(private readonly queries: PedidoQueriesUseCases) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Indicadores comerciales CQRS en America/Lima (ventas netas, top 5 y cancelaciones)',
  })
  @ApiQuery({ name: 'desde', required: false, example: '2026-12-01' })
  @ApiQuery({ name: 'hasta', required: false, example: '2026-12-31' })
  getDashboard(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.queries.dashboardIndicadores(desde, hasta);
  }
}

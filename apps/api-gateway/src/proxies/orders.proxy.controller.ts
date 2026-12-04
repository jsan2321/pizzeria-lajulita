import { All, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RolUsuario } from '@lajulita/shared-contracts';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { HttpProxyService } from './http-proxy.service';

@ApiTags('Gateway — Orders, Payments & Reports')
@Controller('api')
export class OrdersProxyController {
  constructor(private readonly proxy: HttpProxyService) {}

  @Public()
  @Post('orders/public')
  @ApiOperation({ summary: 'Crear pedido web público' })
  createPublicOrder(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @Public()
  @Get('orders/public/track')
  @ApiOperation({ summary: 'Seguimiento público de pedido por código y celular' })
  trackPublicOrder(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.COCINA, RolUsuario.ADMIN)
  @Get('orders/kitchen/queue')
  @ApiOperation({ summary: 'Cola FIFO de cocina' })
  kitchenQueue(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.COCINA, RolUsuario.ADMIN)
  @Post('orders/:id/kitchen/*')
  @ApiOperation({ summary: 'Avanzar preparación en cocina' })
  kitchenAdvance(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @Post('orders/:id/revert-state')
  @ApiOperation({ summary: 'Reversión excepcional de estado (ADMIN)' })
  revertState(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @All('orders/*')
  @ApiOperation({ summary: 'Operaciones de pedidos en caja' })
  ordersCashier(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @All('payments/*')
  @ApiOperation({ summary: 'Gestión de cobros, anulaciones y devoluciones' })
  payments(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @Post('customers/:celular/anonymize')
  @ApiOperation({ summary: 'Anonimizar ficha de cliente (ADMIN)' })
  anonymizeCustomer(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @All('customers/*')
  @ApiOperation({ summary: 'Historial operativo de clientes por celular' })
  customers(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @Get('reports/dashboard')
  @ApiOperation({ summary: 'Dashboard de indicadores comerciales (ADMIN)' })
  dashboard(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msPedidosUrl, req, res);
  }
}

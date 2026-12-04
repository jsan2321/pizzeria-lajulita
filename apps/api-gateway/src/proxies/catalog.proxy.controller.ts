import { All, Controller, Get, Patch, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RolUsuario } from '@lajulita/shared-contracts';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { HttpProxyService } from './http-proxy.service';

@ApiTags('Gateway — Catalog')
@Controller('api/catalog')
export class CatalogProxyController {
  constructor(private readonly proxy: HttpProxyService) {}

  @Public()
  @Get('public/*')
  @ApiOperation({ summary: 'Catálogo público y configuración del negocio' })
  publicCatalog(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msCatalogoUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @Get('manage/all')
  @ApiOperation({ summary: 'Catálogo operativo completo (CAJERO / ADMIN)' })
  manageAll(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msCatalogoUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.CAJERO, RolUsuario.ADMIN)
  @Patch('availability/*')
  @ApiOperation({ summary: 'Alternar disponibilidad temporal (CAJERO / ADMIN)' })
  toggleAvailability(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msCatalogoUrl, req, res);
  }

  @ApiBearerAuth()
  @Roles(RolUsuario.ADMIN)
  @All('admin/*')
  @ApiOperation({ summary: 'Administración de catálogo y negocio (ADMIN)' })
  adminCatalog(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.proxy.msCatalogoUrl, req, res);
  }
}

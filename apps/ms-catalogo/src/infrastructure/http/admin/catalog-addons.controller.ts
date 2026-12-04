import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogAdminUseCases } from '../../../application/use-cases/catalog-admin.use-cases';
import { CreateAddonDto, UpdateAddonDto } from '../dto/catalog.dto';

@ApiTags('Catalog Admin — Addons')
@ApiBearerAuth()
@Controller('api/catalog/admin/addons')
export class CatalogAddonsController {
  constructor(private readonly adminUseCases: CatalogAdminUseCases) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los ingredientes adicionales' })
  list() {
    return this.adminUseCases.listAddons();
  }

  @Post()
  @ApiOperation({ summary: 'Crear ingrediente adicional' })
  create(@Body() dto: CreateAddonDto) {
    return this.adminUseCases.createAddon(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar ingrediente adicional y categorías' })
  replace(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateAddonDto) {
    return this.adminUseCases.updateAddon(id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar parcialmente ingrediente adicional' })
  update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateAddonDto) {
    return this.adminUseCases.updateAddon(id, dto);
  }
}

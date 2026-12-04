import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogManageUseCases } from '../../../application/use-cases/catalog-manage.use-cases';
import { ToggleAvailabilityDto } from '../dto/catalog.dto';

@ApiTags('Catalog Manage & Availability')
@ApiBearerAuth()
@Controller('api/catalog')
export class CatalogManageController {
  constructor(private readonly manageUseCases: CatalogManageUseCases) {}

  @Get('manage/all')
  @ApiOperation({ summary: 'Obtener catálogo operativo completo incluyendo agotados temporales' })
  listManageAll() {
    return this.manageUseCases.listManageAll();
  }

  @Patch('availability/product/:id')
  @ApiOperation({ summary: 'Alternar disponibilidad temporal de un producto' })
  toggleProduct(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ToggleAvailabilityDto,
  ) {
    return this.manageUseCases.toggleProductAvailability(id, dto.disponible);
  }

  @Patch('availability/presentation/:id')
  @ApiOperation({ summary: 'Alternar disponibilidad temporal de una presentación' })
  togglePresentation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ToggleAvailabilityDto,
  ) {
    return this.manageUseCases.togglePresentationAvailability(id, dto.disponible);
  }

  @Patch('availability/addon/:id')
  @ApiOperation({ summary: 'Alternar disponibilidad temporal de un adicional' })
  toggleAddon(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ToggleAvailabilityDto,
  ) {
    return this.manageUseCases.toggleAddonAvailability(id, dto.disponible);
  }
}

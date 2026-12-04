import { Body, Controller, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogAdminUseCases } from '../../../application/use-cases/catalog-admin.use-cases';
import { UpdateBusinessDto } from '../dto/catalog.dto';

@ApiTags('Catalog Admin — Business')
@ApiBearerAuth()
@Controller('api/catalog/admin/business')
export class CatalogBusinessController {
  constructor(private readonly adminUseCases: CatalogAdminUseCases) {}

  @Put()
  @ApiOperation({ summary: 'Actualizar datos comerciales, Yape y horarios de atención' })
  updateBusiness(@Body() dto: UpdateBusinessDto) {
    return this.adminUseCases.updateBusiness(dto);
  }
}

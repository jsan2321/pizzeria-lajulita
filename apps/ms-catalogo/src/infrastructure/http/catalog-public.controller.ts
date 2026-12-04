import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CatalogPublicUseCases } from '../../application/use-cases/catalog-public.use-cases';

@ApiTags('Catalog Public')
@Controller('api/catalog')
export class CatalogPublicController {
  constructor(private readonly publicUseCases: CatalogPublicUseCases) {}

  @Get('menu')
  @ApiOperation({ summary: 'Obtener menú público (categorías, productos y adicionales)' })
  @ApiQuery({ name: 'categorySlug', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'destacado', required: false, type: Boolean })
  getMenu(
    @Query('categorySlug') categorySlug?: string,
    @Query('search') search?: string,
    @Query('destacado') destacado?: string,
  ) {
    return this.publicUseCases.getPublicMenu({
      categorySlug,
      search,
      destacado: destacado === undefined ? undefined : destacado === 'true',
    });
  }

  @Get('business-info')
  @ApiOperation({ summary: 'Obtener información y horarios de atención de La Julita' })
  getBusinessInfo() {
    return this.publicUseCases.getBusinessInfo();
  }
}

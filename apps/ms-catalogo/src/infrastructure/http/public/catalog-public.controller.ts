import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CatalogPublicUseCases } from '../../../application/use-cases/catalog-public.use-cases';

@ApiTags('Catalog Public')
@Controller('api/catalog/public')
export class CatalogPublicController {
  constructor(private readonly publicUseCases: CatalogPublicUseCases) {}

  @Get('categories')
  @ApiOperation({ summary: 'Listar categorías activas de la carta pública' })
  listCategories() {
    return this.publicUseCases.listCategories();
  }

  @Get('products')
  @ApiOperation({ summary: 'Listar productos disponibles con filtro y búsqueda sin tildes' })
  @ApiQuery({ name: 'categoria', required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'destacado', required: false, type: Boolean })
  listProducts(
    @Query('categoria') categoria?: string,
    @Query('q') q?: string,
    @Query('destacado') destacado?: string,
  ) {
    return this.publicUseCases.listProducts({
      categorySlug: categoria,
      search: q,
      destacado: destacado === undefined ? undefined : destacado === 'true',
    });
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Obtener detalle de producto, presentaciones y extras compatibles' })
  getProductDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.publicUseCases.getProductDetail(id);
  }

  @Get('business')
  @ApiOperation({ summary: 'Obtener horarios, dirección, Yape y estado abierto/cerrado' })
  getBusinessInfo() {
    return this.publicUseCases.getBusinessInfo();
  }
}

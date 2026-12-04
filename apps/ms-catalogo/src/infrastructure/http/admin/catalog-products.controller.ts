import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogAdminUseCases } from '../../../application/use-cases/catalog-admin.use-cases';
import { CreateProductDto, UpdateProductDto } from '../dto/catalog.dto';

@ApiTags('Catalog Admin — Products')
@ApiBearerAuth()
@Controller('api/catalog/admin/products')
export class CatalogProductsController {
  constructor(private readonly adminUseCases: CatalogAdminUseCases) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los productos activos (no eliminados)' })
  list() {
    return this.adminUseCases.listProducts();
  }

  @Post()
  @ApiOperation({ summary: 'Crear producto con presentaciones' })
  create(@Body() dto: CreateProductDto) {
    return this.adminUseCases.createProduct(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar producto y presentaciones' })
  update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateProductDto) {
    return this.adminUseCases.updateProduct(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Baja lógica de producto' })
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.adminUseCases.softDeleteProduct(id);
  }
}

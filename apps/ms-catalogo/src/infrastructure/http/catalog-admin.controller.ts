import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogAdminUseCases } from '../../application/use-cases/catalog-admin.use-cases';
import {
  CreateAddonDto,
  CreateCategoryDto,
  CreateProductDto,
  UpdateAddonDto,
  UpdateCategoryDto,
  UpdateProductDto,
} from './dto/catalog.dto';

@ApiTags('Catalog Admin')
@ApiBearerAuth()
@Controller('api/catalog/admin')
export class CatalogAdminController {
  constructor(private readonly adminUseCases: CatalogAdminUseCases) {}

  @Get('categories')
  @ApiOperation({ summary: 'Listar todas las categorías' })
  listCategories() {
    return this.adminUseCases.listCategories();
  }

  @Post('categories')
  @ApiOperation({ summary: 'Crear categoría' })
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.adminUseCases.createCategory(dto);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: 'Actualizar categoría' })
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.adminUseCases.updateCategory(id, dto);
  }

  @Get('products')
  @ApiOperation({ summary: 'Listar todos los productos' })
  listProducts() {
    return this.adminUseCases.listProducts();
  }

  @Post('products')
  @ApiOperation({ summary: 'Crear producto con presentaciones' })
  createProduct(@Body() dto: CreateProductDto) {
    return this.adminUseCases.createProduct(dto);
  }

  @Put('products/:id')
  @ApiOperation({ summary: 'Actualizar producto' })
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.adminUseCases.updateProduct(id, dto);
  }

  @Get('addons')
  @ApiOperation({ summary: 'Listar todos los adicionales' })
  listAddons() {
    return this.adminUseCases.listAddons();
  }

  @Post('addons')
  @ApiOperation({ summary: 'Crear adicional' })
  createAddon(@Body() dto: CreateAddonDto) {
    return this.adminUseCases.createAddon(dto);
  }

  @Patch('addons/:id')
  @ApiOperation({ summary: 'Actualizar adicional' })
  updateAddon(@Param('id') id: string, @Body() dto: UpdateAddonDto) {
    return this.adminUseCases.updateAddon(id, dto);
  }
}

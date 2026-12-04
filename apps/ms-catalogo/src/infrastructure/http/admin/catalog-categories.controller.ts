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
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/catalog.dto';

@ApiTags('Catalog Admin — Categories')
@ApiBearerAuth()
@Controller('api/catalog/admin/categories')
export class CatalogCategoriesController {
  constructor(private readonly adminUseCases: CatalogAdminUseCases) {}

  @Get()
  @ApiOperation({ summary: 'Listar todas las categorías' })
  list() {
    return this.adminUseCases.listCategories();
  }

  @Post()
  @ApiOperation({ summary: 'Crear categoría' })
  create(@Body() dto: CreateCategoryDto) {
    return this.adminUseCases.createCategory(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar categoría completa' })
  replace(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateCategoryDto) {
    return this.adminUseCases.updateCategory(id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar parcialmente o desactivar categoría' })
  update(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateCategoryDto) {
    return this.adminUseCases.updateCategory(id, dto);
  }
}

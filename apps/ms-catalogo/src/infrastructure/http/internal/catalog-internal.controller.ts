import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CatalogInternalUseCases } from '../../../application/use-cases/catalog-internal.use-cases';
import { ValidateItemsRequestDto } from '../dto/catalog.dto';

@ApiTags('Catalog Internal')
@Controller('internal/catalog')
export class CatalogInternalController {
  constructor(private readonly internalUseCases: CatalogInternalUseCases) {}

  @Post('validate-items')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validar ítems y recalcular precios autoritativos para ms-pedidos',
  })
  validateItems(@Body() dto: ValidateItemsRequestDto) {
    return this.internalUseCases.validateItems(dto.items);
  }
}

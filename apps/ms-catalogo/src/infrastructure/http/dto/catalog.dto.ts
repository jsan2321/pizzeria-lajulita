import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Pizzas' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 'pizzas' })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  orden!: number;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  orden?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class PresentationInputDto {
  @ApiProperty({ example: 'Familiar (40cm)' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 44 })
  @IsNumber()
  @Min(0.01)
  precio!: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  orden!: number;
}

export class CreateProductDto {
  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'La Julita' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 'la-julita' })
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imagenUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @ApiProperty({ type: [PresentationInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PresentationInputDto)
  presentations!: PresentationInputDto[];
}

export class UpdateProductDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiPropertyOptional({ type: [PresentationInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PresentationInputDto)
  presentations?: PresentationInputDto[];
}

export class CreateAddonDto {
  @ApiProperty({ example: 'Extra Queso Mozzarella' })
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0)
  precio!: number;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  categoryIds!: string[];
}

export class UpdateAddonDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  precio?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;
}

export class ValidateItemDto {
  @ApiProperty()
  @IsUUID()
  presentationId!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  cantidad!: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  addonIds?: string[];
}

export class ValidateItemsRequestDto {
  @ApiProperty({ type: [ValidateItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ValidateItemDto)
  items!: ValidateItemDto[];
}

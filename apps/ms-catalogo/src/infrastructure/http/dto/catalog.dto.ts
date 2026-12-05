import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ModoApertura } from '@lajulita/shared-contracts';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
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
  @IsString()
  slug?: string;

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
  @IsString()
  etiqueta?: string;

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
  slug?: string;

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
  @IsString()
  etiqueta?: string;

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

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  categoryIds?: string[];
}

export class ToggleAvailabilityDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  disponible!: boolean;
}

export class BusinessScheduleInputDto {
  @ApiProperty({ example: 0, description: '0=Domingo .. 6=Sábado' })
  @IsInt()
  @Min(0)
  @Max(6)
  diaSemana!: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  abierto!: boolean;

  @ApiProperty({ example: '17:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  horaInicio!: string;

  @ApiProperty({ example: '23:30' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  horaFin!: string;
}

export class BusinessSettingsInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nombreComercial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  googleMapsUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsappNumero?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  correo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  redesSociales?: { instagram?: string; facebook?: string; tiktok?: string };

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  yapeNumero?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  yapeTitular?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  yapeQrUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  tiempoEstimadoMin?: number;

  @ApiPropertyOptional({ enum: ModoApertura })
  @IsOptional()
  @IsEnum(ModoApertura)
  modoApertura?: ModoApertura;
}

export class UpdateBusinessDto {
  @ApiPropertyOptional({ type: BusinessSettingsInputDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BusinessSettingsInputDto)
  settings?: BusinessSettingsInputDto;

  @ApiPropertyOptional({ type: [BusinessScheduleInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BusinessScheduleInputDto)
  schedules?: BusinessScheduleInputDto[];
}

export class ValidateItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty()
  @IsUUID()
  presentationId!: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  cantidad?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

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

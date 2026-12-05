import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
} from '@lajulita/shared-contracts';

export class OrderItemInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty()
  @IsUUID()
  presentationId!: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  cantidad!: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  addonIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ingredientesRemovidos?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  observaciones?: string;
}

export class CreatePublicOrderDto {
  @ApiProperty({ enum: [ModalidadAtencion.RECOJO, ModalidadAtencion.DELIVERY] })
  @IsEnum(ModalidadAtencion)
  modalidad!: ModalidadAtencion;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  clienteNombre!: string;

  @ApiProperty({ example: '950167906 o @usuario' })
  @IsString()
  @MaxLength(45)
  clienteCelular!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  referencia?: string;

  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago)
  metodoPago!: MetodoPago;

  @ApiProperty({ enum: MomentoPago })
  @IsEnum(MomentoPago)
  momentoPago!: MomentoPago;

  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class CreateCashierOrderDto {
  @ApiProperty({ enum: OrigenPedido })
  @IsEnum(OrigenPedido)
  origen!: OrigenPedido;

  @ApiProperty({ enum: ModalidadAtencion })
  @IsEnum(ModalidadAtencion)
  modalidad!: ModalidadAtencion;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clienteNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(45)
  clienteCelular?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  referencia?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  mesa?: string;

  @ApiProperty({ enum: MetodoPago })
  @IsEnum(MetodoPago)
  metodoPago!: MetodoPago;

  @ApiProperty({ enum: MomentoPago })
  @IsEnum(MomentoPago)
  momentoPago!: MomentoPago;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pagoConfirmadoInmediato?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  referenciaYape?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  confirmarInmediato?: boolean;

  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class UpdateOrderDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clienteNombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(45)
  clienteCelular?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  direccion?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  referencia?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  mesa?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notaModificacion?: string;

  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class ReasonDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  motivo!: string;
}

export class ConfirmPaymentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  referenciaYape?: string;
}

export class VoidPaymentDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  motivo!: string;

  @ApiPropertyOptional({ enum: MetodoPago })
  @IsOptional()
  @IsEnum(MetodoPago)
  nuevoMetodo?: MetodoPago;

  @ApiPropertyOptional({ enum: MomentoPago })
  @IsOptional()
  @IsEnum(MomentoPago)
  nuevoMomento?: MomentoPago;
}

import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class BuyTradeDto {
  @IsString()
  @IsNotEmpty()
  tradeId: string;

  @IsOptional()
  @IsString()
  assignedOrderId?: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsString()
  @IsNotEmpty()
  supplierName: string;

  @IsString()
  @IsNotEmpty()
  supplierCountry: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  lots: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  lotSize: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  buyPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  sellPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  grossProfit: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  platformFee: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  logisticsFee: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  netProfit: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  totalCost: number;

  @IsString()
  image: string;
}

import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BuyTradeDto } from './trade.dto';

const validTrade = {
  tradeId: 'trade-opportunity-1',
  title: 'Verified electronics demand',
  category: 'Electronics',
  supplierName: 'Verified Supplier Ltd.',
  supplierCountry: 'United States',
  lots: '2',
  lotSize: '10',
  buyPrice: '100',
  sellPrice: '125',
  grossProfit: '250',
  platformFee: '25',
  logisticsFee: '15',
  netProfit: '210',
  totalCost: '2000',
  image: 'https://example.com/image.jpg',
};

describe('BuyTradeDto validation', () => {
  it('accepts a complete trade buy payload and converts numeric strings', async () => {
    const dto = plainToInstance(BuyTradeDto, validTrade);

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.lots).toBe(2);
    expect(dto.totalCost).toBe(2000);
  });

  it('keeps assignedOrderId for admin-assigned car orders', async () => {
    const dto = plainToInstance(BuyTradeDto, {
      ...validTrade,
      tradeId: 'assigned-order-1',
      assignedOrderId: 'assigned-order-1',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.assignedOrderId).toBe('assigned-order-1');
  });

  it('keeps assignedOrderId after the global whitelist validation pipe', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    });

    const dto = await pipe.transform(
      {
        ...validTrade,
        tradeId: 'assigned-order-1',
        assignedOrderId: 'assigned-order-1',
        unknownField: 'removed',
      },
      { type: 'body', metatype: BuyTradeDto },
    ) as BuyTradeDto & { unknownField?: string };

    expect(dto.assignedOrderId).toBe('assigned-order-1');
    expect(dto.unknownField).toBeUndefined();
  });

  it('rejects missing supplier identity and invalid totals', async () => {
    const dto = plainToInstance(BuyTradeDto, {
      ...validTrade,
      supplierName: '',
      totalCost: 0,
    });

    const errors = await validate(dto);
    const properties = errors.map((error) => error.property);

    expect(properties).toContain('supplierName');
    expect(properties).toContain('totalCost');
  });
});

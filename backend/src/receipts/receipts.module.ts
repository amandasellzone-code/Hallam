import { Module } from '@nestjs/common';
import { ReceiptsController } from './receipts.controller';
import { ReceiptLabTrpcController } from './receiptlab-trpc.controller';
import { ReceiptsService } from './receipts.service';

@Module({
  controllers: [ReceiptsController, ReceiptLabTrpcController],
  providers: [ReceiptsService],
})
export class ReceiptsModule {}

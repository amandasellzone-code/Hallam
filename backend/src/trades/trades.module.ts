import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradesService } from './trades.service';
import { TradesController } from './trades.controller';
import { UserTrade } from '../entities/trade.entity';
import { User } from '../entities/user.entity';
import { Transaction } from '../entities/transaction.entity';
import { AssignedProductOrder } from '../entities/assigned-product-order.entity';
import { Notification } from '../entities/notification.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { DailyScoreModule } from '../daily-score/daily-score.module';
import { KycDoc } from '../entities/kyc.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserTrade, User, Transaction, AssignedProductOrder, Notification, KycDoc, PlatformSettings]), NotificationsModule, DailyScoreModule],
  providers: [TradesService],
  controllers: [TradesController],
})
export class TradesModule {}

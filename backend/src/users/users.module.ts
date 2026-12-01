import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from '../entities/user.entity';
import { UserTrade } from '../entities/trade.entity';
import { Transaction } from '../entities/transaction.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { DailyScoreModule } from '../daily-score/daily-score.module';
import { KycDoc } from '../entities/kyc.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { Notification } from '../entities/notification.entity';
import { AssignedProductOrder } from '../entities/assigned-product-order.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserTrade, Transaction, KycDoc, PlatformSettings, Notification, AssignedProductOrder]), NotificationsModule, DailyScoreModule],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDailyScore } from '../entities/user-daily-score.entity';
import { UserTrade } from '../entities/trade.entity';
import { User } from '../entities/user.entity';
import { KycDoc } from '../entities/kyc.entity';
import { Transaction } from '../entities/transaction.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { DailyScoreService } from './daily-score.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserDailyScore, UserTrade, User, KycDoc, Transaction, PlatformSettings]),
    NotificationsModule,
  ],
  providers: [DailyScoreService],
  exports: [DailyScoreService],
})
export class DailyScoreModule {}

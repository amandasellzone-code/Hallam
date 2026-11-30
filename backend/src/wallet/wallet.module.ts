import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { Transaction } from '../entities/transaction.entity';
import { User } from '../entities/user.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';
import { DailyScoreModule } from '../daily-score/daily-score.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, User, UserPaymentMethod, PlatformSettings]), NotificationsModule, AuthModule, DailyScoreModule, StorageModule],
  providers: [WalletService],
  controllers: [WalletController],
})
export class WalletModule {}

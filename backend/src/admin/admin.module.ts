import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { VipUpgradesController } from './vip-upgrades.controller';
import { PublicPaymentMethodsController } from './public-payment-methods.controller';
import { PublicPlatformSettingsController } from './public-platform-settings.controller';
import { User } from '../entities/user.entity';
import { UserTrade } from '../entities/trade.entity';
import { Transaction } from '../entities/transaction.entity';
import { KycDoc } from '../entities/kyc.entity';
import { VipUpgrade } from '../entities/vip-upgrade.entity';
import { SupportTicket } from '../entities/ticket.entity';
import { AdminWallet } from '../entities/admin-wallet.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { SupportContactSettings } from '../entities/support-contact.entity';
import { Notification } from '../entities/notification.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { AssignedProductOrder } from '../entities/assigned-product-order.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { DailyScoreModule } from '../daily-score/daily-score.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserTrade,
      Transaction,
      KycDoc,
      VipUpgrade,
      SupportTicket,
      AdminWallet,
      PlatformSettings,
      SupportContactSettings,
      Notification,
      UserPaymentMethod,
      AssignedProductOrder,
    ]),
    NotificationsModule,
    DailyScoreModule,
  ],
  providers: [AdminService],
  controllers: [AdminController, VipUpgradesController, PublicPaymentMethodsController, PublicPlatformSettingsController],
})
export class AdminModule {}

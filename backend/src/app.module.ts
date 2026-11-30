import { TrainingModule } from './training/training.module';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDatabaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TradesModule } from './trades/trades.module';
import { WalletModule } from './wallet/wallet.module';
import { KycModule } from './kyc/kyc.module';
import { AdminModule } from './admin/admin.module';
import { RealtimeModule } from './realtime/realtime.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SupportContactsModule } from './support/support-contacts.module';
import { DailyScoreModule } from './daily-score/daily-score.module';
import { FormsModule } from './forms/forms.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        try {
          return createDatabaseConfig(configService);
        } catch (error) {
          console.error('TypeORM configuration failed:', error instanceof Error ? error.message : String(error));
          throw error;
        }
      },
    }),
    AuthModule,
    TrainingModule,
    UsersModule,
    TradesModule,
    WalletModule,
    KycModule,
    AdminModule,
    RealtimeModule,
    NotificationsModule,
    SupportContactsModule,
    DailyScoreModule,
    FormsModule,
    ReceiptsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}

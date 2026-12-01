import { TrainingAccessCode, TrainingMentor, TrainingSession } from '../training/training.entities';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { User } from '../entities/user.entity';
import { UserTrade } from '../entities/trade.entity';
import { Transaction } from '../entities/transaction.entity';
import { KycDoc } from '../entities/kyc.entity';
import { VipUpgrade } from '../entities/vip-upgrade.entity';
import { SupportTicket } from '../entities/ticket.entity';
import { AdminWallet } from '../entities/admin-wallet.entity';
import { Notification } from '../entities/notification.entity';
import { SupportContactSettings } from '../entities/support-contact.entity';
import { PlatformSettings } from '../entities/platform-settings.entity';
import { UserPaymentMethod } from '../entities/user-payment-method.entity';
import { AssignedProductOrder } from '../entities/assigned-product-order.entity';
import { UserDailyScore } from '../entities/user-daily-score.entity';
import { FormSubmission } from '../entities/form-submission.entity';

const ALL_ENTITIES = [
  TrainingAccessCode, TrainingMentor, TrainingSession,
  User,
  UserTrade,
  Transaction,
  KycDoc,
  VipUpgrade,
  SupportTicket,
  AdminWallet,
  Notification,
  SupportContactSettings,
  PlatformSettings,
  UserPaymentMethod,
  AssignedProductOrder,
  UserDailyScore,
  FormSubmission,
];

export const createDatabaseConfig = (configService: ConfigService): TypeOrmModuleOptions => {
  const databaseUrl = configService.get<string>('DATABASE_URL')?.trim();

  if (!databaseUrl) {
    console.error('============================================================');
    console.error('CRITICAL: DATABASE_URL is not set.');
    console.error('Set it in your environment variables to your PostgreSQL URL.');
    console.error('Example: postgresql://user:pass@host:5432/db?pgbouncer=true');
    console.error('============================================================');
    // Return a config that will fail on first query with a clear message,
    // rather than crashing the process during bootstrap (which causes a blank page).
    return {
      type: 'postgres',
      url: 'postgresql://missing:database@localhost:5432/url',
      synchronize: false,
      logging: false,
      entities: ALL_ENTITIES,
      connectTimeoutMS: 5000,
      // This intentionally bad URL will cause connection failures with clear logs
    } as TypeOrmModuleOptions;
  }

  const normalizedDatabaseUrl = normalizePostgresUrl(databaseUrl);

  return {
    type: 'postgres',
    url: normalizedDatabaseUrl,
    ssl: normalizedDatabaseUrl.includes('supabase')
      ? { rejectUnauthorized: false }
      : false,
    extra: normalizedDatabaseUrl.includes('supabase')
      ? { ssl: { rejectUnauthorized: false } }
      : undefined,
    synchronize: configService.get<string>('TYPEORM_SYNCHRONIZE') === 'true',
    logging: false,
    entities: ALL_ENTITIES,
  };
};

function normalizePostgresUrl(value: string): string {
  try {
    const url = new URL(value);
    // Supabase pooler works with TypeORM's explicit ssl config above. Keeping
    // sslmode=require in the URL can make pg verify the chain too strictly on Render.
    url.searchParams.delete('sslmode');
    url.searchParams.delete('uselibpqcompat');
    return url.toString();
  } catch {
    return value;
  }
}

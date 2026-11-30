import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TrainingService } from './training.service';
import { TrainingContextInterceptor } from './training-context.interceptor';
import { AdminTrainingController, TrainingAuthController, TrainingController } from './training.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  controllers: [TrainingController, TrainingAuthController, AdminTrainingController],
  imports: [AuthModule],
  providers: [TrainingService, { provide: APP_INTERCEPTOR, useClass: TrainingContextInterceptor }],
})
export class TrainingModule {}

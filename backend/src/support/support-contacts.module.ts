import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SupportContactSettings } from '../entities/support-contact.entity';
import { SupportContactsController } from './support-contacts.controller';
import { SupportContactsService } from './support-contacts.service';
import { SupportTicket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { SupportTicketsController } from './support-tickets.controller';
import { SupportTicketsService } from './support-tickets.service';

@Module({
  imports: [TypeOrmModule.forFeature([SupportContactSettings, SupportTicket, User])],
  controllers: [SupportContactsController, SupportTicketsController],
  providers: [SupportContactsService, SupportTicketsService],
})
export class SupportContactsModule {}

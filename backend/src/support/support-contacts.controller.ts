import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { SupportContactsService } from './support-contacts.service';

@Controller('support/contacts')
export class SupportContactsController {
  constructor(private contactsService: SupportContactsService) {}

  @Get()
  async getContacts() {
    return this.contactsService.getContacts();
  }

  @Put()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateContacts(@Body() dto: any) {
    return this.contactsService.updateContacts(dto);
  }
}

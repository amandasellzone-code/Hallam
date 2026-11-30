import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SupportTicketsService } from './support-tickets.service';

@Controller('support/tickets')
@UseGuards(JwtAuthGuard)
export class SupportTicketsController {
  constructor(private ticketsService: SupportTicketsService) {}

  @Get()
  async getMyTickets(@Req() req: any) {
    return this.ticketsService.getMyTickets(req.user.sub);
  }

  @Post()
  async createTicket(@Req() req: any, @Body() dto: any) {
    return this.ticketsService.createTicket(req.user.sub, dto);
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SupportTicket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class SupportTicketsService {
  constructor(
    @InjectRepository(SupportTicket)
    private ticketRepo: Repository<SupportTicket>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  async getMyTickets(userId: string) {
    return this.ticketRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async createTicket(userId: string, data: any) {
    const subject = String(data.subject || '').trim();
    const message = String(data.message || '').trim();
    const category = String(data.category || 'general').trim();

    if (!subject || !message) {
      throw new BadRequestException('Subject and message are required');
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const ticket = this.ticketRepo.create({
      userId,
      userName: user.username || user.name || user.email,
      userEmail: user.email,
      subject,
      message,
      attachments: JSON.stringify({ category }),
      status: 'open',
    });

    return this.ticketRepo.save(ticket);
  }
}

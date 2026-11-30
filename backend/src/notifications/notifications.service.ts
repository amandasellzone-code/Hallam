import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { filter, map, Observable, Subject } from 'rxjs';
import { Notification } from '../entities/notification.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';

type CreateNotificationInput = {
  userId?: string | null;
  type?: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  isBroadcast?: boolean;
};

@Injectable()
export class NotificationsService {
  private readonly notificationEvents = new Subject<{ userId: string | null; isBroadcast: boolean; notification: Notification }>();

  constructor(
    @InjectRepository(Notification) private notificationRepo: Repository<Notification>,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async findForUser(userId: string) {
    return this.notificationRepo.find({
      where: [{ userId, read: false }, { isBroadcast: true, userId: IsNull(), read: false }],
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async create(input: CreateNotificationInput) {
    const notification = this.notificationRepo.create({
      userId: input.userId || null,
      type: input.type || 'info',
      title: input.title,
      message: input.message,
      metadata: JSON.stringify(input.metadata || {}),
      isBroadcast: input.isBroadcast || false,
    });
    const saved = await this.notificationRepo.save(notification);

    if (saved.isBroadcast) {
      this.realtimeGateway.broadcast('notification', saved);
    } else if (saved.userId) {
      this.realtimeGateway.notifyUser(saved.userId, 'notification', saved);
    }
    this.notificationEvents.next({
      userId: saved.userId,
      isBroadcast: saved.isBroadcast,
      notification: saved,
    });

    return saved;
  }

  streamForUser(userId: string): Observable<MessageEvent> {
    return this.notificationEvents.asObservable().pipe(
      filter((event) => event.isBroadcast || event.userId === userId),
      map((event) => ({ data: event.notification }) as MessageEvent),
    );
  }

  async welcome(userId: string, username: string) {
    return this.create({
      userId,
      type: 'success',
      title: 'Welcome to Hallam Station',
      message: `Welcome ${username || 'there'} to Hallam Station, the digital reputation and visibility platform for automotive dealerships. Complete KYC to activate Vehicle Promoter reviews, VIP access, and withdrawals.`,
      metadata: { action: 'complete_kyc' },
    });
  }

  async markRead(userId: string, notificationId: string) {
    const notification = await this.notificationRepo.findOne({
      where: [{ id: notificationId, userId }, { id: notificationId, isBroadcast: true }],
    });
    if (!notification) throw new NotFoundException('Notification not found');
    notification.read = true;
    notification.readAt = new Date();
    return this.notificationRepo.save(notification);
  }

  async removeForUser(userId: string, notificationId: string) {
    return this.markRead(userId, notificationId);
  }

  async clearForUser(userId: string) {
    const notifications = await this.notificationRepo.find({
      where: [{ userId, read: false }, { isBroadcast: true, userId: IsNull(), read: false }],
    });
    if (notifications.length === 0) return { success: true, count: 0 };
    const now = new Date();
    await this.notificationRepo.save(notifications.map((notification) => ({
      ...notification,
      read: true,
      readAt: now,
    })));
    return { success: true, count: notifications.length };
  }
}

import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, Sse, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Observable } from 'rxjs';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private notificationsService: NotificationsService,
    private jwtService: JwtService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async mine(@Req() req: any) {
    return this.notificationsService.findForUser(req.user.sub);
  }

  @Put(':id/read')
  @UseGuards(JwtAuthGuard)
  async markRead(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.markRead(req.user.sub, id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.removeForUser(req.user.sub, id);
  }

  @Delete()
  @UseGuards(JwtAuthGuard)
  async clear(@Req() req: any) {
    return this.notificationsService.clearForUser(req.user.sub);
  }

  @Sse('stream')
  stream(@Query('token') token: string): Observable<MessageEvent> {
    if (!token) throw new UnauthorizedException('Missing token');
    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'secret-change-me',
      });
      return this.notificationsService.streamForUser(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }

  @Post('admin/send')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async adminSend(@Body() dto: any) {
    return this.notificationsService.create({
      userId: dto.userId || null,
      isBroadcast: !dto.userId,
      type: dto.type || 'info',
      title: dto.title,
      message: dto.message,
      metadata: dto.metadata || {},
    });
  }
}

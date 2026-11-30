import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminService } from './admin.service';

@Controller('vip-upgrades')
@UseGuards(JwtAuthGuard)
export class VipUpgradesController {
  constructor(private adminService: AdminService) {}

  @Get('me')
  async mine(@Req() req: any) {
    return this.adminService.getMyVipUpgrades(req.user.sub);
  }

  @Post()
  async create(@Req() req: any, @Body() dto: any) {
    return this.adminService.createVipUpgrade(req.user.sub, dto);
  }
}

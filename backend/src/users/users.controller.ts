import { Controller, Get, Put, Patch, Delete, Param, Body, UseGuards, ParseIntPipe, Req, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async findAll() {
    return this.usersService.findAll();
  }

  @Get('me/team')
  @UseGuards(JwtAuthGuard)
  async myTeam(@Req() req: any) {
    return this.usersService.getMyTeam(req.user.sub);
  }

  @Get('me/performance')
  @UseGuards(JwtAuthGuard)
  async myPerformance(@Req() req: any) {
    return this.usersService.getMyPerformance(req.user.sub);
  }

  @Post('me/salary/claim')
  @UseGuards(JwtAuthGuard)
  async claimSalary(@Req() req: any) {
    return this.usersService.claimUnlockedSalary(req.user.sub);
  }

  @Get('referrals/stats')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async referralStats() {
    return this.usersService.getReferralStats();
  }

  @Get('referrals/codes')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async referralCodes() {
    return this.usersService.getReferralCodes();
  }

  @Get('referrals/workday-templates')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async referralWorkdayTemplates() {
    return this.usersService.getReferralWorkdayTemplates();
  }

  @Put('referrals/workday-templates')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async saveReferralWorkdayTemplates(@Body() dto: { templates?: any[] }) {
    return this.usersService.saveReferralWorkdayTemplates(dto.templates || []);
  }

  @Post('referrals/codes')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async createReferralCode(@Body() dto: { code?: string; label?: string; active?: boolean }) {
    return this.usersService.createReferralCode(dto);
  }

  @Patch('referrals/codes/:code')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateReferralCode(@Param('code') code: string, @Body() dto: { code?: string; label?: string; active?: boolean }) {
    return this.usersService.updateReferralCode(code, dto);
  }

  @Delete('referrals/codes/:code')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async deleteReferralCode(@Param('code') code: string) {
    return this.usersService.deleteReferralCode(code);
  }

  @Post('referrals/codes/:code/fake-members')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async createFakeReferralMember(
    @Param('code') code: string,
    @Body() dto: { username?: string; operations?: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; balance?: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string },
  ) {
    return this.usersService.createFakeReferralMember(code, dto);
  }

  @Patch('referrals/codes/:code/fake-members/:memberId')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateFakeReferralMember(
    @Param('code') code: string,
    @Param('memberId') memberId: string,
    @Body() dto: { username?: string; operations?: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; balance?: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string; isActive?: boolean },
  ) {
    return this.usersService.updateFakeReferralMember(code, memberId, dto);
  }

  @Delete('referrals/codes/:code/fake-members/:memberId')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async deleteFakeReferralMember(@Param('code') code: string, @Param('memberId') memberId: string) {
    return this.usersService.deleteFakeReferralMember(code, memberId);
  }

  @Post('referrals/codes/:code/bonus')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async sendReferralTeamBonus(
    @Param('code') code: string,
    @Body() dto: { amount?: number; title?: string; message?: string },
  ) {
    return this.usersService.sendReferralTeamBonus(code, dto);
  }

  @Get('leaderboard')
  @UseGuards(JwtAuthGuard)
  async leaderboard() {
    return this.usersService.getLeaderboard();
  }

  @Get(':id/team')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async teamForAdmin(@Param('id') id: string) {
    return this.usersService.getUserTeamForAdmin(id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Put(':id/vip/:level')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateVip(@Param('id') id: string, @Param('level', ParseIntPipe) level: number) {
    return this.usersService.updateVipLevel(id, level);
  }

  @Put(':id/suspend')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async suspend(@Param('id') id: string, @Body() dto: { isActive?: boolean } = {}) {
    return this.usersService.toggleSuspend(id, dto.isActive);
  }

  @Put(':id/reset-2fa')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async resetTwoFactor(@Param('id') id: string) {
    return this.usersService.resetTwoFactor(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async update(@Param('id') id: string, @Body() dto: any) {
    return this.usersService.updateUser(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async delete(@Param('id') id: string) {
    return this.usersService.delete(id);
  }
}

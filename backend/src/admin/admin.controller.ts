import { Controller, Get, Put, Post, Patch, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

// ─────────────────────────────────────────────────────────
// NOTE: Les routes /admin/* sont protégées par AdminGuard.
// La route PATCH /users/me/balance doit être dans le
// UsersController (ou AuthController), pas ici.
// Voir le fichier users.controller.ts à créer/compléter.
// ─────────────────────────────────────────────────────────

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  // ═══════════════════════════════════════════
  // USERS
  // ═══════════════════════════════════════════

  @Get('users')
  async getUsers() {
    return this.adminService.getUsers();
  }

  @Put('users/:id/vip/:level')
  async updateVip(@Param('id') id: string, @Param('level') level: number) {
    return this.adminService.updateVip(id, level);
  }

  @Put('users/:id/suspend')
  async suspendUser(@Param('id') id: string) {
    return this.adminService.suspendUser(id);
  }

  @Patch('users/:id')
  async updateUser(@Param('id') id: string, @Body() dto: any) {
    return this.adminService.updateUser(id, dto);
  }

  @Patch('users/:id/payout-access')
  async setUserPayoutMethodAccess(@Param('id') id: string, @Body() dto: any) {
    return this.adminService.setUserPayoutMethodAccess(id, dto);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }

  @Get('users/:id/payment-methods')
  async getUserPaymentMethods(@Param('id') id: string) {
    return this.adminService.getUserPaymentMethods(id);
  }

  @Put('users/:id/payment-methods/:methodId')
  async updateUserPaymentMethod(@Param('id') id: string, @Param('methodId') methodId: string, @Body() dto: any) {
    return this.adminService.updateUserPaymentMethod(id, methodId, dto);
  }

  @Delete('users/:id/payment-methods/:methodId')
  async deleteUserPaymentMethod(@Param('id') id: string, @Param('methodId') methodId: string) {
    return this.adminService.deleteUserPaymentMethod(id, methodId);
  }

  @Get('product-orders')
  async getAssignedProductOrders() {
    return this.adminService.getAssignedProductOrders();
  }

  @Get('users/:id/vehicle-orders')
  async getUserAssignedVehicleOrders(@Param('id') id: string) {
    return this.adminService.getAssignedProductOrders(id);
  }

  @Post('product-orders')
  async assignProductOrder(@Body() dto: any) {
    return this.adminService.assignProductOrder(dto);
  }

  @Post('users/:id/product-orders/preview')
  async previewProductOrders(@Param('id') id: string, @Body() dto: any) {
    return this.adminService.previewProductOrders(id, dto);
  }

  @Put('product-orders/:id/cancel')
  async cancelAssignedProductOrder(@Param('id') id: string) {
    return this.adminService.cancelAssignedProductOrder(id);
  }

  @Put('users/:id/orders/reset')
  async resetUserOrders(@Param('id') id: string) {
    return this.adminService.resetUserOrders(id);
  }

  @Put('users/:id/orders/clear-negative')
  async clearNegativeOrder(@Param('id') id: string) {
    return this.adminService.clearNegativeOrder(id);
  }

  @Get('users/:id/daily-score')
  async getDailyScore(@Param('id') id: string) {
    return this.adminService.getDailyScore(id);
  }

  @Patch('users/:id/daily-score')
  async setDailyScore(@Param('id') id: string, @Body() body: { score: number; note?: string }) {
    return this.adminService.setDailyScore(id, body.score, body.note);
  }

  // ═══════════════════════════════════════════
  // BALANCE / PROFIT / BONUS
  // ═══════════════════════════════════════════

  @Patch('users/:id/balance')
  async adjustBalance(@Param('id') id: string, @Body() body: { amount: number; reason?: string }) {
    return this.adminService.adjustBalance(id, body.amount, body.reason);
  }

  @Patch('users/:id/profit')
  async adjustProfit(@Param('id') id: string, @Body() body: { amount: number; reason?: string }) {
    return this.adminService.adjustProfit(id, body.amount, body.reason);
  }

  @Post('users/:id/bonus')
  async grantBonus(@Param('id') id: string, @Body() body: { amount: number; reason?: string }) {
    return this.adminService.grantBonus(id, body.amount, body.reason);
  }

  @Patch('users/:id/set-balance')
  async setBalance(@Param('id') id: string, @Body() body: { balance: number; reason?: string }) {
    return this.adminService.setBalance(id, body.balance, body.reason);
  }

  @Patch('users/:id/frozen-balance')
  async setFrozenBalance(@Param('id') id: string, @Body() body: { frozenBalance: number; reason?: string }) {
    return this.adminService.setFrozenBalance(id, Number(body.frozenBalance), body.reason);
  }

  // ═══════════════════════════════════════════
  // NOTIFICATIONS
  // ═══════════════════════════════════════════

  @Get('vip-upgrades')
  async getVipUpgrades() {
    return this.adminService.getVipUpgrades();
  }

  @Put('vip-upgrades/:id/approve')
  async approveVipUpgrade(@Param('id') id: string) {
    return this.adminService.approveVipUpgrade(id);
  }

  @Put('vip-upgrades/:id/reject')
  async rejectVipUpgrade(@Param('id') id: string) {
    return this.adminService.rejectVipUpgrade(id);
  }

  @Post('users/:id/notify')
  async notifyUser(
    @Param('id') id: string,
    @Body() body: { title: string; message: string; type?: string },
  ) {
    return this.adminService.notifyUser(id, body.title, body.message, body.type || 'info');
  }

  @Post('notify-all')
  async notifyAll(@Body() body: { title: string; message: string; type?: string }) {
    return this.adminService.notifyAll(body.title, body.message, body.type || 'info');
  }

  // ═══════════════════════════════════════════
  // PLATFORM SETTINGS
  // ═══════════════════════════════════════════

  @Get('platform-settings')
  async getPlatformSettings() {
    return this.adminService.getPlatformSettings();
  }

  @Put('platform-settings')
  async updatePlatformSettings(@Body() dto: any) {
    return this.adminService.updatePlatformSettings(dto);
  }

  @Put('security/credentials')
  async updateAdminCredentials(
    @Req() req: any,
    @Body() dto: { currentPassword?: string; email?: string; newPassword?: string },
  ) {
    return this.adminService.updateAdminCredentials(req.user.sub, dto);
  }

  // ═══════════════════════════════════════════
  // SUPPORT CONTACTS
  // ═══════════════════════════════════════════

  @Get('support-contacts')
  async getSupportContacts() {
    return this.adminService.getSupportContacts();
  }

  @Put('support-contacts')
  async updateSupportContacts(@Body() dto: any) {
    return this.adminService.updateSupportContacts(dto);
  }

  // ═══════════════════════════════════════════
  // WALLETS
  // ═══════════════════════════════════════════

  @Get('wallets')
  async wallets() {
    return this.adminService.getWallets();
  }

  @Post('wallets')
  async addWallet(@Body() dto: any) {
    return this.adminService.addWallet(dto);
  }

  @Put('wallets/:id')
  async updateWallet(@Param('id') id: string, @Body() dto: any) {
    return this.adminService.updateWallet(id, dto);
  }

  @Delete('wallets/:id')
  async deleteWallet(@Param('id') id: string) {
    return this.adminService.deleteWallet(id);
  }

  // ═══════════════════════════════════════════
  // TICKETS
  // ═══════════════════════════════════════════

  @Get('tickets')
  async tickets() {
    return this.adminService.getTickets();
  }

  @Post('tickets')
  async createTicket(@Body() dto: any) {
    return this.adminService.createTicket(dto);
  }

  @Put('tickets/:id/reply')
  async replyTicket(@Param('id') id: string, @Body() body: any) {
    return this.adminService.replyToTicket(id, body.reply);
  }

  @Put('tickets/:id/status')
  async updateTicketStatus(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateTicketStatus(id, body.status);
  }

  @Put('tickets/:id/close')
  async closeTicket(@Param('id') id: string) {
    return this.adminService.closeTicket(id);
  }
}

import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReceiptsService } from './receipts.service';

@Controller('receipts')
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Post('receiptlab/register')
  registerReceiptLabUser(@Body() body: Record<string, any>) {
    return this.receiptsService.registerReceiptLabUser(body);
  }

  @Post('receiptlab/login')
  loginReceiptLabUser(@Body() body: Record<string, any>) {
    return this.receiptsService.loginReceiptLabUser(body);
  }

  @Post('licenses/validate')
  validateLicense(@Body() body: { key: string }) {
    return this.receiptsService.validateLicense(body.key);
  }

  @Post('licenses/activate')
  @UseGuards(JwtAuthGuard)
  activateLicense(@Body() body: { key: string }, @Req() req: any) {
    return this.receiptsService.activateLicense(body.key, req.user);
  }

  @Get('admin/licenses')
  @UseGuards(JwtAuthGuard, AdminGuard)
  listLicenses() {
    return this.receiptsService.listLicenses();
  }

  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, AdminGuard)
  getStats() {
    return this.receiptsService.getStats();
  }

  @Get('admin/receiptlab-users')
  @UseGuards(JwtAuthGuard, AdminGuard)
  listReceiptLabUsers() {
    return this.receiptsService.listReceiptLabUsers();
  }

  @Post('admin/licenses')
  @UseGuards(JwtAuthGuard, AdminGuard)
  createLicense(@Body() body: Record<string, any>) {
    return this.receiptsService.createLicense(body);
  }

  @Patch('admin/licenses/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  updateLicense(@Param('id') id: string, @Body() body: Record<string, any>) {
    return this.receiptsService.updateLicense(id, body);
  }

  @Delete('admin/licenses/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  deleteLicense(@Param('id') id: string) {
    return this.receiptsService.deleteLicense(id);
  }
}

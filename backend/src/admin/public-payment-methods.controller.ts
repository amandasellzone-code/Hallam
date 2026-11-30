import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

// ✅ Route publique — aucun guard JWT ni AdminGuard
// Accessible par tous les users pour afficher les méthodes de dépôt

@Controller('payment-methods')
export class PublicPaymentMethodsController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async getPublicPaymentMethods() {
    return this.adminService.getPublicPaymentMethods();
  }

  @Get('types')
  @UseGuards(JwtAuthGuard)
  async getPublicPayoutMethodTypes(@Req() req: any) {
    return this.adminService.getPublicPayoutMethodTypes(req.user?.sub);
  }
}

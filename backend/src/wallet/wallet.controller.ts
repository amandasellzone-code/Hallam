import { Controller, Delete, Get, Post, Put, Body, Param, UseGuards, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ApproveTransactionDto, DepositDto, WithdrawDto } from './dto/wallet.dto';

@Controller('wallet')
export class WalletController {
  constructor(private walletService: WalletService) {}

  @Get('transactions')
  @UseGuards(JwtAuthGuard)
  async myTransactions(@Req() req: any) {
    return this.walletService.getTransactions(req.user.sub);
  }

  @Get('transactions/all')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async allTransactions() {
    return this.walletService.getAllTransactions();
  }

  @Get('payment-methods')
  @UseGuards(JwtAuthGuard)
  async paymentMethods(@Req() req: any) {
    return this.walletService.getPaymentMethods(req.user.sub);
  }

  @Post('payment-methods')
  @UseGuards(JwtAuthGuard)
  async createPaymentMethod(@Req() req: any, @Body() dto: any) {
    return this.walletService.createPaymentMethod(req.user.sub, dto);
  }

  @Put('payment-methods/:id')
  @UseGuards(JwtAuthGuard)
  async updatePaymentMethod(@Req() req: any, @Param('id') id: string, @Body() dto: any) {
    return this.walletService.updatePaymentMethod(req.user.sub, id, dto);
  }

  @Delete('payment-methods/:id')
  @UseGuards(JwtAuthGuard)
  async deletePaymentMethod(@Req() req: any, @Param('id') id: string) {
    return this.walletService.deletePaymentMethod(req.user.sub, id);
  }

  @Post('deposit')
  @UseGuards(JwtAuthGuard)
  async deposit(@Req() req: any, @Body() dto: DepositDto) {
    return this.walletService.deposit(req.user.sub, dto);
  }

  @Post('deposit-proof')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('proof', {
    limits: { fileSize: 2 * 1024 * 1024 },
  }))
  async uploadDepositProof(@Req() req: any, @UploadedFile() file: any) {
    return this.walletService.uploadDepositProof(req.user.sub, file);
  }

  @Post('withdraw')
  @UseGuards(JwtAuthGuard)
  async withdraw(@Req() req: any, @Body() dto: WithdrawDto) {
    return this.walletService.withdraw(req.user.sub, dto);
  }

  @Put('transactions/:id/approve')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async approve(@Param('id') txId: string, @Body() dto: ApproveTransactionDto) {
    return this.walletService.approveTransaction(txId, dto?.amount, dto?.txHash);
  }

  @Put('transactions/:id/reject')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async reject(@Param('id') txId: string) {
    return this.walletService.rejectTransaction(txId);
  }
}

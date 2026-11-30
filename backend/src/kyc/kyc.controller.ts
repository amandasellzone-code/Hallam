import { Controller, Get, Post, Put, Body, Param, UseGuards, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { KycService } from './kyc.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller('kyc')
export class KycController {
  constructor(private kycService: KycService) {}

  @Post('submit')
  @UseGuards(JwtAuthGuard)
  async submit(@Req() req: any, @Body() dto: any) {
    return this.kycService.submit(req.user.sub, dto);
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async upload(@Req() req: any, @UploadedFile() file: any, @Body() body: any) {
    return this.kycService.uploadDocument(req.user.sub, file, body?.kind);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async myKyc(@Req() req: any) {
    return this.kycService.findByUser(req.user.sub);
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async allKyc() {
    return this.kycService.findAll();
  }

  @Get(':id/documents')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async kycDocuments(@Param('id') kycId: string) {
    return this.kycService.findDocuments(kycId);
  }

  @Put(':id/approve')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async approve(@Param('id') kycId: string) {
    return this.kycService.approve(kycId);
  }

  @Put(':id/reject')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async reject(@Param('id') kycId: string, @Body() body: any) {
    return this.kycService.reject(kycId, body.notes);
  }

  @Put(':id/revoke')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async revoke(@Param('id') kycId: string) {
    return this.kycService.revoke(kycId);
  }
}

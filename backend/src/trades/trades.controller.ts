import { Controller, Get, Post, Put, Body, Param, UseGuards, Req } from '@nestjs/common';
import { TradesService } from './trades.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { BuyTradeDto } from './dto/trade.dto';

@Controller('trades')
export class TradesController {
  constructor(private tradesService: TradesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async myTrades(@Req() req: any) {
    return this.tradesService.findByUser(req.user.sub);
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async allTrades() {
    return this.tradesService.findAll();
  }

  @Get('assigned-orders')
  @UseGuards(JwtAuthGuard)
  async myAssignedOrders(@Req() req: any) {
    return this.tradesService.findAssignedOrdersByUser(req.user.sub);
  }

  @Get('sequence-preview')
  @UseGuards(JwtAuthGuard)
  async previewSequence(@Req() req: any) {
    return this.tradesService.previewSequence(req.user.sub);
  }

  @Post('buy')
  @UseGuards(JwtAuthGuard)
  async buy(@Req() req: any, @Body() dto: BuyTradeDto) {
    return this.tradesService.buy(req.user.sub, dto);
  }

  @Post(':id/fulfill')
  @UseGuards(JwtAuthGuard)
  async fulfill(@Req() req: any, @Param('id') tradeId: string) {
    return this.tradesService.fulfill(req.user.sub, tradeId);
  }

  @Put(':id/approve')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async approve(@Param('id') tradeId: string) {
    return this.tradesService.approveFulfillment(tradeId);
  }
}

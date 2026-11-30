import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { TrainingService } from './training.service';
import { MentorDto, MentorPayoutDto } from './training.dto';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class TrainingCodeLoginDto {
  @IsString() @MinLength(1) @MaxLength(80) code: string;
}

@Controller('training')
@UseGuards(JwtAuthGuard)
export class TrainingController {
  constructor(private service: TrainingService) {}
  private studentId(req: any) { return req.user.trainingStudentId || req.user.sub; }
  @Get('status') @Header('Cache-Control', 'no-store') status(@Req() req: any) { return this.service.status(this.studentId(req)); }
  @Get('mentors') catalog() { return this.service.catalog(); }
  @Post('sessions/:id/cancel') cancel(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.cancel(id, this.studentId(req)); }
  @Post('mentors/:id/request') request(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.request(this.studentId(req), id); }
  @Post('sessions/:id/close') close(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.change(id, 'close', this.studentId(req)); }
}

@Controller('training-auth')
export class TrainingAuthController {
  constructor(private service: TrainingService) {}
  @Post('login') @Header('Cache-Control', 'no-store') login(@Body() body: TrainingCodeLoginDto) { return this.service.loginWithCode(body.code); }
}

@Controller('admin/training')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminTrainingController {
  constructor(private service: TrainingService) {}
  @Get('mentors') catalog() { return this.service.catalog(true); }
  @Post('mentors') create(@Body() dto: MentorDto) { return this.service.saveMentor(dto); }
  @Put('mentors/:id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MentorDto) { return this.service.saveMentor(dto, id); }
  @Get('pending-count') @Header('Cache-Control', 'no-store') pendingCount() { return this.service.pendingCount(); }
  @Get('sessions') @Header('Cache-Control', 'no-store') sessions() { return this.service.sessions(); }
  @Post('sessions/:id/approve') approve(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.change(id, 'approve', req.user.sub, true); }
  @Post('sessions/:id/reject') reject(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.change(id, 'reject', req.user.sub, true); }
  @Post('sessions/:id/close') close(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.change(id, 'close', req.user.sub, true); }
  @Post('sessions/:id/reset') reset(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) { return this.service.change(id, 'reset', req.user.sub, true); }
  @Get('mentors/:id/payouts') payouts(@Param('id', ParseUUIDPipe) id: string) { return this.service.payouts(id); }
  @Post('mentors/:id/payouts') createPayout(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MentorPayoutDto) { return this.service.payouts(id, dto); }
  @Get('payouts') globalPayouts() { return this.service.globalPayouts(); }
  @Post('payouts') addGlobalPayout(@Body() dto: MentorPayoutDto) { return this.service.globalPayouts(dto); }
}

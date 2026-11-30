import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CareersService } from './careers.service';
import { CareerApplicationDto, CareerJobDto } from './careers.dto';

@Controller('careers')
export class CareersController {
  constructor(private readonly careers: CareersService) {}

  @Get('jobs') @Header('Cache-Control', 'no-store')
  jobs() { return this.careers.jobs(); }

  @Get('jobs/:slug') @Header('Cache-Control', 'no-store')
  job(@Param('slug') slug: string) { return this.careers.job(slug); }

  @Post('jobs/:slug/apply')
  apply(@Param('slug') slug: string, @Body() body: CareerApplicationDto) { return this.careers.apply(slug, body); }

  @Get('admin/jobs') @UseGuards(JwtAuthGuard, AdminGuard) @Header('Cache-Control', 'no-store')
  adminJobs() { return this.careers.jobs(true); }

  @Post('admin/jobs') @UseGuards(JwtAuthGuard, AdminGuard)
  createJob(@Body() body: CareerJobDto) { return this.careers.saveJob(body); }

  @Put('admin/jobs/:id') @UseGuards(JwtAuthGuard, AdminGuard)
  saveJob(@Param('id', ParseUUIDPipe) id: string, @Body() body: CareerJobDto) { return this.careers.saveJob(body, id); }

  @Get('admin/resumes/:id') @UseGuards(JwtAuthGuard, AdminGuard) @Header('Cache-Control', 'no-store')
  resume(@Param('id', ParseUUIDPipe) id: string) { return this.careers.downloadResume(id); }

  @Get('admin/emails') @UseGuards(JwtAuthGuard, AdminGuard) @Header('Cache-Control', 'no-store')
  emails() { return this.careers.emailStatus(); }

  @Post('admin/emails/:id/retry') @UseGuards(JwtAuthGuard, AdminGuard)
  retry(@Param('id', ParseUUIDPipe) id: string) { return this.careers.retryEmail(id); }
}

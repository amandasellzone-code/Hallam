import { Body, Controller, Get, Header, Put, UseGuards } from '@nestjs/common';
import { IsBoolean, IsInt, IsObject, Min } from 'class-validator';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SiteContentService } from './site-content.service';

export class SaveSiteContentDto {
  @IsInt() @Min(0) revision!: number;
  @IsObject() content!: object;
  @IsBoolean() publish!: boolean;
}
@Controller('careers')
export class SiteContentController {
  constructor(private readonly content: SiteContentService) {}
  @Get('site-content') @Header('Cache-Control', 'no-store')
  publicContent() { return this.content.read(); }
  @Get('admin/site-content') @UseGuards(JwtAuthGuard, AdminGuard) @Header('Cache-Control', 'no-store')
  adminContent() { return this.content.read(true); }
  @Put('admin/site-content') @UseGuards(JwtAuthGuard, AdminGuard)
  save(@Body() body: SaveSiteContentDto) { return this.content.save(body.revision, body.content, body.publish); }
}

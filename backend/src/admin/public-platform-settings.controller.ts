import { Controller, Get } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller('platform-settings')
export class PublicPlatformSettingsController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async getPublicPlatformSettings() {
    return this.adminService.getPlatformSettings();
  }
}

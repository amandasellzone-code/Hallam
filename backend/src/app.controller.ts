import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return {
      ok: true,
      service: 'marketflow-api',
      status: 'online',
    };
  }

  @Get('health')
  health() {
    return {
      ok: true,
      service: 'marketflow-api',
      status: 'online',
      timestamp: new Date().toISOString(),
    };
  }
}

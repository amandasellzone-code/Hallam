import { Controller, Delete, Post, Body, Get, Put, Query, UseGuards, Req, Res, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TwoFactorService } from './two-factor.service';
import { RequestPasswordChangeDto, RequestPasswordResetDto } from './dto/password-change.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateSecurityContactDto } from './dto/security-contact.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private twoFactorService: TwoFactorService,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    return result;
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    const cookieName = result.user.isAdmin ? 'admin_refresh_token' : 'refresh_token';
    res.cookie(cookieName, result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 3600 * 1000,
    });
    return { accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user };
  }

  @Get('admin-env-status')
  async adminEnvStatus(@Query('email') email?: string) {
    return this.authService.adminEnvStatus(email);
  }

  @Post('refresh')
  async refresh(@Req() req: any, @Body() body: any, @Query('admin') admin?: string) {
    const refreshToken = admin === '1'
      ? req.cookies?.admin_refresh_token
      : req.cookies?.refresh_token;
    const token = refreshToken || body?.refreshToken;
    if (!token) throw new UnauthorizedException();
    return this.authService.refresh(token);
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refresh_token');
    res.clearCookie('admin_refresh_token');
    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: any) {
    return this.authService.me(req.user.sub);
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.sub, dto);
  }

  @Post('profile/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('avatar', {
    limits: { fileSize: 900 * 1024 },
  }))
  async uploadAvatar(@Req() req: any, @UploadedFile() file: any) {
    return this.authService.updateAvatarFromUpload(req.user.sub, file);
  }

  @Put('security/contact')
  @UseGuards(JwtAuthGuard)
  async updateSecurityContact(@Req() req: any, @Body() dto: UpdateSecurityContactDto) {
    return this.authService.updateSecurityContact(req.user.sub, dto);
  }

  @Delete('account')
  @UseGuards(JwtAuthGuard)
  async deleteAccount(@Req() req: any, @Body() dto: any, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.deleteAccount(req.user.sub, dto?.password);
    res.clearCookie('refresh_token');
    res.clearCookie('admin_refresh_token');
    return result;
  }

  @Post('password-change/request')
  @UseGuards(JwtAuthGuard)
  async requestPasswordChange(@Req() req: any, @Body() dto: RequestPasswordChangeDto) {
    return this.authService.requestPasswordChange(req.user.sub, dto);
  }

  @Get('password-change/confirm')
  async confirmPasswordChange(@Query('token') token: string) {
    return this.authService.confirmPasswordChange(token);
  }

  @Post('password-reset/request')
  async requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.authService.requestPasswordReset(dto);
  }

  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  async setupTwoFactor(@Req() req: any) {
    return this.twoFactorService.setup(req.user.sub);
  }

  @Post('2fa/enable')
  @UseGuards(JwtAuthGuard)
  async enableTwoFactor(@Req() req: any, @Body() body: any) {
    return this.twoFactorService.enable(req.user.sub, body.code);
  }

  @Post('2fa/verify')
  @UseGuards(JwtAuthGuard)
  async verifyTwoFactor(@Req() req: any, @Body() body: any) {
    return this.twoFactorService.verify(req.user.sub, body.code);
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  async disableTwoFactor(@Req() req: any, @Body() body: any) {
    return this.twoFactorService.disable(req.user.sub, body.code);
  }
}

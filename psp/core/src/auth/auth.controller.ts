import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { MfaSetupDto, MfaVerifyDto } from './dto/mfa.dto.js';
import { JwtAuthGuard, type PortalJwtUser } from './guards/jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // Prva prijava: obavezna promena privremene lozinke
  @Post('change-password')
  @HttpCode(200)
  changePassword(@Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(dto);
  }

  @Post('mfa/setup')
  @HttpCode(200)
  mfaSetup(@Body() dto: MfaSetupDto) {
    return this.authService.mfaSetup(dto);
  }

  @Post('mfa/verify')
  @HttpCode(200)
  mfaVerify(@Body() dto: MfaVerifyDto) {
    return this.authService.mfaVerify(dto);
  }

  // Ko sam ja? Radi samo sa pravim (full) tokenom
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: PortalJwtUser) {
    return user;
  }
}
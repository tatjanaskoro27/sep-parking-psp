import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CurrentCustomer } from '../auth/current-customer.decorator.js';
import {
  CustomerJwtGuard,
  type CustomerJwt,
} from '../auth/customer-jwt.guard.js';
import { CustomerAuthService } from './customer-auth.service.js';
import { CustomerLoginDto } from './dto/login.dto.js';

// Prijava klijenata banke (mobilna aplikacija)
@Controller('customer-auth')
export class CustomerAuthController {
  constructor(private readonly service: CustomerAuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: CustomerLoginDto) {
    return this.service.login(dto);
  }

  @Get('me')
  @UseGuards(CustomerJwtGuard)
  me(@CurrentCustomer() customer: CustomerJwt) {
    return this.service.me(customer.sub);
  }
}
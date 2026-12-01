import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { CustomerLoginDto } from './dto/login.dto.js';

@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: CustomerLoginDto) {
    const customer = await this.prisma.bankCustomer.findUnique({
      where: { username: dto.username.toLowerCase() },
    });
    if (
      !customer ||
      !(await bcrypt.compare(dto.password, customer.passwordHash))
    ) {
      throw new UnauthorizedException('Pogrešno korisničko ime ili lozinka');
    }

    const accessToken = await this.jwt.signAsync({
      sub: customer.id,
      username: customer.username,
    });
    return { accessToken, fullName: customer.fullName };
  }

  // Ime i računi prijavljenog klijenta (za početni ekran aplikacije)
  async me(customerId: string) {
    const customer = await this.prisma.bankCustomer.findUnique({
      where: { id: customerId },
      include: { accounts: true },
    });
    if (!customer) {
      throw new UnauthorizedException();
    }
    return {
      fullName: customer.fullName,
      accounts: customer.accounts.map((a) => ({
        accountNumber: a.accountNumber,
        currency: a.currency,
        balance: a.balance.toFixed(2),
        reserved: a.reserved.toFixed(2),
      })),
    };
  }
}
import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';

// PCI DSS 8.3.4: zaključavanje posle najviše 10 pogrešnih pokušaja, na bar 30 minuta
const MAX_FAILED_LOGINS = 10;
const LOCK_MINUTES = 30;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.portalUser.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('Pogrešan email ili lozinka');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException(
        'Nalog je privremeno zaključan zbog previše pogrešnih pokušaja',
      );
    }

    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordOk) {
      const failed = user.failedLoginCount + 1;
      const lock = failed >= MAX_FAILED_LOGINS;
      await this.prisma.portalUser.update({
        where: { id: user.id },
        data: {
          failedLoginCount: lock ? 0 : failed,
          lockedUntil: lock
            ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000)
            : null,
        },
      });
      throw new UnauthorizedException('Pogrešan email ili lozinka');
    }

    await this.prisma.portalUser.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });

    // Lozinka je tačna, ali to je tek PRVI korak.
    // Dajemo privremeni "mfa" token (važi 5 min) – pravi token se dobija
    // tek posle 6-cifrenog koda iz Authenticator aplikacije (korak 3).
    const mfaToken = await this.jwt.signAsync(
      { sub: user.id, stage: 'mfa' },
      { expiresIn: 5 * 60 },
    );

    return {
      mfaToken,
      mfaSetupRequired: !user.mfaEnabled, // true = korisnik još nije povezao telefon
    };
  }
}
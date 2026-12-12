import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { MfaSetupDto, MfaVerifyDto } from './dto/mfa.dto.js';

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
      // true = prva prijava sa privremenom lozinkom → prvo promena lozinke
      passwordChangeRequired: user.mustChangePassword,
      mfaSetupRequired: !user.mfaEnabled, // true = korisnik još nije povezao telefon
    };
  }

  // Prva prijava: korisnik menja privremenu lozinku koju mu je dao super admin.
  // Dozvoljeno samo sa privremenim tokenom iz login-a (znači da zna staru lozinku).
  async changePassword(dto: ChangePasswordDto) {
    const user = await this.userFromMfaToken(dto.mfaToken);

    if (!user.mustChangePassword) {
      throw new ForbiddenException('Promena lozinke nije potrebna');
    }
    if (await bcrypt.compare(dto.newPassword, user.passwordHash)) {
      throw new BadRequestException(
        'Nova lozinka mora biti različita od privremene',
      );
    }

    await this.prisma.portalUser.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.newPassword, 12),
        mustChangePassword: false,
        passwordChangedAt: new Date(),
      },
    });

    return { mfaSetupRequired: !user.mfaEnabled };
  }

  // Dok lozinka nije promenjena, ne pušta dalje (MFA i Dashboard)
  private ensurePasswordChanged(user: { mustChangePassword: boolean }) {
    if (user.mustChangePassword) {
      throw new ForbiddenException('Prvo promeni privremenu lozinku');
    }
  }

  // Proverava privremeni token iz login-a i vraća korisnika
  private async userFromMfaToken(mfaToken: string) {
    let payload: { sub: string; stage: string };
    try {
      payload = await this.jwt.verifyAsync(mfaToken);
    } catch {
      throw new UnauthorizedException('Prijava je istekla, prijavi se ponovo');
    }
    if (payload.stage !== 'mfa') {
      throw new UnauthorizedException('Pogrešan token');
    }

    const user = await this.prisma.portalUser.findUnique({
      where: { id: payload.sub },
    });
    if (!user || !user.active) {
      throw new UnauthorizedException('Korisnik ne postoji');
    }
    return user;
  }

  // Prvi put: napravi tajnu i QR kod koji se skenira Google Authenticator-om
  async mfaSetup(dto: MfaSetupDto) {
    const user = await this.userFromMfaToken(dto.mfaToken);
    this.ensurePasswordChanged(user);

    if (user.mfaEnabled) {
      throw new ForbiddenException('MFA je već podešen');
    }

    const secret = authenticator.generateSecret();
    await this.prisma.portalUser.update({
      where: { id: user.id },
      data: { mfaSecret: secret }, // TODO (KO bezbednost): čuvati šifrovano
    });

    const otpauthUrl = authenticator.keyuri(user.email, 'SEP PSP', secret);
    const qrCode = await QRCode.toDataURL(otpauthUrl);

    return {
      qrCode, // slika (data:image/png;base64,...) za <img src=...>
      secret, // za ručni unos u aplikaciju ako skeniranje ne radi
    };
  }

  // Provera 6-cifrenog koda → pravi token za Dashboard
  async mfaVerify(dto: MfaVerifyDto) {
    const user = await this.userFromMfaToken(dto.mfaToken);
    this.ensurePasswordChanged(user);

    if (!user.mfaSecret) {
      throw new ForbiddenException('Prvo podesi MFA');
    }

    const codeOk = authenticator.verify({
      token: dto.code,
      secret: user.mfaSecret,
    });
    if (!codeOk) {
      throw new UnauthorizedException('Pogrešan kod');
    }

    await this.prisma.portalUser.update({
      where: { id: user.id },
      data: { mfaEnabled: true, lastLoginAt: new Date() },
    });

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      clientId: user.clientId,
      stage: 'full',
    });

    return { accessToken, role: user.role };
  }
}
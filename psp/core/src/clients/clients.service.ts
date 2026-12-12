import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateClientUserDto } from './dto/create-client-user.dto.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { CreateMerchantDto } from './dto/create-merchant.dto.js';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  // Svi klijenti sa svojim prodavcima (BEZ heša API ključa!)
  findAll() {
    return this.prisma.client.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        merchants: {
          select: {
            id: true,
            merchantId: true,
            name: true,
            status: true,
            apiKeyPrefix: true,
            createdAt: true,
          },
        },
        users: { select: { id: true, email: true, role: true } },
      },
    });
  }

  create(dto: CreateClientDto) {
    return this.prisma.client.create({
      data: { name: dto.name, contactEmail: dto.contactEmail.toLowerCase() },
    });
  }

  private async findClientOrFail(clientId: string) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
    });
    if (!client) {
      throw new NotFoundException('Klijent ne postoji');
    }
    return client;
  }

  async createMerchant(clientId: string, dto: CreateMerchantDto) {
    await this.findClientOrFail(clientId);

    // API ključ: psp_<prefiks>_<tajna>. Čuvamo samo prefiks (za pretragu)
    // i SHA-256 heš. Pun ključ se vraća SAMO OVAJ JEDAN PUT.
    const prefix = randomBytes(4).toString('hex');
    const apiKey = `psp_${prefix}_${randomBytes(24).toString('hex')}`;
    const apiKeyHash = createHash('sha256').update(apiKey).digest('hex');

    const methods = await this.prisma.paymentMethod.findMany({
      where: { code: { in: dto.methodCodes }, enabled: true },
    });

    const merchant = await this.prisma.merchant.create({
      data: {
        clientId,
        merchantId: `MRC-${randomBytes(4).toString('hex').toUpperCase()}`,
        name: dto.name,
        bankMerchantId: dto.bankMerchantId || null,
        apiKeyPrefix: prefix,
        apiKeyHash,
        webhookUrl: dto.webhookUrl,
        successUrl: dto.successUrl,
        failedUrl: dto.failedUrl,
        errorUrl: dto.errorUrl,
        methods: {
          create: methods.map((m: { id: string }) => ({
            paymentMethodId: m.id,
          })),
        },
      },
    });

    return {
      id: merchant.id,
      merchantId: merchant.merchantId,
      name: merchant.name,
      apiKey, // prikazati korisniku jednom – posle se ne može videti
    };
  }

  // Nalog za portal za korisnika klijenta (npr. parking firma)
  async createUser(clientId: string, dto: CreateClientUserDto) {
    await this.findClientOrFail(clientId);
    const email = dto.email.toLowerCase();

    const existing = await this.prisma.portalUser.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('Korisnik sa ovim email-om već postoji');
    }

    const user = await this.prisma.portalUser.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(dto.password, 12),
        role: 'CLIENT_ADMIN',
        clientId,
        mustChangePassword: true, // lozinka od super admina je privremena
      },
    });
    return { id: user.id, email: user.email, role: user.role };
  }
}
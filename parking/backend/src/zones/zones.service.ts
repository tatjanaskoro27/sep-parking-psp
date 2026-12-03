import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculatePrice, PricingError } from './pricing.js';

@Injectable()
export class ZonesService {
  constructor(private readonly prisma: PrismaService) {}

  // Sve aktivne zone sa pravilima i cenovnikom (za izbor u aplikaciji)
  async findAll() {
    const zones = await this.prisma.zone.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      include: {
        billingHours: { orderBy: [{ dayOfWeek: 'asc' }, { startMinute: 'asc' }] },
        priceRules: { orderBy: { startMinute: 'asc' } },
      },
    });
    return zones.map((z) => ({
      ...z,
      priceRules: z.priceRules.map((r) => ({
        ...r,
        pricePerHour: r.pricePerHour.toFixed(2),
      })),
    }));
  }

  // Koliko košta parking u zoni za dato trajanje, počev od "sada"
  async quote(zoneId: string, durationMin: number, start = new Date()) {
    const zone = await this.prisma.zone.findFirst({
      where: { id: zoneId, active: true },
      include: { billingHours: true, priceRules: true },
    });
    if (!zone) {
      throw new NotFoundException('Zona ne postoji');
    }

    try {
      const price = calculatePrice(
        {
          timezone: zone.timezone,
          minDurationMin: zone.minDurationMin,
          maxDurationMin: zone.maxDurationMin,
          durationStepMin: zone.durationStepMin,
          billingHours: zone.billingHours,
          priceRules: zone.priceRules.map((r) => ({
            dayOfWeek: r.dayOfWeek,
            startMinute: r.startMinute,
            endMinute: r.endMinute,
            pricePerHour: r.pricePerHour.toFixed(2),
          })),
        },
        start,
        durationMin,
      );

      return {
        zoneId: zone.id,
        zoneName: zone.name,
        durationMin,
        startAt: start,
        endAt: new Date(start.getTime() + durationMin * 60_000),
        currency: zone.currency,
        ...price,
      };
    } catch (error) {
      if (error instanceof PricingError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
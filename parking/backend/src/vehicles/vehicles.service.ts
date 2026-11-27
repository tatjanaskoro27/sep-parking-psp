import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateVehicleDto } from './dto/create-vehicle.dto.js';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  // "ns 123-ab" → "NS123AB", da se ista tablica ne bi unela dvaput
  private normalizePlate(plate: string) {
    return plate.toUpperCase().replace(/[\s-]/g, '');
  }

  findAll(userId: string) {
    return this.prisma.vehicle.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreateVehicleDto) {
    const plate = this.normalizePlate(dto.plate);

    const existing = await this.prisma.vehicle.findUnique({
      where: { userId_plate: { userId, plate } },
    });

    if (existing && !existing.deletedAt) {
      throw new ConflictException('Ovo vozilo je već dodato');
    }

    if (existing) {
      // vozilo je ranije obrisano → samo ga vraćamo
      return this.prisma.vehicle.update({
        where: { id: existing.id },
        data: { deletedAt: null, label: dto.label },
      });
    }

    return this.prisma.vehicle.create({
      data: { userId, plate, label: dto.label },
    });
  }

  async remove(userId: string, id: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!vehicle) {
      throw new NotFoundException('Vozilo ne postoji');
    }

    // Soft delete: istorija parkiranja mora da ostane
    await this.prisma.vehicle.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
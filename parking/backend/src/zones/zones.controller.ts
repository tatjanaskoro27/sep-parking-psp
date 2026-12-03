import { Controller, Get, Param, ParseIntPipe, ParseUUIDPipe, Query } from '@nestjs/common';
import { ZonesService } from './zones.service.js';

// Javne rute: zone i cene može da vidi i neprijavljen korisnik
@Controller('zones')
export class ZonesController {
  constructor(private readonly service: ZonesService) {}

  // GET /api/zones
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // GET /api/zones/:id/quote?durationMin=60 → cena pre plaćanja
  @Get(':id/quote')
  quote(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('durationMin', ParseIntPipe) durationMin: number,
  ) {
    return this.service.quote(id, durationMin);
  }
}
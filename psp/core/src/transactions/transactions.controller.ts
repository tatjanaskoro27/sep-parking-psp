import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentMerchant,
  type ApiMerchant,
} from '../auth/decorators/current-merchant.decorator.js';
import { ApiKeyGuard } from '../auth/guards/api-key.guard.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { TransactionsService } from './transactions.service.js';

// API za sisteme prodavaca (parking, webshop...) – zaštićen API ključem
@Controller('transactions')
@UseGuards(ApiKeyGuard)
export class TransactionsController {
  constructor(private readonly service: TransactionsService) {}

  @Post()
  create(
    @CurrentMerchant() merchant: ApiMerchant,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.service.create(merchant, dto);
  }

  @Get(':id')
  findOne(
    @CurrentMerchant() merchant: ApiMerchant,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.findOne(merchant, id);
  }
}
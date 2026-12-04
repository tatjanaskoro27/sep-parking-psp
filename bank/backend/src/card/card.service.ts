import {
    BadRequestException,
    ConflictException,
    GoneException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { PspNotifierService } from '../qr/psp-notifier.service.js';
import {
    cardHmac,
    isExpired,
    luhnValid,
    parseExpiry,
    sameHash,
} from './card-utils.js';
import { CardPayDto } from './dto/card-pay.dto.js';

// "Petar  Petrović" → "PETAR PETROVIC" (ime na kartici poredimo bez obzira na mala/velika slova)
const normalizeName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'dj')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();

@Injectable()
export class CardService {
  private readonly logger = new Logger(CardService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pspNotifier: PspNotifierService,
  ) {}

  // Kupac je poslao formu sa PAYMENT_URL stranice
  async pay(urlToken: string, dto: CardPayDto) {
    // 1) Provera formata – greška u kucanju NE troši jedini pokušaj
    const pan = dto.pan.replace(/\s/g, '');
    if (!luhnValid(pan)) {
      throw new BadRequestException('Broj kartice nije ispravan');
    }
    const expiry = parseExpiry(dto.expiry);
    if (!expiry) {
      throw new BadRequestException('Datum mora biti u formatu MM/YY');
    }
    if (isExpired(expiry)) {
      throw new BadRequestException('Kartica je istekla');
    }

    // 2) Forma važi samo za jednu transakciju, ograničeno vreme
    const request = await this.prisma.paymentRequest.findUnique({
      where: { urlToken },
      include: { merchant: true },
    });
    if (!request || request.method !== 'CARD') {
      throw new NotFoundException('Zahtev za plaćanje ne postoji');
    }
    if (request.status !== 'CREATED') {
      throw new ConflictException('Ova forma je već iskorišćena');
    }
    if (request.expiresAt < new Date()) {
      await this.prisma.paymentRequest.update({
        where: { id: request.id },
        data: { status: 'EXPIRED' },
      });
      throw new GoneException('Vreme za plaćanje je isteklo');
    }
    // Iznos uzimamo iz baze, nikad iz forme (spec: iznos nije moguće izmeniti)
    const amount = request.rsdAmount;
    if (!amount) {
      throw new BadRequestException('Zahtev nema iznos u dinarima');
    }

    // 3) Da li kartica postoji i da li se poklapaju datum, CVV i ime
    const card = await this.prisma.card.findUnique({
      where: { panHash: cardHmac(pan) },
    });
    const cardOk =
      card &&
      card.expiryMonth === expiry.month &&
      card.expiryYear === expiry.year &&
      sameHash(card.cvvHash, cardHmac(`${pan}:${dto.cvv}`)) &&
      normalizeName(card.holderName) === normalizeName(dto.holderName);
    const payerAccountId = card && cardOk ? card.accountId : null;

    const bankTx = await this.prisma.$transaction(async (tx) => {
      // "Zauzmi" formu: uspeva samo ako je još CREATED → samo JEDAN pokušaj,
      // i dva istovremena slanja iste forme ne mogu oba da prođu
      const claimed = await tx.paymentRequest.updateMany({
        where: { id: request.id, status: 'CREATED' },
        data: { status: 'COMPLETED' },
      });
      if (claimed.count === 0) {
        throw new ConflictException('Ova forma je već iskorišćena');
      }

      let declineReason: string | null = null;
      if (!payerAccountId) {
        declineReason = 'Podaci kartice nisu ispravni';
      } else {
        // Rezervacija u JEDNOJ naredbi: skida samo ako ima dovoljno (spec. slučaj 8)
        const debited = await tx.account.updateMany({
          where: { id: payerAccountId, balance: { gte: amount } },
          data: {
            balance: { decrement: amount },
            reserved: { increment: amount },
          },
        });
        if (debited.count === 0) {
          declineReason = 'Nedovoljno sredstava';
        }
      }

      return tx.bankTransaction.create({
        data: {
          globalTransactionId: `GTX-${randomBytes(10).toString('hex').toUpperCase()}`,
          paymentRequestId: request.id,
          payerAccountId,
          payeeAccountId: request.merchant.accountId,
          amount,
          status: declineReason ? 'DECLINED' : 'RESERVED',
          declineReason,
          cardLast4: pan.slice(-4),
        },
      });
    });

    const status = bankTx.status === 'RESERVED' ? 'SUCCESS' : 'FAILED';

    // Evidencija – samo poslednje 4 cifre, nikad ceo broj ili CVV
    this.logger.log(
      `Kartica *${pan.slice(-4)} → ${status} (${request.paymentId}, ${amount.toFixed(2)} RSD)`,
    );

    // Javi PSP-u (posle commit-a)
    await this.pspNotifier.notify({
      paymentId: request.paymentId,
      merchantId: request.merchant.merchantId,
      stan: request.stan,
      pspTimestamp: request.pspTimestamp,
      status,
      globalTransactionId: bankTx.globalTransactionId,
      acquirerTimestamp: bankTx.acquirerTimestamp,
    });

    return {
      status,
      message:
        status === 'SUCCESS'
          ? 'Plaćanje uspešno'
          : (bankTx.declineReason ?? 'Plaćanje odbijeno'),
      paymentId: request.paymentId,
    };
  }
}
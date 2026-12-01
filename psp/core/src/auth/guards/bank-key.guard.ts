import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

// Samo banka sme da javlja rezultat plaćanja.
// Banka šalje zaglavlje X-Bank-Key sa ključem koji znaju samo PSP i banka.
@Injectable()
export class BankKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const received = Buffer.from(String(request.headers['x-bank-key'] ?? ''));
    const expected = Buffer.from(process.env.BANK_API_KEY ?? '');

    if (
      expected.length === 0 ||
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      throw new UnauthorizedException('Nepoznata banka');
    }
    return true;
  }
}
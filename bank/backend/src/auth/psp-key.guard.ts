import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

// Samo PSP sme da kreira zahteve za plaćanje.
// PSP šalje zaglavlje X-Psp-Key sa tajnim ključem koji znaju samo PSP i banka.
@Injectable()
export class PspKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const received = Buffer.from(String(request.headers['x-psp-key'] ?? ''));
    const expected = Buffer.from(process.env.PSP_API_KEY ?? '');

    if (
      expected.length === 0 ||
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      throw new UnauthorizedException('Nepoznat PSP');
    }
    return true;
  }
}
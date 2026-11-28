import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';

// Za SISTEME prodavaca (npr. parking bekend), ne za ljude.
// Zahtev mora imati zaglavlje:  Authorization: ApiKey psp_<prefiks>_<tajna>
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];
    const [type, apiKey] = header?.split(' ') ?? [];

    if (type !== 'ApiKey' || !apiKey) {
      throw new UnauthorizedException('Nedostaje API ključ');
    }

    const [psp, prefix] = apiKey.split('_');
    if (psp !== 'psp' || !prefix) {
      throw new UnauthorizedException('Neispravan API ključ');
    }

    // Prefiks nam kaže KOJI prodavac je u pitanju (brza pretraga)...
    const merchant = await this.prisma.merchant.findUnique({
      where: { apiKeyPrefix: prefix },
    });

    // ...a heš proverava da je ključ ZAISTA njegov.
    // timingSafeEqual: poređenje traje isto bez obzira gde se razlikuju,
    // pa napadač ne može da pogađa ključ mereći vreme odgovora.
    const hash = createHash('sha256').update(apiKey).digest();
    if (
      !merchant ||
      merchant.status !== 'ACTIVE' ||
      !timingSafeEqual(hash, Buffer.from(merchant.apiKeyHash, 'hex'))
    ) {
      throw new UnauthorizedException('Neispravan API ključ');
    }

    request.merchant = merchant;
    return true;
  }
}
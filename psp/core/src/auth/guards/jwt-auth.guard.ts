import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface PortalJwtUser {
  sub: string; // id korisnika
  email: string;
  role: 'SUPER_ADMIN' | 'CLIENT_ADMIN';
  clientId: string | null;
  stage: 'full';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];
    const [type, token] = header?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Nedostaje token');
    }

    let payload: PortalJwtUser;
    try {
      payload = await this.jwt.verifyAsync<PortalJwtUser>(token);
    } catch {
      throw new UnauthorizedException('Token nije ispravan ili je istekao');
    }

    // mfaToken (stage "mfa") NE sme da otvori zaštićene rute
    if (payload.stage !== 'full') {
      throw new UnauthorizedException('Potrebna je MFA potvrda');
    }

    request.user = payload;
    return true;
  }
}
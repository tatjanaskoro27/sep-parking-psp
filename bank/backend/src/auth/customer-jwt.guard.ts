import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface CustomerJwt {
  sub: string; // id klijenta banke
  username: string;
}

// Za mobilnu aplikaciju: pušta samo prijavljenog klijenta banke
@Injectable()
export class CustomerJwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers['authorization'];
    const [type, token] = header?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Nedostaje token');
    }
    try {
      request.customer = await this.jwt.verifyAsync<CustomerJwt>(token);
    } catch {
      throw new UnauthorizedException('Prijava je istekla');
    }
    return true;
  }
}
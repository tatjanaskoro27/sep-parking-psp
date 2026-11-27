import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { PortalJwtUser } from './jwt-auth.guard.js';

// Proverava da li korisnik ima ulogu iz @Roles(...). Ide POSLE JwtAuthGuard-a.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<PortalJwtUser['role'][]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles) {
      return true; // ruta nema @Roles → dovoljno je biti prijavljen
    }

    const user: PortalJwtUser = context.switchToHttp().getRequest().user;
    if (!roles.includes(user.role)) {
      throw new ForbiddenException('Nemaš pravo pristupa');
    }
    return true;
  }
}
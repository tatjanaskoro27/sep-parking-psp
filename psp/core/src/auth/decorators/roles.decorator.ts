import { SetMetadata } from '@nestjs/common';
import type { PortalJwtUser } from '../guards/jwt-auth.guard.js';

export const ROLES_KEY = 'roles';

// @Roles('SUPER_ADMIN') iznad rute = samo ta uloga sme
export const Roles = (...roles: PortalJwtUser['role'][]) =>
  SetMetadata(ROLES_KEY, roles);
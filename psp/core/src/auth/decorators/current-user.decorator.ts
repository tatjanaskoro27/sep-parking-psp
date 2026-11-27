import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { PortalJwtUser } from '../guards/jwt-auth.guard.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): PortalJwtUser => {
    return context.switchToHttp().getRequest().user;
  },
);
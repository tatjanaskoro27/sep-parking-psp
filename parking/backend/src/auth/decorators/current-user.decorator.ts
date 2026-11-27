import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtUser } from '../guards/jwt-auth.guard.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtUser => {
    return context.switchToHttp().getRequest().user;
  },
);
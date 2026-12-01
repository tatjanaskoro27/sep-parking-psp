import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { CustomerJwt } from './customer-jwt.guard.js';

export const CurrentCustomer = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CustomerJwt => {
    return context.switchToHttp().getRequest().customer;
  },
);
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface ApiMerchant {
  id: string;
  merchantId: string;
  name: string;
}

export const CurrentMerchant = createParamDecorator(
  (_data: unknown, context: ExecutionContext): ApiMerchant => {
    return context.switchToHttp().getRequest().merchant;
  },
);
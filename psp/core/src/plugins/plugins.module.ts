import { Module } from '@nestjs/common';
import { BankPlugin } from './bank/bank.plugin.js';
import { PAYMENT_PLUGINS } from './payment-plugin.interface.js';

// Ovde se registruju svi plug-inovi. Kasnije: PayPalPlugin, CryptoPlugin...
@Module({
  providers: [
    BankPlugin,
    {
      provide: PAYMENT_PLUGINS,
      useFactory: (bank: BankPlugin) => [bank],
      inject: [BankPlugin],
    },
  ],
  exports: [PAYMENT_PLUGINS],
})
export class PluginsModule {}
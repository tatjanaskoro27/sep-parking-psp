import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { service: 'psp-core', status: 'ok', time: new Date().toISOString() };
  }
}

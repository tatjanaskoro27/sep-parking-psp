import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { service: 'parking-backend', status: 'ok', time: new Date().toISOString() };
  }
}

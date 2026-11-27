import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
    app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
  // TODO: suziti CORS na konkretne origin-e (PCI DSS) i preći na HTTPS
  app.enableCors({ origin: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean) });
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
  console.log(`Parking sistem radi na http://localhost:${port}/api`);
}
await bootstrap();

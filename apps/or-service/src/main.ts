process.env.KAFKAJS_NO_PARTITIONER_WARNING = '1';

import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), 'apps/or-service/.env') });

import { NestFactory } from '@nestjs/core';
import { OrServiceModule } from './modules/or-service.module';

async function bootstrap() {
  const app = await NestFactory.create(OrServiceModule);
  await app.listen(process.env.PORT ?? 3002);
}

bootstrap().catch((err) => {
  console.error('Error starting OR Service:', err);
  process.exit(1);
});

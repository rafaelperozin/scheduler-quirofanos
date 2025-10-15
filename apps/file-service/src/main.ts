process.env.KAFKAJS_NO_PARTITIONER_WARNING = '1';

import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), 'apps/file-service/.env') });

import { NestFactory } from '@nestjs/core';
import { FileServiceModule } from './modules/file-service.module';

async function bootstrap() {
  const app = await NestFactory.create(FileServiceModule);
  await app.listen(process.env.PORT ?? 3004);
}
bootstrap().catch((err) => {
  console.error('Error starting File Service:', err);
  process.exit(1);
});

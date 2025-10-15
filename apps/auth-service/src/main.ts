import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), 'apps/auth-service/.env') });

import { NestFactory } from '@nestjs/core';
import { AuthServiceModule } from './modules/auth-service.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AuthServiceModule);
  await app.listen(process.env.PORT || 3001);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'auth',
      protoPath: join(process.cwd(), 'proto/auth.proto'),
      url: process.env.GRPC_BIND || '0.0.0.0:50051',
    },
  });

  await app.startAllMicroservices();
}
bootstrap().catch((err) => {
  console.error('Error starting AuthService', err);
  process.exit(1);
});

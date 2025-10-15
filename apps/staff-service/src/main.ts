import { NestFactory } from '@nestjs/core';
import { StaffServiceModule } from './modules/staff-service.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(StaffServiceModule);
  await app.listen(process.env.PORT || 3003);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'staff',
      protoPath: join(process.cwd(), 'proto/staff.proto'),
      url: process.env.GRPC_BIND || '0.0.0.0:50052',
    },
  });

  await app.startAllMicroservices();
}

bootstrap().catch((err) => {
  console.error('Error starting Mock Staff Service:', err);
  process.exit(1);
});

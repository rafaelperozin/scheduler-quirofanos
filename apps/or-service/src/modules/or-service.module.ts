import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { OrServiceController } from '../controllers/or-service.controller';
import { OrServiceService } from '../services/or-service.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { Room, RoomSchema } from '../schemas/room.schema';
import { Reservation, ReservationSchema } from '../schemas/reservation.schema';
import { Idempotency, IdempotencySchema } from '../schemas/idempotency.schema';
import { Outbox, OutboxSchema } from '../schemas/outbox.schema';
import { Saga, SagaSchema } from '../schemas/saga.schema';
import { RoomService } from '../services/room.service';
import { ReservationService } from '../services/reservation.service';
import { OutboxPublisherService } from '../services/outbox-publisher.service';
import { KafkaProvider } from '../providers/kafka.provider';
import { RoomController } from '../controllers/room.controller';
import { ReservationController } from '../controllers/reservation.controller';
import { ReservationsGateway } from '../gateways/reservations.gateway';
import { ReservationSaga } from '../sagas/reservation.saga';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['./apps/or-service/.env', './.env'],
      ignoreEnvFile: false,
    }),
    MongooseModule.forRoot(
      process.env.MONGO_URI || 'mongodb://localhost:27017/or',
    ),
    MongooseModule.forFeature([
      { name: Room.name, schema: RoomSchema },
      { name: Reservation.name, schema: ReservationSchema },
      { name: Idempotency.name, schema: IdempotencySchema },
      { name: Outbox.name, schema: OutboxSchema },
      { name: Saga.name, schema: SagaSchema },
    ]),
    ClientsModule.register([
      {
        name: 'AUTH_PACKAGE',
        transport: Transport.GRPC,
        options: {
          package: 'auth',
          protoPath: join(process.cwd(), 'proto/auth.proto'),
          url: process.env.AUTH_GRPC_URL || 'localhost:50051',
        },
      },
      {
        name: 'STAFF_PACKAGE',
        transport: Transport.GRPC,
        options: {
          package: 'staff',
          protoPath: join(process.cwd(), 'proto/staff.proto'),
          url: process.env.STAFF_GRPC_URL || 'localhost:50052',
        },
      },
    ]),
  ],
  controllers: [OrServiceController, RoomController, ReservationController],
  providers: [
    OrServiceService,
    RoomService,
    ReservationService,
    OutboxPublisherService,
    KafkaProvider,
    ReservationsGateway,
    ReservationSaga,
  ],
})
export class OrServiceModule {}

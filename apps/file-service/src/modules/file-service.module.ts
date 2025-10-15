import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { FileServiceController } from '../controllers/file-service.controller';
import { FileServiceService } from '../services/file-service.service';
import { FileMeta, FileMetaSchema } from '../schemas/file-meta.schema';
import { S3Service } from '../services/s3.service';
import { KafkaProvider } from '../providers/kafka.provider';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['./apps/file-service/.env', './.env'],
      ignoreEnvFile: false,
    }),
    MongooseModule.forRoot(
      process.env.MONGO_URI || 'mongodb://localhost:27017/file',
    ),
    MongooseModule.forFeature([
      { name: FileMeta.name, schema: FileMetaSchema },
    ]),
  ],
  controllers: [FileServiceController],
  providers: [FileServiceService, S3Service, KafkaProvider],
})
export class FileServiceModule {}

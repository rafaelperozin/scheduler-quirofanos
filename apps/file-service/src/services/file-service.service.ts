import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FileMeta, FileMetaDocument } from '../schemas/file-meta.schema';
import { S3Service } from './s3.service';
import { KafkaProvider } from '../providers/kafka.provider';
import type { PresignRequestDto } from '../types';

@Injectable()
export class FileServiceService {
  constructor(
    @InjectModel(FileMeta.name)
    private fileMetaModel: Model<FileMetaDocument>,
    private s3Service: S3Service,
    private kafkaProvider: KafkaProvider,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async generatePresignedUrl(dto: PresignRequestDto) {
    const { url, key } = await this.s3Service.generatePresignedUrl(
      dto.reservationId,
      dto.contentType,
      dto.size,
    );

    const fileMeta = new this.fileMetaModel({
      reservationId: dto.reservationId,
      uploaderId: dto.uploaderId,
      s3Key: key,
      contentType: dto.contentType,
      size: dto.size,
    });

    await fileMeta.save();

    await this.kafkaProvider.publish('file.attached', {
      reservationId: dto.reservationId,
      uploaderId: dto.uploaderId,
      key,
      size: dto.size,
      contentType: dto.contentType,
      timestamp: new Date().toISOString(),
    });

    return { url, key };
  }
}

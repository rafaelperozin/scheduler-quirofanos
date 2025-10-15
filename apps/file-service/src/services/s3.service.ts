import { Injectable, BadRequestException } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3Service {
  private s3Client: S3Client;
  private bucket: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET || 'med-consents';

    this.s3Client = new S3Client({
      endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      region: process.env.S3_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || 'minio',
        secretAccessKey: process.env.S3_SECRET_KEY || 'minio123',
      },
      forcePathStyle: true,
    });
  }

  async generatePresignedUrl(
    reservationId: string,
    contentType: string,
    size: number,
  ): Promise<{ url: string; key: string }> {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
    ];
    if (!allowedTypes.includes(contentType)) {
      throw new BadRequestException(
        `Content type not allowed. Allowed: ${allowedTypes.join(', ')}`,
      );
    }

    const maxSize = 10 * 1024 * 1024;
    if (size > maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed (10MB). Got: ${(size / 1024 / 1024).toFixed(2)}MB`,
      );
    }

    const timestamp = Date.now();
    const extension = contentType.split('/')[1];
    const key = `reservations/${reservationId}/${timestamp}.${extension}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
    });

    const url = await getSignedUrl(this.s3Client, command, {
      expiresIn: 900,
    });

    return { url, key };
  }
}

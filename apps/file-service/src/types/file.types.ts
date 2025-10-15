export type { FileAttachedEvent } from '@shared/types';

export interface PresignRequestDto {
  reservationId: string;
  uploaderId: string;
  contentType: string;
  size: number;
}

export interface PresignedUrlResponse {
  url: string;
  key: string;
}

export interface FileMetadata {
  id: string;
  reservationId: string;
  uploaderId: string;
  s3Key: string;
  contentType: string;
  size: number;
  createdAt?: Date;
}

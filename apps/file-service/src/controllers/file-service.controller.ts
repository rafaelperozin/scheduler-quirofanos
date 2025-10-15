import {
  Controller,
  Get,
  Post,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { FileServiceService } from '../services/file-service.service';
import type { PresignRequestDto } from '../types';

@Controller()
export class FileServiceController {
  constructor(private readonly fileServiceService: FileServiceService) {}

  @Get()
  getHello(): string {
    return this.fileServiceService.getHello();
  }

  @Post('files/presign')
  async presign(@Body() dto: PresignRequestDto) {
    if (
      !dto.reservationId ||
      !dto.uploaderId ||
      !dto.contentType ||
      !dto.size
    ) {
      throw new BadRequestException(
        'Missing required fields: reservationId, uploaderId, contentType, size',
      );
    }

    return this.fileServiceService.generatePresignedUrl(dto);
  }
}

import {
  Controller,
  Post,
  Get,
  Body,
  UseInterceptors,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { ReservationService } from '../services/reservation.service';
import type { CreateReservationDto } from '../types';
import { IdempotencyInterceptor } from '../interceptors/idempotency.interceptor';

@Controller('reservations')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Post()
  @UseInterceptors(IdempotencyInterceptor)
  createReservation(
    @Body() dto: CreateReservationDto,
    @Headers('authorization') auth: string,
  ) {
    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid authorization header',
      );
    }

    const userId = 'user-from-jwt';

    return this.reservationService.createReservation(dto, userId);
  }

  @Get()
  listReservations() {
    return this.reservationService.listReservations();
  }
}

import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from '../schemas/reservation.schema';
import { Room, RoomDocument } from '../schemas/room.schema';
import { Outbox, OutboxDocument } from '../schemas/outbox.schema';
import { OrServiceService } from './or-service.service';
import { ReservationsGateway } from '../gateways/reservations.gateway';
import { ReservationSaga } from '../sagas/reservation.saga';
import type { CreateReservationDto, CheckAvailabilityResponse } from '../types';

@Injectable()
export class ReservationService {
  constructor(
    @InjectModel(Reservation.name)
    private reservationModel: Model<ReservationDocument>,
    @InjectModel(Room.name)
    private roomModel: Model<RoomDocument>,
    @InjectModel(Outbox.name)
    private outboxModel: Model<OutboxDocument>,
    private orService: OrServiceService,
    private reservationsGateway: ReservationsGateway,
    private reservationSaga: ReservationSaga,
  ) {}

  async createReservation(dto: CreateReservationDto, userId: string) {
    const room = await this.roomModel.findById(dto.operatingRoomId);
    if (!room) {
      throw new NotFoundException('Operating room not found');
    }

    const { sagaId, result } = await this.reservationSaga.execute({
      ...dto,
      userId,
    });

    return {
      ...result,
      sagaId,
    };
  }

  async createReservationLegacy(dto: CreateReservationDto, userId: string) {
    const availability: CheckAvailabilityResponse =
      await this.orService.checkStaffAvailability(
        dto.surgeonId,
        dto.startsAt,
        dto.endsAt,
      );

    if (!availability.available) {
      throw new ConflictException('Surgeon not available for this time slot');
    }

    const room = await this.roomModel.findById(dto.operatingRoomId);
    if (!room) {
      throw new NotFoundException('Operating room not found');
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);

    const overlappingReservations = await this.reservationModel.find({
      operatingRoomId: new Types.ObjectId(dto.operatingRoomId),
      status: {
        $in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED],
      },
      $or: [
        {
          startsAt: { $lt: endsAt },
          endsAt: { $gt: startsAt },
        },
      ],
    });

    if (overlappingReservations.length > 0) {
      throw new ConflictException(
        'Time slot conflicts with existing reservation',
      );
    }

    const reservation = new this.reservationModel({
      operatingRoomId: new Types.ObjectId(dto.operatingRoomId),
      surgeonId: dto.surgeonId,
      createdBy: userId,
      startsAt,
      endsAt,
      status: ReservationStatus.CONFIRMED,
    });

    await reservation.save();

    const reservationData = {
      id: String(reservation._id),
      operatingRoomId: dto.operatingRoomId,
      surgeonId: dto.surgeonId,
      createdBy: userId,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      status: reservation.status,
    };

    const outboxEvent = new this.outboxModel({
      type: 'reservation.created',
      payload: {
        reservationId: String(reservation._id),
        operatingRoomId: dto.operatingRoomId,
        surgeonId: dto.surgeonId,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        createdBy: userId,
      },
    });

    await outboxEvent.save();

    this.reservationsGateway.emitReservationCreated(reservationData);

    return reservationData;
  }

  async listReservations() {
    const reservations = await this.reservationModel
      .find()
      .populate('operatingRoomId')
      .sort({ startsAt: 1 });

    return reservations.map((r) => ({
      id: String(r._id),
      operatingRoomId: String(r.operatingRoomId),
      surgeonId: r.surgeonId,
      createdBy: r.createdBy,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      status: r.status,
    }));
  }
}

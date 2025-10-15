import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SagaCoordinator, SagaStepDefinition } from './saga-coordinator.base';
import { Saga, SagaDocument } from '../schemas/saga.schema';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from '../schemas/reservation.schema';
import { Outbox, OutboxDocument } from '../schemas/outbox.schema';
import { ReservationsGateway } from '../gateways/reservations.gateway';
import { OrServiceService } from '../services/or-service.service';
import type {
  ReservationSagaContext,
  CheckAvailabilityResponse,
} from '../types';

@Injectable()
export class ReservationSaga extends SagaCoordinator<ReservationSagaContext> {
  constructor(
    @InjectModel(Saga.name)
    protected sagaModel: Model<SagaDocument>,
    @InjectModel(Reservation.name)
    private reservationModel: Model<ReservationDocument>,
    @InjectModel(Outbox.name)
    private outboxModel: Model<OutboxDocument>,
    private orService: OrServiceService,
    private reservationsGateway: ReservationsGateway,
  ) {
    super(sagaModel, 'reservation.create');
  }

  protected getSteps(): SagaStepDefinition<ReservationSagaContext>[] {
    return [
      {
        name: 'validateStaffAvailability',
        execute: async (ctx) => {
          const availability: CheckAvailabilityResponse =
            await this.orService.checkStaffAvailability(
              ctx.surgeonId,
              ctx.startsAt,
              ctx.endsAt,
            );

          if (!availability.available) {
            throw new Error('Surgeon not available for this time slot');
          }

          return { staffValidated: true };
        },
        compensate: async () => {
          await Promise.resolve();
        },
      },
      {
        name: 'createReservation',
        execute: async (ctx) => {
          const startsAt = new Date(ctx.startsAt);
          const endsAt = new Date(ctx.endsAt);

          const overlapping = await this.reservationModel.findOne({
            operatingRoomId: new Types.ObjectId(ctx.operatingRoomId),
            $or: [
              { startsAt: { $lt: endsAt }, endsAt: { $gt: startsAt } },
              { startsAt: { $gte: startsAt, $lt: endsAt } },
              { endsAt: { $gt: startsAt, $lte: endsAt } },
            ],
          });

          if (overlapping) {
            throw new Error('Time slot already reserved');
          }

          const reservation = new this.reservationModel({
            operatingRoomId: new Types.ObjectId(ctx.operatingRoomId),
            surgeonId: ctx.surgeonId,
            createdBy: ctx.userId,
            startsAt,
            endsAt,
            status: ReservationStatus.CONFIRMED,
          });

          await reservation.save();

          return {
            reservationId: String(reservation._id),
            reservationCreated: true,
          };
        },
        compensate: async (ctx) => {
          if (ctx.reservationId) {
            await this.reservationModel.updateOne(
              { _id: new Types.ObjectId(ctx.reservationId) },
              { status: ReservationStatus.CANCELLED },
            );
          }
        },
      },
      {
        name: 'publishEvent',
        execute: async (ctx) => {
          const outboxEvent = new this.outboxModel({
            type: 'reservation.created',
            payload: {
              reservationId: ctx.reservationId,
              operatingRoomId: ctx.operatingRoomId,
              surgeonId: ctx.surgeonId,
              startsAt: ctx.startsAt,
              endsAt: ctx.endsAt,
              createdBy: ctx.userId,
            },
          });

          await outboxEvent.save();

          return { eventPublished: true };
        },
        compensate: async (ctx) => {
          if (ctx.reservationId) {
            await this.outboxModel.deleteMany({
              'payload.reservationId': ctx.reservationId,
              status: 'PENDING',
            });
          }
        },
      },
      {
        name: 'notifyWebSocket',
        execute: async (ctx) => {
          const reservationData = {
            id: ctx.reservationId!,
            operatingRoomId: ctx.operatingRoomId,
            surgeonId: ctx.surgeonId,
            createdBy: ctx.userId,
            startsAt: ctx.startsAt,
            endsAt: ctx.endsAt,
            status: ReservationStatus.CONFIRMED,
          };

          this.reservationsGateway.emitReservationCreated(reservationData);

          await Promise.resolve();
          return { websocketNotified: true };
        },
        compensate: async (ctx) => {
          if (ctx.reservationId) {
            this.reservationsGateway.emitReservationCancelled(
              ctx.reservationId,
            );
          }
          await Promise.resolve();
        },
      },
    ];
  }
}

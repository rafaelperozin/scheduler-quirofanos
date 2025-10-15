import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ReservationDocument = Reservation & Document;

export enum ReservationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
}

@Schema({ timestamps: true })
export class Reservation {
  @Prop({ type: Types.ObjectId, required: true, ref: 'Room' })
  operatingRoomId: Types.ObjectId;

  @Prop({ required: true })
  surgeonId: string;

  @Prop({ required: true })
  createdBy: string;

  @Prop({ required: true, type: Date })
  startsAt: Date;

  @Prop({ required: true, type: Date })
  endsAt: Date;

  @Prop({
    type: String,
    enum: Object.values(ReservationStatus),
    default: ReservationStatus.PENDING,
  })
  status: ReservationStatus;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);

ReservationSchema.index({
  operatingRoomId: 1,
  startsAt: 1,
  endsAt: 1,
  status: 1,
});

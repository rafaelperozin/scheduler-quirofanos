import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type OutboxDocument = Outbox & Document;

export enum OutboxStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  ERROR = 'ERROR',
}

export interface OutboxPayload {
  [key: string]: unknown;
}

@Schema({ timestamps: true })
export class Outbox {
  @Prop({ required: true })
  type: string;

  @Prop({ type: Object, required: true })
  payload: OutboxPayload;

  @Prop({
    type: String,
    enum: Object.values(OutboxStatus),
    default: OutboxStatus.PENDING,
  })
  status: OutboxStatus;

  @Prop({ default: 0 })
  attempts: number;
}

export const OutboxSchema = SchemaFactory.createForClass(Outbox);

OutboxSchema.index({ status: 1, createdAt: 1 });

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type IdempotencyDocument = Idempotency & Document;

export interface IdempotencyResponse {
  [key: string]: unknown;
  requestBody?: Record<string, unknown>;
}

@Schema({ timestamps: true })
export class Idempotency {
  @Prop({ required: true, unique: true })
  keyHash: string;

  @Prop({ type: Object, required: true })
  response: IdempotencyResponse;

  @Prop({ required: true, type: Date })
  expiresAt: Date;
}

export const IdempotencySchema = SchemaFactory.createForClass(Idempotency);

IdempotencySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

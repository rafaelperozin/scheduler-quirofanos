import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SagaStatus, SagaStep } from '../types';
import type { SagaPayload, SagaResult, SagaStepData } from '../types';

export { SagaStatus };
export type { SagaStep, SagaPayload, SagaResult, SagaStepData };

@Schema({ timestamps: true })
export class Saga {
  @Prop({ required: true })
  sagaId: string;

  @Prop({ required: true })
  type: string;

  @Prop({
    type: String,
    enum: Object.values(SagaStatus),
    default: SagaStatus.STARTED,
  })
  status: SagaStatus;

  @Prop({ type: Object, required: true })
  payload: SagaPayload;

  @Prop({ type: Array, default: [] })
  steps: SagaStep[];

  @Prop()
  completedAt?: Date;

  @Prop()
  failedAt?: Date;

  @Prop()
  error?: string;

  @Prop({ type: Object })
  result?: SagaResult;

  createdAt?: Date;
  updatedAt?: Date;
}

export type SagaDocument = Saga & Document;
export const SagaSchema = SchemaFactory.createForClass(Saga);

SagaSchema.index({ sagaId: 1 }, { unique: true });
SagaSchema.index({ status: 1, createdAt: -1 });

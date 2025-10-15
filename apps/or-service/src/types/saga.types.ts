export enum SagaStatus {
  STARTED = 'STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPENSATING = 'COMPENSATING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface SagaStepData {
  [key: string]: unknown;
}

export interface SagaStep {
  name: string;
  status: 'PENDING' | 'COMPLETED' | 'COMPENSATED' | 'FAILED';
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  data?: SagaStepData;
}

export interface SagaPayload {
  [key: string]: unknown;
}

export interface SagaResult {
  [key: string]: unknown;
}

export interface ReservationSagaPayload {
  operatingRoomId: string;
  surgeonId: string;
  startsAt: string;
  endsAt: string;
  userId: string;
}

export interface ReservationSagaContext extends ReservationSagaPayload {
  reservationId?: string;
  staffValidated?: boolean;
  reservationCreated?: boolean;
  eventPublished?: boolean;
  websocketNotified?: boolean;
}

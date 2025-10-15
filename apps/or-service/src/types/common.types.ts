export interface ReservationResponse {
  reservationId: string;
  operatingRoomId: string;
  surgeonId: string;
  startsAt: Date | string;
  endsAt: Date | string;
  status: string;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IdempotencyResponse<T = unknown> {
  data: T;
  requestBody?: Record<string, unknown>;
}

export interface KafkaMessage<T = unknown> {
  key?: string;
  value: T;
  headers?: Record<string, string>;
}

export interface OutboxPayload {
  reservationId?: string;
  operatingRoomId?: string;
  surgeonId?: string;
  startsAt?: Date | string;
  endsAt?: Date | string;
  status?: string;
  [key: string]: unknown;
}

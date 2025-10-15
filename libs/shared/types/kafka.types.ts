// ============================================
// Outbox Pattern Types
// ============================================

export interface OutboxPayload {
  [key: string]: unknown;
}

export interface OutboxEvent {
  id: string;
  type: string;
  payload: OutboxPayload;
  status: 'PENDING' | 'PUBLISHED' | 'FAILED';
  createdAt: Date;
  publishedAt?: Date;
}

// ============================================
// Kafka Event Types
// ============================================

export type KafkaEventType =
  | 'reservation.created'
  | 'reservation.updated'
  | 'reservation.cancelled'
  | 'file.attached';

export interface KafkaEventPayload {
  type: KafkaEventType;
  data: unknown;
  timestamp: string;
  correlationId?: string;
}

export interface KafkaMessage<T = unknown> {
  key?: string;
  value: T;
  headers?: Record<string, string>;
}

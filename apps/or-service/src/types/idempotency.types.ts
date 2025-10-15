export interface IdempotencyResponse<T = unknown> {
  statusCode: number;
  data: T;
}

export interface IdempotencyRecord {
  keyHash: string;
  requestHash: string;
  response: IdempotencyResponse;
  expiresAt: Date;
}

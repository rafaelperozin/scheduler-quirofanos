// ============================================
// Event Types
// ============================================

export interface ReservationCreatedEvent {
  reservationId: string;
  operatingRoomId: string;
  surgeonId: string;
  startsAt: string;
  endsAt: string;
  createdBy: string;
  timestamp: string;
}

export interface FileAttachedEvent {
  reservationId: string;
  uploaderId: string;
  key: string;
  size: number;
  contentType: string;
  timestamp: string;
}

// ============================================
// Common Response Types
// ============================================

export interface ApiResponse<T = unknown> {
  statusCode: number;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T = unknown> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

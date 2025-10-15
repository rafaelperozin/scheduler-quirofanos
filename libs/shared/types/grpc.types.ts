import type { Observable } from 'rxjs';

// ============================================
// Auth gRPC Service Types
// ============================================

export interface GetUserByIdRequest {
  id: string;
}

export interface GetUserPermissionsRequest {
  id: string;
}

export interface UserGrpcResponse {
  id: string;
  email: string;
  roles: string[];
}

export interface PermissionsGrpcResponse {
  permissions: string[];
}

export interface AuthGrpcService {
  GetUserById(data: GetUserByIdRequest): Observable<UserGrpcResponse>;
  GetUserPermissions(
    data: GetUserPermissionsRequest,
  ): Observable<PermissionsGrpcResponse>;
}

// ============================================
// Staff gRPC Service Types
// ============================================

export interface CheckAvailabilityRequest {
  surgeonId: string;
  startsAt: string;
  endsAt: string;
}

export interface CheckAvailabilityResponse {
  available: boolean;
}

export interface StaffGrpcService {
  CheckAvailability(
    data: CheckAvailabilityRequest,
  ): Observable<CheckAvailabilityResponse>;
}

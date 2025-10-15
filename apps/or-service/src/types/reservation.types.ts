export interface CreateReservationDto {
  operatingRoomId: string;
  surgeonId: string;
  startsAt: string;
  endsAt: string;
}

export interface UpdateReservationDto {
  status?: string;
  startsAt?: string;
  endsAt?: string;
}

export interface ReservationResponse {
  id: string;
  operatingRoomId: string;
  surgeonId: string;
  createdBy: string;
  startsAt: Date | string;
  endsAt: Date | string;
  status: string;
  createdAt?: Date;
  updatedAt?: Date;
}

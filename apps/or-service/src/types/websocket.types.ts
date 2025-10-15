export interface ReservationEventData {
  id: string;
  operatingRoomId: string;
  surgeonId: string;
  createdBy: string;
  startsAt: string | Date;
  endsAt: string | Date;
  status: string;
}

export interface ReservationCancelledEvent {
  id: string;
}

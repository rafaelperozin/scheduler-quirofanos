import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { ReservationEventData } from '../types';

@WebSocketGateway({ cors: { origin: '*' } })
export class ReservationsGateway {
  @WebSocketServer()
  server: Server;

  emitReservationCreated(reservation: ReservationEventData): void {
    this.server.emit('reservation:created', reservation);
  }

  emitReservationUpdated(reservation: ReservationEventData): void {
    this.server.emit('reservation:updated', reservation);
  }

  emitReservationCancelled(reservationId: string): void {
    this.server.emit('reservation:cancelled', { id: reservationId });
  }
}

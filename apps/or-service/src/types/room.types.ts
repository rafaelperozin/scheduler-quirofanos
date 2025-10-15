export interface CreateRoomDto {
  name: string;
  code: string;
}

export interface UpdateRoomDto {
  name?: string;
  code?: string;
}

export interface RoomResponse {
  id: string;
  name: string;
  code: string;
  createdAt?: Date;
  updatedAt?: Date;
}

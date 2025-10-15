import { Controller, Post, Get, Body } from '@nestjs/common';
import { RoomService } from '../services/room.service';
import type { CreateRoomDto } from '../types';

@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  @Post()
  createRoom(@Body() dto: CreateRoomDto) {
    return this.roomService.createRoom(dto);
  }

  @Get()
  listRooms() {
    return this.roomService.listRooms();
  }
}

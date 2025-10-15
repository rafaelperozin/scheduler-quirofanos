import { Injectable, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Room, RoomDocument } from '../schemas/room.schema';
import { CreateRoomDto } from '../types';

@Injectable()
export class RoomService {
  constructor(
    @InjectModel(Room.name)
    private roomModel: Model<RoomDocument>,
  ) {}

  async createRoom(dto: CreateRoomDto) {
    try {
      const room = new this.roomModel({
        name: dto.name,
        code: dto.code.toUpperCase(),
      });

      await room.save();

      return {
        id: String(room._id),
        name: room.name,
        code: room.code,
      };
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code: number }).code === 11000
      ) {
        throw new ConflictException('Room code already exists');
      }
      throw error;
    }
  }

  async listRooms() {
    const rooms = await this.roomModel.find().sort({ code: 1 });
    return rooms.map((r) => ({
      id: String(r._id),
      name: r.name,
      code: r.code,
    }));
  }
}

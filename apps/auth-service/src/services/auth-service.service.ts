import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../schemas/user.schema';
import type { RegisterDto, LoginDto, LoginResponse } from '../types';

@Injectable()
export class AuthServiceService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async register(
    dto: RegisterDto,
  ): Promise<{ ok: boolean; user: { id: string; email: string } }> {
    const existingUser = await this.userModel.findOne({ email: dto.email });
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = new this.userModel({
      email: dto.email,
      passwordHash,
      roles: ['user'],
    });

    await user.save();

    return {
      ok: true,
      user: {
        id: String(user._id),
        email: user.email,
      },
    };
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.userModel.findOne({ email: dto.email });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const userId = String(user._id);
    const payload = { sub: userId, roles: user.roles };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(
      { sub: userId },
      {
        secret: process.env.JWT_REFRESH_SECRET || 'devrefresh',
        expiresIn: '7d',
      },
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: userId,
        email: user.email,
        roles: user.roles,
      },
    };
  }

  async getUserById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) {
      return { id, email: 'not-found@hospital.com', roles: [] };
    }
    return {
      id: String(user._id),
      email: user.email,
      roles: user.roles,
    };
  }

  getUserPermissions() {
    return { permissions: [] };
  }

  getHello(): string {
    return 'Hello World!';
  }
}

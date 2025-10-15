import { Controller, Post, Body } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthServiceService } from '../services/auth-service.service';
import type { RegisterDto, LoginDto } from '../types';

@Controller()
export class AuthServiceController {
  constructor(private readonly authService: AuthServiceService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('auth/register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('auth/login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @GrpcMethod('AuthService', 'GetUserById')
  getUserById({ id }: { id: string }) {
    return this.authService.getUserById(id);
  }

  @GrpcMethod('AuthService', 'GetUserPermissions')
  getUserPermissions() {
    return this.authService.getUserPermissions();
  }
}

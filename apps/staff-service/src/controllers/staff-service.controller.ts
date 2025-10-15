import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class StaffServiceController {
  @GrpcMethod('StaffService', 'CheckAvailability')
  checkAvailability() {
    return { available: true };
  }
}

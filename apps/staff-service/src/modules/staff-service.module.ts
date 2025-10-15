import { Module } from '@nestjs/common';
import { StaffServiceController } from '../controllers/staff-service.controller';
import { StaffServiceService } from '../services/staff-service.service';

@Module({
  imports: [],
  controllers: [StaffServiceController],
  providers: [StaffServiceService],
})
export class StaffServiceModule {}

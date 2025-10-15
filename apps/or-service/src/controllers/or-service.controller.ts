import { Controller, Get, Query } from '@nestjs/common';
import { OrServiceService } from '../services/or-service.service';

@Controller()
export class OrServiceController {
  constructor(private readonly orService: OrServiceService) {}

  @Get('demo/grpc')
  async demo(@Query('surgeonId') surgeonId: string) {
    return this.orService.demoCheck(surgeonId || '1');
  }
}

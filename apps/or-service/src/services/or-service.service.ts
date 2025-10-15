import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import type {
  AuthGrpcService,
  StaffGrpcService,
  UserGrpcResponse,
  PermissionsGrpcResponse,
  CheckAvailabilityResponse,
} from '../types';

@Injectable()
export class OrServiceService implements OnModuleInit {
  private auth!: AuthGrpcService;
  private staff!: StaffGrpcService;

  constructor(
    @Inject('AUTH_PACKAGE') private readonly authClient: ClientGrpc,
    @Inject('STAFF_PACKAGE') private readonly staffClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.auth = this.authClient.getService<AuthGrpcService>('AuthService');
    this.staff = this.staffClient.getService<StaffGrpcService>('StaffService');
  }

  async demoCheck(surgeonId: string): Promise<{
    user: UserGrpcResponse;
    perms: PermissionsGrpcResponse;
    avail: CheckAvailabilityResponse;
  }> {
    const [user, perms, avail] = await Promise.all([
      firstValueFrom<UserGrpcResponse>(
        this.auth.GetUserById({ id: surgeonId }),
      ),
      firstValueFrom<PermissionsGrpcResponse>(
        this.auth.GetUserPermissions({ id: surgeonId }),
      ),
      firstValueFrom<CheckAvailabilityResponse>(
        this.staff.CheckAvailability({
          surgeonId,
          startsAt: new Date().toISOString(),
          endsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        }),
      ),
    ]);

    return { user, perms, avail };
  }

  async checkStaffAvailability(
    surgeonId: string,
    startsAt: string,
    endsAt: string,
  ): Promise<CheckAvailabilityResponse> {
    return firstValueFrom<CheckAvailabilityResponse>(
      this.staff.CheckAvailability({
        surgeonId,
        startsAt,
        endsAt,
      }),
    );
  }
}

import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Observable, from } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { createHash } from 'crypto';
import {
  Idempotency,
  IdempotencyDocument,
  IdempotencyResponse,
} from '../schemas/idempotency.schema';

interface HttpRequest {
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

interface ApiResponse {
  [key: string]: unknown;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    @InjectModel(Idempotency.name)
    private idempotencyModel: Model<IdempotencyDocument>,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse> {
    const request = context.switchToHttp().getRequest<HttpRequest>();
    const idempotencyKey = request.headers['idempotency-key'];

    if (!idempotencyKey) {
      throw new BadRequestException('Idempotency-Key header is required');
    }

    const keyHash = createHash('sha256').update(idempotencyKey).digest('hex');

    const bodyHash = createHash('sha256')
      .update(JSON.stringify(request.body))
      .digest('hex');

    return from(this.idempotencyModel.findOne({ keyHash })).pipe(
      switchMap((cached) => {
        if (cached) {
          const cachedBodyHash = createHash('sha256')
            .update(JSON.stringify(cached.response.requestBody || {}))
            .digest('hex');

          if (bodyHash !== cachedBodyHash) {
            throw new UnprocessableEntityException(
              'Idempotency key reused with different request body',
            );
          }

          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { requestBody: _, ...responseData } = cached.response;
          return from([responseData as ApiResponse]);
        }

        return next.handle().pipe(
          switchMap((response: ApiResponse) =>
            from(
              this.idempotencyModel.create({
                keyHash,
                response: {
                  ...response,
                  requestBody: request.body,
                } as IdempotencyResponse,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
              }),
            ).pipe(map(() => response)),
          ),
        );
      }),
    );
  }
}

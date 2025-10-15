import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import {
  Saga,
  SagaDocument,
  SagaStatus,
  SagaStep,
  SagaStepData,
} from '../schemas/saga.schema';

export interface SagaStepDefinition<TContext, TStepResult = SagaStepData> {
  name: string;
  execute: (context: TContext) => Promise<TStepResult>;
  compensate: (context: TContext, stepData?: TStepResult) => Promise<void>;
}

interface CompletedStep<TStepResult = SagaStepData> {
  index: number;
  name: string;
  data: TStepResult;
}

export abstract class SagaCoordinator<TPayload, TResult = TPayload> {
  constructor(
    protected sagaModel: Model<SagaDocument>,
    protected sagaType: string,
  ) {}

  protected abstract getSteps(): SagaStepDefinition<TPayload, SagaStepData>[];

  async execute(
    payload: TPayload,
  ): Promise<{ sagaId: string; result: TResult }> {
    const sagaId = uuidv4();
    const steps = this.getSteps();

    await this.sagaModel.create({
      sagaId,
      type: this.sagaType,
      status: SagaStatus.STARTED,
      payload: payload as Record<string, unknown>,
      steps: steps.map((s) => ({
        name: s.name,
        status: 'PENDING' as const,
      })),
    });

    try {
      await this.updateSagaStatus(sagaId, SagaStatus.IN_PROGRESS);

      const context = { ...payload };
      const completedSteps: CompletedStep<SagaStepData>[] = [];

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];

        await this.updateStepStatus(sagaId, step.name, {
          status: 'PENDING',
          startedAt: new Date(),
        });

        try {
          const stepResult = await step.execute(context);

          await this.updateStepStatus(sagaId, step.name, {
            status: 'COMPLETED',
            completedAt: new Date(),
            data: stepResult,
          });

          completedSteps.push({ index: i, name: step.name, data: stepResult });

          Object.assign(context as object, stepResult || {});
        } catch (error) {
          await this.updateStepStatus(sagaId, step.name, {
            status: 'FAILED',
            error: (error as Error).message,
          });

          await this.compensate(sagaId, steps, completedSteps);

          throw error;
        }
      }

      const result = context as unknown as TResult;
      await this.updateSagaStatus(sagaId, SagaStatus.COMPLETED, result);

      return { sagaId, result };
    } catch (error) {
      await this.updateSagaStatus(
        sagaId,
        SagaStatus.FAILED,
        undefined,
        (error as Error).message,
      );
      throw error;
    }
  }

  private async compensate(
    sagaId: string,
    steps: SagaStepDefinition<TPayload, SagaStepData>[],
    completedSteps: CompletedStep<SagaStepData>[],
  ): Promise<void> {
    await this.updateSagaStatus(sagaId, SagaStatus.COMPENSATING);

    for (let i = completedSteps.length - 1; i >= 0; i--) {
      const { index, name, data } = completedSteps[i];
      const step = steps[index];

      try {
        await step.compensate({} as TPayload, data);

        await this.updateStepStatus(sagaId, name, {
          status: 'COMPENSATED',
        });
      } catch (compensationError) {
        console.error(`Failed to compensate step ${name}:`, compensationError);
      }
    }
  }

  private async updateSagaStatus(
    sagaId: string,
    status: SagaStatus,
    result?: TResult,
    error?: string,
  ): Promise<void> {
    const update: Partial<Saga> = { status };

    if (status === SagaStatus.COMPLETED && result !== undefined) {
      update.completedAt = new Date();
      update.result = result as Record<string, unknown>;
    }

    if (status === SagaStatus.FAILED) {
      update.failedAt = new Date();
      update.error = error;
    }

    await this.sagaModel.updateOne({ sagaId }, update);
  }

  private async updateStepStatus(
    sagaId: string,
    stepName: string,
    update: Partial<SagaStep>,
  ): Promise<void> {
    await this.sagaModel.updateOne(
      { sagaId, 'steps.name': stepName },
      { $set: { 'steps.$': { name: stepName, ...update } } },
    );
  }

  async getSaga(sagaId: string): Promise<SagaDocument | null> {
    return this.sagaModel.findOne({ sagaId });
  }
}

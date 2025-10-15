import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Outbox, OutboxDocument, OutboxStatus } from '../schemas/outbox.schema';
import { KafkaProvider } from '../providers/kafka.provider';

@Injectable()
export class OutboxPublisherService implements OnModuleInit {
  private intervalId: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel(Outbox.name)
    private outboxModel: Model<OutboxDocument>,
    private kafkaProvider: KafkaProvider,
  ) {}

  onModuleInit() {
    this.startPolling();
  }

  private startPolling() {
    this.intervalId = setInterval(() => {
      this.processOutbox().catch((err) => {
        console.error('Error processing outbox:', err);
      });
    }, 2000);
  }

  async processOutbox() {
    if (!this.kafkaProvider.isEnabled()) {
      return;
    }

    const pendingMessages = await this.outboxModel
      .find({ status: OutboxStatus.PENDING })
      .limit(10)
      .sort({ createdAt: 1 });

    for (const message of pendingMessages) {
      try {
        await this.kafkaProvider.publish(message.type, message.payload);

        await this.outboxModel.updateOne(
          { _id: message._id },
          { status: OutboxStatus.SENT },
        );
      } catch (error) {
        await this.outboxModel.updateOne(
          { _id: message._id },
          {
            $inc: { attempts: 1 },
            status: OutboxStatus.ERROR,
          },
        );

        console.error(
          `Failed to publish message ${String(message._id)}:`,
          error,
        );

        if (!this.kafkaProvider.isEnabled()) {
          console.warn('⚠️  Stopping outbox processing - Kafka was disabled');
          break;
        }
      }
    }
  }

  onModuleDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}

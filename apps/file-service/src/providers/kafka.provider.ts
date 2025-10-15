import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaProvider implements OnModuleInit, OnModuleDestroy {
  private kafka: Kafka;
  private producer: Producer;
  private kafkaEnabled: boolean;

  constructor() {
    const envBrokers = process.env.KAFKA_BROKERS;
    const kafkaEnabledEnv = process.env.KAFKA_ENABLED !== 'false';
    let brokers: string[];

    if (!envBrokers || envBrokers === 'kafka:9092') {
      console.warn(
        '⚠️  KAFKA_BROKERS not found or is docker hostname, using localhost:9092',
      );
      brokers = ['localhost:9092'];
      this.kafkaEnabled = false;
    } else {
      brokers = envBrokers.split(',');
      this.kafkaEnabled = kafkaEnabledEnv;
    }

    this.kafka = new Kafka({
      clientId: 'file-service',
      brokers,
      retry: {
        retries: 8,
        initialRetryTime: 300,
        maxRetryTime: 30000,
      },
      requestTimeout: 30000,
      connectionTimeout: 10000,
    });
    this.producer = this.kafka.producer({
      allowAutoTopicCreation: true,
      retry: {
        retries: 5,
      },
    });
  }

  async onModuleInit() {
    if (!this.kafkaEnabled) {
      console.warn('⚠️  Kafka is disabled - messages will not be published');
      return;
    }

    try {
      await this.producer.connect();
    } catch (error) {
      console.error('❌ Failed to connect to Kafka:', (error as Error).message);
      console.warn(
        '⚠️  Kafka disabled - application will continue without event publishing',
      );
      this.kafkaEnabled = false;
    }
  }

  async onModuleDestroy() {
    if (this.kafkaEnabled) {
      await this.producer.disconnect();
    }
  }

  async publish(
    topic: string,
    message: Record<string, unknown>,
  ): Promise<void> {
    if (!this.kafkaEnabled) {
      return;
    }

    try {
      await this.producer.send({
        topic,
        messages: [
          {
            value: JSON.stringify(message),
          },
        ],
      });
    } catch (error) {
      console.error(
        `❌ Failed to publish to Kafka topic ${topic}:`,
        (error as Error).message,
      );
      console.warn('⚠️  Disabling Kafka due to connection error');
      this.kafkaEnabled = false;
      throw error;
    }
  }

  isEnabled(): boolean {
    return this.kafkaEnabled;
  }
}

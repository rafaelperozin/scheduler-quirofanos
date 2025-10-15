# Operating Room Scheduler

> Event-driven microservices system for operating room reservations with distributed transactions, saga pattern, and real-time notifications.

## Overview

Microservices architecture implementing advanced distributed system patterns for hospital operating room management:

- **Saga Pattern** - Distributed transactions with automatic compensation
- **Outbox Pattern** - Reliable event publishing with transactional guarantees
- **Real-time Updates** - WebSocket-based notifications
- **Idempotency** - Safe retry mechanisms for API operations
- **gRPC** - High-performance inter-service communication
- **Event Streaming** - Kafka-based event bus

## Architecture

```text
┌─────────────┐
│   Clients   │
└──────┬──────┘
       │ HTTP/WebSocket
   ┌───▼────────────┐
   │ OR Service     │──────┐
   │ (Port 3002)    │      │
   └───┬────────────┘      │
       │                   │
   ┌───▼────────────┐  ┌───▼────────────┐
   │ Auth Service   │  │ File Service   │
   │ (Port 3001)    │  │ (Port 3004)    │
   └───┬────────────┘  └───┬────────────┘
       │                   │
       └────────┬──────────┘
                │
         ┌──────▼──────┐
         │    Kafka    │
         └──────┬──────┘
                │
         ┌──────▼──────┐
         │   MongoDB   │
         └─────────────┘
```

**Communication:**

- **Synchronous**: gRPC (auth validation, staff availability checks)
- **Asynchronous**: Kafka events (reservation.created, file.attached)
- **Real-time**: WebSocket (UI updates)

## Tech Stack

- **Framework**: NestJS 11.x + TypeScript 5.7
- **Database**: MongoDB 8.x with compound indexes
- **Message Broker**: Apache Kafka 3.x
- **Storage**: MinIO/AWS S3 for file attachments
- **Communication**: gRPC, REST, WebSocket (Socket.io)
- **Security**: JWT (access + refresh tokens), bcrypt, rate limiting

## Core Features

### OR Service (Port 3002)

- Operating room and reservation CRUD
- Saga-based distributed transactions
- Overlap prevention with compound indexes
- Idempotency via header-based keys
- WebSocket gateway for real-time updates
- Outbox pattern with polling publisher

### Auth Service (Port 3001)

- User registration/login with JWT
- Role-based access control (admin, scheduler, surgeon)
- gRPC endpoints for user validation
- Rate limiting (5 req/min on auth endpoints)

### File Service (Port 3004)

- S3 presigned URL generation
- File metadata storage
- Kafka event publishing
- Size and type validation (10MB limit)

### Staff Service (Port 3003)

- Mock gRPC service for availability checks
- Testing purposes only

## Project Structure

```text
apps/
├── auth-service/
│   └── src/
│       ├── controllers/
│       ├── services/
│       ├── modules/
│       ├── schemas/
│       └── types/
├── or-service/
│   └── src/
│       ├── controllers/
│       ├── services/
│       ├── modules/
│       ├── sagas/          # Saga coordinator + implementations
│       ├── gateways/       # WebSocket gateway
│       ├── interceptors/   # Idempotency
│       ├── providers/      # Kafka provider
│       ├── schemas/        # Saga, Reservation, Outbox
│       └── types/
├── file-service/
│   └── src/
│       ├── controllers/
│       ├── services/
│       ├── modules/
│       ├── providers/
│       ├── schemas/
│       └── types/
└── staff-service/
    └── src/
        ├── controllers/
        ├── services/
        └── modules/
libs/
└── shared/
    └── types/              # Shared gRPC, Kafka, and common types
proto/                      # gRPC protocol definitions
├── auth.proto
└── staff.proto
```

## Getting Started

### Prerequisites

- Node.js >= 20.x
- Yarn >= 1.22
- Docker & Docker Compose

### Installation

```bash
# Clone repository
git clone <repository-url>
cd scheduler-quirofanos

# Install dependencies
yarn install

# Start infrastructure (MongoDB, Kafka, MinIO)
docker-compose up -d

# Run all services
yarn dev:all
```

### Environment Variables

Create `.env` files in each service directory:

**`apps/auth-service/.env`**

```env
MONGO_URI=mongodb://localhost:27017/auth
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
PORT=3001
GRPC_BIND=0.0.0.0:50051
```

**`apps/or-service/.env`**

```env
MONGO_URI=mongodb://localhost:27017/or
KAFKA_BROKERS=localhost:9092
PORT=3002
AUTH_GRPC_URL=localhost:50051
STAFF_GRPC_URL=localhost:50052
```

**`apps/file-service/.env`**

```env
MONGO_URI=mongodb://localhost:27017/file
KAFKA_BROKERS=localhost:9092
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=or-files
PORT=3004
```

## API Examples

### Create Reservation (with Saga)

```bash
curl -X POST http://localhost:3002/reservations \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-request-id-123" \
  -H "Authorization: Bearer <jwt-token>" \
  -d '{
    "roomId": "room-1",
    "surgeonId": "surgeon-1",
    "patientName": "John Doe",
    "procedure": "Appendectomy",
    "startsAt": "2024-02-01T09:00:00Z",
    "endsAt": "2024-02-01T11:00:00Z"
  }'
```

### Upload File

```bash
# Step 1: Get presigned URL
curl -X POST http://localhost:3004/files/presign \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt-token>" \
  -d '{
    "reservationId": "res-123",
    "fileName": "consent-form.pdf",
    "contentType": "application/pdf",
    "fileSize": 1024000
  }'

# Step 2: Upload to S3 using presigned URL
curl -X PUT "<presigned-url>" \
  -H "Content-Type: application/pdf" \
  --data-binary @consent-form.pdf
```

### WebSocket Connection (Real-time Updates)

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3002', {
  auth: { token: '<jwt-token>' }
});

socket.on('reservation:created', (data) => {
  console.log('New reservation:', data);
});

socket.on('reservation:updated', (data) => {
  console.log('Reservation updated:', data);
});
```

## Distributed Transaction Flow (Saga Pattern)

See [SAGAS.md](./SAGAS.md) for detailed documentation on the saga pattern implementation.

**High-level flow:**

1. **Validate staff availability** (gRPC call to Staff Service)
2. **Create reservation** (MongoDB transaction)
3. **Publish event** (Outbox pattern → Kafka)
4. **Notify clients** (WebSocket broadcast)

**On failure:** Automatic compensation rollback in reverse order.

## Development

```bash
# Run individual services
yarn dev:auth      # Port 3001
yarn dev:or        # Port 3002
yarn dev:staff     # Port 3003
yarn dev:file      # Port 3004

# Build
yarn build

# Lint
yarn lint

# Type check
yarn typecheck
```

## License

MIT

---

Built with NestJS, MongoDB, Kafka, and TypeScript

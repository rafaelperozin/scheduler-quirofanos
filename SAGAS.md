# Saga Pattern - Distributed Transactions

Complete implementation of the Saga Pattern for coordinating distributed transactions with automatic compensation on failure.

## Architecture

### Components

**1. SagaSchema** (`apps/or-service/src/schemas/saga.schema.ts`)

- Persists saga state in MongoDB
- States: `STARTED → IN_PROGRESS → COMPLETED | FAILED | COMPENSATING`
- Tracks each executed step with timestamps

**2. SagaCoordinator** (`apps/or-service/src/sagas/saga-coordinator.base.ts`)

- Abstract base class for all sagas
- Executes steps sequentially
- Compensates in reverse order if any step fails
- Persists state in real-time

**3. ReservationSaga** (`apps/or-service/src/sagas/reservation.saga.ts`)

- Specific implementation for reservation creation
- 4 steps with compensation

## Reservation Saga Flow

### Steps (in order)

```text
1. validateStaffAvailability
   ├─ Execute: Validates surgeon availability via gRPC
   └─ Compensate: Nothing (validation is read-only)

2. createReservation
   ├─ Execute: Creates reservation in MongoDB
   │           Validates no overlap
   └─ Compensate: Marks reservation as CANCELLED

3. publishEvent
   ├─ Execute: Saves event to Outbox for Kafka
   └─ Compensate: Removes PENDING events from Outbox

4. notifyWebSocket
   ├─ Execute: Emits event via WebSocket
   └─ Compensate: Emits cancellation event
```

### Success Scenario

```text
POST /reservations
  ↓
[STEP 1] validateStaffAvailability → ✅ Available
  ↓
[STEP 2] createReservation → ✅ Reservation created (ID: 123)
  ↓
[STEP 3] publishEvent → ✅ Event saved to Outbox
  ↓
[STEP 4] notifyWebSocket → ✅ WebSocket emitted
  ↓
SAGA STATUS: COMPLETED ✅
```

### Failure Scenario (with compensation)

```text
POST /reservations
  ↓
[STEP 1] validateStaffAvailability → ✅ Available
  ↓
[STEP 2] createReservation → ✅ Reservation created (ID: 123)
  ↓
[STEP 3] publishEvent → ❌ FAILED (Outbox error)
  ↓
SAGA STATUS: COMPENSATING
  ↓
[COMPENSATE 2] createReservation → Cancelling reservation 123
  ↓
[COMPENSATE 1] validateStaffAvailability → Nothing to compensate
  ↓
SAGA STATUS: FAILED ❌
```

## Testing Sagas

### Create Reservation with Saga (success)

```bash
curl -X POST http://localhost:3002/reservations \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: saga-test-$(date +%s)" \
  -d '{
    "operatingRoomId": "507f1f77bcf86cd799439011",
    "surgeonId": "surgeon-123",
    "startsAt": "2025-10-20T08:00:00Z",
    "endsAt": "2025-10-20T10:00:00Z"
  }'
```

**Expected response:**

```json
{
  "reservationId": "67abc123...",
  "staffValidated": true,
  "reservationCreated": true,
  "eventPublished": true,
  "websocketNotified": true,
  "sagaId": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Query Saga in MongoDB

```bash
mongosh mongodb://localhost:27017/or --eval "
  db.sagas.find({ sagaId: 'YOUR_SAGA_ID' }).pretty()
"
```

**Expected result:**

```json
{
  "_id": ObjectId("..."),
  "sagaId": "550e8400-e29b-41d4-a716-446655440000",
  "type": "reservation.create",
  "status": "COMPLETED",
  "payload": {
    "operatingRoomId": "507f1f77bcf86cd799439011",
    "surgeonId": "surgeon-123",
    "startsAt": "2025-10-20T08:00:00Z",
    "endsAt": "2025-10-20T10:00:00Z",
    "userId": "user-123"
  },
  "steps": [
    {
      "name": "validateStaffAvailability",
      "status": "COMPLETED",
      "startedAt": ISODate("2025-10-14T10:30:00Z"),
      "completedAt": ISODate("2025-10-14T10:30:01Z")
    },
    {
      "name": "createReservation",
      "status": "COMPLETED",
      "startedAt": ISODate("2025-10-14T10:30:01Z"),
      "completedAt": ISODate("2025-10-14T10:30:02Z"),
      "data": { "reservationId": "67abc123..." }
    },
    {
      "name": "publishEvent",
      "status": "COMPLETED",
      "startedAt": ISODate("2025-10-14T10:30:02Z"),
      "completedAt": ISODate("2025-10-14T10:30:02Z")
    },
    {
      "name": "notifyWebSocket",
      "status": "COMPLETED",
      "startedAt": ISODate("2025-10-14T10:30:02Z"),
      "completedAt": ISODate("2025-10-14T10:30:02Z")
    }
  ],
  "completedAt": ISODate("2025-10-14T10:30:02Z"),
  "createdAt": ISODate("2025-10-14T10:30:00Z"),
  "updatedAt": ISODate("2025-10-14T10:30:02Z")
}
```

### Simulate Failure (unavailable surgeon)

```bash
curl -X POST http://localhost:3002/reservations \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: saga-fail-$(date +%s)" \
  -d '{
    "operatingRoomId": "507f1f77bcf86cd799439011",
    "surgeonId": "surgeon-unavailable",
    "startsAt": "2025-10-20T08:00:00Z",
    "endsAt": "2025-10-20T10:00:00Z"
  }'
```

**Expected response (error):**

```json
{
  "statusCode": 409,
  "message": "Surgeon not available for this time slot"
}
```

**Saga in MongoDB:**

```json
{
  "sagaId": "...",
  "status": "FAILED",
  "error": "Surgeon not available for this time slot",
  "steps": [
    {
      "name": "validateStaffAvailability",
      "status": "FAILED",
      "error": "Surgeon not available for this time slot"
    }
  ],
  "failedAt": ISODate("...")
}
```

## Outbox vs Saga Comparison

| Aspect          | Outbox Pattern               | Saga Pattern                        |
| --------------- | ---------------------------- | ----------------------------------- |
| **Use Case**    | 1 transaction + events       | Multiple coordinated transactions   |
| **Rollback**    | Not supported                | Automatic compensation              |
| **Complexity**  | Simple                       | Moderate                            |
| **Guarantees**  | At-least-once delivery       | Eventual consistency + compensation |
| **When to use** | Publish events after success | Coordinate multiple services        |

**In this project:**

- **Outbox**: Used internally by Saga to publish events
- **Saga**: Orchestrates reservation creation + validations + events

## Monitoring

### Check running sagas

```bash
mongosh mongodb://localhost:27017/or --eval "
  db.sagas.find({ status: 'IN_PROGRESS' }).count()
"
```

### Check failed sagas (last 24h)

```bash
mongosh mongodb://localhost:27017/or --eval "
  db.sagas.find({
    status: 'FAILED',
    createdAt: { \$gte: new Date(Date.now() - 24*60*60*1000) }
  }).pretty()
"
```

### List all saga types

```bash
mongosh mongodb://localhost:27017/or --eval "
  db.sagas.distinct('type')
"
```

## References

- [Saga Pattern - Microservices.io](https://microservices.io/patterns/data/saga.html)
- [Saga Pattern - Martin Fowler](https://martinfowler.com/articles/patterns-of-distributed-systems/saga.html)



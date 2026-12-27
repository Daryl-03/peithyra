# Live debate architecture

| Layer | Responsibility |
| --- | --- |
| Domain | `Debate` owns participation, lifecycle and the active speaking slot. |
| Application | Use cases load and lock the debate, invoke domain rules, save changes and request publication through `DebateEventPublisher`. |
| Adapters | HTTP accepts commands. Persistence stores state. STOMP delivers events to subscribers. |
| Next.js | Server rendering loads initial data. A client hook subscribes, validates messages and calls UI handlers. |

Follow a readiness change through [the use case](../../backend/src/main/java/com/peithyra/api/debate/internal/application/port/in/SetParticipantReadyUseCase.java), [the domain](../../backend/src/main/java/com/peithyra/api/debate/internal/domain/Debate.java) and [the STOMP adapter](../../backend/src/main/java/com/peithyra/api/debate/internal/adapters/events/StompEventPublisher.java).

**Agreed** — Publish changes after a successful database commit. A rolled-back transaction must never cause a browser to show a change.

**Current** — Use cases raise Spring application events inside the transaction. The STOMP adapter and scheduler listen with `@TransactionalEventListener(AFTER_COMMIT)`. A rollback discards the notification. [The broker integration test](../../backend/src/test/java/com/peithyra/api/debate/adapters/DebateBroadcastIntegrationTest.java) checks both outcomes. Delivery is in memory with no durable replay.

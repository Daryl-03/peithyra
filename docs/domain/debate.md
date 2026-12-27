# Debate lifecycle

**Current** — Filling both sides moves the debate from `WAITING_FOR_OPPONENT` to `WAITING_FOR_READY`. When everyone is ready, [Debate](../../backend/src/main/java/com/peithyra/api/debate/internal/domain/Debate.java) enters `ONGOING` and creates the first [ActiveTurn](../../backend/src/main/java/com/peithyra/api/debate/internal/domain/ActiveTurn.java). The first slot starts five seconds later. Each subsequent slot starts at handover. The database stores the current slot on the debate row.

`GET /api/debates/{debateId}` returns `activeTurn` with `turnNumber`, `interventionNumber` and `startedAt`, or `null` outside a live debate. Use the slot start time for the countdown. The speaking deadline is `activeTurn.startedAt + format.turnTimeLimitSeconds`. A final draft can arrive at that deadline and up to, but excluding, 500 ms later. Manual handover closes at the deadline.

**Agreed** — A round covers both sides of one continuous conversation. In the initial one-on-one format, `turnNumber` is the round and `interventionNumber` is the one-based speaking position. Position 1 belongs to FOR, position 2 to AGAINST. The side determines the speaker from the fixed participants.

| Current slot | Next state after handover |
| --- | --- |
| FOR, any round | AGAINST, same round |
| AGAINST, rounds remaining | FOR, next round |
| AGAINST, last round | `DONE`, record the end time and clear the active slot |

Persist only the current slot with the debate. Each slot gets its own start time and full time allowance. The server enforces the deadline. The browser derives time remaining from the slot deadline or its start time and duration. Early handover discards unused time. See [final draft rules](chat.md).

## Concurrent handovers

Manual handover and expiry must lock the same debate with `findByIdForUpdate`. Within that transaction, check `ONGOING` and the expected round and position before advancing. Manual requests also require the authenticated speaker. Cancel the previous timer on handover. A timer that already fired must ignore a stale slot.

**Current limitation** — The scheduler keeps alarms in memory. Restarting the process restores the persisted slot when the debate is read, but does not reschedule its alarm. Recovery on startup and ordering within a multi-person side remain open.

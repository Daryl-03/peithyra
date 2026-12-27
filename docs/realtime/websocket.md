# WebSocket contracts

Connect to `/ws` and subscribe to `/topic/debates/{debateId}`. The [client hook](../../frontend/src/features/debates/hooks/use-debate-events.ts) reads `NEXT_PUBLIC_DEBATE_WS_URL` with a local fallback of `ws://localhost:8080/ws`. Spring checks [subscription access](../domain/identity.md) and rejects client `SEND` commands.

## Events

Every event includes `type` and `debateId`. Validate both before updating the UI. Timestamps are ISO 8601 instants. Events are broadcast after commit.

| Type | Additional fields | Browser action |
| --- | --- | --- |
| `participants_changed` | `newStatus` | Reload debate details for membership and readiness. A departure resets readiness. |
| `participant_ready_changed` | `participantId`, `isReady` | Update the matching participant. |
| `debate_status_changed` | `newStatus`, `changedAt` | Handle `ONGOING`, `DONE` or `CANCELED`. Stop the timer and unsubscribe on a terminal status. |
| `active_turn_changed` | `turnNumber`, `interventionNumber`, `startedAt` | Use the [slot clock](../domain/debate.md), including the initial countdown. |
| `message_sent` | `messageId`, `userId`, `content`, `createdAt` | Merge by matching `messageId` to the [history](../domain/chat.md) field `id`. |
| `reaction_changed` | `messageId`, `changes` | Apply each signed delta once. The event never identifies the reacting user. |

For a replacement, `changes` can be `{"AGREE":-1,"LOVE":1}`. Update the viewer's own selection from the successful HTTP command or personalized history. The public delta alone cannot identify whose selection changed.

## Agreed recovery behavior

On initial connection and reconnection, subscribe and buffer incoming changes while loading the current debate, active slot and paged history over HTTP. Merge buffered messages by ID. Preserve messages received while the HTTP request was in flight.

**Open** — Determine how to establish subscription readiness and how to order the HTTP snapshot against later events, including `DONE` when no active slot remains. A monotonic debate version is one candidate. A buffered reaction delta may already be included in the HTTP response. Until a versioning strategy exists, reconcile ambiguous counts with a fresh history read instead of replaying every buffered delta blindly.

# 001 · Live chat decisions

These decisions describe the first text debate format. Implementation progress is tracked in the [knowledge base](../README.md).

| Decision | Reason |
| --- | --- |
| Keep HTTP commands and distribute events via STOMP | Reuse existing authenticated actions and notify all subscribed browsers. |
| Include changed values in typed events | Clients can apply the change directly. Replaying a readiness value is safe even if a notification arrives twice. |
| Keep `DebateStatusChanged` for lifecycle changes | Start, completion and cancellation share a status transition. Speaking slots can advance while status stays ongoing. |
| Keep the active slot on the debate | The same lock can protect the status and the right to advance. |
| Store chat history separately | History grows independently and can be paged without loading it for every debate command. |
| Allow early handover and a short closing window | Avoid waiting through unused time and allow the last draft to arrive before the next speaker starts. |
| Set or remove a reaction with PUT or DELETE | Repeated commands leave the same selection in place. PostgreSQL 18 returns the old and new values in one write. |
| Broadcast anonymous reaction deltas | Avoid recounting the whole message on every write. HTTP history supplies complete counts and the viewer's own reaction. |
| Start the first slot five seconds after readiness and allow 500 ms for final drafts | Give the browser a countdown and time to submit the final draft without shortening the next slot. |

See [turn rules](../domain/debate.md), [chat behavior](../domain/chat.md) and [event recovery](../realtime/websocket.md) for examples and unresolved choices.

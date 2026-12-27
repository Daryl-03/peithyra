# Peithyra knowledge base

Start with the product rule you are changing. Follow the links to the code before assuming a decision has shipped.

| Question | Read |
| --- | --- |
| Who can speak, and when does the clock stop? | [Debate lifecycle](domain/debate.md) |
| How do messages, drafts and reactions work? | [Chat](domain/chat.md) |
| Who can subscribe and which ID identifies a participant? | [Identity and access](domain/identity.md) |
| Which events reach the browser and how does it reconnect? | [WebSocket contracts](realtime/websocket.md) |
| Where does each responsibility belong? | [Architecture](architecture/README.md) |
| Why were these choices made? | [Live chat decisions](decisions/001-live-chat.md) |

## Handoff

The backend exposes the [live HTTP commands and message history](domain/chat.md) and publishes six [STOMP events](realtime/websocket.md). The [browser hook](../frontend/src/features/debates/hooks/use-debate-events.ts) currently requires a token and handles readiness only. Next, allow anonymous spectators, handle the other events and restore the active slot and message history after reconnecting.

**Current** describes code observed in the repository. **Agreed** describes intended behavior, including work still to implement. **Open** marks unresolved choices. When a decision changes, update the relevant page and record the reason in the decision log.

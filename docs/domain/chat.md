# Debate chat

## Agreed behavior

The active speaker can send multiple messages per slot. The conversation remains visible across rounds. The server identifies the author from the authenticated profile and checks the active slot and deadline. Spectators can follow an ongoing debate.

### Draft at expiry

While text remains in the input, disable manual handover. Warn the speaker that the last draft will be sent at zero. At zero, lock editing and automatically submit a non-empty draft. During a short closing window the server may accept the final draft for the expiring slot. Start the next slot as soon as the draft is accepted, or when grace expires. Give the next speaker their full time. Apply the same closing rule before ending the last round.

### Storage and delivery

Store messages separately from the debate and page history through a dedicated `MessageRepository`. Loading debate state should not load the conversation. Send commands over HTTP and broadcast committed changes over [STOMP](../realtime/websocket.md). Use message IDs to merge live events and history without duplicates.

### Reactions

Allow one reaction per user per message. Enforce `UNIQUE (message_id, user_id)` in the database. The first click inserts a row, a different emoji updates it, and clicking the current emoji deletes it. Broadcast changes to subscribers. Retry protection with a per-click idempotency key is deferred.

## HTTP contract

Paths below are relative to `/api/debates/{debateId}`. Commands use the authenticated profile and return 204 on success.

| Method and path | Request |
| --- | --- |
| `POST /join` | `{"side":"FOR"}` or `{"side":"AGAINST"}` |
| `POST /leave` | No body. Leaving as the creator cancels the waiting debate. |
| `PUT /ready` | `{"ready":true}` or `{"ready":false}` |
| `POST /messages` | `{"content":"Hello"}` with 1–500 characters after stripping surrounding whitespace |
| `POST /end-turn` | `{"turnNumber":1,"interventionNumber":2}` from the displayed slot. A stale handover from a participant has no effect. |
| `PUT /messages/{messageId}/reaction` | `{"type":"GOOD_POINT"}` using an exact [ReactionType](../../backend/src/main/java/com/peithyra/api/debate/internal/domain/ReactionType.java) name |
| `DELETE /messages/{messageId}/reaction` | No body. Removes the current user's reaction only. |

The browser chooses PUT or DELETE based on `myReaction`. Repeating the same command without an intervening change produces no additional event. A message outside the named debate returns 404.

### History

`GET /messages?limit=30` returns the newest messages first, ordered by creation time then UUID, both descending. The limit defaults to 30 and accepts 1–50. Send both `beforeCreatedAt` and `beforeId` from the last page's `nextCursor` for older messages. Preserve timestamp precision by passing the original string. The cursor is exclusive. A missing half returns 400. A null cursor in the response means there is no older page.

```json
{
  "messages": [{
    "id": "62941bcb-d46b-48ca-9662-69f93635fa08",
    "debateId": "4a864d00-a082-47a9-bbe7-48f66522f708",
    "userId": "4ca869d1-e28c-411b-9d0b-a19d0fdf1ae7",
    "content": "Hello",
    "createdAt": "2026-01-01T10:00:00.123456Z",
    "reactions": {"counts": {"GOOD_POINT": 2}, "myReaction": "GOOD_POINT"}
  }],
  "nextCursor": null
}
```

Counts omit zero values. Without reactions, `counts` is empty. Anonymous readers and viewers who have not reacted receive `myReaction: null`. A UUID breaks ties deterministically without establishing the actual send order. Messages do not store round or slot numbers.

**Open** — Message retries can duplicate a post. The server checks the slot active at processing time. A delayed draft does not carry an expected slot identifier.

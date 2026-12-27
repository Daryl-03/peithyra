# Identity and debate access

Anonymous spectators omit the STOMP `Authorization` header. Signed-in clients may send `Authorization: Bearer <token>` on `CONNECT`. The [inbound interceptor](../../backend/src/main/java/com/peithyra/api/config/internal/StompAuthenticationInterceptor.java) validates the JWT and resolves its subject to a Peithyra profile. The authentication name carries the internal UUID. Use that identity when checking membership and authorship.

The [subscription access use case](../../backend/src/main/java/com/peithyra/api/debate/internal/application/port/in/CheckDebateSubscriptionAccessUseCase.java) delegates to `DebateAccessPolicy.canSubscribe` using the debate status. A supplied token must be valid and resolve to an existing profile.

| State | Allowed subscribers |
| --- | --- |
| Waiting for an opponent or readiness | Everyone |
| Ongoing | Everyone |
| Done, canceled or missing | Nobody |

HTTP details and history remain public after completion. Missing and canceled debates return 404. Pass a valid token on the history request for personalized reactions. Writes require a profile. Only the active speaker can post or hand over, while authenticated spectators can react even after completion. See [debate rules](debate.md).

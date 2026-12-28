# Peithyra API

The backend runs text debates with timed speaking turns. Clients use HTTP to manage profiles, join debates, send messages and react. They subscribe over STOMP to receive changes after the database transaction commits.

Java 25 · Spring Boot 4.1 · Spring Modulith · PostgreSQL 18 · Flyway · Gradle Kotlin DSL

## Run locally

Run all commands from `backend/`. Both options use Docker Compose v2 and expose the API on port 8080. Choose one API process at a time.

- [Gradle or IntelliJ](#gradle-or-intellij) runs the API on your machine with PostgreSQL in Docker. Use this for development with Scalar.
- [Docker Compose](#docker-compose) runs both services in containers. Only Docker is required locally.

Use PostgreSQL 18 for local development. The [reaction queries](src/main/java/com/peithyra/api/debate/internal/adapters/persistence/jpa/SpringDataReactionRepository.java) use `RETURNING old.type, new.type` to calculate changes in reaction counts. Flyway applies [migrations](src/main/resources/db/migration) at startup, then Hibernate validates the schema.

### Gradle or IntelliJ

Install JDK 25. The repository includes the Gradle wrapper. Start PostgreSQL and wait for its health check.

```bash
docker compose -f ../compose.yaml -f ../compose-local.yaml up -d --wait postgres
```

Set the following environment variables in the backend run configuration or terminal. The examples use the Compose database defaults. Match any overrides in the repository's `.env` and replace the sample Kinde tenant. Gradle does not automatically load the Compose `.env`.

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5432/peithyra"
$env:SPRING_DATASOURCE_USERNAME = "peithyra"
$env:SPRING_DATASOURCE_PASSWORD = "peithyra"
$env:KINDE_ISSUER_URI = "https://your-tenant.kinde.com"
$env:KINDE_JWK_SET_URI = "https://your-tenant.kinde.com/.well-known/jwks.json"
$env:PEITHYRA_WEBSOCKET_ALLOWED_ORIGINS = "http://localhost:3000"
```

On Linux or macOS, use `export NAME="value"` for each variable. The WebSocket origin is the browser application's origin, including its scheme and port.

| Start the API | Windows PowerShell | Linux or macOS |
| --- | --- | --- |
| With Scalar | `.\gradlew.bat bootRun --args="--spring.profiles.active=dev"` | `./gradlew bootRun --args="--spring.profiles.active=dev"` |
| Default configuration | `.\gradlew.bat bootRun` | `./gradlew bootRun` |

In IntelliJ, run [BackendApplication](src/main/java/com/peithyra/api/BackendApplication.java) with the same variables. Add `SPRING_PROFILES_ACTIVE=dev` to that run configuration to enable Scalar on each launch.

### Docker Compose

Create or update `.env` at the repository root. These are the settings for the two backend services. Keep real credentials out of Git.

```dotenv
POSTGRES_DB=peithyra
POSTGRES_USER=peithyra
POSTGRES_PASSWORD=peithyra
KINDE_ISSUER_URI=https://your-tenant.kinde.com
KINDE_JWK_SET_URI=https://your-tenant.kinde.com/.well-known/jwks.json
PEITHYRA_WEBSOCKET_ALLOWED_ORIGINS=http://localhost:3000
```

```bash
docker compose -f ../compose.yaml -f ../compose-local.yaml up -d --build backend
docker compose -f ../compose.yaml -f ../compose-local.yaml logs -f backend
```

Compose starts PostgreSQL first and supplies the JDBC settings using the service name `postgres`. The [local override](../compose-local.yaml) publishes ports 5432 and 8080 on localhost. It leaves the Spring profile at its default. See the [root README](../README.md) for the full stack and shutdown commands.

## Verify the API

Open [health](http://localhost:8080/actuator/health) and check for `"status":"UP"`. Then open [the first page of debates](http://localhost:8080/api/debates?page=0&size=10) without a token. An empty page is expected on a new database.

The [default configuration](src/main/resources/application.yaml) serves HTTP and WebSocket traffic with the documentation routes disabled. The [dev profile](src/main/resources/application-dev.yaml) enables [Scalar](http://localhost:8080/scalar) and OpenAPI in [JSON](http://localhost:8080/v3/api-docs) and [YAML](http://localhost:8080/v3/api-docs.yaml). It keeps the same authentication rules for API calls.

In Scalar, enter a Kinde access token in the Bearer field for protected calls. Requests run against your local database and can change its data.

## HTTP and live events

| Task | Entry point | Access |
| --- | --- | --- |
| Register or read a profile | `POST /identity/register?username=…`, `GET /identity/me` | Kinde bearer token |
| Browse debates or inspect the current turn | `GET /api/debates`, `GET /api/debates/{debateId}` | Public |
| Create a debate | `POST /api/debates` | Registered profile |
| Join, leave, mark ready or hand over | [Debate commands](../docs/domain/chat.md#http-contract) | Registered profile, subject to debate rules |
| Read messages and reaction counts | `GET /api/debates/{debateId}/messages` | Public, with personalized `myReaction` for signed-in viewers |
| Post a message or change a reaction | [Message and reaction commands](../docs/domain/chat.md#http-contract) | Active speaker for messages, registered profile for reactions |

[Message history](../docs/domain/chat.md#history) returns the newest messages first. The default page size is 30 and the maximum is 50. For older messages, pass `nextCursor.createdAt` as `beforeCreatedAt` and `nextCursor.id` as `beforeId`. Preserve the timestamp precision. Stop when `nextCursor` is null.

Connect to `ws://localhost:8080/ws` with STOMP and subscribe to `/topic/debates/{debateId}`. Anonymous spectators can subscribe while a debate is waiting or ongoing. Signed-in clients can supply `Authorization: Bearer <token>` on `CONNECT`. The server rejects client `SEND` frames. After completion, details and history remain available over HTTP.

See [identity and access](../docs/domain/identity.md), [turn timing](../docs/domain/debate.md) and the [six STOMP event payloads](../docs/realtime/websocket.md#events).

## Code structure

| Package | Responsibility |
| --- | --- |
| [identity](src/main/java/com/peithyra/api/identity) | Maps Kinde subjects to Peithyra profiles and resolves the current user. |
| [debate](src/main/java/com/peithyra/api/debate) | Owns debate rules, use cases, HTTP controllers, persistence, turn scheduling and event publication. |
| [config](src/main/java/com/peithyra/api/config) | Configures HTTP security, WebSocket subscriptions and shared infrastructure. |

The [architecture guide](../docs/architecture/README.md) traces a readiness change from the use case to the STOMP broadcast. The broker and turn timers run in memory. At startup, the API reads active turns from the database, reschedules pending expirations and processes overdue turns. The broker does not replay missed events.

## Tests and builds

Use JDK 25 and a running Docker engine for the full suite. Testcontainers starts its own PostgreSQL 18 database independently of Compose. Set `PEITHYRA_WEBSOCKET_ALLOWED_ORIGINS` as shown above for tests that load the WebSocket configuration.

| Action | Windows PowerShell | Linux or macOS |
| --- | --- | --- |
| Run all tests | `.\gradlew.bat test` | `./gradlew test` |
| Debate use cases | `.\gradlew.bat test --tests "com.peithyra.api.debate.application.*"` | `./gradlew test --tests "com.peithyra.api.debate.application.*"` |
| Integration tests | `.\gradlew.bat test --tests "*IntegrationTest"` | `./gradlew test --tests "*IntegrationTest"` |
| Run tests and generate coverage | `.\gradlew.bat jacocoTestReport` | `./gradlew jacocoTestReport` |
| Clean, build and test | `.\gradlew.bat clean build` | `./gradlew clean build` |
| Package without running tests | `.\gradlew.bat bootJar` | `./gradlew bootJar` |

Gradle writes test results to `build/reports/tests/test/index.html`, JaCoCo coverage to `build/reports/jacoco/test/html/index.html` and JARs to `build/libs/`.

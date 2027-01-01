import { once } from "node:events";
import { cpSync } from "node:fs";
import { createServer } from "node:http";

// Next renders the list on the server. A single open seat shows it automatically.
const creator = { id: "alice", username: "Alice", side: "FOR" };
const debate = {
    id: "00000000-0000-4000-8000-000000000001",
    creatorId: creator.id,
    proposition: "Les musées devraient être gratuits.",
    createdAt: "2026-01-01T10:00:00Z",
    status: "WAITING_FOR_OPPONENT",
};
const api = createServer((request, response) => {
    const path = request.url?.split("?")[0];
    response.setHeader("Content-Type", "application/json");
    if (path === "/api/debates") {
        response.end(
            JSON.stringify({
                content: [{ ...debate, participantViewList: [creator] }],
                page: 0,
                size: 60,
                totalPages: 1,
                totalElements: 1,
            }),
        );
    } else if (path === `/api/debates/${debate.id}`) {
        response.end(
            JSON.stringify({
                ...debate,
                description: "Un débat sur la gratuité.",
                participants: [{ ...creator, isReady: false }],
                format: { numberOfTurns: 3, turnTimeLimitSeconds: 180 },
            }),
        );
    } else {
        response.writeHead(404).end();
    }
});

// Use a local fixture for server-side requests, even if an app .env is present.
api.listen(0, "127.0.0.1");
await once(api, "listening");
process.env.BACKEND_URL = `http://127.0.0.1:${api.address().port}`;

// Serve the same standalone build and static assets as the production image.
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
await import("../.next/standalone/server.js");

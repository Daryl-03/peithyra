// Report transport metadata only. Error objects can contain a full Zod input or message.
export function reportReadFailure(
    operation: "selection" | "sync" | "history",
    debateId: string,
    response?: Response,
) {
    console.warn(`debate.${operation}_failed`, {
        debateId,
        status: response?.status,
        requestId: response?.headers.get("X-Request-ID"),
        reason: !response ? "network" : response.ok ? "invalid_data" : "http",
    });
}

import { ApiError } from "@/lib/apis/api-error";
import { logUnexpected } from "@/lib/apis/diagnostics";

export function copyRequestId(headers: Headers, requestId: string | null) {
    if (requestId) headers.set("X-Request-ID", requestId);
}

export function readFailure(
    error: unknown,
    headers: Headers,
    request: Request,
    resource: "debate" | "messages",
) {
    if (error instanceof ApiError) {
        copyRequestId(headers, error.requestId);
    } else if (!request.signal.aborted) {
        logUnexpected(`agora.${resource}_failed`, error);
    }
    const missing = error instanceof ApiError && error.status === 404;
    return new Response(null, { status: missing ? 404 : 502, headers });
}

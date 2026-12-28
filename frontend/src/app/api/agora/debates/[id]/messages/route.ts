import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { messageCursorSchema } from "@/features/debates/model/conversation";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import {
    getAuthenticatedJsonWithHeaders,
    getPublicJsonWithHeaders,
} from "@/lib/apis/backend-fetch";
import { copyRequestId, readFailure } from "../response-headers";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) return new Response(null, { status: 400 });
    const search = new URL(request.url).searchParams;
    const query = new URLSearchParams({ limit: "30" });
    if (search.has("beforeId") || search.has("beforeCreatedAt")) {
        const cursor = messageCursorSchema.safeParse({
            id: search.get("beforeId"),
            createdAt: search.get("beforeCreatedAt"),
        });
        if (!cursor.success) return new Response(null, { status: 400 });
        query.set("beforeId", cursor.data.id);
        query.set("beforeCreatedAt", cursor.data.createdAt);
    }
    const path = `/api/debates/${id.data}/messages?${query}`;
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    try {
        const result = (await getKindeServerSession().isAuthenticated())
            ? await getAuthenticatedJsonWithHeaders(
                  path,
                  { signal: request.signal },
                  { redirectOnAuthError: false },
              )
            : await getPublicJsonWithHeaders(path, request.signal);
        if ("error" in result) {
            copyRequestId(headers, result.error.requestId);
            return new Response(null, { status: result.error.status, headers });
        }
        copyRequestId(headers, result.headers.get("X-Request-ID"));
        return Response.json(result.data, { headers });
    } catch (error) {
        return readFailure(error, headers, request, "messages");
    }
}

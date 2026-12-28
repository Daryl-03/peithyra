import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { messageCursorSchema } from "@/features/debates/model/conversation";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import {
    backendFetch,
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
        if (await getKindeServerSession().isAuthenticated()) {
            const response = await backendFetch(
                path,
                { signal: request.signal },
                { redirectOnAuthError: false },
            );
            copyRequestId(headers, response.headers.get("X-Request-ID"));
            if (!response.ok)
                return new Response(null, { status: response.status, headers });
            return Response.json(await response.json(), { headers });
        }
        const { data, headers: upstream } = await getPublicJsonWithHeaders(
            path,
            request.signal,
        );
        copyRequestId(headers, upstream.get("X-Request-ID"));
        return Response.json(data, { headers });
    } catch (error) {
        return readFailure(error, headers, request, "messages");
    }
}

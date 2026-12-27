import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { messageCursorSchema } from "@/features/debates/model/conversation";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { ApiError } from "@/lib/apis/api-error";
import { backendFetch, getPublicJson } from "@/lib/apis/backend-fetch";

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
    const headers = { "Cache-Control": "private, no-store" };
    try {
        if (await getKindeServerSession().isAuthenticated()) {
            const response = await backendFetch(
                path,
                { signal: request.signal },
                { redirectOnAuthError: false },
            );
            if (!response.ok)
                return new Response(null, { status: response.status, headers });
            return Response.json(await response.json(), { headers });
        }
        return Response.json(await getPublicJson(path, request.signal), {
            headers,
        });
    } catch (error) {
        return new Response(null, {
            status:
                error instanceof ApiError && error.status === 404 ? 404 : 502,
            headers,
        });
    }
}

import { fetchDebate } from "@/features/debates/api/api";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { ApiError } from "@/lib/apis/api-error";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) return new Response(null, { status: 400 });

    try {
        const receivedAt = Date.now();
        const debate = await fetchDebate(id.data, request.signal);
        if (debate.status === "CANCELED")
            return new Response(null, { status: 410 });
        return Response.json(debate, {
            headers: {
                "Cache-Control": "no-store",
                "X-Server-Received-At": String(receivedAt),
                "X-Server-Time": String(Date.now()),
            },
        });
    } catch (error) {
        const missing = error instanceof ApiError && error.status === 404;
        return new Response(null, { status: missing ? 404 : 502 });
    }
}

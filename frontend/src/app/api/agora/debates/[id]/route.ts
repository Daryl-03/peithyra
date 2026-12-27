import { fetchDebateWithHeaders } from "@/features/debates/api/api";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { ApiError } from "@/lib/apis/api-error";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) return new Response(null, { status: 400 });

    try {
        const { data: debate, headers: upstream } =
            await fetchDebateWithHeaders(id.data, request.signal);
        if (debate.status === "CANCELED")
            return new Response(null, { status: 410 });
        const headers = new Headers({ "Cache-Control": "no-store" });
        for (const name of ["X-Server-Received-At", "X-Server-Time"]) {
            const value = upstream.get(name);
            if (value !== null) headers.set(name, value);
        }
        return Response.json(debate, { headers });
    } catch (error) {
        const missing = error instanceof ApiError && error.status === 404;
        return new Response(null, { status: missing ? 404 : 502 });
    }
}

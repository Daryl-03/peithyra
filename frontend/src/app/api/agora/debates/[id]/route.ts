import { fetchDebateWithHeaders } from "@/features/debates/api/api";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { copyRequestId, readFailure } from "./response-headers";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) return new Response(null, { status: 400 });

    const headers = new Headers({ "Cache-Control": "no-store" });
    try {
        const { data: debate, headers: upstream } =
            await fetchDebateWithHeaders(id.data, request.signal);
        copyRequestId(headers, upstream.get("X-Request-ID"));
        if (debate.status === "CANCELED")
            return new Response(null, { status: 410, headers });
        for (const name of ["X-Server-Received-At", "X-Server-Time"]) {
            const value = upstream.get(name);
            if (value !== null) headers.set(name, value);
        }
        return Response.json(debate, { headers });
    } catch (error) {
        return readFailure(error, headers, request, "debate");
    }
}

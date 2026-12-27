import "server-only";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { ApiError } from "./api-error";

async function sendRequest(path: string, options: RequestInit) {
    const startedAt = performance.now();
    const response = await fetch(
        `${process.env.BACKEND_URL}${path}`,
        options,
    ).catch((error: unknown) => {
        throw ApiError.fromUnknown(error);
    });
    console.info("Backend HTTP response", {
        method: options.method ?? "GET",
        path: path.split("?")[0],
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
        requestId: response.headers.get("X-Request-ID"),
    });
    return response;
}

export async function getPublicJson<T>(
    path: string,
    signal?: AbortSignal,
): Promise<T> {
    const { data } = await getPublicJsonWithHeaders<T>(path, signal);
    return data;
}

export async function getPublicJsonWithHeaders<T>(
    path: string,
    signal?: AbortSignal,
): Promise<{ data: T; headers: Headers }> {
    const response = await sendRequest(path, {
        cache: "no-cache",
        ...(signal && { signal }),
    });
    if (!response.ok) throw await ApiError.fromResponse(response);
    return { data: await response.json(), headers: response.headers };
}

export async function backendFetch(
    path: string,
    options: RequestInit = {},
    { redirectOnAuthError = true }: { redirectOnAuthError?: boolean } = {},
): Promise<Response> {
    const { getAccessTokenRaw } = getKindeServerSession();
    const token = await getAccessTokenRaw();
    if (!token) {
        if (redirectOnAuthError) redirect("/api/auth/login");
        return new Response(null, { status: 401 });
    }
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);

    const response = await sendRequest(path, {
        cache: "no-store",
        ...options,
        headers,
    });
    if (redirectOnAuthError) {
        if (response.status === 401) redirect("/api/auth/login");
        if (response.status === 403) {
            const error = await response
                .clone()
                .json()
                .catch(() => null);
            if (error?.code === "ONBOARDING_REQUIRED") redirect("/onboarding");
        }
    }
    return response;
}

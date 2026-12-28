import "server-only";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { ApiError } from "./api-error";
import { failureType } from "./diagnostics";

async function sendRequest(path: string, options: RequestInit) {
    const startedAt = performance.now();
    const context = {
        method: options.method ?? "GET",
        path: path.split("?")[0],
    };
    const elapsed = () => Math.round(performance.now() - startedAt);
    const response = await fetch(
        `${process.env.BACKEND_URL}${path}`,
        options,
    ).catch((error: unknown) => {
        // Navigations abort pending requests. A timeout is a real failure.
        if (
            options.signal?.aborted &&
            options.signal.reason?.name !== "TimeoutError"
        )
            throw error;
        console.error("backend.fetch_failed", {
            ...context,
            durationMs: elapsed(),
            type: failureType(error),
        });
        throw ApiError.fromUnknown(error);
    });
    const details = {
        ...context,
        status: response.status,
        durationMs: elapsed(),
        requestId: response.headers.get("X-Request-ID"),
    };
    if (response.ok) {
        console.info("backend.response", details);
        return { response };
    }
    const error = await ApiError.fromResponse(response.clone());
    const level = response.status >= 500 ? "error" : "warn";
    console[level]("backend.http_failed", { ...details, code: error.code });
    return { response, error };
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
    const { response, error } = await sendRequest(path, {
        cache: "no-cache",
        ...(signal && { signal }),
    });
    if (error) throw error;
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

    const { response, error } = await sendRequest(path, {
        cache: "no-store",
        ...options,
        headers,
    });
    if (redirectOnAuthError) {
        if (response.status === 401) redirect("/api/auth/login");
        if (error?.status === 403 && error.code === "ONBOARDING_REQUIRED")
            redirect("/onboarding");
    }
    return response;
}

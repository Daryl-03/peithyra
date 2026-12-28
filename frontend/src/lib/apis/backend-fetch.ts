import "server-only";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { ApiError, DEFAULT_API_ERROR_MESSAGE } from "./api-error";
import { failureType } from "./diagnostics";

function isNavigationAbort(signal?: AbortSignal | null) {
    return signal?.aborted && signal.reason?.name !== "TimeoutError";
}

async function sendRequest(
    path: string,
    options: RequestInit,
    format: "raw" | "json",
) {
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
        if (isNavigationAbort(options.signal)) throw error;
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
    if (response.ok) return { response, details };

    const error = await ApiError.fromResponse(response, {
        preserveBody: format === "raw",
    });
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
    const { response, details, error } = await sendRequest(
        path,
        {
            cache: "no-cache",
            ...(signal && { signal }),
        },
        "json",
    );
    if (error) throw error;

    let data: T;
    try {
        data = await response.json();
    } catch (cause) {
        if (isNavigationAbort(signal)) throw cause;
        const type = failureType(cause);
        console.error("backend.invalid_response", { ...details, type });
        // A parser exception can include a fragment of the upstream body.
        throw new ApiError(
            type === "SyntaxError"
                ? "INVALID_BACKEND_JSON"
                : "BACKEND_READ_FAILED",
            DEFAULT_API_ERROR_MESSAGE,
            502,
            { requestId: details.requestId },
        );
    }
    console.info("backend.response", details);
    return { data, headers: response.headers };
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

    const { response, details, error } = await sendRequest(
        path,
        {
            cache: "no-store",
            ...options,
            headers,
        },
        "raw",
    );
    if (!error) console.info("backend.response", details);
    else if (redirectOnAuthError) {
        if (error.status === 401) redirect("/api/auth/login");
        if (error.status === 403 && error.code === "ONBOARDING_REQUIRED")
            redirect("/onboarding");
    }
    return response;
}

import "server-only";

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { ApiError, DEFAULT_API_ERROR_MESSAGE } from "./api-error";
import { failureType } from "./diagnostics";

type AuthOptions = { redirectOnAuthError?: boolean };
type ResponseDetails = {
    method: string;
    path: string;
    status: number;
    durationMs: number;
    requestId: string | null;
};

function requestFailureType(cause: unknown, signal?: AbortSignal | null) {
    // Fetch can reject a timed-out body with AbortError. The signal knows why.
    if (!signal?.aborted) return failureType(cause);
    if (signal.reason?.name === "TimeoutError") return "TimeoutError";
    throw signal.reason;
}

function reportReadFailure(
    cause: unknown,
    details: ResponseDetails,
    signal?: AbortSignal | null,
): never {
    const type = requestFailureType(cause, signal);
    console.error("backend.invalid_response", { ...details, type });
    // A parser exception can include a fragment of the upstream body.
    throw new ApiError(
        type === "SyntaxError" ? "INVALID_BACKEND_JSON" : "BACKEND_READ_FAILED",
        DEFAULT_API_ERROR_MESSAGE,
        502,
        { requestId: details.requestId },
    );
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
    const { signal } = options;
    const response = await fetch(
        `${process.env.BACKEND_URL}${path}`,
        options,
    ).catch((error: unknown) => {
        const type = requestFailureType(error, signal);
        console.error("backend.fetch_failed", {
            ...context,
            durationMs: elapsed(),
            type,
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
        signal,
    }).catch((cause: unknown) => reportReadFailure(cause, details, signal));
    const level = response.status >= 500 ? "error" : "warn";
    console[level]("backend.http_failed", { ...details, code: error.code });
    return { response, error };
}

async function readBackendJson<T>(
    { response, details }: { response: Response; details: ResponseDetails },
    signal?: AbortSignal | null,
): Promise<{ data: T; headers: Headers }> {
    let data: T;
    try {
        data = await response.json();
        signal?.throwIfAborted();
    } catch (cause) {
        reportReadFailure(cause, details, signal);
    }
    console.info("backend.response", details);
    return { data, headers: response.headers };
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
) {
    const result = await sendRequest(
        path,
        { cache: "no-cache", ...(signal && { signal }) },
        "json",
    );
    if (result.error) throw result.error;
    return readBackendJson<T>(result, signal);
}

async function sendAuthenticatedRequest(
    path: string,
    options: RequestInit,
    { redirectOnAuthError = true }: AuthOptions,
    format: "raw" | "json",
) {
    const { getAccessTokenRaw } = getKindeServerSession();
    const token = await getAccessTokenRaw();
    if (!token) {
        if (redirectOnAuthError) redirect("/api/auth/login");
        return {
            response: new Response(null, { status: 401 }),
            error: new ApiError("UNAUTHORIZED", DEFAULT_API_ERROR_MESSAGE, 401),
        };
    }
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);

    const result = await sendRequest(
        path,
        { cache: "no-store", ...options, headers },
        format,
    );
    if (redirectOnAuthError && result.error) {
        const { status, code } = result.error;
        if (status === 401) redirect("/api/auth/login");
        if (status === 403 && code === "ONBOARDING_REQUIRED")
            redirect(
                getPathname({ href: "/onboarding", locale: await getLocale() }),
            );
    }
    return result;
}

export async function getAuthenticatedJsonWithHeaders<T>(
    path: string,
    options: RequestInit = {},
    auth: AuthOptions = {},
) {
    const result = await sendAuthenticatedRequest(path, options, auth, "json");
    // Authenticated routes may need to forward the original rejection status.
    if (result.error) return { error: result.error };
    return readBackendJson<T>(result, options.signal);
}

export async function backendFetch(
    path: string,
    options: RequestInit = {},
    auth: AuthOptions = {},
): Promise<Response> {
    const result = await sendAuthenticatedRequest(path, options, auth, "raw");
    if (!result.error) console.info("backend.response", result.details);
    return result.response;
}

export const DEFAULT_API_ERROR_MESSAGE =
    "Le service est momentanément indisponible. Veuillez réessayer.";

export class ApiError extends Error {
    private static readonly errors = new WeakMap<Response, Promise<ApiError>>();
    public readonly requestId: string | null;

    constructor(
        public readonly code: string,
        message: string,
        public readonly status: number,
        options?: ErrorOptions & { requestId?: string | null },
    ) {
        super(message, options);
        this.name = "ApiError";
        this.requestId = options?.requestId ?? null;
    }

    static fromResponse(
        response: Response,
        {
            preserveBody = false,
            signal,
        }: {
            preserveBody?: boolean;
            signal?: AbortSignal | null;
        } = {},
    ): Promise<ApiError> {
        // Logging, redirects and the caller share one parse per response.
        const existing = ApiError.errors.get(response);
        if (existing) return existing;
        const error = ApiError.parseError(
            preserveBody ? response.clone() : response,
            signal,
        );
        ApiError.errors.set(response, error);
        return error;
    }

    private static async parseError(
        response: Response,
        signal?: AbortSignal | null,
    ): Promise<ApiError> {
        let body: unknown;
        try {
            body = await response.json();
        } catch (cause) {
            // An empty or non-JSON error body still carries a usable HTTP status.
            if (!(cause instanceof SyntaxError)) throw cause;
        }
        signal?.throwIfAborted();
        let code = "UNKNOWN_ERROR";
        if (
            typeof body === "object" &&
            body !== null &&
            "code" in body &&
            typeof body.code === "string" &&
            /^[A-Z][A-Z0-9_]{0,80}$/.test(body.code)
        ) {
            code = body.code;
        }
        // Keep the backend's machine code. A free-form message can reach Next's error logs.
        return new ApiError(code, DEFAULT_API_ERROR_MESSAGE, response.status, {
            requestId: response.headers.get("X-Request-ID"),
        });
    }

    static fromUnknown(cause: unknown): ApiError {
        if (cause instanceof ApiError) return cause;
        return new ApiError("UNKNOWN_ERROR", DEFAULT_API_ERROR_MESSAGE, 500, {
            cause,
        });
    }
}

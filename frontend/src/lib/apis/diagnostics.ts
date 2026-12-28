import "server-only";

// Never serialize a thrown value. Error messages and causes may contain user input.
export function failureType(error: unknown) {
    if (error instanceof Error || error instanceof DOMException) {
        switch (error.name) {
            case "TimeoutError":
            case "AbortError":
            case "TypeError":
            case "SyntaxError":
            case "ZodError":
            case "RangeError":
                return error.name;
        }
    }
    return "UnexpectedError";
}

export function logUnexpected(event: string, error: unknown) {
    // Extract the source filename and position, not the exception message or absolute path.
    const location =
        error instanceof Error
            ? error.stack
                  ?.split("\n")
                  .find((line) => line.trimStart().startsWith("at "))
            : undefined;
    const frame = location?.match(
        /(?:^|[\\/ (])([\w.-]{1,160}\.[cm]?[jt]sx?:\d+:\d+)\)?$/,
    )?.[1];
    console.error(event, { type: failureType(error), frame });
}

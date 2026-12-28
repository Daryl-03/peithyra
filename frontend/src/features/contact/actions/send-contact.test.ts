import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { sendContact } from "./send-contact";

vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({}));
const post = vi.fn<typeof fetch>();
const input = {
    reason: "idea" as const,
    email: "    Alice@example.org  ",
    message: " Un fil continu ! ",
    website: "",
    requestId: "00000000-0000-4000-8000-000000000001",
};

beforeEach(() => {
    post.mockReset().mockImplementation(async () =>
        Response.json({ id: "message" }),
    );
    vi.stubGlobal("fetch", post);
    vi.stubEnv("RESEND_API_KEY", "test-only");
    vi.stubEnv("CONTACT_FROM_EMAIL", "from@example.com");
    vi.stubEnv("CONTACT_TO_EMAIL", "to@example.com");
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

test("l’expéditeur et le destinataire sont fixes, l’adresse du visiteur sert à répondre", async () => {
    expect((await sendContact(input)).data?.status).toBe("sent");
    const [url, request] = post.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(request?.headers).toMatchObject({
        Authorization: "Bearer test-only",
        "Idempotency-Key": `peithyra-contact/${input.requestId}`,
    });
    expect(JSON.parse(String(request?.body))).toEqual({
        from: "from@example.com",
        to: ["to@example.com"],
        reply_to: "Alice@example.org",
        subject: "[Peithyra] Proposer une idée",
        text: "Un fil continu !",
    });
});
test.each([
    { email: "a@b.c\r\ncc: x@y.com" },
    { message: "   " },
    { message: "a".repeat(4001) },
    { website: "spam" },
    { requestId: "bad" },
])("le serveur refuse les données non valides (%#)", async (change) => {
    expect(
        (await sendContact({ ...input, ...change })).validationErrors,
    ).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
});
test("absence de clé, refus, accusé vide et erreur réseau ne produisent aucune confirmation", async () => {
    const draft = { ...input, email: "missing@example.org" };
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await sendContact(draft)).data?.status).toBe("failed");
    expect(post).not.toHaveBeenCalled();
    vi.stubEnv("RESEND_API_KEY", "test-only");
    post.mockResolvedValueOnce(new Response(null, { status: 503 }))
        .mockResolvedValueOnce(Response.json({}))
        .mockRejectedValueOnce(new Error("network"));
    expect((await sendContact(draft)).data?.status).toBe("failed");
    expect((await sendContact(draft)).data?.status).toBe("failed");
    expect((await sendContact(draft)).data).toBeUndefined();
});
test("la limite par adresse ignore la casse et expire après dix minutes", async () => {
    vi.useFakeTimers();
    const draft = { ...input, email: "limited@example.org" };
    for (let i = 0; i < 3; i++)
        expect((await sendContact(draft)).data?.status).toBe("sent");
    expect(
        (await sendContact({ ...draft, email: "LIMITED@example.org" })).data
            ?.status,
    ).toBe("limited");
    expect(post).toHaveBeenCalledTimes(3);
    vi.advanceTimersByTime(600001);
    expect((await sendContact(draft)).data?.status).toBe("sent");
});

test.each([
    [new DOMException("test-only", "TimeoutError"), "timeout"],
    [new TypeError("test-only"), "network"],
    [new SyntaxError("test-only"), "invalid_receipt"],
] as const)("identifie la cause technique sans exposer la demande (%#)", async (failure, reason) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockRejectedValueOnce(failure);
    const result = await sendContact({
        ...input,
        email: `${reason}@example.org`,
    });
    expect(result.data).toBeUndefined();
    expect(error).toHaveBeenCalledExactlyOnceWith("contact.send_failed", {
        provider: "resend",
        requestId: input.requestId,
        reason,
    });
});

test("un refus de Resend garde le statut sans le corps du fournisseur", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    post.mockResolvedValueOnce(
        Response.json({ message: input.email }, { status: 403 }),
    );
    expect(
        (await sendContact({ ...input, email: "refused@example.org" })).data
            ?.status,
    ).toBe("failed");
    expect(error).toHaveBeenCalledExactlyOnceWith("contact.send_failed", {
        requestId: input.requestId,
        provider: "resend",
        status: 403,
    });
});

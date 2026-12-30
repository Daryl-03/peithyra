import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LanguageMenu } from "@/components/layout/language-menu";
import { render } from "@/test/render";
import { sendContact } from "../actions/send-contact";
import { ContactForm } from "./contact-form";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    usePathname: () => "/en/contact",
    useRouter: () => ({ replace }),
}));
vi.mock("../actions/send-contact", () => ({ sendContact: vi.fn() }));

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
});

test("incomplete contact details survive a language switch but not an ordinary navigation", async () => {
    const form = <ContactForm onSent={vi.fn()} />;
    const source = render(
        <>
            <LanguageMenu />
            {form}
        </>,
        "en",
    );
    const email = "camille@";
    const message = "Ligne 1\n  Ligne 2… ";
    fireEvent.change(screen.getByLabelText("Your email address"), {
        target: { value: email },
    });
    fireEvent.change(screen.getByLabelText("Your message"), {
        target: { value: message },
    });
    fireEvent.click(screen.getByRole("button", { name: /Change language/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Français" }));
    expect(replace).toHaveBeenCalledWith("/fr/contact", { scroll: false });
    source.unmount();

    const target = render(form, "fr");
    expect(screen.getByDisplayValue(email)).toHaveProperty("id", "email");
    expect(screen.getByRole("textbox", { name: /message/i })).toHaveProperty(
        "value",
        message,
    );
    expect(sendContact).not.toHaveBeenCalled();
    target.unmount();

    render(form, "fr");
    expect(screen.queryByDisplayValue(email)).toBeNull();
    expect(screen.getByRole("textbox", { name: /message/i })).toHaveProperty(
        "value",
        "",
    );
});

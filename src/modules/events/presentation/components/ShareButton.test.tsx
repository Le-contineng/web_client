import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "@/shared/i18n/messages/fr.json";
import { ShareButton } from "@/modules/events/presentation/components/ShareButton";

const toastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (m: string) => toastSuccess(m) },
}));

const originalShare = Object.getOwnPropertyDescriptor(navigator, "share");
const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

afterEach(() => {
  if (originalShare) Object.defineProperty(navigator, "share", originalShare);
  else Reflect.deleteProperty(navigator, "share");
  if (originalClipboard)
    Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
  vi.clearAllMocks();
});

describe("ShareButton", () => {
  it("partage le lien avec ?via=partage via navigator.share s'il est disponible", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: share,
      configurable: true,
    });

    render(
      <NextIntlClientProvider locale="fr" messages={messages}>
        <ShareButton
          variant="secondary"
          size="sm"
          url="https://example.com/p/club-echecs"
          title="Club échecs"
          text="Échecs le jeudi."
        />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Partager" }));

    await waitFor(() => {
      expect(share).toHaveBeenCalledWith({
        title: "Club échecs",
        text: "Échecs le jeudi.",
        url: "https://example.com/p/club-echecs?via=partage",
      });
    });
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("copie le lien dans le presse-papiers si navigator.share est absent", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <NextIntlClientProvider locale="fr" messages={messages}>
        <ShareButton
          variant="secondary"
          size="sm"
          url="https://example.com/p/club-echecs"
          title="Club échecs"
          text="Club échecs"
        />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Partager" }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "https://example.com/p/club-echecs?via=partage",
      );
      expect(toastSuccess).toHaveBeenCalledWith(messages.share.linkCopied);
    });
  });
});

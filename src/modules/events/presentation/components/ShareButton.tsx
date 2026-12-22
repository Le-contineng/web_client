"use client";

import { ShareFatIcon } from "@/shared/components/icons";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

type Share = {
  /** Adresse de la fiche ; par défaut, construite depuis l'origine du site. */
  url?: string;
  path?: string;
  title: string;
  text: string;
  onShare?: () => Promise<void>;
};

/**
 * « Partager » (US-36) : menu de partage du téléphone s'il existe, sinon copie
 * du lien. Le lien porte `?via=partage` pour mesurer les arrivées par lien partagé.
 */
function useShare({ url, path, title, text, onShare }: Share) {
  const t = useTranslations("share");
  return async function partager() {
    const base = url ?? `${window.location.origin}${path ?? ""}`;
    const link = `${base}?via=partage`;
    void onShare?.();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: link });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await navigator.clipboard.writeText(link);
    toast.success(t("linkCopied"));
  };
}

export function ShareButton({
  className,
  variant = "default",
  size = "default",
  ...share
}: Share &
  Pick<ComponentProps<typeof Button>, "variant" | "size"> & {
    className?: string;
  }) {
  const t = useTranslations("share");
  const shareEvent = useShare(share);
  return (
    <Button
      onClick={shareEvent}
      variant={variant}
      size={size}
      className={className}
    >
      <ShareFatIcon /> {t("share")}
    </Button>
  );
}

/** Variante icône seule, comme la flèche de partage des réseaux sociaux sous une publication. */
export function ShareIconButton({
  className,
  ...share
}: Share & { className?: string }) {
  const t = useTranslations("share");
  const shareEvent = useShare(share);
  return (
    <button
      type="button"
      onClick={shareEvent}
      aria-label={t("share")}
      title={t("share")}
      className={cn(
        "grid size-10 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-6",
        className,
      )}
    >
      <ShareFatIcon />
    </button>
  );
}

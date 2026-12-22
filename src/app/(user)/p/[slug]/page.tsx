import { CalendarDaysIcon, FlagBannerIcon } from "@/shared/components/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EventGrid, ShareButton } from "@/modules/events";
import { getPageEvents } from "@/modules/events/server";
import { FollowButton, PageProfileHeader } from "@/modules/pages";
import {
  getCurrentUser,
  getMyPage,
  getPageBySlug,
} from "@/modules/pages/server";
import { SuggestionBadge } from "@/modules/suggestions";
import { isSuggestionBoxOpen } from "@/modules/suggestions/server";
import { buttonVariants } from "@/shared/ui/button";
import { clientEnv } from "@/shared/config/env.client";
import { BackBar } from "@/shared/components/layout/BackBar";
import { Suspense } from "react";
import { ContentSkeleton } from "@/shared/components/layout/ContentSkeleton";

export async function generateMetadata({
  params,
}: PageProps<"/p/[slug]">): Promise<Metadata> {
  const detail = await getPageBySlug((await params).slug);
  return detail
    ? { title: detail.page.name, description: detail.page.description }
    : {};
}

/** Page publique d'une page organisatrice, façon profil Instagram. */
async function PublicPage({ params, searchParams }: PageProps<"/p/[slug]">) {
  const t = await getTranslations();
  const detail = await getPageBySlug((await params).slug);
  if (!detail) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        <FlagBannerIcon className="size-12 text-muted-foreground" />
        <h1 className="text-xl font-semibold">{t("pages.public.notFound")}</h1>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          {t("events.backToList")}
        </Link>
      </div>
    );
  }
  const { page, followerCount, viewer } = detail;
  const events = await getPageEvents(page.slug);
  // Ses membres retrouvent ici « Modifier la page » (propriétaire) et la gestion
  const membership = await getMyPage(page.slug);
  // Boîte à suggestions : pour les non-membres, tant que le propriétaire la laisse ouverte
  const signedIn = !!(await getCurrentUser());
  const suggestionBox =
    !membership && (await isSuggestionBoxOpen(page.id)) ? (
      <SuggestionBadge
        // Retour de la connexion : la pastille repart de zéro, formulaire ouvert
        key={signedIn ? "signed-in" : "anonymous"}
        pageId={page.id}
        pageName={page.name}
        pagePhotoUrl={page.photoUrl}
        signedIn={signedIn}
        autoOpen={(await searchParams).suggest === "1"}
      />
    ) : null;
  const secondary = buttonVariants({ variant: "secondary", size: "sm" });
  return (
    <div className="mx-auto max-w-4xl sm:px-6 md:pt-6">
      <BackBar title={page.name} />
      <PageProfileHeader
        page={page}
        eventCount={events.length}
        followerCount={followerCount}
        avatarBadge={suggestionBox}
        actions={
          <>
            {/* Ouvert à tous, membres compris ; sans session, mène à la connexion */}
            <FollowButton
              slug={page.slug}
              following={viewer?.following ?? null}
            />
            {membership && (
              <>
                {membership.role === "owner" && (
                  <Link
                    href={`/studio/${page.slug}/profil`}
                    className={secondary}
                  >
                    {t("pages.edit.action")}
                  </Link>
                )}
                <Link href={`/studio/${page.slug}`} className={secondary}>
                  {t("pages.myPages.manage")}
                </Link>
              </>
            )}
            <ShareButton
              variant="secondary"
              size="sm"
              url={`${clientEnv.NEXT_PUBLIC_SITE_URL}/p/${page.slug}`}
              title={page.name}
              text={page.description || page.name}
            />
          </>
        }
      />
      {/* Onglet unique, icône seule soulignée, façon profil de réseau social */}
      <div className="border-b">
        <h2 className="mx-auto flex h-12 w-full max-w-2xl justify-center">
          <span
            title={t("events.listTitle")}
            className="flex w-24 items-center justify-center border-b-2 border-foreground"
          >
            <CalendarDaysIcon className="size-6" />
            <span className="sr-only">{t("events.listTitle")}</span>
          </span>
        </h2>
      </div>
      {events.length ? (
        <EventGrid events={events} className="lg:grid-cols-3 xl:grid-cols-3" />
      ) : (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {t("pages.public.noEvents")}
        </p>
      )}
    </div>
  );
}

/**
 * Les paramètres d'URL et la session sont lus dans PagePublique, derrière ce
 * Suspense : le cadre de la page reste instantané (Cache Components).
 */
export default function Page(props: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <PublicPage {...props} />
    </Suspense>
  );
}

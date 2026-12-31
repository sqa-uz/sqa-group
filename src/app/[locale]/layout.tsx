import type { Metadata } from "next";
import { golos } from "@/fonts/golos";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { htmlLang } from "@/i18n/locale";
import { routing } from "@/i18n/routing";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";
import MobileActionBar from "@/components/public/MobileActionBar";
import FestivePage from "@/components/public/FestivePage";
import PageViewTracker from "@/components/public/PageViewTracker";
import { getDisabledPageKeys } from "@/lib/pageSettings";
import { PAGES } from "@/lib/pages";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { newYear } from "@/lib/newYear";
import { getTashkentWeather } from "@/lib/weather";
import { SITE_URL } from "@/lib/seo";

/** Message namespaces used by "use client" components (Header, forms, search, org chart). */
const CLIENT_NAMESPACES = ["nav", "common", "apply", "appeals", "consent", "products", "structurePage"] as const;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return {
    title: {
      default: t("metaTitle"),
      template: "%s · SQA Group",
    },
    description: t("heroText"),
    metadataBase: new URL(SITE_URL),
    // the notice in the footer once more for programs; tdm-reservation: text and data mining rights are reserved (W3C TDMRep)
    other: { copyright: (await getTranslations({ locale, namespace: "footer" }))("noCopy"), "tdm-reservation": "1" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [disabledKeys, weather, messages] = await Promise.all([getDisabledPageKeys(), getTashkentWeather(), getMessages()]);
  // Only the namespaces client components read go into the page; the rest stays on the server.
  const clientMessages = Object.fromEntries(CLIENT_NAMESPACES.filter((ns) => ns in messages).map((ns) => [ns, messages[ns]]));
  const disabled = new Set(disabledKeys);
  const hiddenHrefs = PAGES.filter((p) => disabled.has(p.key)).map((p) => p.href);

  // the pages are rebuilt every hour with the weather, so the season starts and ends by itself
  const greetYear = newYear(new Date());
  const greeting = greetYear && (await getTranslations("home"))("newYear", { year: String(greetYear) });

  return (
    // The theme script sets data-theme on <html> before hydration. The font variable must sit here too:
    // Tailwind resolves --font-sans on :root, so on <body> it fell back to the system font.
    <html lang={htmlLang(locale)} data-theme="light" className={golos.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans">
        <NextIntlClientProvider messages={clientMessages}>
          <Header hiddenHrefs={hiddenHrefs} weather={weather} />
          {greeting && <FestivePage greeting={greeting} />}
          <main>{children}</main>
          <Footer hiddenHrefs={hiddenHrefs} />
          <MobileActionBar hiddenHrefs={hiddenHrefs} />
          <PageViewTracker />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

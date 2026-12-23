import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import VacancyResponseForm from "./VacancyResponseForm";
import { PHONE_MAIN, PHONE_MAIN_TEL } from "@/lib/company";

/** The response form with its explanation; closes both the list and every vacancy page. */
export default async function RespondSection({ title, text, vacancyId }: { title: string; text: string; vacancyId?: string }) {
  const [t, messages] = await Promise.all([getTranslations("vacancies"), getMessages()]);
  return (
    <section id="respond" className="mt-16 grid scroll-mt-32 grid-cols-[minmax(0,1fr)] gap-8 rounded-card border border-line bg-band p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <p className="mt-3 leading-relaxed text-ink-soft">{text}</p>
        <a href={PHONE_MAIN_TEL} className="mt-5 inline-block text-lg font-bold text-primary hover:underline">
          {PHONE_MAIN}
        </a>
        <p className="mt-6 border-t border-line pt-5 text-sm leading-relaxed text-ink-soft">{t("storageNote")}</p>
      </div>
      <div className="rounded-card border border-line bg-paper p-5 sm:p-6">
        {/* only this form needs these texts in the browser, so they are not added to every page */}
        <NextIntlClientProvider messages={{ vacancies: messages.vacancies, consent: messages.consent }}>
          <VacancyResponseForm vacancyId={vacancyId} />
        </NextIntlClientProvider>
      </div>
    </section>
  );
}

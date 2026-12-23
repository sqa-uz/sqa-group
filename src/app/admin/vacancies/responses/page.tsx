import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";
import ConfirmDelete from "@/components/admin/ConfirmDelete";
import VacancyTabs from "@/components/admin/VacancyTabs";
import { deleteVacancyResponse, setVacancyResponseStatus } from "@/lib/actions";
import { MAX_RESUME_STORAGE } from "@/lib/vacancies";
import { adminHref, adminMessages, getAdminLocale } from "@/i18n/admin";

export const dynamic = "force-dynamic";

export default async function AdminVacancyResponses({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; vacancy?: string; lang?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  const params = await searchParams;
  const locale = getAdminLocale(params);
  const messages = adminMessages[locale];
  const t = messages.vacancies;
  const status = params.status === "new" || params.status === "processed" ? params.status : undefined;
  const vacancyId = params.vacancy || undefined;

  const [responses, fresh, stored] = await Promise.all([
    prisma.vacancyResponse.findMany({
      orderBy: { createdAt: "desc" },
      where: { status, vacancyId },
      // never load the files themselves into the list
      include: { resume: { select: { name: true, size: true } }, vacancy: { include: { translations: true } } },
    }),
    prisma.vacancyResponse.count({ where: { status: "new" } }),
    prisma.vacancyResume.aggregate({ _sum: { size: true } }),
  ]);
  const megabytes = (bytes: number) => Math.ceil(bytes / 1024 / 1024);
  const storedBytes = stored._sum.size ?? 0;
  const vacancyTitle = (response: (typeof responses)[number]) =>
    response.vacancy?.translations.find((tr) => tr.locale === locale)?.title || response.vacancyTitle || t.general;
  const dateFmt = new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : locale === "uz" ? "uz-UZ" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tashkent",
  });

  return (
    <AdminShell email={session.user.email ?? ""} locale={locale}>
      <VacancyTabs locale={locale} current="responses" fresh={fresh} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.responsesTitle}</h1>
        <div className="flex gap-2 text-sm">
          {[
            [undefined, messages.common.all],
            ["new", t.filterNew],
            ["processed", t.filterProcessed],
          ].map(([value, label]) => (
            <Link
              key={label}
              href={adminHref("/admin/vacancies/responses", locale, { status: value, vacancy: vacancyId })}
              className={`rounded-card border px-3 py-1.5 font-medium ${
                status === value ? "border-primary text-primary" : "border-line text-ink-soft hover:text-primary"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">{t.responsesIntro}</p>
      <p className={`mt-1 text-sm ${storedBytes > MAX_RESUME_STORAGE * 0.8 ? "font-semibold text-red-600" : "text-ink-soft"}`}>
        {t.storage}: {megabytes(storedBytes)} / {megabytes(MAX_RESUME_STORAGE)} MB
      </p>

      <div className="mt-6 space-y-4">
        {responses.map((r) => (
          <article key={r.id} className={`card bg-white p-5 ${r.status === "new" ? "border-l-4 border-l-primary" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold">{r.name}</h2>
                <p className="mt-0.5 text-sm">
                  <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-primary hover:underline">{r.phone}</a>
                  {r.email && (
                    <>
                      {" · "}
                      <a href={`mailto:${r.email}`} className="font-semibold text-primary hover:underline">{r.email}</a>
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-band px-2 py-1 text-xs font-bold text-primary">{vacancyTitle(r)}</span>
                <span className="rounded bg-band px-2 py-1 text-xs font-semibold uppercase text-ink-soft">{r.locale}</span>
                <span className={`rounded px-2 py-1 text-xs font-bold uppercase ${r.status === "new" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                  {r.status === "new" ? t.statusNew : t.statusProcessed}
                </span>
              </div>
            </div>
            {r.message && <p className="mt-3 whitespace-pre-wrap rounded-card bg-band p-4 text-sm leading-relaxed">{r.message}</p>}
            <div className="mt-3 text-sm">
              {r.resume ? (
                <a href={`/admin/vacancies/responses/${r.id}/resume`} className="inline-flex items-center gap-2 rounded-card border border-primary/40 px-3 py-2 font-semibold text-primary hover:border-primary">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
                  </svg>
                  {t.download}
                  <span className="font-medium text-ink-soft">{r.resume.name} · {Math.max(1, Math.round(r.resume.size / 1024))} KB</span>
                </a>
              ) : (
                <span className="text-ink-soft">{t.noResume}</span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <time dateTime={r.createdAt.toISOString()} className="text-xs text-ink-soft">{dateFmt.format(r.createdAt)}</time>
              <div className="flex gap-2">
                <form action={setVacancyResponseStatus}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value={r.status === "new" ? "processed" : "new"} />
                  <button className="rounded-card border border-line px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">
                    {r.status === "new" ? t.markProcessed : t.markNew}
                  </button>
                </form>
                <ConfirmDelete action={deleteVacancyResponse} id={r.id} label={messages.common.delete} question={t.confirmDeleteResponse} />
              </div>
            </div>
          </article>
        ))}
        {responses.length === 0 && <p className="py-8 text-center text-ink-soft">{t.noResponses}</p>}
      </div>
    </AdminShell>
  );
}

import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";
import ConfirmDelete from "@/components/admin/ConfirmDelete";
import LocaleBadges from "@/components/admin/LocaleBadges";
import VacancyTabs from "@/components/admin/VacancyTabs";
import { deleteVacancy } from "@/lib/actions";
import { isVacancyOpen, VACANCY_REQUIRED, type VacancyDepartment } from "@/lib/vacancies";
import { adminHref, adminMessages, getAdminLocale } from "@/i18n/admin";

export const dynamic = "force-dynamic";

export default async function AdminVacancies({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  const locale = getAdminLocale(await searchParams);
  const messages = adminMessages[locale];
  const t = messages.vacancies;

  const [vacancies, fresh] = await Promise.all([
    prisma.vacancy.findMany({
      orderBy: { createdAt: "desc" },
      include: { translations: true, _count: { select: { responses: true } } },
    }),
    prisma.vacancyResponse.groupBy({ by: ["vacancyId"], where: { status: "new" }, _count: true }),
  ]);
  const freshFor = (id: string) => fresh.find((row) => row.vacancyId === id)?._count ?? 0;
  const dateFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent" });

  return (
    <AdminShell email={session.user.email ?? ""} locale={locale}>
      <VacancyTabs locale={locale} current="vacancies" fresh={fresh.reduce((sum, row) => sum + row._count, 0)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <Link href={adminHref("/admin/vacancies/new", locale)} className="rounded-card bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-bright">
          {t.add}
        </Link>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-ink-soft">{t.intro}</p>

      <div className="card mt-4 overflow-x-auto bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <th className="px-4 py-3">{t.fields.title}</th>
              <th className="px-4 py-3">{messages.common.translations}</th>
              <th className="px-4 py-3">{messages.common.status}</th>
              <th className="px-4 py-3">{t.responses}</th>
              <th className="px-4 py-3 text-right">{messages.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {vacancies.map((v) => {
              const title =
                v.translations.find((tr) => tr.locale === locale)?.title || v.translations.find((tr) => tr.title)?.title || v.slug;
              const open = isVacancyOpen(v);
              const unread = freshFor(v.id);
              const [badge, label] = open
                ? ["bg-green-100 text-green-700", messages.common.published]
                : v.published
                  ? ["bg-band text-ink-soft", t.closed]
                  : ["bg-amber-100 text-amber-700", messages.common.draft];
              return (
                <tr key={v.id} className="border-b border-line last:border-0">
                  <td className="max-w-sm px-4 py-3">
                    <span className="font-semibold">{title}</span>
                    <span className="mt-0.5 block text-xs text-ink-soft">{t.departments[v.department as VacancyDepartment]}</span>
                  </td>
                  <td className="px-4 py-3">
                    <LocaleBadges translations={v.translations} requiredFields={[...VACANCY_REQUIRED]} locale={locale} />
                  </td>
                  <td className="px-4 py-3">
                    <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${badge}`}>{label}</span>
                    {v.closesAt && <span className="mt-1 block whitespace-nowrap text-xs text-ink-soft">→ {dateFmt.format(v.closesAt)}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {v._count.responses > 0 ? (
                      <Link href={adminHref("/admin/vacancies/responses", locale, { vacancy: v.id })} className="whitespace-nowrap font-semibold text-primary hover:underline">
                        {v._count.responses}
                        {unread > 0 && <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-bold text-white">+{unread}</span>}
                      </Link>
                    ) : (
                      <span className="text-ink-soft">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {v.published && (
                        <a href={`/${locale}/vacancies/${v.slug}`} target="_blank" className="text-xs font-semibold text-ink-soft hover:text-primary">{messages.common.preview}</a>
                      )}
                      <Link href={adminHref(`/admin/vacancies/${v.id}`, locale)} className="rounded-card border border-line px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">{messages.common.edit}</Link>
                      <ConfirmDelete action={deleteVacancy} id={v.id} label={messages.common.delete} question={t.confirmDelete} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {vacancies.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-soft">{t.noItems}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

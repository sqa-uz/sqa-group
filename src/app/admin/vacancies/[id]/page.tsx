import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";
import VacancyForm from "@/components/admin/VacancyForm";
import { adminMessages, getAdminLocale } from "@/i18n/admin";

export const dynamic = "force-dynamic";

export default async function AdminVacancyEdit({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  const { id } = await params;
  const locale = getAdminLocale(await searchParams);
  const t = adminMessages[locale].vacancies;

  const isNew = id === "new";
  const vacancy = isNew ? null : await prisma.vacancy.findUnique({ where: { id }, include: { translations: true } });
  if (!isNew && !vacancy) notFound();

  return (
    <AdminShell email={session.user.email ?? ""} locale={locale}>
      <h1 className="text-2xl font-bold">{isNew ? t.newTitle : t.editTitle}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.editIntro}</p>
      <div className="mt-6">
        <VacancyForm vacancy={vacancy ?? undefined} locale={locale} />
      </div>
    </AdminShell>
  );
}

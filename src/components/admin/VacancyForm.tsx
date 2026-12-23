"use client";

import { useActionState } from "react";
import { saveVacancy } from "@/lib/actions";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, tashkentDay, VACANCY_DEPARTMENTS } from "@/lib/vacancies";
import { adminMessages, type AdminLocale } from "@/i18n/admin";
import TranslationTabs from "./TranslationTabs";
import SubmitButton from "./SubmitButton";
import { Input, Select, Textarea } from "./Field";

type VacancyData = {
  id: string;
  department: string;
  employment: string;
  experience: string;
  salaryFrom: number | null;
  salaryTo: number | null;
  closesAt: Date | null;
  published: boolean;
  translations: { locale: string; title: string; summary: string | null; duties: string; requirements: string; conditions: string }[];
};

export default function VacancyForm({ vacancy, locale }: { vacancy?: VacancyData; locale: AdminLocale }) {
  const [state, action] = useActionState(saveVacancy, undefined);
  const tr = (locale: string) => vacancy?.translations.find((translation) => translation.locale === locale);
  const messages = adminMessages[locale];
  const t = messages.vacancies;
  const value = (name: string, fallback = "") => state?.values?.[name] ?? fallback;
  const published = state?.values ? state.values.published === "on" : (vacancy?.published ?? true);

  return (
    <form key={state?.formKey ?? vacancy?.id ?? "new"} action={action} className="space-y-6">
      {vacancy && <input type="hidden" name="id" value={vacancy.id} />}
      <input type="hidden" name="adminLang" value={locale} />

      <div className="rounded-card border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink-soft">
        <p>{t.listHint}</p>
        <p>{t.lawHint}</p>
      </div>

      <TranslationTabs
        adminLocale={locale}
        render={(locale) => (
          <div className="space-y-4">
            <Input label={`${t.fields.title} (${locale})`} name={`${locale}_title`} maxLength={160} defaultValue={value(`${locale}_title`, tr(locale)?.title)} />
            <Textarea label={`${t.fields.summary} (${locale})`} name={`${locale}_summary`} rows={2} defaultValue={value(`${locale}_summary`, tr(locale)?.summary ?? "")} />
            <Textarea label={`${t.fields.duties} (${locale})`} name={`${locale}_duties`} rows={5} defaultValue={value(`${locale}_duties`, tr(locale)?.duties)} />
            <Textarea label={`${t.fields.requirements} (${locale})`} name={`${locale}_requirements`} rows={5} defaultValue={value(`${locale}_requirements`, tr(locale)?.requirements)} />
            <Textarea label={`${t.fields.conditions} (${locale})`} name={`${locale}_conditions`} rows={5} defaultValue={value(`${locale}_conditions`, tr(locale)?.conditions)} />
          </div>
        )}
      />

      <div className="card bg-white p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink-soft">{messages.common.settings}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Select label={t.department} name="department" defaultValue={value("department", vacancy?.department)}>
            {VACANCY_DEPARTMENTS.map((key) => (
              <option key={key} value={key}>{t.departments[key]}</option>
            ))}
          </Select>
          <Select label={t.employment} name="employment" defaultValue={value("employment", vacancy?.employment)}>
            {EMPLOYMENT_TYPES.map((key) => (
              <option key={key} value={key}>{t.employmentTypes[key]}</option>
            ))}
          </Select>
          <Select label={t.experience} name="experience" defaultValue={value("experience", vacancy?.experience)}>
            {EXPERIENCE_LEVELS.map((key) => (
              <option key={key} value={key}>{t.experienceLevels[key]}</option>
            ))}
          </Select>
          <Input label={t.salaryFrom} name="salaryFrom" inputMode="numeric" placeholder="5 000 000" defaultValue={value("salaryFrom", String(vacancy?.salaryFrom ?? ""))} />
          <Input label={t.salaryTo} name="salaryTo" inputMode="numeric" placeholder="8 000 000" defaultValue={value("salaryTo", String(vacancy?.salaryTo ?? ""))} />
          <Input label={t.closesAt} name="closesAt" type="date" defaultValue={value("closesAt", tashkentDay(vacancy?.closesAt))} />
        </div>
        <div className="mt-3 space-y-1 text-xs leading-relaxed text-ink-soft">
          <p>{t.salaryHint}</p>
          <p>{t.closesAtHint}</p>
        </div>
        <label className="mt-5 flex items-center gap-2">
          <input type="checkbox" name="published" defaultChecked={published} className="h-4 w-4 accent-[#2003bd]" />
          <span className="text-sm font-semibold">{messages.common.showOnSite}</span>
        </label>
      </div>

      {state?.error && (
        <p role="alert" className="rounded-card border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{state.error}</p>
      )}

      <SubmitButton pendingLabel={messages.common.saving}>{vacancy ? t.save : t.create}</SubmitButton>
    </form>
  );
}

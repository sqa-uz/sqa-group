-- CreateTable
CREATE TABLE "Vacancy" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "employment" TEXT NOT NULL DEFAULT 'full',
    "experience" TEXT NOT NULL DEFAULT 'none',
    "salaryFrom" INTEGER,
    "salaryTo" INTEGER,
    "closesAt" TIMESTAMP(3),
    "published" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacancyTranslation" (
    "id" TEXT NOT NULL,
    "vacancyId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "duties" TEXT NOT NULL,
    "requirements" TEXT NOT NULL,
    "conditions" TEXT NOT NULL,

    CONSTRAINT "VacancyTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacancyResponse" (
    "id" TEXT NOT NULL,
    "vacancyId" TEXT,
    "vacancyTitle" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "message" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "locale" TEXT NOT NULL DEFAULT 'uz',
    "consentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VacancyResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacancyResume" (
    "responseId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "VacancyResume_pkey" PRIMARY KEY ("responseId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vacancy_slug_key" ON "Vacancy"("slug");

-- CreateIndex
CREATE INDEX "Vacancy_published_publishedAt_idx" ON "Vacancy"("published", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "VacancyTranslation_vacancyId_locale_key" ON "VacancyTranslation"("vacancyId", "locale");

-- CreateIndex
CREATE INDEX "VacancyResponse_status_createdAt_idx" ON "VacancyResponse"("status", "createdAt");

-- CreateIndex
CREATE INDEX "VacancyResponse_vacancyId_idx" ON "VacancyResponse"("vacancyId");

-- AddForeignKey
ALTER TABLE "VacancyTranslation" ADD CONSTRAINT "VacancyTranslation_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancyResponse" ADD CONSTRAINT "VacancyResponse_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancyResume" ADD CONSTRAINT "VacancyResume_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "VacancyResponse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same rule as the admin_integrity migration: the database refuses values the app does not know.
ALTER TABLE "Vacancy"
  ADD CONSTRAINT "Vacancy_department_check"
  CHECK ("department" IN ('certification', 'laboratory', 'slab', 'administration')),
  ADD CONSTRAINT "Vacancy_employment_check"
  CHECK ("employment" IN ('full', 'part', 'temporary', 'internship')),
  ADD CONSTRAINT "Vacancy_experience_check"
  CHECK ("experience" IN ('none', 'one', 'three', 'five')),
  ADD CONSTRAINT "Vacancy_salary_check"
  CHECK ("salaryFrom" > 0 AND "salaryTo" > 0 AND "salaryFrom" <= "salaryTo"),
  ADD CONSTRAINT "Vacancy_published_requires_date_check"
  CHECK (NOT "published" OR "publishedAt" IS NOT NULL);

ALTER TABLE "VacancyTranslation"
  ADD CONSTRAINT "VacancyTranslation_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en'));

ALTER TABLE "VacancyResponse"
  ADD CONSTRAINT "VacancyResponse_status_check"
  CHECK ("status" IN ('new', 'processed')),
  ADD CONSTRAINT "VacancyResponse_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en'));

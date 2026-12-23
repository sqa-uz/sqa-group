-- The site gets a fourth language, Chinese ("zh"). Same checks as before, one value more.
ALTER TABLE "StaffTranslation"
  DROP CONSTRAINT "StaffTranslation_locale_check",
  ADD CONSTRAINT "StaffTranslation_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

ALTER TABLE "NewsTranslation"
  DROP CONSTRAINT "NewsTranslation_locale_check",
  ADD CONSTRAINT "NewsTranslation_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

ALTER TABLE "PartnerTranslation"
  DROP CONSTRAINT "PartnerTranslation_locale_check",
  ADD CONSTRAINT "PartnerTranslation_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

ALTER TABLE "VacancyTranslation"
  DROP CONSTRAINT "VacancyTranslation_locale_check",
  ADD CONSTRAINT "VacancyTranslation_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

ALTER TABLE "Lead"
  DROP CONSTRAINT "Lead_locale_check",
  ADD CONSTRAINT "Lead_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

ALTER TABLE "VacancyResponse"
  DROP CONSTRAINT "VacancyResponse_locale_check",
  ADD CONSTRAINT "VacancyResponse_locale_check"
  CHECK ("locale" IN ('uz', 'ru', 'en', 'zh'));

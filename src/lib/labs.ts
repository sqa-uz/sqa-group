import { ACCREDITATION } from "@/lib/company";

/** The two accredited testing laboratories. `slug` is the anchor on /accreditation/laboratories. */
export type Lab = {
  slug: "sqa" | "s-lab";
  code: string;
  validUntil: string;
  title: "labOneTitle" | "labTwoTitle";
  text: "labOneText" | "labTwoText";
  photo: string;
  certificate: { img: string; href: string };
  scope: string;
  structure: string;
};

export const LABS: Lab[] = [
  {
    slug: "sqa",
    code: ACCREDITATION.labSqa,
    validUntil: "10.01.2027",
    title: "labOneTitle",
    text: "labOneText",
    // unsplash.com/photos/fXv3QaHccgA: product testing room (Unsplash License)
    photo: "https://images.unsplash.com/photo-1700727448542-50531bc60211?auto=format&fit=crop&w=1200&q=80",
    certificate: { img: "/images/certificates/testing-laboratory-2025.jpeg", href: "/documents/sqa-laboratory-certificate.pdf" },
    scope: "/documents/sqa-laboratory-scope.pdf",
    structure: "/structure#lab-sqa",
  },
  {
    slug: "s-lab",
    code: ACCREDITATION.labSlab,
    validUntil: "11.05.2031",
    title: "labTwoTitle",
    text: "labTwoText",
    // unsplash.com/photos/PkHf7BUWbtk: electrical measurements with a tester (Unsplash License)
    photo: "https://images.unsplash.com/photo-1758101755915-462eddc23f57?auto=format&fit=crop&w=1200&q=80",
    certificate: { img: "/images/certificates/s-lab-2026.jpeg", href: "/documents/sqa-s-lab-certificate.pdf" },
    scope: "/documents/sqa-s-lab-scope.pdf",
    structure: "/structure#s-lab",
  },
];

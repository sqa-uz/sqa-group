import type { Metadata } from "next";
import { golos } from "@/fonts/golos";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "SQA Admin", template: "%s · SQA Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={golos.variable}>
      <body className="bg-band font-sans">{children}</body>
    </html>
  );
}

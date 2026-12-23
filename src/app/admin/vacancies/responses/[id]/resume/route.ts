import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** A candidate's CV for a signed-in administrator. Always a download, never opened inside the site. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new NextResponse(null, { status: 401 });

  const { id } = await params;
  const resume = await prisma.vacancyResume.findUnique({ where: { responseId: id } });
  if (!resume) return new NextResponse(null, { status: 404 });

  const ext = resume.name.split(".").pop();
  return new NextResponse(resume.data, {
    headers: {
      "Content-Type": resume.mime,
      "Content-Disposition": `attachment; filename="resume.${ext}"; filename*=UTF-8''${encodeURIComponent(resume.name)}`,
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

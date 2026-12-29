import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** Pages that moved into the "Accreditation" section on 24.12.2026. Old links and search results keep working. */
const MOVED: Record<string, string> = {
  "/accreditation": "/accreditation/certification",
  "/certification-body": "/accreditation/certification",
  "/laboratories": "/accreditation/laboratories",
  "/laboratories/sqa": "/accreditation/laboratories#sqa",
  "/laboratories/s-lab": "/accreditation/laboratories#s-lab",
  "/schemes": "/accreditation/schemes",
};

const nextConfig: NextConfig = {
  // Do not advertise the framework in every response.
  poweredByHeader: false,
  // The PDF held revision 10 of the accreditation scope; old links to it open the revision in force.
  redirects: async () => [
    { source: "/documents/sqa-idora.pdf", destination: "/documents/sqa-certification-body-scope.pdf", permanent: true },
    ...Object.entries(MOVED).map(([from, to]) => ({
      source: `/:locale(uz|ru|en|zh)${from}`,
      destination: `/:locale${to}`,
      permanent: true,
    })),
  ],
  experimental: {
    // Images are capped at 5MB in the storage layer. Allow multipart overhead
    // without leaving the default 1MB Server Action limit as a hidden failure.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    // Uploads are resized and sent as WebP too. Their names never repeat, so a resized copy can stay for a month.
    qualities: [75, 85],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" }, // Legacy URLs remain renderable.
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "images.unsplash.com" }, // Home page service photos (Unsplash License).
    ],
  },
};

export default withNextIntl(nextConfig);

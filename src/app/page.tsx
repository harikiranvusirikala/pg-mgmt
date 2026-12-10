import type { Metadata } from "next";
import { DESCRIPTION, GOOGLE_SITE_VERIFICATION, SITE_NAME, TITLE, structuredData } from "@/components/landing/content";
import { GoogleTagManager } from "@/components/landing/google-tag-manager";
import { Faq, Features, GetStarted, Hero, HowItWorks, LandingFooter, LandingHeader, Privacy, Spotlights } from "@/components/landing/sections";
import type { AuthUrlEnv } from "@/server/auth-urls";
import { siteUrl } from "@/server/site";
import { gtmId, type TagManagerEnv } from "@/server/tag-manager";

// The landing page: sign-in, and the only page search engines see (robots.ts, sitemap.ts). Static:
// the link preview beside it (opengraph-image.png) is drawn by `npm run icons`.
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  // One address for this page, also when a signed-out link adds ?returnTo= (src/proxy.ts).
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, title: TITLE, description: DESCRIPTION, url: "/", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  verification: { google: GOOGLE_SITE_VERIFICATION },
};

export default function Home() {
  // `<` escaped so no text can close the script early (Next.js's JSON-LD guide).
  const jsonLd = JSON.stringify(structuredData(siteUrl(process.env as AuthUrlEnv))).replace(/</g, "\\u003c");
  return (
    <>
      {/* First, as Google asks, and on this page only; nothing without GTM_ID (production). */}
      <GoogleTagManager id={gtmId(process.env as TagManagerEnv)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <LandingHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Spotlights />
        <Features />
        <Privacy />
        <Faq />
        <GetStarted />
      </main>
      <LandingFooter />
    </>
  );
}

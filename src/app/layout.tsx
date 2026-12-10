import type { Metadata, Viewport } from "next";
import { THEME_SCRIPT } from "@/components/theme/theme-script";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/misc";
import "./globals.css";
import type { AuthUrlEnv } from "@/server/auth-urls";
import { siteUrl } from "@/server/site";

export const metadata: Metadata = {
  // Makes link-preview images and canonical links absolute (src/server/site.ts).
  metadataBase: new URL(siteUrl(process.env as AuthUrlEnv)),
  title: { default: "PG Manager", template: "%s · PG Manager" },
  description: "Run your paying-guest accommodation: rooms, tenants, rent and the cook's daily meal count.",
  applicationName: "PG Manager",
  // Added to an iPhone's home screen, it opens full screen like an app (with src/app/apple-icon.png).
  appleWebApp: { title: "PG Manager", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets the "dark" class before React hydrates, hence suppressHydrationWarning.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}

import type { MetadataRoute } from "next";

/**
 * The web app manifest (an owner request, 2026-12-10): Chrome offers "Install app", and Android adds
 * it to the home screen; iPhones use the apple-icon and `appleWebApp` in the root layout. No service
 * worker: signed-in pages are never cached offline, so nobody sees stale dues or meal counts.
 * Icons come from `npm run icons`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "PG Manager",
    short_name: "PG Manager",
    description: "Rooms, tenants, rent and the cook's daily meal count, for paying-guest accommodation.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbfaf8",
    theme_color: "#006b62",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

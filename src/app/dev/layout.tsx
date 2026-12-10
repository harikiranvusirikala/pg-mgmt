import type { Metadata } from "next";

/** The design gallery: invented data only, never indexed. */
export const metadata: Metadata = {
  title: "Design gallery",
  robots: { index: false, follow: false },
};

export default function DevLayout({ children }: LayoutProps<"/dev">) {
  return children;
}

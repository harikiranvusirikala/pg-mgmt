import { notFound } from "next/navigation";
import { ShellMock } from "../shell-mock";

const PAGES: Record<string, string> = { "": "Today", tenants: "Tenants", rooms: "Rooms", meals: "Meals", money: "Money", reports: "Reports", settings: "Settings" };

export function generateStaticParams() {
  return Object.keys(PAGES).map((segment) => ({ page: segment ? [segment] : [] }));
}

export default async function MockAppPage({ params }: PageProps<"/dev/app/[[...page]]">) {
  const { page = [] } = await params;
  const segment = page.join("/");
  if (!(segment in PAGES)) notFound();
  return <ShellMock segment={segment} title={PAGES[segment]} />;
}

import {
  ChartColumnIcon,
  DoorOpenIcon,
  HouseIcon,
  IndianRupeeIcon,
  SettingsIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  /** The path under the PG's base path ("" is the Today page). */
  segment: string;
  label: string;
  icon: LucideIcon;
}

/** A PG's staff pages, in sidebar order (ARCHITECTURE.md §4). */
export const STAFF_NAV: NavItem[] = [
  { segment: "", label: "Today", icon: HouseIcon },
  { segment: "rooms", label: "Rooms", icon: DoorOpenIcon },
  { segment: "tenants", label: "Tenants", icon: UsersIcon },
  { segment: "meals", label: "Meals", icon: UtensilsIcon },
  { segment: "money", label: "Money", icon: IndianRupeeIcon },
  { segment: "reports", label: "Reports", icon: ChartColumnIcon },
  { segment: "settings", label: "Settings", icon: SettingsIcon },
];

/**
 * The phone's bottom tab bar: Today, always first, then the tabs each user chooses (saved per user,
 * in `userSettings`), then More with the rest.
 */
export const PHONE_TAB_CHOICES = 3;
export const DEFAULT_PHONE_TABS = ["tenants", "rooms", "money"];

/** Saved or submitted tabs, if they are PHONE_TAB_CHOICES different pages other than Today; otherwise null. */
export function parsePhoneTabs(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length !== PHONE_TAB_CHOICES) return null;
  const known = new Set(STAFF_NAV.map((i) => i.segment).filter(Boolean));
  if (!value.every((v) => typeof v === "string" && known.has(v)) || new Set(value).size !== value.length) return null;
  return value as string[];
}

/** The tab bar (Today, then `tabs` in order) and the pages under More (sidebar order). */
export function splitNav(tabs: string[]): { bar: NavItem[]; more: NavItem[] } {
  const chosen = parsePhoneTabs(tabs) ?? DEFAULT_PHONE_TABS;
  const bySegment = new Map(STAFF_NAV.map((i) => [i.segment, i]));
  return {
    bar: [bySegment.get("")!, ...chosen.map((s) => bySegment.get(s)!)],
    more: STAFF_NAV.filter((i) => i.segment && !chosen.includes(i.segment)),
  };
}

export function navHref(basePath: string, segment: string): string {
  return segment ? `${basePath}/${segment}` : basePath;
}

/** Today is active only on its own page; the others on their page and everything under it. */
export function isActive(pathname: string, basePath: string, segment: string): boolean {
  const href = navHref(basePath, segment);
  return segment ? pathname === href || pathname.startsWith(`${href}/`) : pathname === href;
}

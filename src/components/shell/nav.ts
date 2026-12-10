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
  /** Shown in the phone's bottom tab bar; the rest go under "More". */
  primary: boolean;
}

/** A PG's staff pages, in sidebar order (ARCHITECTURE.md §4). */
export const STAFF_NAV: NavItem[] = [
  { segment: "", label: "Today", icon: HouseIcon, primary: true },
  { segment: "rooms", label: "Rooms", icon: DoorOpenIcon, primary: false },
  { segment: "tenants", label: "Tenants", icon: UsersIcon, primary: true },
  { segment: "meals", label: "Meals", icon: UtensilsIcon, primary: true },
  { segment: "money", label: "Money", icon: IndianRupeeIcon, primary: true },
  { segment: "reports", label: "Reports", icon: ChartColumnIcon, primary: false },
  { segment: "settings", label: "Settings", icon: SettingsIcon, primary: false },
];

export function navHref(basePath: string, segment: string): string {
  return segment ? `${basePath}/${segment}` : basePath;
}

/** Today is active only on its own page; the others on their page and everything under it. */
export function isActive(pathname: string, basePath: string, segment: string): boolean {
  const href = navHref(basePath, segment);
  return segment ? pathname === href || pathname.startsWith(`${href}/`) : pathname === href;
}

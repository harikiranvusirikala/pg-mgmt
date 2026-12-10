"use client";

import { MonitorSmartphoneIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setThemeChoice, useTheme, useThemeChoice, type ThemeChoice } from "./theme";

/** One button opening "Theme": Day, Night or Follow device. */
export function ThemeMenu() {
  const theme = useTheme();
  const choice = useThemeChoice();
  const Icon = theme === "dark" ? MoonIcon : SunIcon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme" disabled={!choice}>
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Theme">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <ThemeChoices value={choice} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The three choices as menu radio items (also used in the account menu on phones). */
export function ThemeChoices({ value }: { value: ThemeChoice | undefined }) {
  return (
    <DropdownMenuRadioGroup value={value} onValueChange={(v) => setThemeChoice(v as ThemeChoice)}>
      <DropdownMenuRadioItem value="light">
        <SunIcon /> Day
      </DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="dark">
        <MoonIcon /> Night
      </DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="system">
        <MonitorSmartphoneIcon /> Follow device
      </DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  );
}

/** Day / Night / Follow device as a segmented control (the phone's More sheet). */
export function ThemeSegmented() {
  const value = useThemeChoice();
  const options = [
    { value: "light", label: "Day", icon: SunIcon },
    { value: "dark", label: "Night", icon: MoonIcon },
    { value: "system", label: "Follow device", icon: MonitorSmartphoneIcon },
  ] as const;
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => setThemeChoice(option.value)}
          className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-md text-xs font-medium text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-xs"
        >
          <option.icon className="size-4" aria-hidden />
          {option.label}
        </button>
      ))}
    </div>
  );
}

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setThemeChoice, useTheme, useThemeChoice } from "./theme";
import { THEME_KEY, THEME_SCRIPT } from "./theme-script";

let deviceDark = false;
beforeEach(() => {
  deviceDark = false;
  localStorage.clear();
  document.documentElement.className = "";
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("dark") && deviceDark,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => vi.unstubAllGlobals());

const runScript = () => new Function(THEME_SCRIPT)();
const isDark = () => document.documentElement.classList.contains("dark");

describe("theme script (before the first paint)", () => {
  it("follows the device when nothing is saved", () => {
    deviceDark = true;
    runScript();
    expect(isDark()).toBe(true);
    deviceDark = false;
    runScript();
    expect(isDark()).toBe(false);
  });

  it("uses a saved choice over the device", () => {
    deviceDark = true;
    localStorage.setItem(THEME_KEY, "light");
    runScript();
    expect(isDark()).toBe(false);
  });

  it("ignores a saved value it doesn't know", () => {
    deviceDark = true;
    localStorage.setItem(THEME_KEY, "purple");
    runScript();
    expect(isDark()).toBe(true);
  });
});

describe("setThemeChoice", () => {
  it("remembers Day and Night, and forgets them for Follow device", () => {
    const { result } = renderHook(() => ({ theme: useTheme(), choice: useThemeChoice() }));
    act(() => setThemeChoice("dark"));
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(result.current).toEqual({ theme: "dark", choice: "dark" });

    act(() => setThemeChoice("light"));
    expect(result.current).toEqual({ theme: "light", choice: "light" });

    deviceDark = true;
    act(() => setThemeChoice("system"));
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(result.current).toEqual({ theme: "dark", choice: "system" });
  });
});

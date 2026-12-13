/**
 * Whether the browser runs on an iPhone or iPad. iPadOS asks for desktop sites, so it reads as a Mac
 * with a touch screen. Used where iOS behaves differently: a plain upi:// link has no app chooser there.
 */
export function isAppleMobile(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

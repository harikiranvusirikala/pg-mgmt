import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** WCAG contrast of the design tokens in globals.css, in both themes (BUILD_PLAN step 2). */
const css = readFileSync(path.join(__dirname, "globals.css"), "utf8");

function block(selector: string): Record<string, [number, number, number]> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const tokens: Record<string, [number, number, number]> = {};
  for (const [, name, l, c, h] of body.matchAll(/--([\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)) {
    tokens[name] = [Number(l), Number(c), Number(h)];
  }
  return tokens;
}

/** OKLCH to linear sRGB (Björn Ottosson's OKLab), clamped to the screen's gamut. */
function linearRgb([L, C, H]: [number, number, number]): [number, number, number] {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const luminance = (color: [number, number, number]) => {
  const [r, g, b] = linearRgb(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function contrast(a: [number, number, number], b: [number, number, number]) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Text on a surface: 4.5:1 (AA, normal text). */
const TEXT: [string, string][] = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["accent-foreground", "accent"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["primary", "card"],
  ["primary", "background"],
  ["destructive", "card"],
  // Text on the brand gradient, at both ends.
  ["primary-foreground", "brand-from"],
  ["primary-foreground", "brand-to"],
];

/** Graphics that carry meaning (focus ring, food marks): 3:1 (WCAG 1.4.11). */
const GRAPHICS: [string, string][] = [
  ["ring", "background"],
  ["ring", "card"],
  ["veg", "card"],
  ["nonveg", "card"],
  ["success", "card"],
];

describe.each([
  ["Day", ":root"],
  ["Night", ".dark"],
])("%s theme tokens", (_, selector) => {
  const tokens = block(selector);

  it("defines every colour the other theme does", () => {
    expect(Object.keys(tokens).sort()).toEqual(Object.keys(block(selector === ":root" ? ".dark" : ":root")).sort());
  });

  it.each(TEXT)("%s on %s is at least 4.5:1", (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(GRAPHICS)("%s on %s is at least 3:1", (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3);
  });
});

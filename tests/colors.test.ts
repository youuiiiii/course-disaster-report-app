import { expect, test } from "vitest";

import { colors } from "../src/theme/colors";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

const surfaces = [colors.background, colors.surface, colors.surfaceMuted];

test.each([
  ["text", surfaces],
  ["textMuted", surfaces],
  ["textSoft", surfaces],
  ["primary", surfaces],
  ["primaryDark", [...surfaces, colors.primarySoft, colors.dangerSoft]],
  ["dangerDark", [...surfaces, colors.dangerSoft]],
  ["warningDark", [...surfaces, colors.warningSoft]],
  ["successDark", [...surfaces, colors.successSoft]],
  ["infoDark", [...surfaces, colors.infoSoft]],
  [
    "textInverse",
    [colors.primary, colors.danger, colors.success, colors.info, colors.dark, ...colors.heroGradient],
  ],
] as const)("%s is readable on every colour it is used on", (name, backgrounds) => {
  for (const background of backgrounds) {
    expect(contrast(colors[name], background)).toBeGreaterThanOrEqual(4.5);
  }
});

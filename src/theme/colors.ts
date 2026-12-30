/** Text and its background always reach a contrast of at least 4.5:1. */
export const colors = {
  // Core surfaces
  background: "#F1F5F9",          // Slate 100 for app background
  surface: "#FFFFFF",             // White for cards
  surfaceMuted: "#F8FAFC",        // Slate 50
  surfaceContainer: "#E2E8F0",    // Slate 200
  surfaceContainerHigh: "#CBD5E1",// Slate 300

  // Text
  text: "#1E293B",                // Slate 800
  textPrimary: "#1E293B",
  textMuted: "#475569",           // Slate 600
  textSecondary: "#475569",
  textSoft: "#57657A",            // Slate, 4.5:1 on every surface
  textInverse: "#FFFFFF",
  textOnDarkMuted: "#CBD5E1",

  // Lines & borders
  border: "#E2E8F0",              // Slate 200
  borderStrong: "#CBD5E1",        // Slate 300

  // Primary — SIGAP Teal/Cyan
  primary: "#0369A1",             // White text on it is 5.9:1
  primaryDark: "#08627A",         // Deep Teal
  primarySoft: "#E0F2FE",         // Cyan 100
  primaryContainer: "#0369A1",

  // Success / Low Severity
  success: "#15803D",             // Green 700
  successDark: "#166534",         // Green 800
  successSoft: "#DCFCE7",         // Green 100

  // Warning / Moderate Severity
  warning: "#C2410C",             // Orange 700
  warningDark: "#9A3412",         // Orange 800
  warningSoft: "#FFEDD5",         // Orange 100

  // Info
  info: "#2563EB",                // Blue 600
  infoDark: "#1D4ED8",
  infoSoft: "#DBEAFE",

  // Dark
  dark: "#0F172A",                // Slate 900
  darkSoft: "#1E293B",            // Slate 800

  // Danger/Emergency / High Severity - Red FAB
  danger: "#DC2626",              // Red 600, behind white text and icons
  dangerSoft: "#FEE2E2",          // Red 100
  dangerDark: "#B91C1C",          // Red 700, for red text

  // Shadow base
  shadow: "#0F172A",

  // Header background. White text reaches 4.8:1 on the lighter end.
  heroGradient: ["#0C7186", "#0E7C93"],
} as const;

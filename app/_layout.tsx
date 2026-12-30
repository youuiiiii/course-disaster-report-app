import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "@/contexts/AuthContext";
import { IncidentsProvider } from "@/contexts/IncidentsContext";
import { I18nProvider } from "@/i18n";

export default function RootLayout() {
  return (
    <I18nProvider>
      <AuthProvider>
        <IncidentsProvider>
          <ThemeProvider value={DefaultTheme}>
            <Stack screenOptions={{ headerShown: false }} />
            <StatusBar style="auto" />
          </ThemeProvider>
        </IncidentsProvider>
      </AuthProvider>
    </I18nProvider>
  );
}

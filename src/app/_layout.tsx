import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Platform, View, useColorScheme } from "react-native";
import { GamesProvider, useGames } from "@/game/store";
import { StorageWarning } from "@/ui/StorageWarning";
import { useTheme } from "@/ui/theme";

function ScreenBody({ modal, children }: { modal: boolean; children: ReactNode }) {
  const { loaded } = useGames();
  // Formularerne læser spillet, når de åbnes. Uden denne ventetid er de tomme, når webappen genindlæses på dem.
  if (!loaded) return null;
  // På iPhone dækker modaler den fælles bjælke nedenfor, så dér vises advarslen også inde i modalen.
  if (Platform.OS !== "ios" || !modal) return <>{children}</>;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{children}</View>
      <StorageWarning />
    </View>
  );
}

// Genindlæses webappen midt i et spil, ligger forsiden stadig bagved. Ellers kan man ikke komme tilbage,
// og "Gem runde" lukker ikke skærmen, så et ekstra tryk gemmer runden to gange.
export const unstable_settings = { anchor: "index" };

export default function RootLayout() {
  const t = useTheme();
  const dark = useColorScheme() === "dark";
  return (
    // Uden temaet tegner iOS topbjælkens knapper lyse, også i mørkt tema.
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <GamesProvider>
        <StatusBar style="auto" />
        <Stack
          screenLayout={({ children, options }) => <ScreenBody modal={options.presentation === "modal"}>{children}</ScreenBody>}
          screenOptions={{
            headerStyle: { backgroundColor: t.bg },
            headerTintColor: t.accent,
            headerTitleStyle: { color: t.text },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: t.bg },
            headerBackButtonDisplayMode: "minimal",
          }}
        >
          <Stack.Screen name="index" options={{ title: "Whist Regnskab" }} />
          <Stack.Screen name="new" options={{ title: "Nyt spil" }} />
          <Stack.Screen name="stats" options={{ title: "Statistik" }} />
          <Stack.Screen name="backup" options={{ title: "Backup" }} />
          <Stack.Screen name="players" options={{ title: "Spillere" }} />
          <Stack.Screen name="game/[id]/index" options={{ title: "Stilling" }} />
          <Stack.Screen name="game/[id]/round" options={{ title: "Runde", presentation: "modal" }} />
          <Stack.Screen name="game/[id]/settle" options={{ title: "Afregning" }} />
          <Stack.Screen name="game/[id]/stats" options={{ title: "Statistik for spillet" }} />
          <Stack.Screen name="game/[id]/rules" options={{ title: "Regler for spillet", presentation: "modal" }} />
          <Stack.Screen name="rules/[id]" options={{ title: "Regelsæt", presentation: "modal" }} />
        </Stack>
        <StorageWarning />
      </GamesProvider>
    </ThemeProvider>
  );
}

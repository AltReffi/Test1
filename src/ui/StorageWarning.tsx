import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGames } from "@/game/store";
import { useTheme } from "./theme";

/** Fast bjælke nederst på alle skærme, så længe spil ikke bliver gemt. */
export function StorageWarning() {
  const { storageProblem } = useGames();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (!storageProblem) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.bar, { backgroundColor: t.negative, paddingBottom: 12 + insets.bottom }]}
    >
      <Text style={[styles.text, { color: t.accentText }]}>
        {storageProblem === "load"
          ? "Dine gemte spil kunne ikke indlæses, og nye runder bliver ikke gemt. Luk appen helt, og åbn den igen."
          : "De seneste ændringer er ikke gemt. Luk ikke appen, før du har taget en backup."}
      </Text>
      {storageProblem === "save" && (
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/backup")} style={styles.button}>
          <Text style={[styles.text, styles.link, { color: t.accentText }]}>Tag backup</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 12 },
  text: { fontSize: 15, lineHeight: 20 },
  button: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  link: { fontWeight: "700", textDecorationLine: "underline" },
});

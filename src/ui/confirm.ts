import { Alert, Platform } from "react-native";

/** Bed om bekræftelse, før noget slettes. `Alert` gør intet i react-native-web, så dér bruges browserens egen dialog. */
export function confirmDestructive(title: string, message: string | undefined, actionLabel: string, onConfirm: () => void): void {
  if (Platform.OS === "web") {
    if (window.confirm(message ? `${title}\n\n${message}` : title)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Annuller", style: "cancel" },
    { text: actionLabel, style: "destructive", onPress: onConfirm },
  ]);
}

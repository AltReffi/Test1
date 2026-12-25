import { useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import { balancesInOere, formatKroner, formatRounds, settle, totals } from "@/scoring";
import { gameSystem, stakeLabel, stakeOere } from "@/game/model";
import { resultText } from "@/game/shareText";
import { useGames } from "@/game/store";
import { Button, Points, Section } from "@/ui/components";
import { MoneyPicker } from "@/ui/MoneyPicker";
import { useTheme } from "@/ui/theme";

export default function SettleScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGame, updateGame } = useGames();
  const game = getGame(id);
  const [shareError, setShareError] = useState<string | null>(null);
  const resultRef = useRef<ComponentRef<typeof View>>(null);
  if (!game) return null;

  const share = async () => {
    setShareError(null);
    try {
      await Share.share({ message: resultText(game) });
    } catch {
      setShareError("Deling er ikke tilgængelig her.");
    }
  };

  const shareImage = async () => {
    setShareError(null);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error();
      const uri = await captureRef(resultRef, { format: "png", result: "tmpfile" });
      await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Del resultat" });
    } catch {
      setShareError("Deling som billede er ikke tilgængelig her.");
    }
  };

  const score = totals(gameSystem(game), game.players, game.rounds);
  const ranked = [...game.players].sort((a, b) => (score[b] ?? 0) - (score[a] ?? 0));
  const stake = stakeOere(game);
  const oere = balancesInOere(score, stake);
  const transfers = stake > 0 ? settle(score, stake) : [];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Section title="Kroner">
        <MoneyPicker enabled={stake > 0} oerePerPoint={game.oerePerPoint} onChange={(next) => updateGame(game.id, next)} />
      </Section>

      {/* Det, der deles som billede. Baggrunden sættes, så billedet ikke bliver gennemsigtigt. */}
      <View ref={resultRef} collapsable={false} style={{ backgroundColor: t.bg, paddingHorizontal: 4 }}>
        <Text style={[styles.help, { marginBottom: 14,  color: t.textMuted }]}>
          {gameSystem(game).name} · {new Date(game.createdAt).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
          {formatRounds(game.rounds.length)}
        </Text>
        <Section title="Stilling">
          {ranked.map((p, i) => (
            <View key={p} accessible style={[styles.row, { borderColor: t.border }]}>
              <Text style={[styles.name, { color: t.text }]}>
                {i + 1}. {p}
              </Text>
              <View style={{ alignItems: "flex-end" }}>
                <Points value={score[p] ?? 0} size={17} bold />
                {stake > 0 && <Text style={{ color: t.textMuted, fontSize: 13 }}>{formatKroner(oere[p] ?? 0)}</Text>}
              </View>
            </View>
          ))}
        </Section>

        {stake > 0 && (
          <Section title="Hvem betaler hvem">
            {transfers.length === 0 ? (
              <Text style={{ color: t.textMuted }}>Ingen skylder noget.</Text>
            ) : (
              transfers.map((tr, i) => (
                <View key={i} accessible accessibilityLabel={`${tr.from} betaler ${tr.to} ${formatKroner(tr.oere)}`} style={[styles.row, { borderColor: t.border }]}>
                  <Text style={[styles.name, { color: t.text }]}>
                    {tr.from} → {tr.to}
                  </Text>
                  <Text style={[styles.amount, { color: t.text }]}>{formatKroner(tr.oere)}</Text>
                </View>
              ))
            )}
            <Text style={[styles.help, { color: t.textMuted }]}>{stakeLabel(stake)} pr. point. Færrest mulige overførsler.</Text>
          </Section>
        )}

      </View>

      <View style={styles.shareRow}>
        <Button label="Del som tekst" variant="secondary" onPress={share} style={{ flex: 1 }} />
        <Button label="Del som billede" variant="secondary" onPress={shareImage} style={{ flex: 1 }} />
      </View>
      {shareError && <Text style={[styles.help, { color: t.negative, textAlign: "center" }]}>{shareError}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 48 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  name: { flexShrink: 1, fontSize: 17, fontWeight: "600" }, // Lange navne knækker, så beløbet bliver på skærmen.
  amount: { flexShrink: 0, fontSize: 17, fontWeight: "700", fontVariant: ["tabular-nums"] },
  help: { marginTop: 10, fontSize: 13 },
  shareRow: { flexDirection: "row", gap: 10, marginTop: 8 },
});

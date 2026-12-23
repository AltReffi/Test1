import * as Haptics from "expo-haptics";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scoreRound, trumpBidValue, trumpOutcome, type PlayerId, type SolKind } from "@/scoring";
import {
  PAHAENG_OPTIONS,
  SOL_LABELS,
  TRUMP_OPTIONS,
  describeRound,
  draftFromRound,
  emptyDraft,
  roundFromDraft,
  gameSystem,
  nextDealer,
  type RoundDraft,
} from "@/game/model";
import { draftFromSpeech, isConfirmation } from "@/game/speech";
import { useGames } from "@/game/store";
import { Button, Chip, ChipGrid, ChipRow, Points, Section } from "@/ui/components";
import { confirmDestructive } from "@/ui/confirm";
import { formatPoints, useTheme } from "@/ui/theme";

const LEVELS = [7, 8, 9, 10, 11, 12, 13];
const TRICKS = Array.from({ length: 14 }, (_, i) => i);
const SOL_KINDS: SolKind[] = ["sol", "renSol", "bordlaegger", "renBordlaegger"];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function RoundScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; index?: string }>();
  const { getGame, addRound, updateRound, deleteRound } = useGames();
  const game = getGame(params.id);
  const editIndex = params.index !== undefined ? Number(params.index) : null;
  const existing = editIndex !== null ? game?.rounds[editIndex] : undefined;

  const [draft, setDraft] = useState<RoundDraft>(() => (existing ? draftFromRound(existing) : emptyDraft()));
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Indtaling: null = lukket, ellers teksten fra dikteringen. `heard` = det, appen forstod sidst.
  const [speech, setSpeech] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);

  if (!game) return null;
  const system = gameSystem(game);
  const perDoubling = system.pahaengMode === "perDoubling";
  const seated = game.players;
  const update = (patch: Partial<RoundDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const result = roundFromDraft(game.players, system, draft);
  const preview = result.ok ? scoreRound(system, result.round) : null;

  // Meldestige: hvad giver meldingen hjemme / ved bet (pr. spiller på melderens side, 2 mod 2)
  let ladder: string | null = null;
  if (draft.type === "trump" && draft.level !== null) {
    const bid = { level: draft.level, pahaeng: draft.pahaeng, vips: draft.vips, trump: draft.trump ?? undefined };
    const value = trumpBidValue(system, bid);
    const bet = trumpOutcome(system, bid, draft.level - 1);
    ladder = `Hjemme ${formatPoints(value)} · pr. overstik +${value} · ét bet ${formatPoints(bet)}`;
  }

  const save = () => {
    if (!result.ok) return;
    if (editIndex !== null) updateRound(game.id, editIndex, result.round);
    else addRound(game.id, result.round);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  const remove = () => {
    if (editIndex === null) return;
    confirmDestructive("Slet runde?", undefined, "Slet", () => {
      deleteRound(game.id, editIndex);
      router.back();
    });
  };

  // Teksten kommer fra feltet selv: `speech` kan være et par tegn bagud, når dikteringen afsluttes hurtigt.
  const submitSpeech = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setSpeech("");
    if (isConfirmation(text)) {
      if (result.ok) save();
      return;
    }
    setDraft(draftFromSpeech(text, seated));
    setHeard(text);
  };

  // Stik er det sidste valg. Rul dem frem, når makker er valgt, så de ikke gemmer sig under kanten.
  const choosePartner = (partner: PlayerId | "self") => {
    update({ partner });
    if (draft.tricks === null) setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const setSol = (player: string, kind: SolKind | null) =>
    setDraft((d) => {
      const sols = { ...d.sols };
      if (kind === null) delete sols[player];
      else sols[player] = { kind, success: sols[player]?.success ?? true };
      return { ...d, sols };
    });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: editIndex !== null ? `Ret runde ${editIndex + 1}` : `Runde ${game.rounds.length + 1} · ${nextDealer(game)} giver` }} />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.typeRow}>
          <ChipRow>
            <Chip label="Melding" selected={draft.type === "trump"} onPress={() => update({ type: "trump" })} wide />
            <Chip label="Sol" selected={draft.type === "sol"} onPress={() => update({ type: "sol" })} wide />
            <Chip label="Alle pas" selected={draft.type === "pass"} onPress={() => update({ type: "pass" })} wide />
            <Chip label="Indtal" selected={speech !== null} onPress={() => setSpeech(speech === null ? "" : null)} />
          </ChipRow>
        </View>

        {speech !== null && (
          <View style={[styles.speech, { borderColor: heard ? t.accent : t.border, backgroundColor: t.surface }]}>
            {heard && (
              <>
                <Text style={{ color: t.textMuted, fontSize: 13 }}>Hørte: “{heard}”</Text>
                <Text style={[styles.heard, { color: result.ok ? t.text : t.textMuted }]}>
                  {result.ok ? describeRound(result.round) : `${result.missing} nedenfor`}
                </Text>
              </>
            )}
            <TextInput
              accessibilityLabel="Indtal runde"
              value={speech}
              onChangeText={setSpeech}
              onSubmitEditing={(e) => submitSpeech(e.nativeEvent.text)}
              autoFocus
              autoCorrect={false}
              returnKeyType="done"
              placeholder={heard && result.ok ? "Sig “godkendt” eller tryk Gem" : "Tryk på mikrofonen på tastaturet"}
              placeholderTextColor={t.textMuted}
              style={[styles.speechInput, { color: t.text, borderColor: t.border }]}
            />
            {!heard && (
              <Text style={{ color: t.textMuted, fontSize: 13 }}>Fx “Jakob 9 vip med Anna, 10 stik”, “Anna sol væltet” eller “alle pas”.</Text>
            )}
          </View>
        )}

        {draft.type === "trump" && (
          <>
            <Section title="Melder">
              <ChipRow>
                {seated.map((p) => (
                  <Chip
                    key={p}
                    label={p}
                    accessibilityLabel={`Melder ${p}`}
                    selected={draft.bidder === p}
                    onPress={() => update({ bidder: p, partner: draft.partner === p ? null : draft.partner })}
                  />
                ))}
              </ChipRow>
            </Section>

            <Section title="Melding">
              <ChipGrid columns={LEVELS.length}>
                {LEVELS.map((l) => (
                  <Chip key={l} label={String(l)} accessibilityLabel={`Melding ${l}`} selected={draft.level === l} onPress={() => update({ level: l })} compact />
                ))}
              </ChipGrid>
              <View style={{ height: 6 }} />
              <ChipGrid columns={PAHAENG_OPTIONS.length}>
                {PAHAENG_OPTIONS.map((p) => (
                  <Chip
                    key={p}
                    compact
                    label={p === "ingen" ? "Alm." : capitalize(p)}
                    selected={draft.pahaeng === p}
                    onPress={() =>
                      update({
                        pahaeng: p,
                        vips: p === "vip" ? Math.max(1, draft.vips) : draft.vips,
                        trump: p === "gode" ? "klør" : p === "sans" ? "sans" : draft.trump,
                      })
                    }
                  />
                ))}
              </ChipGrid>
              {!perDoubling && draft.pahaeng === "vip" && (
                <>
                  <View style={{ height: 6 }} />
                  <ChipGrid columns={3}>
                    {[1, 2, 3].map((v) => (
                      <Chip key={v} compact label={`${v}. vip`} selected={Math.max(1, draft.vips) === v} onPress={() => update({ vips: v })} />
                    ))}
                  </ChipGrid>
                </>
              )}
              {ladder && <Text style={[styles.ladder, { color: t.textMuted }]}>{ladder}</Text>}
              {(draft.pahaeng === "vip" || draft.vips > 0) && (
                <Text style={[styles.ladder, { color: t.textMuted }]}>Gik nogen med i vippen, så vælg den, der endte som melder.</Text>
              )}
            </Section>

            {perDoubling && (
              <>
                <Section title="Antal vip">
                  <ChipRow>
                    {[0, 1, 2, 3].map((v) => (
                      <Chip key={v} label={String(v)} accessibilityLabel={`${v} vip`} selected={draft.vips === v} onPress={() => update({ vips: v })} />
                    ))}
                  </ChipRow>
                </Section>
                <Section title="Trumf (klør og sans fordobler)">
                  <ChipRow>
                    {TRUMP_OPTIONS.map((tr) => (
                      <Chip key={tr} label={capitalize(tr)} selected={draft.trump === tr} onPress={() => update({ trump: tr })} />
                    ))}
                  </ChipRow>
                </Section>
              </>
            )}

            <Section title="Makker">
              <ChipRow>
                {seated
                  .filter((p) => p !== draft.bidder)
                  .map((p) => (
                    <Chip key={p} label={p} accessibilityLabel={`Makker ${p}`} selected={draft.partner === p} onPress={() => choosePartner(p)} />
                  ))}
                <Chip label="Selvmakker" selected={draft.partner === "self"} onPress={() => choosePartner("self")} />
              </ChipRow>
            </Section>

            <Section title="Stik taget af melderens side">
              <ChipGrid columns={7}>
                {TRICKS.map((n) => (
                  <Chip key={n} label={String(n)} accessibilityLabel={`${n} stik`} selected={draft.tricks === n} onPress={() => update({ tricks: n })} compact />
                ))}
              </ChipGrid>
            </Section>
          </>
        )}

        {draft.type === "sol" && (
          <Text style={[styles.ladder, { color: t.textMuted }]}>Gik flere med, så vælg sol for hver af dem. Hver afregnes for sig.</Text>
        )}
        {draft.type === "sol" &&
          seated.map((p) => {
            const sol = draft.sols[p];
            return (
              <Section key={p} title={p}>
                <ChipRow>
                  {SOL_KINDS.filter((k) => system.sol[k] !== null).map((k) => (
                    <Chip key={k} label={SOL_LABELS[k]} accessibilityLabel={`${p}, ${SOL_LABELS[k].toLowerCase()}`} selected={sol?.kind === k} onPress={() => setSol(p, sol?.kind === k ? null : k)} />
                  ))}
                </ChipRow>
                {sol && (
                  <>
                    <View style={{ height: 8 }} />
                    <ChipRow>
                      <Chip label="Gik hjem" accessibilityLabel={`${p}, gik hjem`} selected={sol.success} onPress={() => update({ sols: { ...draft.sols, [p]: { ...sol, success: true } } })} wide />
                      <Chip label="Væltet" accessibilityLabel={`${p}, væltet`} selected={!sol.success} onPress={() => update({ sols: { ...draft.sols, [p]: { ...sol, success: false } } })} wide />
                    </ChipRow>
                  </>
                )}
              </Section>
            );
          })}
      </ScrollView>

      <View style={[styles.footer, { borderColor: t.border, backgroundColor: t.bg, paddingBottom: Math.max(16, insets.bottom) }]}>
        {preview ? (
          <View style={styles.preview}>
            {game.players.map((p) => (
              <View key={p} accessible style={styles.previewCell}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.6} style={{ color: t.textMuted, fontSize: 12 }}>
                  {p}
                </Text>
                {p in preview ? <Points value={preview[p] ?? 0} bold /> : <Text style={{ color: t.textMuted }}>–</Text>}
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.missing, { color: t.textMuted }]}>{result.ok ? "" : result.missing}</Text>
        )}
        <View style={{ flexDirection: "row", gap: 10 }}>
          {editIndex !== null && <Button label="Slet" variant="danger" onPress={remove} />}
          <Button label={editIndex !== null ? "Gem ændring" : "Gem runde"} onPress={save} disabled={!result.ok} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  typeRow: { marginBottom: 20 },
  ladder: { marginTop: 8, fontSize: 14 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  preview: { flexDirection: "row", gap: 6 },
  previewCell: { flex: 1, minWidth: 0, alignItems: "center" },
  speech: { borderWidth: 2, borderRadius: 14, padding: 12, gap: 8, marginBottom: 20 },
  heard: { fontSize: 20, fontWeight: "700" },
  speechInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, fontSize: 17 },
  missing: { textAlign: "center", fontSize: 15, minHeight: 20 },
});

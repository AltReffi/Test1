import { useState } from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { trumpOutcome, type ScoringSystem, type SolKind, type TrumpBid } from "@/scoring";
import { SOL_LABELS } from "@/game/model";
import { Chip, ChipRow, Section, oneLine } from "./components";
import { formatPoints, useTheme } from "./theme";

const SOL_KINDS: SolKind[] = ["sol", "renSol", "bordlaegger", "renBordlaegger"];

function parseNumber(text: string): number {
  const n = Number(text.replace(/\s/g, "").replace(",", "."));
  return text.trim() === "" ? Number.NaN : n;
}

const formatNumber = (n: number) => (Number.isFinite(n) ? String(n).replace(".", ",") : "");

/** Talfelt der accepterer dansk komma og først melder værdien videre, når den kan læses. */
function NumberInput({ label, value, onChange, highlight, compact }: { label: string; value: number; onChange: (n: number) => void; highlight?: boolean; compact?: boolean }) {
  const t = useTheme();
  const [text, setText] = useState(formatNumber(value));
  const [prevValue, setPrevValue] = useState(value);

  // Hvis værdien ændres udefra, så vis den nye værdi. Object.is, så NaN (ugyldig tekst) ikke giver en løkke.
  if (!Object.is(value, prevValue)) {
    setPrevValue(value);
    if (!Object.is(parseNumber(text), value)) setText(formatNumber(value));
  }

  const invalid = !Number.isFinite(parseNumber(text));
  return (
    <TextInput
      accessibilityLabel={label}
      value={text}
      onChangeText={(v) => {
        setText(v);
        onChange(parseNumber(v));
      }}
      keyboardType="decimal-pad"
      selectTextOnFocus
      maxFontSizeMultiplier={1.3} // Feltet har fast bredde. Større tekst ville klippe "160" til "16".
      style={[
        styles.numberInput,
        compact && { width: 72, minHeight: 40, paddingHorizontal: 8 },
        {
          color: t.text,
          backgroundColor: t.surface,
          borderColor: invalid ? t.negative : highlight ? t.text : t.border,
          fontWeight: highlight ? "700" : "400",
        },
      ]}
    />
  );
}

function NumberField({ label, value, onChange, help }: { label: string; value: number; onChange: (n: number) => void; help?: string }) {
  const t = useTheme();
  return (
    <View style={styles.field}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16 }}>{label}</Text>
        {help && <Text style={{ color: t.textMuted, fontSize: 13 }}>{help}</Text>}
      </View>
      <NumberInput label={label} value={value} onChange={onChange} />
    </View>
  );
}

const LEVELS = [7, 8, 9, 10, 11, 12, 13];

/**
 * Pointtabel pr. melding. Værdien kan rettes direkte (gemmes i `levelValues`), og påhæng og bet følger med.
 * "–" hvis regelsættet ikke kan regne den.
 */
function PointTable({ system, onChange }: { system: ScoringSystem; onChange: (s: ScoringSystem) => void }) {
  const t = useTheme();
  const safe = (bid: TrumpBid, tricks: number) => {
    try {
      const n = trumpOutcome(system, bid, tricks);
      return Number.isFinite(n) ? formatPoints(n) : "–";
    } catch {
      return "–";
    }
  };
  const formula = (level: number) => system.baseRate * system.stepFactor ** (level - 7);
  const setLevel = (level: number, n: number) => {
    const levelValues = { ...system.levelValues };
    if (n === formula(level)) delete levelValues[level];
    else levelValues[level] = n;
    onChange({ ...system, levelValues });
  };
  const changed = Object.keys(system.levelValues ?? {}).length > 0;
  const pahaeng = (level: number): TrumpBid => ({ level, pahaeng: "vip", vips: 1 });
  const cell = [styles.cell, { color: t.text }];
  const head = [styles.cell, { color: t.textMuted, fontSize: 13 }];
  return (
    <View>
      <View style={[styles.tableRow, { borderColor: t.border }]}>
        <Text {...oneLine} style={[...head, styles.first]}>Melding</Text>
        <Text {...oneLine} style={head}>Værdi</Text>
        <Text {...oneLine} style={head}>{system.pahaengMode === "single" ? "Påhæng" : "1 vip"}</Text>
        <Text {...oneLine} style={head}>Ét bet</Text>
      </View>
      {LEVELS.map((level) => {
        const own = system.levelValues?.[level];
        return (
          <View key={level} style={[styles.tableRow, { borderColor: t.border, alignItems: "center" }]}>
            <Text style={[...cell, styles.first, { fontWeight: "600" }]}>{level}</Text>
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <NumberInput label={`Værdi af melding ${level}`} value={own ?? formula(level)} onChange={(n) => setLevel(level, n)} highlight={own !== undefined} compact />
            </View>
            <Text {...oneLine} style={cell}>{safe(pahaeng(level), level)}</Text>
            <Text {...oneLine} style={cell}>{safe({ level, pahaeng: "ingen" }, level - 1)}</Text>
          </View>
        );
      })}
      <Text style={[styles.help, { color: t.textMuted }]}>
        Point pr. spiller på melderens side, når meldingen går hjem. Tryk på en værdi for at rette den. Påhæng, overstik og bet regnes ud
        fra værdien. 12 og 13 stik giver desuden slembonus.
      </Text>
      {changed && (
        <ChipRow>
          <Chip label="Brug grundtakst × faktor igen" selected={false} onPress={() => onChange({ ...system, levelValues: undefined })} />
        </ChipRow>
      )}
    </View>
  );
}

export function RuleEditor({ value, onChange }: { value: ScoringSystem; onChange: (s: ScoringSystem) => void }) {
  const t = useTheme();
  const set = (patch: Partial<ScoringSystem>) => onChange({ ...value, ...patch });
  const setSol = (kind: SolKind, v: number | null) => onChange({ ...value, sol: { ...value.sol, [kind]: v } });

  return (
    <View>
      <Section title="Navn">
        <TextInput
          accessibilityLabel="Regelsættets navn"
          value={value.name}
          onChangeText={(name) => set({ name })}
          placeholder="Fx Klubbens regler"
          placeholderTextColor={t.textMuted}
          style={[styles.textInput, { color: t.text, backgroundColor: t.surface, borderColor: t.border }]}
        />
      </Section>

      <Section title="Point pr. melding">
        <PointTable system={value} onChange={onChange} />
      </Section>

      <Section title="Meldinger">
        <NumberField label="Grundtakst" help="Point for 7 uden påhæng" value={value.baseRate} onChange={(baseRate) => set({ baseRate })} />
        <NumberField label="Faktor pr. stik" help="2 = fordobling: 7, 8, 9 giver 10, 20, 40" value={value.stepFactor} onChange={(stepFactor) => set({ stepFactor })} />
        <Text style={[styles.label, { color: t.text }]}>Påhæng (vip, gode, sans, halve)</Text>
        <ChipRow>
          <Chip label="Ganger én gang" selected={value.pahaengMode === "single"} onPress={() => set({ pahaengMode: "single" })} wide />
          <Chip label="Hver ganger for sig" selected={value.pahaengMode === "perDoubling"} onPress={() => set({ pahaengMode: "perDoubling" })} wide />
        </ChipRow>
        <Text style={[styles.help, { color: t.textMuted }]}>
          {value.pahaengMode === "single"
            ? "Ethvert påhæng ganger meldingen én gang."
            : "Gode/sans (eller klør/sans som trumf), halve og hver vip ganger hver for sig. Du angiver antal vip og trumf i runden."}
        </Text>
        <NumberField label="Faktor for påhæng" value={value.pahaengFactor} onChange={(pahaengFactor) => set({ pahaengFactor })} />
      </Section>

      <Section title="Tabt melding">
        <ChipRow>
          <Chip label="Fast pris" selected={value.lossMode === "flat"} onPress={() => set({ lossMode: "flat" })} wide />
          <Chip label="Pr. manglende stik" selected={value.lossMode === "perUndertrick"} onPress={() => set({ lossMode: "perUndertrick" })} wide />
        </ChipRow>
        <NumberField label="Faktor ved bet" help="2 = dobbelt takst" value={value.lossFactor} onChange={(lossFactor) => set({ lossFactor })} />
        <NumberField label="Bonus for stor slem" help="Ved 13 stik (halv ved 12). 0 = fra" value={value.slamBonus} onChange={(slamBonus) => set({ slamBonus })} />
      </Section>

      <Section title="Sol (fra hver modspiller)">
        {SOL_KINDS.map((kind) => {
          const v = value.sol[kind];
          return (
            <View key={kind} style={styles.solRow}>
              <Switch accessibilityLabel={`Brug ${SOL_LABELS[kind].toLowerCase()}`} value={v !== null} onValueChange={(on) => setSol(kind, on ? 50 : null)} trackColor={{ true: t.accent }} />
              <View style={{ flex: 1 }}>
                {v === null ? (
                  <Text style={{ color: t.textMuted, fontSize: 16, paddingVertical: 12 }}>{SOL_LABELS[kind]} (bruges ikke)</Text>
                ) : (
                  <NumberField label={SOL_LABELS[kind]} value={v} onChange={(n) => setSol(kind, n)} />
                )}
              </View>
            </View>
          );
        })}
        <NumberField label="Faktor ved væltet sol" help="2 = betaler dobbelt til hver" value={value.solLossFactor} onChange={(solLossFactor) => set({ solLossFactor })} />
      </Section>

    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  numberInput: { width: 96, minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 17, textAlign: "right" },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, minHeight: 48, fontSize: 17 },
  label: { fontSize: 16, marginTop: 10, marginBottom: 8 },
  help: { fontSize: 13, marginTop: 6, marginBottom: 4, lineHeight: 18 },
  tableRow: { flexDirection: "row", gap: 6, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  cell: { flex: 1, fontSize: 15, textAlign: "right", fontVariant: ["tabular-nums"] },
  first: { flex: 0.8, textAlign: "left" },
  solRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});

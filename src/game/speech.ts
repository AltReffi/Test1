import type { Pahaeng, PlayerId, SolKind, Trump } from "@/scoring";
import { emptyDraft, type RoundDraft } from "./model";

const NUMBER_WORDS: Record<string, number> = {
  nul: 0, en: 1, et: 1, én: 1, ét: 1, to: 2, tre: 3, fire: 4, fem: 5, seks: 6, syv: 7,
  otte: 8, ni: 9, ti: 10, elleve: 11, tolv: 12, tretten: 13,
};
const PAHAENG: Record<string, Pahaeng> = { vip: "vip", vipper: "vip", vippet: "vip", gode: "gode", sans: "sans", halve: "halve" };
const TRUMPS: Record<string, Trump> = { spar: "spar", hjerter: "hjerter", ruder: "ruder", klør: "klør" };
const ORDINALS: Record<string, number> = { første: 1, anden: 2, andet: 2, tredje: 3 };
const CONFIRM = new Set(["godkendt", "godkend", "godkender", "gem", "ja", "ok", "okay"]);

/** Navne skrevet, som dikteringen typisk staver dem forskelligt (Jacob/Jakob, Mathias/Matias). */
function soundKey(s: string): string {
  return s
    .toLocaleLowerCase("da")
    .replace(/ch|c/g, "k")
    .replace(/th/g, "t")
    .replace(/ph/g, "f")
    .replace(/w/g, "v")
    .replace(/aa/g, "å")
    .replace(/(.)\1+/g, "$1");
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length]!;
}

function findPlayer(word: string, players: readonly PlayerId[]): PlayerId | null {
  const w = soundKey(word);
  if (w.length < 2) return null;
  const exact = players.find((p) => soundKey(p) === w);
  if (exact) return exact;
  // ponytail: én bogstavfejl tilladt for navne på 4+ bogstaver; to næsten ens navne ved bordet kan forveksles.
  const close = players.filter((p) => soundKey(p).length >= 4 && editDistance(soundKey(p), w) <= 1);
  return close.length === 1 ? close[0]! : null;
}

/** "godkendt", "gem" osv. */
export function isConfirmation(text: string): boolean {
  return CONFIRM.has(text.toLocaleLowerCase("da").replace(/[^\p{L}]/gu, ""));
}

/**
 * Lav en rundekladde ud fra indtalt tekst, fx "Jakob 9 vip med Anna 10 stik", "Anna sol væltet" eller "alle pas".
 * Det, der ikke blev forstået, står tomt, så man selv vælger det.
 */
export function draftFromSpeech(text: string, players: readonly PlayerId[]): RoundDraft {
  const words = text
    .toLocaleLowerCase("da")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const draft = emptyDraft();
  const num = (w: string | undefined) => (w === undefined ? null : /^\d+$/.test(w) ? Number(w) : (NUMBER_WORDS[w] ?? null));

  if (words.includes("pas") && !words.some((w) => findPlayer(w, players))) return { ...draft, type: "pass" };

  const lost = words.some((w) => ["væltet", "væltede", "tabt", "tabte", "bet", "faldt"].includes(w));

  // Sol: "<navn> [ren] sol|bordlægger [hjem|væltet]"
  const solAt = words.findIndex((w) => w === "sol" || w.startsWith("bordlæg"));
  if (solAt >= 0) {
    const ren = words[solAt - 1] === "ren";
    const kind: SolKind = words[solAt] === "sol" ? (ren ? "renSol" : "sol") : ren ? "renBordlaegger" : "bordlaegger";
    const player = words.map((w) => findPlayer(w, players)).find((p) => p !== null) ?? null;
    return { ...draft, type: "sol", sols: player ? { [player]: { kind, success: !lost } } : {} };
  }

  let level: number | null = null;
  let tricks: number | null = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const n = num(w);
    const next = words[i + 1];

    const ordinal = ORDINALS[w] ?? (n !== null && n >= 1 && n <= 3 ? n : null);
    if (ordinal !== null && next !== undefined && PAHAENG[next] === "vip") {
      draft.pahaeng = "vip";
      draft.vips = ordinal;
      i++;
    } else if (PAHAENG[w]) {
      draft.pahaeng = PAHAENG[w];
      if (draft.pahaeng === "vip") draft.vips = Math.max(1, draft.vips);
      if (draft.pahaeng === "sans") draft.trump = "sans";
      if (draft.pahaeng === "gode") draft.trump = "klør";
    } else if (TRUMPS[w]) {
      draft.trump = TRUMPS[w];
    } else if (w === "selvmakker" || w === "alene" || (w === "selv" && next === "makker")) {
      draft.partner = "self";
    } else if (w === "med" || w === "makker") {
      const p = next ? findPlayer(next, players) : null;
      if (p) {
        draft.partner = p;
        i++;
      }
    } else if (n !== null) {
      if (next === "bet" && level !== null) tricks = level - n;
      else if ((next === "over" || next === "overstik") && level !== null) tricks = level + n;
      else if (next === "stik" && level !== null) tricks = n;
      else if (level === null && n >= 7 && n <= 13) level = n;
      else if (tricks === null && n <= 13) tricks = n;
    } else if (!draft.bidder) {
      draft.bidder = findPlayer(w, players);
    }
  }
  if (tricks === null && level !== null && words.includes("hjem")) tricks = level;
  if (tricks === null && level !== null && words.includes("bet")) tricks = level - 1;
  if (draft.partner === draft.bidder) draft.partner = null;

  return { ...draft, level, tricks: tricks !== null && tricks >= 0 && tricks <= 13 ? tricks : null };
}

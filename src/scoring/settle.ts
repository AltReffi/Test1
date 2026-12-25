import type { Deltas, PlayerId } from "./types";

export interface Transfer {
  from: PlayerId;
  to: PlayerId;
  /** Beløb i øre. */
  oere: number;
}

/**
 * Hver spillers beløb i hele øre, så summen altid er 0. Ved skæve point (fx 12,5) får de største
 * brøkdele den øre, der er til overs. Brug den overalt, hvor beløb vises, så de stemmer med afregningen.
 */
export function balancesInOere(totals: Deltas, oerePerPoint: number): Record<PlayerId, number> {
  const rows = Object.entries(totals).map(([player, points]) => {
    const exact = Math.round(points * oerePerPoint * 1e6) / 1e6; // Fjerner regnestøj som 0,30000000000000004.
    return { player, oere: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  const left = -rows.reduce((sum, r) => sum + r.oere, 0);
  const byRest = [...rows].sort((a, b) => b.rest - a.rest);
  for (const r of byRest.slice(0, Math.max(0, left))) r.oere++;
  return Object.fromEntries(rows.map((r) => [r.player, r.oere]));
}

/**
 * Afregning: hvem skylder hvem, med højst (antal spillere − 1) overførsler.
 * @param oerePerPoint fx 1 = 1 øre pr. point, 100 = 1 kr. pr. point.
 */
export function settle(totals: Deltas, oerePerPoint: number): Transfer[] {
  const balances = Object.entries(balancesInOere(totals, oerePerPoint)).map(([player, oere]) => ({ player, oere }));
  const debtors = balances.filter((b) => b.oere < 0).sort((a, b) => a.oere - b.oere);
  const creditors = balances.filter((b) => b.oere > 0).sort((a, b) => b.oere - a.oere);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]!;
    const creditor = creditors[j]!;
    const amount = Math.min(-debtor.oere, creditor.oere);
    if (amount > 0) transfers.push({ from: debtor.player, to: creditor.player, oere: amount });
    debtor.oere += amount;
    creditor.oere -= amount;
    if (debtor.oere === 0) i++;
    if (creditor.oere === 0) j++;
  }
  return transfers;
}

export function formatKroner(oere: number): string {
  return `${(oere / 100).toFixed(2).replace(".", ",").replace(/^-/, "\u2212")} kr.`;
}

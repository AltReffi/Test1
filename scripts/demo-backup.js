// Laver en backupfil med demodata til App Store-billeder og afprøvning:
//   node scripts/demo-backup.js > whist-demo.json
// Læg filen i Filer på simulatoren, og hent den i appen under "Backup og gendannelse".
const P = ['Mette', 'Jens', 'Lise', 'Peter'];
// Deterministisk "tilfældighed", så filen er ens hver gang (på nær datoerne).
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

function round() {
  const r = rnd();
  if (r < 0.08) return { type: 'pass', seated: P };
  if (r < 0.16) {
    return { type: 'sol', seated: P, sols: [{ player: pick(P), kind: pick(['sol', 'sol', 'renSol']), success: rnd() < 0.6 }] };
  }
  const bidder = pick(P);
  const partner = rnd() < 0.1 ? null : pick(P.filter((p) => p !== bidder));
  const level = pick([7, 7, 8, 8, 8, 9, 9, 10]);
  const pahaeng = pick(['ingen', 'ingen', 'ingen', 'vip', 'gode', 'sans']);
  const tricks = Math.min(13, level + pick([-2, -1, 0, 0, 0, 1, 1, 2]));
  return { type: 'trump', seated: P, bidder, partner, bid: { level, pahaeng }, tricks };
}

const now = Date.now();
const games = [0, 7, 14, 21, 35, 49].map((daysAgo, i) => {
  const createdAt = now - daysAgo * 86400000;
  return {
    id: `demo${i}`, createdAt, updatedAt: createdAt, players: P, playerIds: P.map((p) => `demo-${p}`),
    systemId: 'whist-dk', oerePerPoint: 10, moneyEnabled: true,
    rounds: Array.from({ length: i === 0 ? 22 : 18 + Math.floor(rnd() * 10) }, round),
  };
});
console.log(JSON.stringify({ app: 'whist-regnskab', version: 1, exportedAt: now, games, customSystems: [] }));

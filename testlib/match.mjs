// Lets computer players play whole matches: node testlib/match.mjs <seats> <level of seat 0> <level of the others> <matches>
import { begin, advance, nextHand, question, core } from '../src/rules.js';
export function match(seats, levels, seed, { most = 3000, pace = 10 } = {}) {
  const g = begin({ seats, level: 1, pace, seed: String(seed) });
  const kinds = {};
  let n = 0;
  while (!g.over && n++ < most) {
    if (g.done) {
      nextHand(g);
      continue;
    }
    const q = question(g, levels[g.turn]);
    q.runs = Math.min(q.runs, 120);
    const { move } = core.think(q);
    if (!advance(g, move)) throw Error(`not allowed: ${move}`);
    kinds[typeof move === 'number' ? 'raise' : move] = (kinds[typeof move === 'number' ? 'raise' : move] ?? 0) + 1;
  }
  return { g, n, kinds };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [seats = 5, me = 1, them = 1, count = 40] = process.argv.slice(2).map(Number);
  let first = 0;
  let hands = 0;
  let open = 0;
  const places = Array(seats + 1).fill(0);
  const kinds = {};
  for (let s = 1; s <= count; s++) {
    const { g, kinds: k } = match(seats, Array(seats).fill(them).with(0, me), s);
    if (!g.over) {
      open++;
      continue;
    }
    places[g.over.place]++;
    if (g.over.place === 1) first++;
    hands += g.hand;
    for (const [a, b] of Object.entries(k)) kinds[a] = (kinds[a] ?? 0) + b;
  }
  console.log(
    JSON.stringify({
      seats,
      me,
      them,
      won: `${Math.round((first / count) * 100)}%`,
      fair: `${Math.round(100 / seats)}%`,
      places: places.slice(1),
      hands: Math.round(hands / count),
      open,
      kinds,
    }),
  );
}

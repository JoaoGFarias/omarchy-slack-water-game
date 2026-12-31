// Writes what the rules do now to recorded.json: npm run record. Look at the difference before keeping it.
import fs from 'node:fs';
import { core, pack, seedOf } from '../src/rules.js';
import { match } from '../testlib/match.mjs';
const cards = text => text.split(' ').map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'cdhs'.indexOf(t[1]));
const roll = core.dice(42);
const r = {};
r.dice = [roll(), roll(), roll()].map(n => Math.floor(n * 1e6));
r.seed = seedOf('tide');
r.blend = core.blend(1, 2, 3);
r.deck = core.shuffled(core.dice(1)).slice(0, 8);
r.promise = ['Ks Qd', 'Ks Js', 'Ts 6d', 'Ts 5d', '9h 9d', '4s 2s', 'Kd Kh'].map(t => [t, core.promise(cards(t)).toFixed(4)]);
r.wary = core.chance({ hole: cards('Qs Jd'), board: [], bold: [0.7], runs: 4000 }, core.dice(2)).toFixed(4);
const hands = ['As Kd', '8s 8d', 'Js Ts', '7h 2c', 'Qd 9d'];
const boards = ['', '9s 4d 2h', 'Td 8c 3d 5h', 'As Kd Jh Tc 4s'];
const mores = [{}, { owe: 0, last: true }, { owe: 120, pot: 260, bold: [0.6, 0.2], bet: 40 }, { owe: 60, pot: 200, min: null, max: null }];
r.asks = [];
let seed = 0;
for (const hole of hands)
  for (const board of boards)
    for (const more of mores) {
      const level = seed++ % 3;
      r.asks.push([
        hole,
        board,
        more,
        level,
        seed,
        core.think({
          view: {
            hole: cards(hole),
            board: board ? cards(board) : [],
            owe: 20,
            min: 40,
            max: 1000,
            pot: 30,
            bet: 0,
            stack: 1000,
            blind: 20,
            bold: [0],
            last: false,
            ...more,
          },
          manner: { loose: 0.6, bold: 0.7, bluff: 0.6 },
          level,
          runs: 40,
          seed,
        }).move,
      ]);
    }
r.matches = [
  [2, 'tide'],
  [3, '7'],
  [5, 'Quay'],
  [5, 'low water'],
].map(([seats, s]) => {
  const { g } = match(seats, Array(seats).fill(1), s, { pace: seats === 3 ? 5 : 10 });
  return { ...pack(g), over: g.over, places: g.places, stacks: g.stacks };
});

fs.writeFileSync(new URL('recorded.json', import.meta.url), JSON.stringify(r).replace(/\],\[/g, '],\n['));

// What cards are worth, the dice, and how the computer players judge a hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, bestFive } from '../src/rules.js';

const { worth, kindOf, ranksOf, dice, blend, shuffled, promise, chance, think } = core;
export const cards = text => text.split(' ').map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'cdhs'.indexOf(t[1]));
const kind = text => kindOf(worth(cards(text)));
const ranks = text => ranksOf(worth(cards(text)));
const beats = (a, b) => assert.ok(worth(cards(a)) > worth(cards(b)), `${a} beats ${b}`);
const same = (a, b) => assert.equal(worth(cards(a)), worth(cards(b)), `${a} is worth ${b}`);

test('every kind of hand is known, and its ranks in order', () => {
  for (const [text, k, r] of [
    ['As Kd 9h 7c 4s 3d 2h', 0, [12, 11, 7, 5, 2]],
    ['As Ad 9h 7c 4s 3d 2h', 1, [12, 7, 5, 2, 0]],
    ['As Ad 9h 9c 4s 4d Kh', 2, [12, 7, 11, 0, 0]],
    ['9s 9d 9h Kc 4s 3d 2h', 3, [7, 11, 2, 0, 0]],
    ['5s 6d 7h 8c 9s Kd Kh', 4, [7, 0, 0, 0, 0]],
    ['As 2d 3h 4c 5s Kd Qh', 4, [3, 0, 0, 0, 0]],
    ['Ts Jd Qh Kc As Ad Ah', 4, [12, 0, 0, 0, 0]],
    ['2s 4s 6s 8s Ts Js Ad', 5, [9, 8, 6, 4, 2]],
    ['9s 9d 9h Kc Ks 3d 2h', 6, [7, 11, 0, 0, 0]],
    ['9s 9d 9h Kc Ks Kd 2h', 6, [11, 7, 0, 0, 0]],
    ['9s 9d 9h 3c 3s Kd Kh', 6, [7, 11, 0, 0, 0]],
    ['9s 9d 9h 9c Ks Kd Kh', 7, [7, 11, 0, 0, 0]],
    ['5s 6s 7s 8s 9s Ks Ad', 8, [7, 0, 0, 0, 0]],
    ['As 2s 3s 4s 5s Ks Kd', 8, [3, 0, 0, 0, 0]],
    ['As Ks Qs Js Ts 2d 3d', 8, [12, 0, 0, 0, 0]],
    ['2c 3c 4c 5c 7c', 5, [5, 3, 2, 1, 0]],
  ]) {
    assert.equal(kind(text), k, text);
    assert.deepEqual(ranks(text), r, text);
  }
});

test('better hands are worth more, equal ones the same', () => {
  const ladder = [
    'As Kd Qh Jc 9s',
    '2s 2d 3h 4c 5s',
    '2s 2d 3h 3c 4s',
    '2s 2d 2h 3c 4s',
    'As 2d 3h 4c 5s',
    '2s 3s 4s 5s 7s',
    '2s 2d 2h 3c 3s',
    '2s 2d 2h 2c 3s',
    'As 2s 3s 4s 5s',
  ];
  for (let i = 1; i < ladder.length; i++) beats(ladder[i], ladder[i - 1]);
  beats('As Ad 9h 8c 7s', 'As Ad 9h 8c 6s');
  beats('Ks Kd 2h 2c As', 'Ks Kd 2h 2c Qs');
  beats('3s 4d 5h 6c 7s', 'As 2d 3h 4c 5s');
  beats('Ks 9s 5s 4s 3s', 'Ks 9s 5s 4s 2s');
  same('As Kd Qh Jc 9s 3d 2h', 'Ac Kh Qd Js 9c 4d 2s');
  same('As Ad Kh Kc Qs Qd 2h', 'As Ad Kh Kc Qs 3d 2h');
  assert.equal(kind('As Ks 2s 3s 4d 5d 6h'), 4);
  assert.equal(kind('Qs Kd Ah 2c 3s'), 0, 'a run does not go round the ace');
  assert.equal(kind('2s 3s 4s 5s 7h 8h 9h'), 0, 'four of a suit are nothing');
});

// Known from counting all five-card hands: 2,598,960 of them. Here every 7th, compared with a plain second opinion.
test('agrees with a slow and simple judge', () => {
  const plain = five => {
    const r = five.map(core.rankOf).sort((a, b) => b - a);
    const n = [...new Set(r)].map(v => [r.filter(x => x === v).length, v]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const shape = n.map(x => x[0]).join('');
    const flush = new Set(five.map(core.suitOf)).size === 1;
    const wheel = r.join() === '12,3,2,1,0';
    const run = shape === '11111' && (r[0] - r[4] === 4 || wheel);
    const order = wheel ? [3] : run ? [r[0]] : n.map(x => x[1]);
    return [run && flush ? 8 : ({ 41: 7, 32: 6, 311: 3, 221: 2, 2111: 1 }[shape] ?? (flush ? 5 : run ? 4 : 0)), ...order];
  };
  const roll = dice(5);
  let last = null;
  const compare = (a, b) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return Math.sign((a[i] ?? 0) - (b[i] ?? 0));
    return 0;
  };
  for (let k = 0; k < 6000; k++) {
    const deck = shuffled(roll);
    const five = k % 3 ? deck.slice(0, 5) : deck.filter(c => core.suitOf(c) === k % 4 || core.rankOf(c) < 3).slice(0, 5);
    const now = [worth(five), plain(five)];
    if (last) assert.equal(Math.sign(now[0] - last[0]), compare(now[1], last[1]), five.join());
    last = now;
  }
});

test('the best five of seven are found', () => {
  assert.deepEqual(bestFive(cards('As Ad 9h 9c 4s 4d Kh')), cards('As Ad 9h 9c Kh'));
  assert.deepEqual(bestFive(cards('2d 5s 6s 7s 8s 9s 2h')), cards('5s 6s 7s 8s 9s'));
  assert.deepEqual(bestFive(cards('2d 5s 6s 7s 8h')), cards('2d 5s 6s 7s 8h'));
});

test('the same seed rolls the same, always', () => {
  const a = dice(42);
  const first = [a(), a(), a()];
  const b = dice(42);
  assert.deepEqual([b(), b(), b()], first);
  assert.deepEqual(
    first.map(n => Math.floor(n * 1e6)),
    RECORDED.dice,
  );
  assert.equal(blend(1, 2, 3), RECORDED.blend);
  assert.notEqual(blend(1, 2), blend(2, 1));
  let sum = 0;
  const roll = dice(9);
  for (let i = 0; i < 20000; i++) {
    const n = roll();
    assert.ok(n >= 0 && n < 1);
    sum += n;
  }
  assert.ok(Math.abs(sum / 20000 - 0.5) < 0.01);
});

test('a shuffled deck has every card once, and any card may lie anywhere', () => {
  const roll = dice(3);
  const first = Array(52).fill(0);
  for (let i = 0; i < 5200; i++) {
    const deck = shuffled(roll);
    assert.equal(new Set(deck).size, 52);
    first[deck[0]]++;
  }
  assert.ok(Math.min(...first) > 60 && Math.max(...first) < 145, `${Math.min(...first)} to ${Math.max(...first)} times on top`);
  const rest = shuffled(roll, [0, 51, 7]);
  assert.equal(rest.length, 49);
  assert.ok(![0, 51, 7].some(c => rest.includes(c)));
  assert.deepEqual(shuffled(dice(1)).slice(0, 8), RECORDED.deck);
});

test('two cards promise more the higher they are and the better they fit', () => {
  const p = text => promise(cards(text));
  assert.equal(p('As Ad'), 1);
  assert.equal(p('2s 2d'), 0.5);
  assert.ok(p('Ks Kd') > p('Qs Qd') && p('Ks Kd') < 1);
  assert.ok(p('As Ks') > p('As Kd') && p('As Kd') > p('As Qd') && p('As Qd') > p('9s 7d') && p('9s 7d') > p('7s 2d'));
  assert.ok(p('8s 7d') > p('8s 6d'));
  for (const [text, n] of RECORDED.promise) assert.equal(p(text).toFixed(4), n, text);
  assert.equal(p('Kd As'), p('As Kd'));
});

test('the chance to win is close to what is known', () => {
  const near = (hole, board, n, want, runs = 6000) => {
    const got = chance({ hole: cards(hole), board: board ? cards(board) : [], bold: Array(n).fill(0), runs }, dice(8));
    assert.ok(Math.abs(got - want) < 0.025, `${hole} | ${board}: ${got}, should be ${want}`);
  };
  near('As Ad', '', 1, 0.852);
  near('7s 2d', '', 1, 0.346);
  near('As Ad', '', 4, 0.559);
  near('As Ks', '', 1, 0.67);
  assert.equal(chance({ hole: cards('As Ks'), board: cards('Qs Js Ts 2d 3h'), bold: [0], runs: 50 }, dice(1)), 1);
  assert.equal(chance({ hole: cards('2c 3c'), board: cards('As Ks Qs Js Ts'), bold: [0, 0], runs: 50 }, dice(1)).toFixed(6), '0.333333');
});

test('someone who bets hard is taken to hold more', () => {
  const at = bold => chance({ hole: cards('Qs Jd'), board: [], bold: [bold], runs: 4000 }, dice(2));
  assert.ok(at(0) - at(1) > 0.05, `${at(0)} against ${at(1)}`);
  assert.ok(at(0) > at(0.5) && at(0.5) > at(1));
  assert.equal(at(0.7).toFixed(4), RECORDED.wary);
});

const view = more => ({
  hole: cards('As Ad'),
  board: [],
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
});

const calm = { loose: 0.5, bold: 0.5, bluff: 0 };
const ask = (more, { manner = calm, level = 2, seed = 1, runs = 300 } = {}) => think({ view: view(more), manner, level, runs, seed });
const often = (more, f, extra = {}) => {
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) if (f(ask(more, { ...extra, seed, runs: 60 }).move)) n++;
  return n / 60;
};

const up = m => typeof m === 'number';
test('aces are raised, rubbish is folded, and a free card is always taken', () => {
  assert.ok(often({}, up) > 0.6);
  assert.ok(often({ hole: cards('7s 2d'), owe: 400, pot: 500 }, m => m === 'fold') > 0.85);
  for (const level of [0, 1, 2])
    assert.equal(
      often({ hole: cards('7s 2d'), owe: 0, min: null, max: null }, m => m === 'fold', { level }),
      0,
    );
});

test('what is raised is allowed, in fives, and never leaves a few chips behind', () => {
  for (let seed = 1; seed < 200; seed++) {
    const { move } = ask({ hole: cards('Ks Kd'), min: 60, max: 640, stack: 640, pot: 30 + seed * 7 }, { seed, runs: 30 });
    if (up(move)) assert.ok(move >= 60 && move <= 640 && (move === 640 || (move % 5 === 0 && move <= 640 * 0.7)), String(move));
  }
  assert.equal(
    often({ min: 300, max: 300, stack: 300 }, m => up(m) && m !== 300),
    0,
  );
  assert.equal(often({ min: null, max: null }, up), 0);
});

test('a call is a question of price', () => {
  const draw = { hole: cards('Ks 9s'), board: cards('As 4s 2d'), bold: [0], min: null, max: null };
  assert.equal(ask({ ...draw, owe: 20, pot: 300 }).move, 'call');
  assert.equal(ask({ ...draw, hole: cards('Ks 8d'), board: cards('Ad 4s 2h Qc 9h'), owe: 400, pot: 450 }).move, 'fold');
  assert.ok(Math.abs(ask({ owe: 50, pot: 150 }).odds - 0.25) < 1e-9);
});

test('gentle players pay more than a card is worth, and never bluff', () => {
  const poor = { hole: cards('Ts 8d'), board: cards('Ad 4s Jh'), owe: 90, pot: 150, min: null, max: null };
  const calls = level => often(poor, m => m === 'call', { level });
  assert.ok(calls(0) > calls(2) + 0.3, `${calls(0)} and ${calls(2)}`);
  const junk = { hole: cards('7s 2d'), board: cards('As Kd Jh Tc 4s'), owe: 0, last: true };
  const liar = { ...calm, bluff: 1 };
  assert.equal(often(junk, up, { level: 0, manner: liar }), 0);
  const lies = often(junk, up, { manner: liar });
  assert.ok(lies > 0.2 && lies < 0.6, String(lies));
  assert.ok(often({ ...junk, last: false }, up, { manner: liar }) < lies);
  assert.equal(often({ ...junk, bold: [0, 0, 0] }, up, { manner: liar }), 0, 'nor against three');
  assert.equal(often(junk, up), 0, 'and some never do');
});

test('bold players raise more often and more', () => {
  const good = { hole: cards('Js Jd'), board: cards('9s 4d 2h'), owe: 0, bet: 0, pot: 100 };
  const sum = bold => {
    let n = 0;
    let s = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const { move } = ask(good, { seed, runs: 50, manner: { ...calm, bold } });
      if (up(move)) {
        n++;
        s += move;
      }
    }
    return [n, s / n];
  };
  const [a, x] = sum(0);
  const [b, y] = sum(1);
  assert.ok(b >= a && y > x + 15, `${a} times ${x}, ${b} times ${y}`);
});

test('small things count: a fair share of the pot, two listeners, and what a big call puts at risk', () => {
  // Half the pot is still a price at which a good hand is raised.
  assert.ok(
    often({ hole: cards('8s 8d'), board: cards('Qc 4d 2h'), owe: 50, pot: 100, min: 100 }, up, { manner: { ...calm, bold: 1 } }) > 0.25,
  );
  const junk = { hole: cards('7s 2d'), board: cards('As Kd Jh Tc 4s'), owe: 0, last: true, bold: [0, 0] };
  assert.ok(often(junk, up, { manner: { ...calm, bluff: 1 } }) > 0.1, 'a bluff against two');
  // A hand that can't win still takes the next card for nothing, however careful the player.
  assert.equal(
    often({ hole: cards('2c 3d'), board: cards('As Ks Qs Js 9h'), owe: 0, bold: [0, 0, 0, 0], min: null, max: null }, m => m === 'call', {
      level: 1,
      manner: { ...calm, loose: 0 },
    }),
    1,
  );
  // Even odds with everything at stake: the hard player lets it go, the even one doesn't mind.
  const edge = { hole: cards('As Qd'), board: cards('Kc 9d 5h'), owe: 1000, pot: 1000, stack: 1000, min: null, max: null };
  const calls = level => {
    let n = 0;
    for (let seed = 1; seed <= 40; seed++) if (ask(edge, { level, seed, runs: 700 }).move === 'call') n++;
    return n / 40;
  };
  assert.ok(calls(2) < 0.3, String(calls(2)));
  assert.ok(calls(1) > 0.5, String(calls(1)));
});

test('a raise to exactly seven tenths of the chips is left as it is', () =>
  assert.equal(often({ min: 70, max: 100, stack: 100, owe: 0, pot: 10 }, m => m === 70) > 0.6, true));
test('the thinker answers as recorded', () =>
  assert.deepEqual(
    RECORDED.asks.map(
      ([hole, board, more, level, seed]) =>
        ask(
          { hole: cards(hole), board: board ? cards(board) : [], ...more },
          { level, seed, manner: { loose: 0.6, bold: 0.7, bluff: 0.6 }, runs: 40 },
        ).move,
    ),
    RECORDED.asks.map(a => a[5]),
  ));

import fs from 'node:fs';
const file = new URL('recorded.json', import.meta.url);
const RECORDED = JSON.parse(fs.readFileSync(file));

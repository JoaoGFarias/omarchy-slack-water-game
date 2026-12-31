// A match: who sits where, what may be done, who gets the chips, and that a seed always deals the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  core,
  begin,
  advance,
  nextHand,
  choices,
  potOf,
  viewOf,
  question,
  pack,
  restore,
  seedOf,
  blindsAt,
  BLINDS,
  CHIPS,
  SEATS,
  PACES,
  PEOPLE,
  RUNS,
} from '../src/rules.js';

const cards = text => text.split(' ').map(t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'cdhs'.indexOf(t[1]));
const start = (seats, more = {}) => begin({ seats, level: 1, pace: 10, seed: 'tide', ...more });
const all = (g, ...moves) => {
  for (const m of moves) assert.ok(advance(g, m), `${m} is allowed`);
  return g;
};

const refused = (g, m) => {
  const before = JSON.stringify(g);
  assert.equal(advance(g, m), false, String(m));
  assert.equal(JSON.stringify(g), before);
};

// Gives everyone known cards and chips before anything is bet but the blinds.
function rig(g, holes, board, stacks) {
  holes.forEach((h, p) => {
    g.hole[p] = cards(h);
  });
  g.deck = [...g.deck.slice(0, g.at), ...cards(board)];
  if (stacks) {
    g.stacks = stacks.map((n, p) => n - g.paid[p]);
  }
  return g;
}

const at = (g, p) => {
  g.button = p;
  return g;
};

// A hand with the button where the test wants it: the seed only decides who has it first.
function seat(seats, button, more = {}) {
  for (let i = 0; ; i++) {
    const g = start(seats, { ...more, seed: `b${i}` });
    if (g.button === button) return g;
  }
}

test('a seed is a word or a number, and spelling it a little differently is no other seed', () => {
  assert.equal(seedOf('123'), 123);
  assert.equal(seedOf(' 0123 '), 123);
  assert.equal(seedOf('Tide'), seedOf(' tide'));
  assert.notEqual(seedOf('tide'), seedOf('tides'));
  assert.equal(seedOf('é'), seedOf('é'));
  assert.equal(seedOf(7), 7);
  assert.equal(seedOf('tide'), RECORDED.seed);
  assert.ok(Number.isInteger(seedOf('潮水')) && seedOf('潮水') >= 0);
  assert.notEqual(seedOf('1234567890'), 1234567890);
  assert.equal(seedOf('123456789'), 123456789);
  assert.notEqual(seedOf('12a'), 12);
  assert.notEqual(seedOf('a12'), 12);
});

test('the same seed deals the same cards, another one others', () => {
  const a = start(5);
  const b = start(5);
  assert.deepEqual(a, b);
  assert.notDeepEqual(start(5, { seed: 'ebb' }).deck, a.deck);
  assert.equal(new Set([...Array(40).keys()].map(i => start(5, { seed: String(i) }).button)).size, 5);
  // What was done in the first hand changes nothing about the cards of the second.
  const deal = move => {
    const g = start(2);
    while (!g.done) advance(g, move(g));
    nextHand(g);
    return g.deck;
  };
  assert.deepEqual(
    deal(() => 'fold'),
    deal(() => 'call'),
  );
  assert.notDeepEqual(
    deal(() => 'fold'),
    start(2).deck,
  );
});

test('the blinds go round and go up', () => {
  assert.equal(blindsAt(1, 5), 10);
  assert.equal(blindsAt(5, 5), 10);
  assert.equal(blindsAt(6, 5), 20);
  assert.equal(blindsAt(10, 10), 10);
  assert.equal(blindsAt(11, 10), 20);
  assert.equal(blindsAt(9999, 5), BLINDS.at(-1));
  const g = seat(5, 1);
  assert.deepEqual(g.blinds, [2, 3]);
  assert.deepEqual(g.bets, [0, 0, 10, 20, 0]);
  assert.equal(g.turn, 4);
  assert.equal(potOf(g), 30);
  assert.deepEqual(g.stacks, [1000, 1000, 990, 980, 1000]);
  assert.deepEqual(
    g.hole.map(h => h.length),
    [2, 2, 2, 2, 2],
  );
  assert.equal(g.big, 20);
  assert.equal(CHIPS, 1000);
  all(g, 'fold', 'fold', 'fold', 'fold');
  assert.ok(g.done);
  assert.deepEqual(g.done.won, [0, 0, 0, 30, 0]);
  assert.equal(g.done.shown, false);
  assert.ok(nextHand(g));
  assert.equal(g.button, 2);
  assert.deepEqual(g.blinds, [3, 4]);
  assert.equal(g.hand, 2);
});

test('with two players the button pays the small blind, speaks first, and last from then on', () => {
  const g = seat(2, 0);
  assert.deepEqual(g.blinds, [0, 1]);
  assert.equal(g.turn, 0);
  all(g, 'call');
  assert.equal(g.turn, 1, 'the big blind may still raise');
  assert.equal(g.street, 0);
  all(g, 'call');
  assert.equal(g.street, 1);
  assert.equal(g.board.length, 3);
  assert.equal(g.turn, 1);
  all(g, 'call', 'call');
  assert.equal(g.board.length, 4);
  all(g, 'call', 'call');
  assert.equal(g.board.length, 5);
  assert.equal(g.street, 3);
  all(g, 'call');
  assert.equal(g.done, null);
  all(g, 'call');
  assert.ok(g.done.shown);
});

test('the cards come off the deck in order, none twice', () => {
  const g = start(3);
  while (!g.done) advance(g, 'call');
  const seen = [...g.hole.flat(), ...g.board];
  assert.equal(new Set(seen).size, 11);
  assert.deepEqual(new Set(seen), new Set(g.deck.slice(0, 11)));
});

test('a raise is at least as large as the last one', () => {
  const g = seat(3, 0);
  assert.equal(g.turn, 0);
  assert.deepEqual(choices(g), { owe: 20, min: 40, max: 1000 });
  for (const m of [39, 1001, 40.5, NaN, null, 'raise', undefined]) refused(g, m);
  all(g, 100);
  assert.deepEqual(choices(g), { owe: 90, min: 180, max: 1000 });
  refused(g, 179);
  all(g, 180);
  assert.deepEqual(choices(g), { owe: 160, min: 260, max: 1000 });
  all(g, 'call');
  assert.equal(g.turn, 0);
  all(g, 'call');
  assert.equal(g.street, 1);
  assert.equal(potOf(g), 540);
  assert.deepEqual(choices(g), { owe: 0, min: 20, max: 820 });
  assert.deepEqual(g.did, [null, null, null]);
  assert.equal(g.turn, 1);
  all(g, 50, 'fold');
  assert.deepEqual(g.did, [null, 'raise', 'fold']);
  all(g, 'call');
  assert.deepEqual(g.did, [null, null, 'fold']);
  assert.equal(g.turn, 1);
});

test('what everyone did is remembered by name', () => {
  const g = seat(3, 0);
  all(g, 'call');
  assert.equal(g.did[0], 'call');
  all(g, 'call');
  all(g, 'call');
  assert.equal(g.turn, 1);
  all(g, 'call');
  assert.equal(g.did[1], 'check');
  all(g, g.stacks[2]);
  assert.equal(g.did[2], 'all-in');
  all(g, 'call');
  assert.equal(g.did[0], 'all-in');
});

test('an all-in too small to be a raise may be called, not raised, by those who have spoken', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 1000, 150]);
  all(g, 100, 'call');
  assert.equal(g.turn, 2);
  assert.deepEqual(choices(g), { owe: 80, min: 150, max: 150 });
  all(g, 150);
  assert.equal(g.turn, 0);
  assert.deepEqual(choices(g), { owe: 50, min: null, max: null });
  refused(g, 400);
  all(g, 'call');
  assert.deepEqual(choices(g), { owe: 50, min: null, max: null });
  all(g, 'call');
  assert.equal(g.street, 1);
  assert.equal(g.turn, 1);
  assert.equal(choices(g).min, 20);
});

test('nobody is asked for a decision that changes nothing', () => {
  const g = rig(seat(2, 0), ['As Ad', 'Ks Kd'], '2c 3d 7h 9s Jc');
  all(g, 1000);
  assert.equal(g.turn, 1);
  assert.deepEqual(choices(g), { owe: 980, min: null, max: null });
  all(g, 'call');
  assert.ok(g.done);
  assert.equal(g.board.length, 5);
  assert.deepEqual(g.stacks, [2000, 0]);
  assert.deepEqual(g.over, { place: 1, hands: 1 });
  assert.deepEqual(g.places, [1, 2]);
  refused(g, 'call');
  assert.equal(nextHand(g), false);
});

test('whoever has few chips wins only as much from each, and the rest is played for by the others', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [100, 400, 1000]);
  all(g, 100, 400, 'call');
  assert.ok(g.done);
  assert.deepEqual(g.done.pots, [
    { chips: 300, winners: [0] },
    { chips: 600, winners: [1] },
  ]);
  assert.deepEqual(g.done.won, [300, 600, 0]);
  assert.deepEqual(g.stacks, [300, 600, 600]);
  assert.deepEqual(g.done.was, [0, 0, 600]);
  assert.equal(g.over, null);
});

test('chips nobody answered go back', () => {
  const g = rig(seat(2, 0), ['2s 7d', 'Ks Kd'], '2c 3d 8h 9s Jc', [1000, 300]);
  all(g, 1000, 'call');
  assert.deepEqual(g.done.won, [700, 600]);
  assert.deepEqual(g.stacks, [700, 600]);
});

test('chips of those who folded go to the winners', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc');
  all(g, 100, 'call', 'call');
  all(g, 'fold', 'call', 'call');
  assert.equal(g.turn, 2);
  all(g, 'call', 'call', 'call', 'call');
  assert.deepEqual(g.done.won, [300, 0, 0]);
  assert.deepEqual(g.done.value[1], 0);
  assert.deepEqual(g.stacks, [1200, 900, 900]);
});

test('what a folded player paid beyond the others is not lost', () => {
  const g = seat(2, 0);
  g.stacks[1] = 0;
  g.bets[1] = g.paid[1] = 4;
  assert.equal(g.turn, 0);
  all(g, 'fold');
  assert.deepEqual(g.done.won, [0, 14]);
  assert.equal(g.stacks[1], 14);
});

test('equal hands share, and an odd chip goes to whoever sits first after the button', () => {
  const g = rig(seat(3, 0), ['As Kd', 'Ac Kh', '2s 3s'], 'Ad Kc 7h 8s 9d');
  g.stacks[2] += 1;
  all(g, 101, 'call', 'call');
  g.turn = 1;
  all(g, 'call', 'call', 'call', 'call', 'call', 'call', 'call', 'call', 'call');
  assert.deepEqual(g.done.pots[0].winners, [0, 1]);
  assert.deepEqual(g.done.won, [151, 152, 0]);
  const h = rig(seat(3, 1), ['As Kd', 'Ac Kh', 'Ah Ks'], 'Ad Kc 7h 8s 9d', [1000, 1000, 1000]);
  h.paid[0] = h.bets[0];
  h.paid = h.paid.map(n => n);
  all(h, 'call', 'call', 'call');
  while (!h.done) advance(h, 'call');
  assert.deepEqual(h.done.won, [20, 20, 20]);
});

test('two who go out in one hand are placed by what they brought', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 300, 200]);
  all(g, 1000, 'call', 'call');
  assert.deepEqual(g.places, [1, 2, 3]);
  assert.deepEqual(g.over, { place: 1, hands: 1 });
  assert.deepEqual(g.stacks, [1500, 0, 0]);
  const h = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 200, 200]);
  all(h, 1000, 'call', 'call');
  assert.deepEqual(h.places, [1, 2, 3], 'who brought as much: by seat');
  const k = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 200, 300]);
  all(k, 1000, 'call', 'call');
  assert.deepEqual(k.places, [1, 3, 2]);
});

test('when the player is out, the match is over, and empty chairs are passed by', () => {
  const g = rig(seat(3, 0), ['Qs Qd', 'Ks Kd', 'As Ad'], '2c 3d 7h 9s Jc');
  all(g, 1000, 'fold', 'call');
  assert.deepEqual(g.over, { place: 3, hands: 1 });
  assert.deepEqual(g.places, [3, null, null]);
  const h = rig(seat(3, 0), ['As Ad', 'Qs Qd', 'Ks Kd'], '2c 3d 7h 9s Jc');
  all(h, 1000, 'call', 'fold');
  assert.deepEqual(h.places, [null, 3, null]);
  assert.ok(nextHand(h));
  assert.equal(h.button, 2);
  assert.deepEqual(h.blinds, [2, 0]);
  assert.deepEqual(h.hole[1], []);
  assert.equal(h.folded[1], true);
  assert.equal(h.turn, 2);
  all(h, 'call', 'call');
  assert.equal(h.turn, 0);
  assert.equal(h.hand, 2);
  assert.equal(nextHand(h), false, 'not before this one is over');
});

test('a blind that takes the last chip is still a bet of the full size to the others', () => {
  const g = seat(3, 0);
  g.stacks = [980, 990, 0];
  g.bets[2] = g.paid[2] = 5;
  assert.deepEqual(choices(g), { owe: 20, min: 40, max: 980 });
});

test('how boldly someone bet is remembered, and never more than 1', () => {
  const g = seat(3, 0);
  assert.deepEqual(g.bold, [0, 0, 0]);
  all(g, 60);
  assert.ok(g.bold[0] > 0.35 && g.bold[0] < 0.7);
  all(g, 'call');
  assert.ok(g.bold[1] > 0 && g.bold[1] <= 0.6);
  all(g, 200, 600);
  assert.equal(g.bold[0].toFixed(3), '1.000');
  all(g, 'fold');
  all(g, 'call');
  assert.equal(g.bold[2] >= g.bold[1], true);
  all(g, 'call');
  const kept = [...g.bold];
  all(g, 'call');
  assert.deepEqual(g.bold, kept, 'a check says nothing');
});

test('a player is told only what can be seen from that chair', () => {
  const g = seat(5, 1);
  const v = viewOf(g, 4);
  assert.deepEqual(v, {
    hole: g.hole[4],
    board: [],
    owe: 20,
    min: 40,
    max: 1000,
    pot: 30,
    bet: 0,
    stack: 1000,
    blind: 20,
    bold: [0, 0, 0, 0],
    last: false,
  });
  const h = seat(2, 0);
  all(h, 'call');
  assert.equal(viewOf(h, 1).last, true);
  assert.equal(viewOf(h, 1).bet, 20);
  const secret = JSON.stringify(viewOf(h, 1));
  h.hole[0] = [50, 51];
  h.deck.reverse();
  assert.equal(JSON.stringify(viewOf(h, 1)), secret);
  const q = question(h);
  assert.deepEqual(q.manner, PEOPLE[1]);
  assert.equal(q.level, 1);
  assert.equal(q.runs, RUNS[1]);
  assert.equal(question(h, 2).runs, RUNS[2]);
  assert.deepEqual(question(h), question(h));
  const s = q.seed;
  h.list.push('x');
  assert.notEqual(question(h).seed, s);
  h.list.pop();
  h.hand++;
  assert.notEqual(question(h).seed, s);
  h.turn = 0;
  assert.equal(question(h).manner, PEOPLE[1]);
  h.turn = 1;
});

test('a full raise lets those who have spoken raise again, also when it is just large enough', () => {
  const g = seat(3, 0);
  all(g, 100, 180, 'call');
  assert.equal(g.turn, 0);
  assert.equal(choices(g).min, 260);
});

test('who has no more than the call costs can only call', () => {
  for (const chips of [300, 500]) {
    const g = seat(3, 0);
    g.stacks[1] = chips - 10;
    all(g, 500);
    assert.deepEqual(choices(g), { owe: chips - 10, min: null, max: null });
    refused(g, 0);
    refused(g, chips);
    all(g, 'call');
    assert.equal(g.did[1], 'all-in');
  }
});

test('when everyone folds, no more cards are laid out and nothing more may be done', () => {
  const g = seat(3, 0);
  all(g, 'fold', 'fold');
  assert.deepEqual(g.board, []);
  assert.equal(g.over, null);
  refused(g, 'call');
  refused(g, 'fold');
});

test('who is all-in stays marked so on the next street, the others start afresh', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 1000, 100]);
  all(g, 100, 'call', 'call');
  assert.equal(g.street, 1);
  assert.deepEqual(g.did, [null, null, 'all-in']);
});

test('the last to speak is told so: those without chips have nothing more to say', () => {
  const g = rig(seat(3, 0), ['As Ad', 'Ks Kd', 'Qs Qd'], '2c 3d 7h 9s Jc', [1000, 1000, 100]);
  all(g, 100, 'call', 'call');
  assert.equal(g.turn, 1);
  assert.equal(viewOf(g, 1).last, false);
  all(g, 'call');
  assert.equal(g.turn, 0);
  assert.equal(viewOf(g, 0).last, true);
  const h = seat(3, 0);
  all(h, 'call', 'call');
  assert.equal(viewOf(h, 2).last, true);
  all(h, 'call');
  all(h, 'call');
  assert.equal(h.turn, 2);
  assert.equal(viewOf(h, 2).last, false, 'one has spoken, one has not');
});

test('four people, each with a manner, and more thought at each level', () => {
  assert.deepEqual(
    PEOPLE.map(p => p?.id),
    [undefined, 'marsh', 'harrow', 'quay', 'fenn'],
  );
  assert.deepEqual(RUNS, [60, 200, 500]);
});

test('a seed that is not a text is refused, even in an empty match', () =>
  assert.equal(restore({ seats: 2, level: 1, pace: 10, seed: 7, list: [] }), null));
test('a new hand starts with a clean slate for every seat', () => {
  for (const seats of [2, 3, 5]) {
    const g = seat(seats, 0);
    assert.deepEqual(
      [g.acted, g.did].map(l => [l.length, Object.keys(l).length]),
      [
        [seats, seats],
        [seats, seats],
      ],
    );
    assert.ok(g.acted.every(a => a === false));
    assert.ok(g.did.every(d => d === null));
  }
});

test('no chip is ever lost or made, whatever is played', () => {
  let ends = 0;
  for (let k = 0; k < 150; k++) {
    const seats = SEATS[k % 3];
    const roll = core.dice(k);
    const g = start(seats, { seed: `any ${k}`, pace: PACES[k % 2] });
    const total = seats * CHIPS;
    for (let n = 0; n < 900 && !g.over; n++) {
      if (g.done) {
        assert.equal(
          g.stacks.reduce((a, b) => a + b, 0),
          total,
        );
        assert.equal(
          g.done.won.reduce((a, b) => a + b, 0),
          potOf(g),
        );
        assert.equal(
          g.done.pots.reduce((a, q) => a + q.chips, 0),
          potOf(g),
        );
        assert.equal(g.turn, -1);
        nextHand(g);
        continue;
      }
      assert.equal(g.stacks.reduce((a, b) => a + b, 0) + potOf(g), total);
      assert.ok(g.stacks[g.turn] > 0 && !g.folded[g.turn]);
      const { min, max } = choices(g);
      const r = roll();
      assert.ok(
        advance(g, r < 0.12 ? 'fold' : r < 0.7 || min === null ? 'call' : r < 0.95 ? Math.min(max, min + Math.floor(roll() * 90)) : max),
      );
    }
    if (g.over) {
      ends++;
      assert.equal(g.places[0], g.over.place);
    }
  }
  assert.ok(ends > 100, `${ends} of 150 came to an end`);
});

const RECORDED = JSON.parse(fs.readFileSync(new URL('recorded.json', import.meta.url)));
for (const m of RECORDED.matches)
  test(`the recorded match "${m.seed}" for ${m.seats} still goes the same way`, () => {
    const g = begin(m);
    for (const move of m.list)
      if (move === 'deal') assert.ok(nextHand(g));
      else {
        const q = question(g, 1);
        q.runs = 120;
        if (g.hand < 4) assert.equal(core.think(q).move, move);
        assert.ok(advance(g, move));
      }
    assert.deepEqual(g.over, m.over);
    assert.deepEqual(g.places, m.places);
    assert.deepEqual(g.stacks, m.stacks);
  });
test('a saved match goes on where it was, and a damaged one is left alone', () => {
  const m = RECORDED.matches[2];
  const g = begin(m);
  const half = m.list.slice(0, 40);
  for (const move of half) move === 'deal' ? nextHand(g) : advance(g, move);
  const s = JSON.parse(JSON.stringify(pack(g)));
  assert.deepEqual(s.list, half);
  assert.deepEqual(restore(s), g);
  assert.deepEqual(Object.keys(s), ['seats', 'level', 'pace', 'seed', 'list']);
  for (const bad of [
    null,
    {},
    { ...s, seats: 4 },
    { ...s, level: 3 },
    { ...s, pace: 7 },
    { ...s, seed: 7 },
    { ...s, seed: '' },
    { ...s, seed: 'x'.repeat(41) },
    { ...s, list: 'fold' },
    { ...s, list: ['deal'] },
    { ...s, list: ['all'] },
    { ...s, list: m.list },
  ])
    assert.equal(restore(bad), null, JSON.stringify(bad)?.slice(0, 80));
  assert.ok(restore({ ...s, seed: 'x'.repeat(40), list: [] }));
  assert.ok(restore({ ...s, list: [] }));
});

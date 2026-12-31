// The rules of no-limit hold'em and its computer players. No drawing in here, so all of it can be tested.
// Everything that chance decides comes from the seed of the match: the same seed and the same moves give the same match.

// Self-contained: the page also hands this function's own text to the thread the computer thinks in.
// A card is a number from 0 to 51: its rank (0 is a two, 12 an ace) times four, plus its suit.
export function pokerCore() {
  const rankOf = c => c >> 2;
  const suitOf = c => c & 3;
  // Numbers from 0 up to 1, always the same ones for the same seed.
  function dice(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // One number out of several, so that hand 3 of a match and hand 4 have nothing in common.
  const blend = (...list) => list.reduce((h, n) => Math.imul(h ^ n, 0x9e3779b1) ^ (h >>> 13), 0x2545f491) >>> 0;
  function shuffled(roll, without) {
    const deck = [];
    for (let c = 0; c < 52; c++) if (!without?.includes(c)) deck.push(c);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // What five to seven cards are worth: a higher number beats a lower one, equal ones share.
  // The kind of hand (0 high card, 8 straight flush) comes first, then up to five ranks that settle a tie.
  // The highest rank of five in a row, or 0. An ace may also be the lowest: then a five is the highest.
  const topOfRun = bits => {
    for (let top = 12; top >= 4; top--) if (((bits >> (top - 4)) & 31) === 31) return top;
    return (bits & 0x100f) === 0x100f ? 3 : 0;
  };
  const pack = (kind, ranks) => ranks.reduce((sum, r, i) => sum + r * 16 ** (4 - i), kind * 16 ** 5);
  function worth(cards) {
    const counts = Array(13).fill(0);
    const ofSuit = [0, 0, 0, 0];
    const suits = ofSuit.slice();
    let bits = 0;
    for (const c of cards) {
      counts[rankOf(c)]++;
      suits[suitOf(c)] |= 1 << rankOf(c);
      ofSuit[suitOf(c)]++;
      bits |= 1 << rankOf(c);
    }
    const flush = suits.find((_, s) => ofSuit[s] >= 5);
    const high = (from, n) => {
      const out = [];
      for (let r = 12; out.length < n; r--) if ((from >> r) & 1) out.push(r);
      return out;
    };
    const best = topOfRun(flush);
    const top = topOfRun(bits);
    if (best) return pack(8, [best]);
    const having = n => {
      const out = [];
      for (let r = 12; r >= 0; r--) if (counts[r] === n) out.push(r);
      return out;
    };
    const but = (...ranks) => ranks.reduce((b, r) => b & ~(1 << r), bits);
    const fours = having(4);
    const threes = having(3);
    const pairs = having(2);
    if (fours.length) return pack(7, [fours[0], ...high(but(fours[0]), 1)]);
    if (threes.length && threes.length + pairs.length > 1) return pack(6, [threes[0], Math.max(...threes.slice(1), ...pairs)]);
    if (flush) return pack(5, high(flush, 5));
    if (top) return pack(4, [top]);
    if (threes.length) return pack(3, [threes[0], ...high(but(threes[0]), 2)]);
    if (pairs.length > 1) return pack(2, [pairs[0], pairs[1], ...high(but(pairs[0], pairs[1]), 1)]);
    if (pairs.length) return pack(1, [pairs[0], ...high(but(pairs[0]), 3)]);
    return pack(0, high(bits, 5));
  }
  const kindOf = value => Math.floor(value / 16 ** 5);
  const ranksOf = value => [4, 3, 2, 1, 0].map(i => Math.floor(value / 16 ** i) % 16);

  // How good two cards are before anything is on the table, from 0 to 1: high cards, pairs, and cards that fit together.
  function promise([a, b]) {
    const hi = Math.max(rankOf(a), rankOf(b));
    const lo = Math.min(rankOf(a), rankOf(b));
    const gap = hi - lo;
    if (!gap) return Math.min(1, 0.5 + hi * 0.043);
    return Math.min(1, hi * 0.034 + lo * 0.022 + (suitOf(a) === suitOf(b) ? 0.06 : 0) + Math.max(0, 0.06 - gap * 0.012));
  }

  // How often a hand wins against `others` more, a shared win counting in part. Hidden cards are dealt out again and
  // again. bold[i], from 0 to 1, is how strong the i-th opponent has acted: such a one more seldom holds rubbish.
  function chance({ hole, board, bold, runs }, roll) {
    let won = 0;
    for (let k = 0; k < runs; k++) {
      const deck = shuffled(roll, [...hole, ...board]);
      const hands = [];
      let at = 0;
      for (const b of bold) {
        let hand = deck.slice(at, at + 2);
        // Stryker disable EqualityOperator: two measured chances are never exactly equal
        for (let tries = 0; tries < 3 && promise(hand) < b * 0.62 * roll() + b * 0.18; tries++) {
          at += 2;
          hand = deck.slice(at, at + 2);
        }
        // Stryker restore EqualityOperator
        hands.push(hand);
        at += 2;
      }
      const table = [...board, ...deck.slice(at, at + 5 - board.length)];
      const mine = worth([...hole, ...table]);
      let share = 1;
      for (const hand of hands) {
        const v = worth([...hand, ...table]);
        if (v > mine) {
          share = 0;
          break;
        }
        if (v === mine) share++;
      }
      if (share) won += 1 / share;
    }
    return won / runs;
  }

  // What a computer player does, from what it can see: its own cards, the table, and how everyone has bet.
  // manner: { loose, bold, bluff }, each about 0 to 1. level: 0 gentle, 1 even, 2 hard.
  function think({ view, manner, level, runs, seed }) {
    const roll = dice(seed);
    const { owe, pot, min, max, blind, stack } = view;
    const reads = level > 0;
    const wins = chance({ hole: view.hole, board: view.board, bold: view.bold.map(b => (reads ? b : 0)), runs }, roll);
    const rivals = view.bold.length;
    const fair = 1 / (rivals + 1);
    const odds = owe / (pot + owe);
    const haze = [0.1, 0.045, 0.012][level];
    const feel = wins + (roll() * 2 - 1) * haze;
    const move = (kind, more = {}) => ({ move: kind, wins, odds, ...more });
    // A raise is some part of the pot, larger for a bold player, and never leaves a few lonely chips behind.
    const raise = part => {
      if (max === null) return move('call');
      let to = Math.round((view.bet + owe + (pot + owe) * part) / 5) * 5;
      to = Math.max(min, Math.min(max, to));
      if (to > max * 0.7) to = max;
      return move(to);
    };
    // Stryker disable EqualityOperator: two measured chances are never exactly equal
    const strong = fair + (1 - fair) * (0.36 - manner.bold * 0.14);
    const good = feel > strong;
    const great = feel > fair + (1 - fair) * 0.62;
    const size = 0.45 + manner.bold * 0.35 + roll() * 0.25;
    // Stryker restore EqualityOperator
    // Stryker disable EqualityOperator: two measured chances are never exactly equal
    if (great && roll() < 0.88) return raise(size + 0.15);
    // Stryker restore EqualityOperator
    if (good && owe <= pot * 0.5) {
      // Stryker disable EqualityOperator: two measured chances are never exactly equal
      if (roll() < 0.35 + manner.bold * 0.45) return raise(size);
    }
    // Stryker restore EqualityOperator
    // A bluff tells the story of a strong hand, so it needs few listeners and a table that could have helped.
    if (level > 0 && rivals <= 2 && owe <= blind) {
      // Stryker disable EqualityOperator: two measured chances are never exactly equal
      if (roll() < manner.bluff * (view.last ? 0.4 : 0.2)) return raise(size);
    }
    // Stryker restore EqualityOperator
    if (!owe) return move('call');
    // Gentle players want to see the next card and pay too much for it. The better ones ask what a card costs.
    const extra = level === 0 ? 0.1 + manner.loose * 0.1 : (manner.loose - 0.5) * 0.08;
    const risk = level === 2 ? (0.05 * owe) / stack : 0;
    // Stryker disable EqualityOperator: two measured chances are never exactly equal
    return feel + extra - risk >= odds ? move('call') : move('fold');
  }
  // Stryker restore EqualityOperator
  return { rankOf, suitOf, dice, blend, shuffled, worth, kindOf, ranksOf, promise, chance, think };
}

// ---- A match -------------------------------------------------------------------------------------
export const core = pokerCore();
export const SEATS = [2, 3, 5];
export const CHIPS = 1000;
export const PACES = [5, 10]; // how many sit down, what each starts with, hands until the blinds go up
export const BLINDS = [10, 20, 30, 50, 80, 120, 200, 300, 500, 800, 1200, 2000]; // the small one; the big one is twice that
export const blindsAt = (hand, pace) => BLINDS[Math.min(BLINDS.length - 1, Math.floor((hand - 1) / pace))];

// A seed as people write it: a word, a name or a number. The same text always gives the same number.
export const seedOf = text => {
  const t = String(text).normalize('NFC').trim().toLowerCase();
  return /^\d{1,9}$/.test(t) ? Number(t) : [...t].reduce((h, ch) => Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0, 2166136261);
};

// meta: { seats, level, pace, seed (a text) }. Seat 0 is the person at the keyboard.
export function begin(meta) {
  const game = {
    ...meta,
    list: [],
    hand: 0,
    stacks: Array(meta.seats).fill(CHIPS),
    places: Array(meta.seats).fill(null),
    button: 0,
    over: null,
  };
  game.button = Math.floor(core.dice(core.blend(seedOf(game.seed), 0))() * game.seats);
  deal(game);
  return game;
}

const nextSeat = (game, player, fits) => Array.from({ length: game.seats }, (_, k) => (player + k + 1) % game.seats).find(fits);
const seated = game => game.stacks.flatMap((_, player) => (game.places[player] === null ? [player] : []));

function deal(game) {
  game.hand++;
  const deck = core.shuffled(core.dice(core.blend(seedOf(game.seed), game.hand)));
  const here = seated(game);
  const small = blindsAt(game.hand, game.pace);
  Object.assign(game, {
    deck,
    small,
    big: small * 2,
    board: [],
    street: 0,
    hole: game.stacks.map(() => []),
    bets: game.stacks.map(() => 0),
    paid: game.stacks.map(() => 0),
    folded: game.stacks.map((_, player) => game.places[player] !== null),
    acted: Array(game.seats).fill(false),
    bold: game.stacks.map(() => 0),
    did: Array(game.seats).fill(null),
    done: null,
  });
  if (game.hand > 1) game.button = nextSeat(game, game.button, player => game.places[player] === null);
  // With two players the one with the button pays the small blind and speaks first.
  const first = here.length === 2 ? game.button : nextSeat(game, game.button, player => game.places[player] === null);
  const second = nextSeat(game, first, player => game.places[player] === null);
  let at = 0;
  for (let k = 0; k < 2; k++) for (const player of here) game.hole[player].push(deck[at++]);
  game.at = at;
  game.blinds = [first, second];
  pay(game, first, game.small);
  pay(game, second, game.big);
  game.high = game.big;
  game.step = game.big;
  game.turn = second;
  pass(game);
}

function pay(game, player, n) {
  const chips = Math.min(n, game.stacks[player]);
  game.stacks[player] -= chips;
  game.bets[player] += chips;
  game.paid[player] += chips;
}

export const potOf = game => game.paid.reduce((a, b) => a + b, 0);
const inHand = game => game.folded.flatMap((f, player) => (f ? [] : [player]));

// What the player whose turn it is may do: owe (what a call costs), and the lowest and highest sum to raise to,
// or null if there is nobody or nothing left to raise.
export function choices(game) {
  const player = game.turn;
  const owe = Math.min(game.high - game.bets[player], game.stacks[player]);
  const all = game.bets[player] + game.stacks[player];
  const others = inHand(game).some(q => q !== player && game.stacks[q] > 0);
  const may = all > game.high && others && !game.acted[player];
  return { owe, min: may ? Math.min(all, game.high + game.step) : null, max: may ? all : null };
}

// Does a move: 'fold', 'call' (which is a check when nothing is owed) or a number, the sum to raise to.
// False, with nothing changed, if it isn't allowed.
export function advance(game, move) {
  if (game.done) return false;
  const player = game.turn;
  const { owe, min, max } = choices(game);
  if (move === 'fold') {
    game.folded[player] = true;
    game.did[player] = 'fold';
  } else if (move === 'call') {
    pay(game, player, owe);
    game.did[player] = owe ? (game.stacks[player] ? 'call' : 'all-in') : 'check';
    game.acted[player] = true;
    game.bold[player] = Math.max(game.bold[player], Math.min(0.6, (owe / (potOf(game) + 1)) * 1.2));
  } else {
    if (min === null || !Number.isInteger(move) || move < min || move > max) return false;
    const by = move - game.high;
    pay(game, player, move - game.bets[player]);
    // Anyone who has spoken may raise again after a full raise, and only call after a smaller one.
    if (by >= game.step) {
      game.step = by;
      game.acted.fill(false);
    }
    game.high = move;
    game.did[player] = game.stacks[player] ? 'raise' : 'all-in';
    game.acted[player] = true;
    game.bold[player] = Math.min(1, game.bold[player] + 0.35 + 0.3 * Math.min(1, by / (potOf(game) - by)));
  }
  game.list.push(move);
  pass(game);
  return true;
}

// On to the next one who has something to decide, the next street, or the end of the hand.
function pass(game) {
  const live = inHand(game);
  if (live.length === 1) return settle(game);
  const open = q => !game.folded[q] && game.stacks[q] > 0 && (game.bets[q] < game.high || !game.acted[q]);
  const next = nextSeat(game, game.turn, open);
  // Who has matched every bet and faces only players without chips has nothing left to decide.
  if (next !== undefined && (game.bets[next] < game.high || live.filter(q => game.stacks[q] > 0).length > 1)) {
    game.turn = next;
    return;
  }
  if (game.street === 3) return settle(game);
  game.street++;
  const count = game.street === 1 ? 3 : 1;
  game.board.push(...game.deck.slice(game.at, game.at + count));
  game.at += count;
  game.bets.fill(0);
  game.acted.fill(false);
  game.high = 0;
  game.step = game.big;
  game.turn = game.button;
  game.did = game.did.map(d => (d === 'fold' || d === 'all-in' ? d : null));
  pass(game);
}

// The chips go to the best hand among those who paid for them. Whoever paid less can win only that much from each.
function settle(game) {
  const live = inHand(game);
  const shown = live.length > 1;
  const value = game.stacks.map((_, player) => (game.folded[player] || !shown ? 0 : core.worth([...game.hole[player], ...game.board])));
  const won = game.stacks.map(() => 0);
  const before = [...game.stacks];
  const pots = [];
  let floor = 0;
  // Whoever folded may have paid more than anyone still in could match: the last pot takes that too.
  const tops = [...new Set(live.map(player => game.paid[player]))].sort((a, b) => a - b);
  const last = tops.at(-1);
  for (const top of tops) {
    const chips = game.paid.reduce((sum, n) => sum + Math.max(0, (top === last ? n : Math.min(n, top)) - floor), 0);
    const able = live.filter(player => game.paid[player] >= top);
    const best = Math.max(...able.map(player => value[player]));
    const winners = able.filter(player => value[player] === best);
    const share = Math.floor(chips / winners.length);
    let odd = chips - share * winners.length;
    // Chips that can't be shared go one by one to whoever sits first after the button.
    for (let k = 1; k <= game.seats; k++) {
      const player = (game.button + k) % game.seats;
      if (winners.includes(player)) {
        won[player] += share + (odd > 0 ? 1 : 0);
        odd--;
      }
    }
    pots.push({ chips, winners });
    floor = top;
  }
  game.stacks = game.stacks.map((n, player) => n + won[player]);
  game.done = { won, value, shown, pots, was: before };
  game.turn = -1;
  // Who lost everything takes a place; of two in one hand, the one who had more is placed higher.
  const left = seated(game).filter(player => game.stacks[player] > 0);
  const out = seated(game)
    .filter(player => game.stacks[player] === 0)
    .sort((a, b) => game.paid[a] - game.paid[b] || b - a);
  out.forEach((player, i) => {
    game.places[player] = left.length + out.length - i;
  });
  if (left.length === 1) game.places[left[0]] = 1;
  if (game.places[0] !== null) game.over = { place: game.places[0], hands: game.hand };
}

// The next hand, once the last one is settled.
export function nextHand(game) {
  if (!game.done || game.over) return false;
  game.list.push('deal');
  deal(game);
  return true;
}

// All that player p may know, which is all the computer is ever told.
export function viewOf(game, player) {
  const { owe, min, max } = choices(game);
  const others = inHand(game).filter(q => q !== player);
  return {
    hole: game.hole[player],
    board: game.board,
    owe,
    min,
    max,
    pot: potOf(game),
    bet: game.bets[player],
    stack: game.stacks[player],
    blind: game.big,
    bold: others.map(q => game.bold[q]),
    last: !others.some(q => game.stacks[q] > 0 && !game.acted[q]),
  };
}

// The people at the table, and how each of them plays.
export const PEOPLE = [
  null,
  { id: 'marsh', loose: 0.3, bold: 0.35, bluff: 0.15 },
  { id: 'harrow', loose: 0.75, bold: 0.8, bluff: 0.8 },
  { id: 'quay', loose: 0.9, bold: 0.2, bluff: 0.1 },
  { id: 'fenn', loose: 0.45, bold: 0.9, bluff: 0.45 },
];
export const RUNS = [60, 200, 500];
// The question put to the thinker. Its seed follows from the match and from how many moves there were.
export const question = (game, level = game.level) => ({
  view: viewOf(game, game.turn),
  manner: PEOPLE[game.turn] ?? PEOPLE[1],
  level,
  runs: RUNS[level],
  seed: core.blend(seedOf(game.seed), game.hand, game.list.length, 77),
});

// ---- Saving --------------------------------------------------------------------------------------
export const pack = game => ({ seats: game.seats, level: game.level, pace: game.pace, seed: game.seed, list: game.list });
// A saved match, played through again move by move, or null if it isn't one worth going back to.
export function restore(s) {
  if (
    !s ||
    !SEATS.includes(s.seats) ||
    ![0, 1, 2].includes(s.level) ||
    !PACES.includes(s.pace) ||
    typeof s.seed !== 'string' ||
    !s.seed ||
    s.seed.length > 40 ||
    !Array.isArray(s.list)
  )
    return null;
  const game = begin({ seats: s.seats, level: s.level, pace: s.pace, seed: s.seed });
  return s.list.every(m => (m === 'deal' ? nextHand(game) : advance(game, m))) && !game.over ? game : null;
}

// The five cards of a hand that count, for showing them: the first five of seven that are worth as much as all.
export function bestFive(cards) {
  const all = core.worth(cards);
  const out = [];
  const go = (rest, some) => {
    if (some.length === 5) {
      if (core.worth(some) === all) out.push(some);
    } else rest.forEach((c, i) => go(rest.slice(i + 1), [...some, c]));
  };
  go(cards, []);
  return out[0];
}

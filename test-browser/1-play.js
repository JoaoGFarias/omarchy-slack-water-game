async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const errs = [];
  const out = {};
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  addEventListener('error', e => errs.push(e.message));
  const until = async f => {
    for (let i = 0; i < 400 && !f(); i++) {
      T.tick(10);
      await wait(20);
    }
    return !!f();
  };
  const turn = () => until(() => T.ready() || (T.g.done && !T.busy));
  // A seed is typed: no letter of it does anything in the game. The match that follows is that one, twice over.
  const seed = $('seed');
  const type = async text => {
    seed.focus();
    key('n', 'KeyN');
    key('Escape');
    seed.focus();
    seed.value = text;
    seed.dispatchEvent(new Event('input', { bubbles: true }));
    seed.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(50);
  };
  await type('low water');
  out.typing = T.state === 'title' && document.activeElement !== document.body;
  seed.blur();
  key('1', 'Digit1');
  await wait(100);
  out.two = T.g.seats === 2;
  key('3', 'Digit3');
  await wait(100);
  out.five = T.g.seats === 5;
  out.seeded = T.g.seed === 'low water';
  const deck = String(T.g.deck);
  T.reset();
  out.sameCards = String(T.g.deck) === deck;
  key('n', 'KeyN');
  out.started = await until(() => T.state === 'playing');
  out.logged = T.log.includes('low water');
  await turn();
  out.myTurn = T.ready() || !!T.g.done;
  if (T.g.done) {
    key(' ', 'Space');
    await turn();
  }
  out.thread = T.thread;
  const before = T.g.list.length;
  key('ArrowUp');
  await wait(120);
  const a = T.amount;
  key('ArrowUp');
  await wait(120);
  out.raises = T.at === 2 && T.amount > a;
  key('ArrowLeft');
  await wait(120);
  out.back = T.at === 1;
  key('h', 'KeyH');
  out.hint = await until(() => $('herald').textContent.length > 20);
  await until(() => T.ready());
  key('c', 'KeyC');
  out.called = await until(() => T.g.list.length > before);
  // All the chips take a second press.
  await turn();
  for (let i = 0; i < 6 && (T.g.done || T.choices(T.g).min === null); i++) {
    if (T.g.done) key(' ', 'Space');
    else key('c', 'KeyC');
    await wait(80);
    await turn();
  }
  const n = T.g.list.length;
  key('3', 'Digit3');
  await wait(120);
  key(' ', 'Space');
  await wait(80);
  out.asksFirst = T.g.list.length === n && $('raise').textContent === T.words.sure;
  key('ArrowLeft');
  await wait(120);
  key('ArrowLeft');
  await wait(120);
  key('Escape');
  out.paused = await until(() => T.state === 'paused');
  out.seedShown = $('seed-now').textContent.includes('low water');
  localStorage.setItem('probe', JSON.stringify([T.g.list, T.g.deck]));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
};

async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  const cut = () =>
    [...document.querySelectorAll('.screen.show > div, .screen.show button, #hud > span, #panel button')]
      .filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.textContent.slice(0, 20));
  out.titleFocus = document.activeElement.closest('#title') !== null;
  const button = document.querySelector('#title .row button:not(.on)') ?? $('to-options');
  button.focus();
  key('Enter');
  await wait(100);
  out.enterStaysOnButton = T.state === 'title';
  document.activeElement.blur();
  key('o', 'KeyO');
  out.options = await until(() => T.state === 'options');
  out.optionsFocus = document.activeElement.closest('#options') !== null;
  out.behindIsShut = $('title').inert;
  const rows = [...document.querySelectorAll('#settings .row')];
  rows.find(r => r.querySelectorAll('button').length === 3).children[2].click();
  out.calm = T.calm();
  rows.at(-1).children[1].click();
  out.log = $('log').value.includes('screen') && !/file:|\/home\//.test($('log').value);
  if (cut().length) errs.push(`options cut off: ${cut()}`);
  key('Escape');
  await until(() => T.state === 'title');
  if (cut().length) errs.push(`title cut off: ${cut()}`);
  $('begin').click();
  out.started = await until(() => T.state === 'playing');
  await until(() => {
    T.tick(20);
    return !T.busy && T.mine();
  });
  await wait(700);
  out.told = $('live').textContent.length > 3;
  out.board = $('mirror').children.length > 0;
  const first = $('mirror').querySelector('[tabindex="0"]');
  first?.focus();
  key('ArrowRight');
  T.tick(2);
  await wait(150);
  out.focusFollows = document.activeElement.parentElement === $('mirror');
  key('i', 'KeyI');
  T.tick(2);
  await wait(250);
  out.info = $('alert').textContent.length > 10;
  key('Escape');
  await until(() => T.state === 'paused');
  await wait(100);
  out.pauseFocus = document.activeElement.closest('#paused') !== null;
  if (cut().length) errs.push(`pause cut off: ${cut()}`);
  // The seed field has a name, and nothing at the table is cut off or lies over anything else, whatever the number of players.
  out.seedNamed = $('seed').labels.length === 1;
  const over = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
  for (const n of [0, 1, 2]) {
    T.opt.seats = n;
    T.show('title');
    key('n', 'KeyN');
    await until(() => T.state === 'playing' && T.g.seats === [2, 3, 5][n]);
    await until(() => {
      T.tick(20);
      return T.ready() || (T.g.done && !T.busy);
    });
    await wait(300);
    if (cut().length) errs.push(`${n} table cut off: ${cut()}`);
    const boxes = [...document.querySelectorAll('.tag, .bet, #hud > span, #panel button, #tip')]
      .filter(e => e.getClientRects().length && e.textContent)
      .map(e => [e.id, e.getBoundingClientRect()]);
    boxes.forEach(([a, x], i) =>
      boxes.slice(i + 1).forEach(([b, y]) => {
        if (over(x, y)) errs.push(`${T.g.seats} players: ${a} lies over ${b}`);
      }),
    );
  }
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, lang: document.documentElement.lang, errs });
};

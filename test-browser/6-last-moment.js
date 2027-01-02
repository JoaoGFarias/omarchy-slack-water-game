// What happened last is seen before the words cover it: the chips go to the winner, and who leaves sees every hand.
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
    for (let i = 0; i < 400 && !f(); i++) await wait(25);
    return !!f();
  };
  const shut = () => !$('over').classList.contains('show');
  const fresh = async () => {
    key('n', 'KeyN');
    return until(() => T.state === 'playing' && !T.g.list.length);
  };
  T.opt.seats = 0;
  for (const skips of [false, true]) {
    await fresh();
    T.finish();
    T.end();
    const name = skips ? 'skipped' : 'whole';
    out[`${name}: shown`] = T.state === 'ending' && T.faceUp && shut();
    if (skips) {
      await until(() => T.sinceEnd > 0.65);
      key('Escape');
    }
    out[`${name}: page`] = (await until(() => T.state === 'over')) && !shut();
    out[`${name}: time`] = skips === T.sinceEnd < 2.4;
  }
  // Everything on every hand, until somebody has lost it all.
  await fresh();
  out.handsClosed = !T.faceUp;
  for (let k = 0; k < 900 && !T.g.over; k++) {
    T.finish();
    if (T.g.done) T.goOn();
    else T.commit(T.choices(T.g).max ?? 'call');
  }
  out.matchEnds = !!T.g.over;
  out.chipsGo = await until(() => T.paying !== null);
  key(' ', 'Space');
  await wait(60);
  out.notAtOnce = T.state === 'playing';
  out.chipsArrive = await until(() => T.paying === null);
  out.saysResult = $('tip').textContent.length > 5 && shut();
  key(' ', 'Space');
  out.pageLast = await until(() => ['over', 'won'].includes(T.state));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}

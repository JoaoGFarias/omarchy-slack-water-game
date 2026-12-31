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
  out.offered = !$('resume').hidden;
  key(' ', 'Space');
  await until(() => T.state === 'playing');
  out.resumed = JSON.stringify([T.g.list, T.g.deck]) === localStorage.getItem('probe');
  out.seedKept = T.g.seed === 'low water';
  key('Escape');
  await until(() => T.state === 'paused');
  const before = $('yield').textContent;
  $('yield').click();
  $('yield').click();
  await wait(450);
  out.asks = T.state === 'paused' && $('yield').textContent !== before;
  $('yield').click();
  await wait(100);
  out.gaveUp = T.state === 'over';
  out.seedAtEnd = $('seed-was').textContent.includes('low water');
  // An empty field: every match gets a seed of its own.
  $('seed').value = '';
  $('seed').dispatchEvent(new Event('input', { bubbles: true }));
  const seeds = new Set();
  const ends = [];
  for (let n = 0; n < 6; n++) {
    T.opt.seats = n % 3;
    T.opt.level = n % 2;
    T.opt.pace = 0;
    key('n', 'KeyN');
    if (!(await until(() => T.state === 'playing' && !T.g.list.length))) {
      errs.push('no new match');
      break;
    }
    seeds.add(T.g.seed);
    for (let k = 0; k < 9000 && T.state === 'playing'; k++) {
      T.finish();
      if (T.g.done) T.goOn();
      else {
        const { min, max } = T.choices(T.g);
        T.commit(min !== null && k % 9 === 8 ? (k % 4 ? min : max) : k % 11 === 0 && T.choices(T.g).owe ? 'fold' : 'call');
      }
      if (k % 40 === 0) await wait(0);
    }
    ends.push(`${T.g.seats}: ${$('over-title').textContent}, ${$('over-detail').textContent}`);
    if (T.state === 'playing') {
      errs.push(`a match did not end: hand ${T.g.hand}`);
      break;
    }
  }
  out.ended = ends.length === 6;
  out.ownSeeds = seeds.size === 6;
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, ends, seeds: [...seeds], errs: errs.slice(0, 5) });
};

window.T = {
  tick(n) {
    for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120);
  },
  finish() {
    hush();
    for (let i = 0; i < 99 && scenes.length; i++) runScenes(1);
  },
  get g() {
    return game;
  },
  set g(v) {
    game = v;
    shown = !!game.done;
    arrange(true);
    freshTurn();
  },
  get state() {
    return state;
  },
  get busy() {
    return scenes.length + (answer ? 1 : 0) + (waiting ? 1 : 0);
  },
  get thread() {
    return !!thread;
  },
  get at() {
    return at;
  },
  get amount() {
    return amount;
  },
  get log() {
    return _report();
  },
  mine: () => mine() || !!game.done,
  ready,
  commit,
  choices,
  goOn,
  core,
  opt,
  show,
  calm,
  reset,
  get faceUp() {
    return faceUp;
  },
  get paying() {
    return paying;
  },
  get sinceEnd() {
    return sinceEnd();
  },
  name: NAME,
  words: WORDS[LANG],
  end: resign,
};

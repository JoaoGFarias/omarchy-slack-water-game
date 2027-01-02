// ---- Slack Water ---------------------------------------------------------------------------------
function work(job) {
  return core.think(job);
}

const threadSource = () => `${pokerCore}\nconst core = pokerCore();\n${work}`;

let game = null;
let cards = [];
let people = [];
let chips;
let deckBox;
let at = 1;
let amount = 0;
let sure = false;
let told = '';
let heldBack = '';
let moving = true;
let hurry = false;
let tide = 0;
let water;
let shown = false;
let faceUp = false; // the player left in the middle of a hand: every hand still held is turned over
let paying = null; // seconds since the chips of a finished hand started on their way to whoever won them
const nameOf = p => (p ? say(PEOPLE[p].id) : say('you'));
const money = n => n.toLocaleString(LANG);
const mine = () => game.turn === 0;

// ---- Where everything lies -----------------------------------------------------------------------
// Seats go clockwise from the person at the keyboard. x and z of the cards, the chips that are bet, and the name.
const PLACES = {
  2: [
    [0, 7.2],
    [0, -5.6],
  ],
  3: [
    [0, 7.2],
    [-7.4, -4.6],
    [7.4, -4.6],
  ],
  5: [
    [0, 7.2],
    [-10, 1.6],
    [-5.6, -5.4],
    [5.6, -5.4],
    [10, 1.6],
  ],
};

const seatAt = p => PLACES[game.seats][p];
const betAt = p => {
  const [x, z] = seatAt(p);
  return p ? [x * (Math.abs(x) > 9 ? 0.56 : 0.72) + (game.seats === 2 ? 4.6 : 0), z * 0.62 + (z > 0 ? 1.6 : 0)] : [0, 3.5];
};

// Names stand beside the people at the far side, over the deck, so the cloth stays free for cards and chips.
const tagAt = p => {
  const [x, z] = seatAt(p);
  return p === 0 ? [-5.1, 7.2] : Math.abs(x) > 9 ? [x * 1.2, z - 4.8] : [x * 1.12 + (x < 0 ? -4.4 : 4.4), z - 3.2];
};

const POT = [0, -2.35];
const DECK = [-6.9, 0.2];
const BOARD = i => [(i - 2) * 1.85, 0.15];

// ---- Building ------------------------------------------------------------------------------------
const css = color => '#' + color.getHexString();
const CARD = mix(PALE, PALETTE.yellow, 0.06);
const RED = mix(PALETTE.red, '#a01020', 0.45);
const BLACK = mix(INK, '#000000', 0.4);
const LETTERS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
// The four suits as shapes, so no font has to have them: clubs, diamonds, hearts, spades. s is half the height.
function suitShape(x, suit, cx, cy, s) {
  x.beginPath();
  const X = n => cx + n * s;
  const Y = n => cy + n * s;
  if (suit === 1) {
    x.moveTo(X(0), Y(-1));
    x.quadraticCurveTo(X(0.3), Y(-0.4), X(0.75), Y(0));
    x.quadraticCurveTo(X(0.3), Y(0.4), X(0), Y(1));
    x.quadraticCurveTo(X(-0.3), Y(0.4), X(-0.75), Y(0));
    x.quadraticCurveTo(X(-0.3), Y(-0.4), X(0), Y(-1));
  }
  if (suit === 2) {
    x.moveTo(X(0), Y(0.95));
    x.bezierCurveTo(X(-0.35), Y(0.45), X(-0.95), Y(0.1), X(-0.95), Y(-0.4));
    x.bezierCurveTo(X(-0.95), Y(-1), X(-0.2), Y(-1.05), X(0), Y(-0.45));
    x.bezierCurveTo(X(0.2), Y(-1.05), X(0.95), Y(-1), X(0.95), Y(-0.4));
    x.bezierCurveTo(X(0.95), Y(0.1), X(0.35), Y(0.45), X(0), Y(0.95));
  }
  if (suit === 3) {
    x.moveTo(X(0), Y(-1));
    x.bezierCurveTo(X(0.35), Y(-0.5), X(0.95), Y(-0.2), X(0.95), Y(0.3));
    x.bezierCurveTo(X(0.95), Y(0.85), X(0.3), Y(0.85), X(0.1), Y(0.45));
    x.lineTo(X(0.35), Y(1));
    x.lineTo(X(-0.35), Y(1));
    x.lineTo(X(-0.1), Y(0.45));
    x.bezierCurveTo(X(-0.3), Y(0.85), X(-0.95), Y(0.85), X(-0.95), Y(0.3));
    x.bezierCurveTo(X(-0.95), Y(-0.2), X(-0.35), Y(-0.5), X(0), Y(-1));
  }
  if (suit === 0) {
    for (const [a, b] of [
      [0, -0.5],
      [-0.48, 0.18],
      [0.48, 0.18],
    ]) {
      x.moveTo(X(a + 0.45), Y(b));
      x.arc(X(a), Y(b), 0.45 * s, 0, 7);
    }
    x.moveTo(X(-0.12), Y(0));
    x.lineTo(X(0.12), Y(0));
    x.lineTo(X(0.35), Y(1));
    x.lineTo(X(-0.35), Y(1));
  }
  x.closePath();
  x.fill();
}

// Large letters and one large suit: a card must be read at a glance from across the table.
function face(c) {
  const canvas = document.createElement('canvas');
  const rank = core.rankOf(c);
  const suit = core.suitOf(c);
  canvas.width = 256;
  canvas.height = 358;
  const x = canvas.getContext('2d');
  x.fillStyle = css(CARD);
  x.fillRect(0, 0, 256, 358);
  x.fillStyle = css(suit === 1 || suit === 2 ? RED : BLACK);
  x.font = `700 118px ${FACE}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.save();
  x.translate(76, 76);
  if (rank === 8) x.scale(0.8, 1);
  x.fillText(LETTERS[rank], 0, 0);
  x.restore();
  suitShape(x, suit, 200, 70, 38);
  if (rank > 8 && rank < 12) {
    x.save();
    x.globalAlpha = 0.13;
    x.fillRect(24, 140, 208, 196);
    x.restore();
    x.lineWidth = 5;
    x.strokeStyle = x.fillStyle;
    x.strokeRect(24, 140, 208, 196);
  }
  suitShape(x, suit, 128, 238, 76);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rounded(w, h, r) {
  const s = new THREE.Shape();
  const a = w / 2;
  const b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}

const W = 1.6;
const H = 2.24;
function buildCards() {
  const body = new THREE.ExtrudeGeometry(rounded(W, H, 0.14), { depth: 0.03, bevelEnabled: false });
  body.rotateX(-Math.PI / 2);
  body.translate(0, -0.015, 0);
  const front = new THREE.ShapeGeometry(rounded(W, H, 0.14));
  front.rotateX(-Math.PI / 2);
  const uv = front.attributes.uv;
  const pos = front.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, 0.5 - pos.getZ(i) / H);
  const edge = matte(CARD, 0.5);
  const blue = mix(PALETTE.accent, DARK ? '#000000' : '#ffffff', 0.25);
  const backing = new THREE.MeshStandardMaterial({
    roughness: 0.5,
    map: canvasTexture(256, (x, s) => {
      x.fillStyle = css(CARD);
      x.fillRect(0, 0, s, s);
      x.fillStyle = css(blue);
      x.fillRect(14, 10, s - 28, s - 20);
      x.strokeStyle = css(CARD);
      x.lineWidth = 4;
      x.globalAlpha = 0.55;
      for (let y = -10; y < s + 20; y += 22) {
        x.beginPath();
        for (let i = 14; i <= s - 14; i += 4) x.lineTo(i, y + 6 * Math.sin((i / 256) * Math.PI * 8));
        x.stroke();
      }
      x.globalAlpha = 1;
      x.fillStyle = css(CARD);
      x.fillRect(0, 0, s, 10);
      x.fillRect(0, s - 10, s, 10);
    }),
  });
  cards = Array.from({ length: 52 }, (_, c) => {
    const o = new THREE.Group();
    put(o, body, edge);
    const b = put(o, front, backing, 0, -0.018, 0);
    b.rotation.z = Math.PI;
    b.castShadow = false;
    o.userData = { c, front, to: new THREE.Vector3(), turn: new THREE.Quaternion(), size: 1, pip: null };
    o.visible = false;
    scene.add(o);
    return o;
  });
  deckBox = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const o = put(deckBox, body, edge, 0, i * 0.045, 0);
    o.rotation.y = ((i % 3) - 1) * 0.012;
  }
  const top = put(deckBox, front, backing, 0, 0.38, 0);
  top.castShadow = false;
  deckBox.position.set(DECK[0], -0.4, DECK[1]);
  scene.add(deckBox);
}

// The face is painted when a card is first turned up.
const paintFace = o => {
  const u = o.userData;
  if (!u.pip) {
    u.pip = put(o, u.front, new THREE.MeshStandardMaterial({ map: face(u.c), roughness: 0.45 }), 0, 0.018, 0);
    u.pip.castShadow = false;
  }
};

// Four passengers, each known by a hat. They lean in when it is their turn and sit back when they are out of a hand.
function person(who) {
  const figure = new THREE.Group();
  const coat = matte(
    [null, mix(PALETTE.blue, INK, 0.35), mix(PALETTE.magenta, INK, 0.3), mix(PALETTE.orange, PALE, 0.15), mix(PALETTE.green, INK, 0.3)][
      who
    ],
  );
  const skin = matte(mix('#c98f68', PALETTE.orange, 0.12));
  const dark = matte(mix(INK, PALETTE.foreground, 0.12));
  const lines = new THREE.LatheGeometry(
    [
      [0, 0],
      [1.55, 0],
      [1.6, 0.7],
      [1.35, 1.7],
      [0.85, 2.25],
      [0.42, 2.45],
      [0, 2.5],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    28,
  );
  put(figure, lines, coat).scale.z = 0.72;
  put(figure, new THREE.CylinderGeometry(0.33, 0.4, 0.4, 16), skin, 0, 2.55, 0);
  const head = new THREE.Group();
  head.position.y = 3.3;
  figure.add(head);
  const ball = new THREE.SphereGeometry(0.72, 26, 20);
  put(head, ball, skin).scale.set(0.92, 1.06, 0.95);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.085, 10, 8), dark, s * 0.27, 0.06, 0.65, false);
    const arm = put(figure, new THREE.CapsuleGeometry(0.3, 1.5, 6, 12), coat, s * 1.3, 1.15, 0.75);
    arm.rotation.set(1.15, 0, s * 0.42);
    put(figure, new THREE.SphereGeometry(0.29, 14, 10), skin, s * 0.85, 0.72, 1.65);
  }
  put(head, new THREE.SphereGeometry(0.13, 10, 8), skin, 0, -0.1, 0.7, false);
  const hat = matte(
    [null, mix(PALETTE.red, INK, 0.2), dark.color, mix(PALETTE.yellow, PALE, 0.25), mix(PALETTE.cyan, INK, 0.25)][who],
    0.85,
  );
  const band = matte(mix(PALETTE.yellow, INK, 0.1));
  if (who === 1) {
    put(head, new THREE.SphereGeometry(0.76, 24, 12, 0, 7, 0, 1.45), hat, 0, 0.16, -0.02);
    const roll = put(head, new THREE.TorusGeometry(0.72, 0.13, 10, 28), hat, 0, 0.26, 0);
    roll.rotation.x = Math.PI / 2;
    put(head, new THREE.SphereGeometry(0.2, 12, 10), hat, 0, 1, 0);
    put(head, new THREE.SphereGeometry(0.52, 18, 12, 0, 7, 1.7, 1.2), matte(mix(PALE, INK, 0.35)), 0, 0.02, 0.24);
  }
  if (who === 2) {
    put(head, new THREE.CylinderGeometry(1.08, 1.08, 0.07, 30), hat, 0, 0.45, 0);
    put(head, new THREE.CylinderGeometry(0.66, 0.6, 1.15, 26), hat, 0, 1, 0);
    put(head, new THREE.CylinderGeometry(0.635, 0.625, 0.2, 26), band, 0, 0.62, 0);
  }
  if (who === 3) {
    const brim = put(head, new THREE.ConeGeometry(1.5, 0.34, 32), hat, 0, 0.55, 0);
    brim.rotation.x = 0.06;
    put(head, new THREE.SphereGeometry(0.62, 22, 12, 0, 7, 0, 1.5), hat, 0, 0.52, 0);
    put(head, new THREE.SphereGeometry(0.2, 10, 8), matte(PALETTE.red), 0.55, 0.78, 0.35);
  }
  if (who === 4) {
    put(head, new THREE.SphereGeometry(0.77, 24, 14, 0, 7, 0, 1.35), hat, 0, 0.12, -0.02);
    const peak = put(head, new THREE.CylinderGeometry(0.62, 0.7, 0.07, 22, 1, false, -1.1, 2.2), dark, 0, 0.34, 0.38);
    peak.rotation.x = 0.16;
    for (const s of [-1, 1]) {
      const ring = put(head, new THREE.TorusGeometry(0.17, 0.035, 8, 18), band, s * 0.27, 0.06, 0.7, false);
      ring.rotation.y = s * 0.1;
    }
  }
  figure.userData = { head, lean: 0 };
  figure.visible = false;
  scene.add(figure);
  return figure;
}

// The deck of the ferry ends in a railing, and behind it the river runs, or for a while doesn't.
function buildFerry() {
  const river = mix(mix(PALETTE.blue, PALETTE.cyan, 0.4), DARK ? PALETTE.background : '#ffffff', DARK ? 0.62 : 0.5);
  const sheen = canvasTexture(512, (x, s) => {
    x.fillStyle = css(river);
    x.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      x.globalAlpha = 0.05 + Math.random() * 0.13;
      x.strokeStyle = i % 3 ? css(mix(river, '#ffffff', 0.6)) : css(mix(river, '#000000', 0.5));
      x.lineWidth = 1 + Math.random() * 2.5;
      const y = Math.random() * s;
      const a = Math.random() * s;
      const l = 20 + Math.random() * 90;
      x.beginPath();
      x.moveTo(a, y);
      x.quadraticCurveTo(a + l / 2, y - 5, a + l, y);
      x.stroke();
    }
  });
  sheen.wrapS = sheen.wrapT = THREE.RepeatWrapping;
  sheen.repeat.set(9, 9);
  water = put(scene, new THREE.PlaneGeometry(190, 190), new THREE.MeshStandardMaterial({ map: sheen, roughness: 0.55 }), 0, -4, 0, false);
  water.rotation.x = -Math.PI / 2;
  const planks = canvasTexture(1024, (x, s) => {
    const wood = mix(WOOD, DARK ? PALETTE.background : PALETTE.muted, DARK ? 0.66 : 0.3);
    grain(x, s, wood, 260);
    x.fillStyle = '#000';
    for (let i = 0; i < 14; i++) {
      x.globalAlpha = 0.4;
      x.fillRect(0, (i * s) / 14, s, 3);
    }
  });
  const floor = put(scene, new THREE.BoxGeometry(46, 0.5, 26), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.9 }), 0, -3, 1);
  floor.castShadow = false;
  const white = matte(mix(PALE, PALETTE.foreground, 0.2), 0.6);
  for (let i = -11; i <= 11; i++) put(scene, new THREE.CylinderGeometry(0.1, 0.1, 3.6, 10), white, i * 2, -1, -11.7);
  for (const y of [0.8, -0.5, -1.7]) {
    const bar = put(scene, new THREE.CylinderGeometry(y > 0 ? 0.17 : 0.07, y > 0 ? 0.17 : 0.07, 45, 10), white, 0, y, -11.7);
    bar.rotation.z = Math.PI / 2;
  }
  const ring = put(scene, new THREE.TorusGeometry(1.1, 0.32, 14, 36), matte(PALETTE.red), 0, -0.5, -11.4);
  ring.name = 'ring';
  for (let i = 0; i < 4; i++) {
    const w = put(ring, new THREE.TorusGeometry(1.1, 0.335, 14, 8, 0.4), white);
    w.rotation.z = (i * Math.PI) / 2 + 0.6;
  }
}

const VALUES = [500, 100, 25, 5, 1];
const most = 620;
function buildChips() {
  const map = canvasTexture(128, (x, s) => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, s, s);
    x.fillStyle = '#777';
    for (let i = 0; i < 6; i++) x.fillRect((i * s) / 6, 0, s / 14, s);
  });
  chips = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.13, 26),
    new THREE.MeshStandardMaterial({ map, roughness: 0.45 }),
    most,
  );
  chips.castShadow = chips.receiveShadow = true;
  chips.frustumCulled = false;
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(chips);
}

const HUES = [
  mix(INK, PALETTE.magenta, 0.35),
  mix(PALETTE.accent, INK, 0.1),
  mix(PALETTE.green, INK, 0.1),
  mix(PALETTE.red, INK, 0.1),
  mix(PALE, PALETTE.foreground, 0.1),
];
const matrix = new THREE.Matrix4();
let used = 0;
// A sum as columns of chips, the large ones first, side by side and never higher than `high`.
function heap(n, x, z, high = 9) {
  const columns = [];
  VALUES.forEach((v, k) => {
    let c = Math.floor(n / v);
    n -= c * v;
    for (; c > 0; c -= high) columns.push([k, Math.min(c, high)]);
  });
  const wide = Math.min(4, columns.length);
  columns.slice(0, 12).forEach(([k, c], i) => {
    const px = x + ((i % wide) - (wide - 1) / 2) * 0.92;
    const pz = z + Math.floor(i / wide) * 0.88;
    for (let y = 0; y < c && used < most; y++) {
      matrix.makeRotationY(i * 1.7 + y * 0.9).setPosition(px, -0.34 + y * 0.135, pz);
      chips.setMatrixAt(used, matrix);
      chips.setColorAt(used++, HUES[k]);
    }
  });
}

function build() {
  buildTable(12.6);
  buildGlow(0.3, 0.82);
  buildFerry();
  buildCards();
  buildChips();
  candle(-3.4, -8.4, 1.1);
  candle(3.4, -8.4, 0.8);
  const green = mix(mix(PALETTE.green, PALETTE.cyan, 0.35), DARK ? PALETTE.background : '#ffffff', DARK ? 0.62 : 0.42);
  const cloth = canvasTexture(1024, (x, s) => {
    x.fillStyle = css(green);
    x.fillRect(0, 0, s, s);
    x.globalAlpha = 0.035;
    for (let i = 0; i < 26000; i++) {
      x.fillStyle = i % 2 ? '#000' : '#fff';
      x.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
  const felt = put(
    scene,
    new THREE.CylinderGeometry(11.6, 11.6, 0.06, 80),
    new THREE.MeshStandardMaterial({ map: cloth, roughness: 1 }),
    0,
    -0.46,
    0,
  );
  felt.castShadow = false;
  felt.scale.z = 0.8;
  const piping = put(scene, new THREE.TorusGeometry(11.6, 0.07, 8, 110), matte(PALETTE.yellow, 0.35), 0, -0.43, 0);
  piping.rotation.x = Math.PI / 2;
  piping.scale.y = 0.8;
  people = [null, 1, 2, 3, 4].map(p => p && person(p));
  const button = put(scene, new THREE.CylinderGeometry(0.46, 0.46, 0.14, 30), matte(PALE, 0.4));
  button.name = 'button';
  const letter = put(button, new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), matte(PALETTE.accent), 0, 0.08, 0);
  letter.castShadow = false;
  for (let p = 0; p < 5; p++)
    for (const kind of ['tag', 'bet']) {
      const d = document.createElement('div');
      d.className = kind;
      d.id = `${kind}${p}`;
      $('tags').append(d);
    }
  const pot = document.createElement('div');
  pot.className = 'bet';
  pot.id = 'pot';
  $('tags').append(pot);
  ['fold', 'call', 'raise'].forEach((id, i) => {
    $(id).onclick = () => {
      if (ready()) {
        at = i;
        act();
      }
    };
  });
  ['half', 'full', 'all'].forEach((id, i) => {
    $(id).onclick = () => {
      if (ready()) size(i);
    };
  });
  $('hint').onclick = askHint;
  $('yield').onclick = giveUp;
  // While a seed is being typed, no key belongs to the game.
  for (const type of ['keydown', 'keyup'])
    $('seed').addEventListener(type, e => {
      if (e.key === 'Tab') return;
      e.stopPropagation();
      if (type === 'keydown' && ['Enter', 'Escape'].includes(e.key) && !e.isComposing) {
        e.preventDefault();
        $('seed').blur();
        $('title').firstElementChild.focus({ preventScroll: true });
      }
    });
  $('seed').addEventListener('input', () => {
    opt.seed = $('seed').value.trim();
    saved.set('options', opt);
    fresh = true;
  });
  $('seed').addEventListener('change', () => {
    reset();
  });
  $('seed').value = opt.seed ?? '';
  $('seed').placeholder = say('seedAny');
  $('seed').title = say('seedSays');
}

function resized() {
  fitCamera(25.5, 18.4, { tilt: 0.98, target: [0, 0, -0.2], margin: Math.min(0.93, 1 - 70 / innerHeight) });
  fitPixels();
  shadows(true);
  moving = true;
  told = '';
}

// ---- Cards and chips glide to where they belong --------------------------------------------------
const UP = new THREE.Vector3(0, 1, 0);
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
const turned = a => new THREE.Quaternion().setFromAxisAngle(UP, a);
const tilted = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
const stackAt = p => {
  const [x, z] = seatAt(p);
  return p ? [x + (x > 9 ? -0.4 : x < -9 ? 0.4 : x < 0 ? -2.9 : 2.9), z + (Math.abs(x) > 9 ? -2.6 : 0.2)] : [5, 6.9];
};

// Once a hand is over the bets slide together into the pot, and from there to whoever won them.
const GATHER = 0.35;
const PAID = 1.1;
const slideTo = (from, to, k) => {
  const e = clamp(k, 0, 1);
  const s = e * e * (3 - 2 * e);
  return [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s];
};

function layChips() {
  const under = paying !== null && !calm(); // in a calm picture they are simply there
  const open = !game.done || !shown || (under && paying < GATHER); // the pot is not handed out yet
  used = 0;
  game.stacks.forEach((n, p) => {
    const now = game.done && (!shown || under) ? game.done.was[p] : n;
    if (now) heap(now, ...stackAt(p));
  });
  if (open) {
    game.bets.forEach((n, p) => {
      if (n) heap(n, ...slideTo(betAt(p), POT, under ? paying / GATHER : 0), 6);
    });
    const lies = potOf(game) - game.bets.reduce((a, b) => a + b, 0);
    if (lies > 0) heap(lies, ...POT, 7);
  } else if (under)
    game.done.won.forEach((n, p) => {
      if (n) heap(n, ...slideTo(POT, stackAt(p), (paying - GATHER) / (PAID - GATHER)), 7);
    });
  chips.count = used;
  chips.instanceMatrix.needsUpdate = true;
  if (chips.instanceColor) chips.instanceColor.needsUpdate = true;
}

function payOut(dt) {
  if (paying === null || state === 'paused') return;
  paying += dt;
  moving = true;
  if (paying >= PAID) {
    paying = null;
    chink(5);
  }
  layChips();
}

// Leaving in the middle of a hand shows the others' cards. After a finished hand they were there for as long as the player liked.
const lastMoment = () => (faceUp ? 2.5 : 0);
function arrange(snap = false) {
  const lying = new Set();
  const aim = (c, x, y, z, q, size, open) => {
    const card = cards[c];
    const u = card.userData;
    lying.add(c);
    if (!card.visible) {
      card.visible = true;
      card.position.set(DECK[0], 0.1, DECK[1]);
      card.quaternion.copy(FLIP);
      card.scale.setScalar(1);
    }
    if (open) paintFace(card);
    u.to.set(x, y, z);
    u.turn.copy(q);
    u.size = size;
    if (snap) {
      card.position.copy(u.to);
      card.quaternion.copy(q);
      card.scale.setScalar(size);
    }
  };
  const ends = game.done?.shown && shown;
  const best = ends ? new Set(game.done.pots[0].winners.flatMap(p => bestFive([...game.hole[p], ...game.board]))) : new Set();
  game.board.forEach((c, i) => {
    const [x, z] = BOARD(i);
    aim(c, x, best.has(c) ? 0.1 : -0.38, z - (best.has(c) ? 0.25 : 0), tilted(best.has(c) ? 0.12 : 0), 1.08, true);
  });
  game.hole.forEach((two, p) =>
    two.forEach((c, i) => {
      if (game.folded[p]) {
        if (p || !cards[c].visible) return;
        return aim(c, (i - 0.5) * 1.5, -0.36 + i * 0.03, 7.5, turned((0.5 - i) * 0.1), 0.95, true);
      }
      const [x, z] = seatAt(p);
      const up = best.has(c) ? 0.35 : 0;
      if (!p) return aim(c, x + (i - 0.5) * 1.95, 0.35 + up + i * 0.02, z, tilted(0.42).multiply(turned((0.5 - i) * 0.08)), 1.28, true);
      const open = ends || faceUp;
      const side = Math.abs(x) > 9;
      aim(
        c,
        x + (i - 0.5) * (open ? 1.62 : 0.9),
        (open ? -0.1 : -0.36) + up + i * 0.04,
        z + (open && side ? 0.3 : 0),
        open ? tilted(0.2) : turned((0.5 - i) * 0.25).multiply(FLIP),
        open ? 0.98 : 0.85,
        open,
      );
    }),
  );
  for (const o of cards) if (!lying.has(o.userData.c)) o.visible = false;
  layChips();
  const b = scene.getObjectByName('button');
  const [bx, bz] = betAt(game.button);
  b.position.set(game.button ? bx + 1.9 : -3.7, -0.35, game.button ? bz + 0.5 : 6.2);
  for (let p = 1; p < 5; p++) {
    const o = people[p];
    o.visible = p < game.seats && game.places[p] === null;
    if (p < game.seats) {
      const [x, z] = seatAt(p);
      const side = Math.abs(x) > 9;
      o.position.set(side ? x * 1.28 : x * 1.12, -1.5, side ? z - 0.6 : z - 3.6);
      o.rotation.y = Math.atan2(-x * (side ? 1 : 0.45), 3 - z);
    }
  }
  moving = true;
}

// ---- A match -------------------------------------------------------------------------------------
const keep = () => {
  if (!FIXED_SEED && !game.over) saved.set('state', pack(game));
};

// The seed the player typed, or one made up now. Either way it is shown and logged, so any match can be played again.
const newSeed = () => (FIXED_SEED ? launchParam('seed') : opt.seed || String(100000 + Math.floor(random() * 899999999)));
function reset() {
  hush();
  scenes = [];
  const old = !fresh && savedGame();
  game = old || begin({ seats: SEATS[opt.seats], level: opt.level, pace: PACES[opt.pace], seed: newSeed() });
  fresh = false;
  score = 0;
  shown = !!game.done;
  faceUp = false;
  paying = null;
  hurry = false;
  heldBack = '';
  lastPointer.copy(pointer);
  log('info', old ? 'match goes on' : 'match', {
    seed: game.seed,
    seats: game.seats,
    level: LEVELS[game.level],
    blinds: game.pace,
    hand: game.hand,
  });
  for (const id of ['seed-now', 'seed-was']) $(id).textContent = say('seedIs', { seed: game.seed });
  showChoices(savedGame());
  arrange(true);
  freshTurn();
}

function freshTurn() {
  at = 1;
  sure = false;
  const { min } = game.done ? {} : choices(game);
  amount = min ?? 0;
  told = '';
}

const chink = (n = 1) => {
  for (let i = 0; i < Math.min(5, n); i++)
    setTimeout(() => {
      sound(2100 + i * 170, 0.035, 'triangle', 1700, 0.07);
      noise(0.025, 0.12, 5200);
    }, i * 45);
};

const slide = () => noise(0.13, 0.13, 1500);
const knock = () => {
  noise(0.05, 0.3, 420);
  setTimeout(() => noise(0.05, 0.26, 420), 120);
};

const wait = seconds => step(hurry ? seconds * 0.12 : seconds);
// Does a move, then shows what follows from it: a card, the end of the hand, or whose turn it is.
function commit(move) {
  const player = game.turn;
  const street = game.street;
  const { owe } = choices(game);
  const before = game.stacks[player];
  if (!advance(game, move)) return false;
  const did = game.did[player] ?? (move === 'call' ? (owe ? 'call' : 'check') : 'raise');
  const paid = before - (game.done ? game.done.was[player] : game.stacks[player]);
  shown = false;
  freshTurn();
  arrange();
  keep();
  tell(
    say(player ? `they_${did.replace('-', '')}` : `you_${did.replace('-', '')}`, {
      who: nameOf(player),
      n: money(typeof move === 'number' ? move : owe),
    }),
  );
  if (move === 'fold') slide();
  else if (!paid) knock();
  else chink(1 + Math.floor(paid / game.big));
  if (move === 'fold' && !player) hurry = true;
  if (people[player]) people[player].userData.nod = 1;
  wait(0.38);
  if (game.street > street) {
    step(0, null, () => {
      slide();
      arrange();
      tell(tableSays());
    });
    wait(0.75);
  }
  if (game.done) {
    wait(game.done.shown ? 0.7 : 0.2);
    step(0, null, showEnd);
  }
  return true;
}

function winnersSay() {
  const list = game.done.won.flatMap((n, p) => {
    const back = game.done.pots.filter(
      q => q.winners.length === 1 && q.winners[0] === p && game.paid.filter((v, i) => v >= game.paid[p] && !game.folded[i]).length === 1,
    ).length;
    return n ? [{ p, n, back }] : [];
  });
  return listed(
    list
      .filter(({ p }) => game.done.pots.some((q, i) => q.winners.includes(p) && (i === 0 || contested(i))))
      .map(
        ({ p, n }) =>
          say(p ? 'theyWin' : 'youWin', { who: nameOf(p), n: money(n) }) + (game.done.shown ? ` (${handName(game.done.value[p])})` : ''),
      ),
    LANG,
  );
}

// The last chips of whoever bet most may have met no answer: they only go back.
const contested = i => {
  const tops = [...new Set(game.paid.filter((_, p) => !game.folded[p]))].sort((a, b) => a - b);
  return game.paid.filter(n => n >= tops[i]).length > 1;
};

function showEnd() {
  shown = true;
  hurry = false;
  paying = 0;
  arrange();
  chink(4);
  if (game.done.won[0] > 0) [523, 659, 784].forEach((f, i) => setTimeout(() => sound(f, 0.16, 'triangle', f, 0.1), i * 70));
  const out = game.places.flatMap((n, p) =>
    n > 1 && game.stacks[p] === 0 && game.hole[p].length ? [say('isOut', { who: nameOf(p), n })] : [],
  );
  tell(
    sentences(
      [
        winnersSay(),
        ...(game.done.shown ? game.hole.flatMap((h, p) => (game.folded[p] ? [] : [`${nameOf(p)}: ${spell(h)}`])) : []),
        ...out,
      ],
      LANG,
    ),
  );
  if (out.length && !game.over) herald(out.join(' · '), 2);
}

const onward = () => (game.over ? 'seeResult' : 'goOn');
const over = () => say('final', { n: game.hand });
function goOn() {
  if (game.over) {
    const { place } = game.over;
    return finish(place === 1, place === 1 ? say('victory') : say('placed', { n: place }), over());
  }
  const was = game.small;
  nextHand(game);
  shown = false;
  paying = null;
  hurry = false;
  keep();
  for (const o of cards) o.visible = false;
  arrange();
  freshTurn();
  slide();
  setTimeout(slide, 130);
  if (game.small > was) {
    herald(say('tide', { a: game.small, b: game.big }), 2.2);
    sound(130, 0.9, 'sawtooth', 128, 0.06);
    sound(196, 0.9, 'sawtooth', 194, 0.04);
  }
  log('info', 'hand', { hand: game.hand, seed: game.seed, chips: game.stacks.join(' ') });
  wait(0.6);
  if (game.done) {
    wait(0.8);
    step(0, null, showEnd);
  }
}

// ---- Words for cards and hands -------------------------------------------------------------------
const rankWord = r => (r < 9 ? String(r + 2) : say(`r${r}`));
const spell = list =>
  listed(
    list.map(c => say('card', { rank: rankWord(core.rankOf(c)), suit: say(`s${core.suitOf(c)}`) })),
    LANG,
  );
const handName = value => {
  const kind = core.kindOf(value);
  return `${say(`k${kind}`)} ${core
    .ranksOf(value)
    .slice(0, [1, 1, 2, 1, 1, 1, 2, 1, 1][kind])
    .map(r => LETTERS[r])
    .join(' ')}`;
};

const tableSays = () => (game.board.length ? say('onTable', { cards: spell(game.board) }) : say('noTable'));
const holding = () => (game.board.length ? handName(core.worth([...game.hole[0], ...game.board])) : '');
const standing = () =>
  game.done && shown
    ? sentences([winnersSay(), say(onward())], LANG)
    : sentences(
        [
          say('youHold', { cards: spell(game.hole[0]) }),
          holding(),
          tableSays(),
          say('potIs', { n: money(potOf(game)) }),
          ...game.stacks.flatMap((n, p) =>
            game.places[p] === null ? [say(game.folded[p] ? 'hasFolded' : 'has', { who: nameOf(p), n: money(n) })] : [],
          ),
          ...(mine() ? [actName(1)] : []),
        ],
        LANG,
      );

// ---- The player's turn ---------------------------------------------------------------------------
const ready = () => state === 'playing' && !scenes.length && !game.done && mine();
const actName = i => {
  const { owe, max } = choices(game);
  return i === 0
    ? say('fold')
    : i === 1
      ? owe
        ? say(owe === game.stacks[0] ? 'callAll' : 'callFor', { n: money(owe) })
        : say('check')
      : amount === max
        ? say('allIn', { n: money(amount) })
        : say(game.high ? 'raiseTo' : 'betOf', { n: money(amount) });
};

const canRaise = () => choices(game).min !== null;
const setAmount = n => {
  const { min, max } = choices(game);
  amount = clamp(Math.round(n), min, max);
  sure = false;
};

function size(i) {
  if (!canRaise()) return refuse();
  const { owe, max } = choices(game);
  const pot = potOf(game) + owe;
  at = 2;
  setAmount(i === 2 ? max : game.bets[0] + owe + Math.round((pot * (i ? 1 : 0.5)) / 5) * 5);
  sound(520 + i * 90, 0.04, 'triangle', 560 + i * 90, 0.08);
  urge(actName(2));
}

function refuse() {
  herald(say('noRaise'));
  sound(150, 0.09, 'triangle', 110, 0.12);
}

function act() {
  const { owe, max } = choices(game);
  if (at === 0) {
    if (!owe) {
      herald(say('freeCard'));
      at = 1;
      return;
    }
    return commit('fold');
  }
  if (at === 1) return commit('call');
  if (!canRaise()) return refuse();
  if (amount === max && !sure) {
    sure = true;
    told = '';
    urge(say('sure'));
    sound(440, 0.08, 'triangle', 440, 0.12);
    return;
  }
  commit(amount);
}

function askHint() {
  if (!ready() || waiting || answer) return;
  ask({ ...question(game, 2), runs: 1500 }, ({ move, wins, odds }) => {
    if (typeof move === 'number') {
      at = 2;
      setAmount(move);
    } else at = move === 'fold' ? 0 : 1;
    const text = say(odds > 0 ? 'advice' : 'adviceFree', { move: actName(at), a: Math.round(wins * 100), b: Math.ceil(odds * 100) });
    herald(text, 4.5);
    urge(text);
    sound(880, 0.1, 'triangle', 990, 0.1);
  });
}

function readOut() {
  if (!ready()) return mirror(say('choices'), [], 0, () => {});
  mirror(
    say('choices'),
    [0, 1, 2].map(i => (i === 2 && !canRaise() ? say('noRaise') : actName(i))),
    at,
    i => {
      if (ready()) {
        at = i;
        act();
      }
    },
  );
}

function update(dt) {
  runScenes(dt);
  if (state !== 'playing') return;
  if (wasPressed('info')) urge(standing());
  hear();
  const chosen = wasPressed('action');
  const click = wasClicked(0);
  if (game.folded[0] && !game.done && (chosen || click)) hurry = true;
  if (scenes.length || state !== 'playing') return;
  if (game.done) {
    // The hand that ends the match is not pressed away by the key that was still being hammered.
    if ((chosen || click) && !(game.over && paying !== null && paying < 0.6)) goOn();
    return;
  }
  if (!mine()) {
    if (!waiting && !answer) {
      const q = question(game);
      const here = game;
      ask(q, r => {
        if (here === game) commit(r.move);
      });
    }
    if (hurry && answer) answer.at = 0;
    return;
  }
  if (wasPressed('hint')) return askHint();
  if (wasPressed('fold')) {
    at = 0;
    return act();
  }
  if (wasPressed('call')) {
    at = 1;
    return act();
  }
  if (wasPressed('raise')) {
    if (at === 2) return act();
    if (!canRaise()) return refuse();
    at = 2;
    return urge(actName(2));
  }
  for (const [i, k] of ['half', 'full', 'all'].entries()) if (wasPressed(k)) return size(i);
  const side = (wasPressed('right') ? 1 : 0) - (wasPressed('left') ? 1 : 0);
  const more = (wasPressed('up') ? 1 : 0) - (wasPressed('down') ? 1 : 0);
  if (side) {
    at = clamp(at + side, 0, canRaise() ? 2 : 1);
    sure = false;
    sound(300, 0.025, 'triangle', 330, 0.06);
    return urge(actName(at));
  }
  if (more) {
    if (!canRaise()) return refuse();
    if (at === 2) setAmount(amount + more * game.big);
    at = 2;
    sound(700 + more * 90, 0.03, 'triangle', 700 + more * 120, 0.06);
    return urge(actName(2));
  }
  if (chosen) act();
}

// ---- Every picture -------------------------------------------------------------------------------
const vector = new THREE.Vector3();
function pin(id, x, y, z) {
  vector.set(x, y, z).project(camera);
  const el = $(id);
  const w = el.offsetWidth / 2 + 6;
  const h = el.offsetHeight / 2;
  el.style.left = `${clamp(((vector.x + 1) / 2) * innerWidth, w, innerWidth - w)}px`;
  el.style.top = `${clamp(((1 - vector.y) / 2) * innerHeight, 50 + h, $('panel').offsetTop - 8 - h)}px`;
}

const covers = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Puts a label just above another one that it would cover.
function keepAbove(label, other) {
  const box = label.getBoundingClientRect();
  const below = other.getBoundingClientRect();
  if (covers(box, below)) label.style.top = `${below.top - 4 - box.height / 2}px`;
}

// Moves a label sideways, away from the middle of another one that it would cover.
function keepBeside(label, other) {
  const box = label.getBoundingClientRect();
  const beside = other.getBoundingClientRect();
  if (!covers(box, beside)) return;
  const half = box.width / 2;
  const isLeft = box.left + half < beside.left + beside.width / 2;
  label.style.left = `${isLeft ? Math.max(beside.left - 4 - half, half + 4) : Math.min(beside.right + 4 + half, innerWidth - half - 4)}px`;
}

// Long words make the tags wide, and rows of buttons push the player's own tag up. It grows to the left, never over the chips
// they have bet. A neighbour's bet that it would cover moves up, nearer to its owner, or the tag moves aside if there is no room.
function separateLabels() {
  const tag = $('tag0');
  const bet = $('bet0');
  const betLeft = parseFloat(bet.style.left) - Math.max(bet.offsetWidth / 2, 32);
  tag.style.left = `${Math.min(parseFloat(tag.style.left), betLeft - 6 - tag.offsetWidth / 2)}px`;
  const others = [...Array(game.seats).keys()].slice(1);
  for (const player of others) {
    const chips = $(`bet${player}`);
    const roomAbove = tag.getBoundingClientRect().top - chips.offsetHeight - 6;
    if (roomAbove > $(`tag${player}`).getBoundingClientRect().bottom) keepAbove(chips, tag);
    else {
      keepBeside(tag, chips);
      keepBeside(chips, tag);
    }
  }
  for (const player of others) {
    for (const owner of others) keepBeside($(`tag${owner}`), $(`bet${player}`));
    keepAbove($('pot'), $(`bet${player}`));
  }
}

function tags() {
  const live = state === 'playing' || state === 'paused' || state === 'ending';
  for (let player = 0; player < 5; player++) {
    const tag = $(`tag${player}`);
    const bet = $(`bet${player}`);
    const here = live && player < game.seats && (game.places[player] === null || game.hole[player].length > 0);
    tag.hidden = !here;
    bet.hidden = !here || !game.bets[player] || (game.done && shown);
    if (!here) continue;
    const did =
      game.done && shown
        ? game.folded[player]
          ? say('d_fold')
          : game.done.won[player]
            ? `+${money(game.done.won[player])}`
            : game.places[player]
              ? say('outTag')
              : ''
        : game.did[player]
          ? say(`d_${game.did[player].replace('-', '')}`)
          : '';
    const hand = game.done?.shown && shown && !game.folded[player] ? handName(game.done.value[player]) : !player ? holding() : '';
    const b = document.createElement('b');
    const i = document.createElement('i');
    b.textContent = nameOf(player);
    i.textContent = did;
    const lines = [b, `${money(game.done && !shown ? game.done.was[player] : game.stacks[player])}${did ? ' · ' : ''}`, i];
    if (hand) lines.push(document.createElement('br'), hand);
    tag.replaceChildren(...lines);
    tag.classList.toggle('now', game.turn === player && !game.done);
    tag.classList.toggle('gone', game.folded[player]);
    bet.textContent = money(game.bets[player]);
    const [bx, bz] = betAt(player);
    const [tx, tz] = tagAt(player);
    pin(`tag${player}`, tx, 0, tz);
    pin(`bet${player}`, bx, 0, bz + 1.05);
  }
  $('pot').hidden = !live || (game.done && shown);
  $('pot').textContent = say('potIs', { n: money(potOf(game)) });
  pin('pot', POT[0], 0, POT[1] - 0.95);
  if (live) separateLabels();
}

// Every card glides to where it belongs.
function moveCards(dt) {
  if (state !== 'paused')
    for (const o of cards) {
      if (!o.visible) continue;
      const u = o.userData;
      const k = 1 - Math.exp(-dt * (calm() ? 60 : 9));
      if (o.position.distanceTo(u.to) > 0.003 || u.turn.angleTo(o.quaternion) > 0.004 || Math.abs(o.scale.x - u.size) > 0.003)
        moving = true;
      o.position.lerp(u.to, k);
      o.quaternion.slerp(u.turn, k);
      o.scale.setScalar(damp(o.scale.x, u.size, 9, dt));
    }
}

// The water outside, and the others at the table: they lean in when it is their turn.
function swayPeople(dt) {
  if (!calm()) {
    tide += dt;
    water.material.map.offset.set(tide * 0.004, Math.sin(tide * 0.25) * 0.01);
    for (let p = 1; p < 5; p++) {
      const o = people[p];
      if (!o.visible) continue;
      const u = o.userData;
      const to = game.turn === p && !game.done ? 0.13 : game.folded[p] ? -0.12 : 0;
      u.lean = damp(u.lean, to, 5, dt);
      u.nod = Math.max(0, (u.nod ?? 0) - dt * 2.5);
      if (Math.abs(u.lean - to) > 0.004 || u.nod) moving = true;
      o.rotation.x = 0;
      u.head.rotation.x = u.lean * 1.6 + Math.sin(u.nod * Math.PI) * 0.25;
      u.head.rotation.y = Math.sin(tide * 0.5 + p * 2) * 0.12;
    }
  }
}

function showStatus() {
  $('turn').textContent =
    game.done || faceUp ? say('handN', { n: game.hand }) : mine() ? say('yourTurn') : say('thinks', { who: nameOf(game.turn) });
  $('blinds').textContent = say('blindsAre', { a: money(game.small), b: money(game.big), n: game.hand });
  $('foe').textContent = `${say(LEVELS[game.level])} · ${say('seedIs', { seed: game.seed })}`;
}

function showButtons(idle) {
  for (const id of ['fold', 'call', 'raise', 'half', 'full', 'all', 'hint']) $(id).hidden = !idle;
  const may = idle && canRaise();
  for (const id of ['raise', 'half', 'full', 'all']) $(id).hidden = !may;
  if (idle) {
    ['fold', 'call', 'raise'].forEach((id, i) => {
      const b = $(id);
      b.classList.toggle('on', i === at);
      b.setAttribute('aria-pressed', i === at);
      if (i < 2 || may) b.textContent = i === 2 && sure ? say('sure') : actName(i);
    });
    ['half', 'full', 'all'].forEach(id => {
      $(id).textContent = say(id);
    });
  }
}

// Tells the player once that it is their turn, and what they hold.
function sayTurn(playing, idle) {
  if (playing && idle) {
    const now = `${game.hand} ${game.list.length}`;
    if (now !== heldBack) {
      heldBack = now;
      tell(
        sentences([say('yourTurn'), ...(game.street ? [] : [say('youHold', { cards: spell(game.hole[0]) })]), holding(), actName(1)], LANG),
      );
    }
  }
}

function showTip(idle) {
  if (game.done && shown) $('tip').textContent = `${winnersSay()} · ${spoken(onward())}`;
  else if (idle) fill($('tip'), at === 2 ? 'tipRaise' : 'tipPlay');
  else if (game.folded[0] && !game.done) fill($('tip'), 'tipSkip');
  else $('tip').textContent = '';
}

function draw(dt) {
  drawTable(dt);
  const playing = state === 'playing';
  const idle = ready();
  shadows(moving);
  music(98, [0, 2, 3, 5, 7, 9, 10], false, playing || state === 'title');
  moving = false;
  payOut(dt);
  moveCards(dt);
  swayPeople(dt);
  document.body.classList.toggle('playing', playing || state === 'ending');
  if (heraldTimer > 0 && (heraldTimer -= dt) <= 0) $('herald').classList.remove('show');
  const text = [
    game.list.length,
    game.hand,
    at,
    amount,
    sure,
    idle,
    shown,
    state,
    game.turn,
    waiting !== null,
    scenes.length > 0,
    hurry,
  ].join('|');
  if (text === told) return;
  told = text;
  showStatus();
  showButtons(idle);
  sayTurn(playing, idle);
  readOut();
  showTip(idle);
  tags(); // last: they keep clear of the line below, whose height is known only now
}

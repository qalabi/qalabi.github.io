// مِحوَر — محرّك القواعد. منطق خالص بلا واجهة، يعمل في المتصفح وفي Node.
// كل الحالة قابلة للتسلسل (JSON) لأن الذكاء الاصطناعي ينسخها ويجرّب عليها.

export const SIZE = 6;
export const COLORS = ['Z', 'A', 'M', 'N'];
export const COLOR_NAMES = { Z: 'زمرد', A: 'عنبر', M: 'مرجان', N: 'نيلة' };
import { QUESTS, QUESTS_BY_ID } from './quests.js';

export const PIECE_NAMES = { core: 'القلب', runner: 'الرامي', jumper: 'القافز' };
export const PIECE_ORDER = ['core', 'runner', 'jumper'];

// اللوح الابتدائي: كل ربع 3×3 فيه لون غالب يشغل ثلاث ألواح عند حدوده الداخلية،
// فتلتقي الألوان الأربعة في المربع الأوسط. كل لون 9 ألواح.
export const BOARD_COLORS = [
  ['Z', 'M', 'N', 'A', 'Z', 'N'],
  ['M', 'N', 'A', 'M', 'A', 'Z'],
  ['Z', 'A', 'A', 'M', 'M', 'N'],
  ['M', 'Z', 'Z', 'N', 'N', 'Z'],
  ['A', 'N', 'Z', 'N', 'A', 'M'],
  ['A', 'M', 'N', 'M', 'Z', 'A'],
];

export const EVENT_NAMES = {
  boom: 'سوق',
  surge: 'هبّة',
  storm: 'عاصفة',
  line: 'خط',
  void: 'فراغ',
};

export const DECK_COMPOSITION = { boom: 5, surge: 4, storm: 3, line: 2, void: 2 };

export const DEFAULT_ROUNDS = 12;
export const AP_PER_TURN = 3;
export const AP_MAX_BONUS = 2;
export const SET_MIN = 4;
export const TWIST_COST = 2;
export const CAPTURE_COST = 2;
export const CORE_CAPTURE_COST = 3;
export const CORE_CAPTURE_VP = 3;
export const SEIZE_COST = 2;
export const MOVE_COST = 1;
export const FORECAST_VP = 3;
export const QUEST_VP = 4;
export const SET_VP = 2;
export const TILE_VP = 1;

export const CORNERS = {
  2: [[5, 0], [0, 5]],
  3: [[5, 0], [0, 0], [0, 5]],
  4: [[5, 0], [0, 0], [0, 5], [5, 5]],
};

// ---------- أدوات ----------

export const idx = (r, c) => r * SIZE + c;
export const rc = (i) => [Math.floor(i / SIZE), i % SIZE];
export const inBoard = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
export const quadrantOf = (r, c) => (r < 3 ? 0 : 2) + (c < 3 ? 0 : 1);

export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildDeck() {
  const cards = [];
  const boomTargets = ['Z', 'A', 'M', 'N', 'Z'];
  const lineTargets = ['M', 'N'];
  const surgeTargets = [0, 1, 2, 3];
  const stormTargets = [0, 1, 2];
  const voidTargets = [3, 0];
  boomTargets.forEach((t) => cards.push({ type: 'boom', target: t }));
  lineTargets.forEach((t) => cards.push({ type: 'line', target: t }));
  surgeTargets.forEach((t) => cards.push({ type: 'surge', target: t }));
  stormTargets.forEach((t) => cards.push({ type: 'storm', target: t }));
  voidTargets.forEach((t) => cards.push({ type: 'void', target: t }));
  return cards;
}

export function cardLabel(card) {
  const name = EVENT_NAMES[card.type];
  if (card.type === 'boom' || card.type === 'line') return `${name} · ${COLOR_NAMES[card.target]}`;
  return `${name} · ربع ${card.target + 1}`;
}

// ---------- إنشاء اللعبة ----------

export function createGame({ names = ['لاعب 1', 'لاعب 2'], seed = 1, rounds = DEFAULT_ROUNDS } = {}) {
  const count = names.length;
  if (count < 1 || count > 4) throw new Error('عدد اللاعبين من 1 إلى 4');
  const rng = makeRng(seed);
  const corners = count === 1 ? [[5, 0]] : CORNERS[count];

  const tiles = BOARD_COLORS.map((row) => row.map((color) => ({ c: color, o: -1 })));
  const pieces = [];
  const players = names.map((name, p) => {
    const [cr, cc] = corners[p];
    return {
      name,
      corner: [cr, cc],
      ap: AP_PER_TURN,
      quests: [],
      questsDone: 0,
      forecastPoints: 0,
      forecastStreak: 0,
      bestForecastStreak: 0,
      coreLost: 0,
      corePoints: 0,
      capturedAfterTwist: false,
      stolenFrom: [],
      tilesClaimedThisTurn: 0,
    };
  });

  // قطع البداية: القلب على الزاوية، والرامي والقافز على اللوحين الملاصقين.
  players.forEach((player, p) => {
    const [cr, cc] = corners[p];
    const neighbours = [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]]
      .filter(([r, c]) => inBoard(r, c));
    const spots = [[cr, cc], ...neighbours.slice(0, 2)];
    spots.forEach(([r, c], i) => {
      pieces.push({ p, t: PIECE_ORDER[i], r, c });
      tiles[r][c].o = p;
    });
  });

  const deck = shuffle(buildDeck(), rng);
  if (deck[0].type === 'void') {
    const swap = deck.findIndex((card, i) => i > 0 && card.type !== 'void');
    if (swap > 0) [deck[0], deck[swap]] = [deck[swap], deck[0]];
  }
  const questDeck = shuffle(QUESTS.map((quest) => quest.id), rng);
  const state = {
    seed,
    rounds,
    round: 1,
    turnIdx: 0,
    tiles,
    pieces,
    players,
    deck,
    questDeck,
    horizon: deck.splice(0, 3),
    nextEvent: null,
    discard: [],
    event: null,
    stormQ: -1,
    lineColor: null,
    forecast: players.map(() => null),
    twistsThisTurn: 0,
    capturesThisTurn: 0,
    finished: false,
    scores: null,
    log: [],
  };
  players.forEach((player) => {
    player.quests = [questDeck.shift(), questDeck.shift()].filter(Boolean);
  });
  state.nextEvent = deck.shift();
  beginRound(state);
  startTurn(state);
  return state;
}

export function orderFor(state) {
  const n = state.players.length;
  const shift = (state.round - 1) % n;
  const order = [];
  for (let i = 0; i < n; i += 1) order.push((i + shift) % n);
  return order;
}

export function currentPlayer(state) {
  return orderFor(state)[state.turnIdx];
}

// ---------- الجولات ----------

function drawCard(state) {
  if (state.deck.length === 0) {
    state.deck = shuffle(state.discard.slice(), makeRng(state.seed + state.round * 7919));
    state.discard = [];
  }
  return state.deck.shift() || null;
}

// بداية الجولة: البطاقة الأمامية تُنفَّذ، والمخفية تدخل الأفق، وتُسحب مخفية جديدة.
function beginRound(state) {
  state.stormQ = -1;
  state.lineColor = null;
  if (state.horizon.length === 0) return;
  const card = state.horizon.shift();
  state.event = card;
  state.discard.push(card);
  if (state.nextEvent) state.horizon.push(state.nextEvent);
  state.nextEvent = drawCard(state);
  applyEvent(state, card);
  state.log.push({ round: state.round, text: `بطاقة الجولة: ${cardLabel(card)}` });
}

export function applyEvent(state, card) {
  if (card.type === 'surge') {
    twistQuadrant(state, card.target, 1, { silent: true });
  } else if (card.type === 'void') {
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        if (quadrantOf(r, c) === card.target) state.tiles[r][c].o = -1;
      }
    }
  } else if (card.type === 'storm') {
    state.stormQ = card.target;
  } else if (card.type === 'line') {
    state.lineColor = card.target;
  }
  // boom يُطبَّق في بداية الدور عبر bonusAP
}

export function endRound(state) {
  // البطاقة المخفية هي ما كان التوقّع عليه: تدخل الأفق في بداية الجولة القادمة.
  const incoming = state.nextEvent;
  state.players.forEach((player, p) => {
    const guess = state.forecast[p];
    if (!guess) return;
    if (incoming && guess === incoming.type) {
      player.forecastPoints += FORECAST_VP;
      player.forecastStreak += 1;
      player.bestForecastStreak = Math.max(player.bestForecastStreak, player.forecastStreak);
      state.log.push({ round: state.round, text: `${player.name}: توقّع صحيح (+${FORECAST_VP})` });
    } else {
      player.forecastStreak = 0;
    }
  });
  state.forecast = state.players.map(() => null);

  if (state.round >= state.rounds) {
    state.finished = true;
    state.scores = computeScores(state);
    state.log.push({ round: state.round, text: 'انتهت اللعبة' });
    return;
  }
  state.round += 1;
  state.turnIdx = 0;
  beginRound(state);
  startTurn(state);
}

export function startTurn(state) {
  const p = currentPlayer(state);
  const player = state.players[p];
  player.ap = AP_PER_TURN + bonusAP(state, p);
  player.tilesClaimedThisTurn = 0;
  player.capturedAfterTwist = false;
  state.twistsThisTurn = 0;
  state.capturesThisTurn = 0;
}

// نقاط العمل الإضافية: نقطة عن كل مجموعة، بحد أقصى نقطتان، ونقطة إضافية إن كانت بطاقة سوق
// تنادي لوناً تملك مجموعته.
export function bonusAP(state, p) {
  let bonus = Math.min(AP_MAX_BONUS, setsOf(state, p).length);
  if (state.event && state.event.type === 'boom') {
    const has = setsOf(state, p).some((set) => set.color === state.event.target);
    if (has) bonus += 1;
  }
  return bonus;
}

export function endTurn(state) {
  const p = currentPlayer(state);
  checkQuests(state, p);
  const order = orderFor(state);
  if (state.turnIdx + 1 >= order.length) {
    endRound(state);
  } else {
    state.turnIdx += 1;
    startTurn(state);
  }
}

// ---------- الألواح والمجموعات ----------

export function ownerOf(state, r, c) {
  return state.tiles[r][c].o;
}

export function colorOf(state, r, c) {
  return state.tiles[r][c].c;
}

export function piecesAt(state, r, c) {
  return state.pieces.filter((piece) => piece.r === r && piece.c === c);
}

export function ownPiecesAt(state, r, c, p) {
  return state.pieces.filter((piece) => piece.r === r && piece.c === c && piece.p === p);
}

// المجموعة: 4 ألواح أو أكثر من لون واحد، متصلة بالحواف، وكلها لك.
export function setsOf(state, p) {
  const seen = new Set();
  const sets = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const key = idx(r, c);
      if (seen.has(key) || state.tiles[r][c].o !== p) continue;
      const color = state.tiles[r][c].c;
      const group = [];
      const stack = [[r, c]];
      seen.add(key);
      while (stack.length) {
        const [cr, cc] = stack.pop();
        group.push([cr, cc]);
        const around = [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]];
        for (const [nr, nc] of around) {
          if (!inBoard(nr, nc)) continue;
          const nk = idx(nr, nc);
          if (seen.has(nk)) continue;
          if (state.tiles[nr][nc].o !== p) continue;
          const linked = state.tiles[nr][nc].c === color || state.lineColor === color;
          if (!linked) continue;
          seen.add(nk);
          stack.push([nr, nc]);
        }
      }
      if (group.length >= SET_MIN) sets.push({ color, tiles: group });
    }
  }
  // بطاقة «خط» تجعل كل ألواح اللون المذكور مجموعة واحدة.
  if (state.lineColor) {
    const flat = [];
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        if (state.tiles[r][c].o === p && state.tiles[r][c].c === state.lineColor) flat.push([r, c]);
      }
    }
    if (flat.length >= SET_MIN && !sets.some((set) => set.color === state.lineColor && set.tiles.length >= flat.length)) {
      sets.push({ color: state.lineColor, tiles: flat });
    }
  }
  return sets;
}

export function tilesOwnedBy(state, p) {
  let n = 0;
  for (let r = 0; r < SIZE; r += 1) for (let c = 0; c < SIZE; c += 1) if (state.tiles[r][c].o === p) n += 1;
  return n;
}

export function ownedTiles(state, p) {
  const out = [];
  for (let r = 0; r < SIZE; r += 1) for (let c = 0; c < SIZE; c += 1) if (state.tiles[r][c].o === p) out.push([r, c]);
  return out;
}

// ---------- الحركة ----------

function pathClear(state, from, to) {
  const dr = Math.sign(to[0] - from[0]);
  const dc = Math.sign(to[1] - from[1]);
  let r = from[0] + dr;
  let c = from[1] + dc;
  while (r !== to[0] || c !== to[1]) {
    if (piecesAt(state, r, c).length > 0) return false;
    r += dr;
    c += dc;
  }
  return true;
}

export function destinationsFor(state, piece) {
  const out = [];
  const { r, c, t } = piece;
  if (t === 'core') {
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
      if (inBoard(nr, nc)) out.push([nr, nc]);
    });
  } else if (t === 'runner') {
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([dr, dc]) => {
      let nr = r + dr;
      let nc = c + dc;
      while (inBoard(nr, nc)) {
        out.push([nr, nc]);
        if (piecesAt(state, nr, nc).length > 0) break;
        nr += dr;
        nc += dc;
      }
    });
  } else if (t === 'jumper') {
    [[r - 2, c - 1], [r - 2, c + 1], [r + 2, c - 1], [r + 2, c + 1],
      [r - 1, c - 2], [r - 1, c + 2], [r + 1, c - 2], [r + 1, c + 2]].forEach(([nr, nc]) => {
      if (inBoard(nr, nc)) out.push([nr, nc]);
    });
  }
  return out;
}

// تكلفة الانتقال إلى لوح، ونوعه.
export function moveInfo(state, piece, to) {
  const [r, c] = to;
  const tile = state.tiles[r][c];
  const p = piece.p;
  const enemies = piecesAt(state, r, c).filter((other) => other.p !== p);
  const mine = ownPiecesAt(state, r, c, p);
  const blockedByStorm = state.stormQ === quadrantOf(r, c);

  if (mine.length >= 2) return { legal: false, reason: 'قطعتان لك على اللوح' };
  if (blockedByStorm) {
    if (enemies.length > 0) return { legal: false, reason: 'عاصفة: لا أسر في هذا الربع' };
    return { legal: true, kind: 'move', cost: MOVE_COST };
  }
  if (enemies.length > 0) {
    const core = enemies.find((e) => e.t === 'core');
    return { legal: true, kind: 'capture', cost: core ? CORE_CAPTURE_COST : CAPTURE_COST, enemies, core: !!core };
  }
  if (tile.o === p) return { legal: true, kind: 'move', cost: MOVE_COST };
  if (tile.o === -1) return { legal: true, kind: 'claim', cost: MOVE_COST };
  return { legal: true, kind: 'seize', cost: SEIZE_COST };
}

export function legalMoves(state) {
  const p = currentPlayer(state);
  const player = state.players[p];
  const moves = [];
  state.pieces.forEach((piece, pieceIndex) => {
    if (piece.p !== p) return;
    destinationsFor(state, piece).forEach((to) => {
      if (piece.t === 'runner' && !pathClear(state, [piece.r, piece.c], to)) return;
      const info = moveInfo(state, piece, to);
      if (!info.legal) return;
      if (info.cost > player.ap) return;
      moves.push({ type: 'move', pieceIndex, from: [piece.r, piece.c], to, cost: info.cost, kind: info.kind, core: !!info.core });
    });
  });
  return moves;
}

export function canTwist(state) {
  const p = currentPlayer(state);
  return state.players[p].ap >= TWIST_COST && state.twistsThisTurn < 1;
}

export function twistOptions(state) {
  if (!canTwist(state)) return [];
  return [0, 1, 2, 3].flatMap((q) => [
    { type: 'twist', q, dir: 1, cost: TWIST_COST },
    { type: 'twist', q, dir: -1, cost: TWIST_COST },
  ]);
}

export function canForecast(state) {
  const p = currentPlayer(state);
  return state.forecast[p] === null;
}

export function legalActions(state) {
  const actions = legalMoves(state);
  twistOptions(state).forEach((a) => actions.push(a));
  if (canForecast(state)) {
    Object.keys(DECK_COMPOSITION).forEach((type) => actions.push({ type: 'forecast', cardType: type, cost: 0 }));
  }
  actions.push({ type: 'end', cost: 0 });
  return actions;
}

// ---------- تنفيذ الأفعال ----------

export function cloneState(state) {
  return structuredClone(state);
}

export function applyAction(state, action) {
  if (state.finished) return state;
  const p = currentPlayer(state);
  const player = state.players[p];
  if (action.type === 'move') {
    const move = legalMoves(state).find(
      (m) => m.pieceIndex === action.pieceIndex && m.to[0] === action.to[0] && m.to[1] === action.to[1],
    );
    if (!move) throw new Error('حركة غير قانونية');
    player.ap -= move.cost;
    const piece = state.pieces[action.pieceIndex];
    const [r, c] = move.to;
    const victims = move.kind === 'capture'
      ? state.pieces.filter((other) => other.r === r && other.c === c && other.p !== p)
      : [];
    piece.r = r;
    piece.c = c;
    if (move.kind === 'capture') {
      victims.forEach((victim) => {
        const wasCore = victim.t === 'core';
        sendHome(state, victim);
        if (wasCore) {
          state.players[victim.p].coreLost += 1;
          state.players[p].coreCaptures = (state.players[p].coreCaptures || 0) + 1;
          state.players[p].corePoints += CORE_CAPTURE_VP;
        }
      });
      state.capturesThisTurn += 1;
      if (state.twistsThisTurn > 0) player.capturedAfterTwist = true;
    }
    if (move.kind === 'capture' || move.kind === 'seize' || move.kind === 'claim') {
      const previous = state.tiles[r][c].o;
      if (previous >= 0 && previous !== p) {
        if (!player.stolenFrom.includes(previous)) player.stolenFrom.push(previous);
      }
      if (move.kind !== 'move') {
        state.tiles[r][c].o = p;
        player.tilesClaimedThisTurn += 1;
      }
    }
    state.log.push({ round: state.round, text: `${player.name}: ${PIECE_NAMES[piece.t]} إلى ${r + 1}·${c + 1}` });
    return state;
  }
  if (action.type === 'twist') {
    if (!canTwist(state) || player.ap < TWIST_COST) throw new Error('لفّ غير متاح');
    player.ap -= TWIST_COST;
    state.twistsThisTurn += 1;
    twistQuadrant(state, action.q, action.dir, { by: p });
    state.log.push({ round: state.round, text: `${player.name}: لفّ ربع ${action.q + 1}` });
    return state;
  }
  if (action.type === 'forecast') {
    if (!canForecast(state)) throw new Error('توقّع مستخدم');
    state.forecast[p] = action.cardType;
    return state;
  }
  if (action.type === 'end') {
    endTurn(state);
    return state;
  }
  throw new Error('فعل غير معروف');
}

function sendHome(state, piece) {
  const target = nearestOwnTile(state, piece.p, piece.r, piece.c);
  piece.r = target[0];
  piece.c = target[1];
}

function cellHasEnemy(state, r, c, p) {
  return state.pieces.some((piece) => piece.r === r && piece.c === c && piece.p !== p);
}

// أقرب لوح يصلح لاستقبال القطعة: بلا خصم، وبأقل من قطعتين لصاحبها، ويفضّل ألواحه.
export function homeFor(state, p, fromR, fromC) {
  let best = null;
  let bestKey = Infinity;
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (cellHasEnemy(state, r, c, p)) continue;
      if (ownPiecesAt(state, r, c, p).length >= 2) continue;
      const key = (state.tiles[r][c].o === p ? 0 : 100) + Math.abs(r - fromR) + Math.abs(c - fromC);
      if (key < bestKey) {
        bestKey = key;
        best = [r, c];
      }
    }
  }
  return best || state.players[p].corner;
}

export function nearestOwnTile(state, p, r, c) {
  return homeFor(state, p, r, c);
}

// لفّ ربع 90 درجة: الألواح والملكية والقطع تدور معاً.
export function twistQuadrant(state, q, dir, { silent = false, by = null } = {}) {
  const qr = q < 2 ? 0 : 1;
  const qc = q % 2;
  const before = [];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const r = qr * 3 + i;
      const c = qc * 3 + j;
      before.push({ i, j, tile: state.tiles[r][c], pieces: piecesAt(state, r, c) });
    }
  }
  before.forEach(({ i, j, tile, pieces }) => {
    const ni = dir === 1 ? j : 2 - j;
    const nj = dir === 1 ? 2 - i : i;
    const nr = qr * 3 + ni;
    const nc = qc * 3 + nj;
    state.tiles[nr][nc] = tile;
    pieces.forEach((piece) => {
      piece.r = nr;
      piece.c = nc;
    });
  });
  resolveCollisions(state, by);
}

// لوح واحد لا يحمل لاعبين: قطعة اللاعب الذي لفّ تعود إلى أقرب لوح يملكه،
// وأي تعارض آخر يُحلّ بالترتيب نفسه حتى يستقر اللوح.
function resolveCollisions(state, twister) {
  for (let pass = 0; pass < 16; pass += 1) {
    let changed = false;
    const groups = new Map();
    state.pieces.forEach((piece) => {
      const key = idx(piece.r, piece.c);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(piece);
    });
    for (const [, list] of groups) {
      if (list.length === 0) continue;
      const players = new Set(list.map((piece) => piece.p));
      if (players.size > 1) {
        const ordered = list.slice().sort((a, b) => (a.p === twister ? -1 : 0) - (b.p === twister ? -1 : 0));
        ordered.slice(1).forEach((piece) => {
          sendHome(state, piece);
          changed = true;
        });
        continue;
      }
      const byPlayer = new Map();
      list.forEach((piece) => {
        byPlayer.set(piece.p, (byPlayer.get(piece.p) || 0) + 1);
      });
      for (const [, count] of byPlayer) {
        if (count > 2) {
          let extra = count - 2;
          list.slice().reverse().forEach((piece) => {
            if (extra > 0) {
              sendHome(state, piece);
              extra -= 1;
              changed = true;
            }
          });
        }
      }
    }
    if (!changed) return;
  }
}

// ---------- الأسفار ----------

export function checkQuests(state, p) {
  const player = state.players[p];
  const remaining = [];
  player.quests.forEach((questId) => {
    const quest = QUESTS_BY_ID[questId];
    if (!quest) return;
    if (quest.done(state, p)) {
      player.questsDone += 1;
      state.log.push({ round: state.round, text: `${player.name}: أنجز سفَر «${quest.title}» (+${QUEST_VP})` });
      const next = state.questDeck && state.questDeck.length ? state.questDeck.shift() : null;
      if (next) remaining.push(next);
    } else {
      remaining.push(questId);
    }
  });
  player.quests = remaining;
}

// ---------- الاحتساب ----------

export function computeScores(state) {
  return state.players.map((player, p) => {
    const tiles = tilesOwnedBy(state, p);
    const sets = setsOf(state, p);
    const score = {
      player: p,
      name: player.name,
      tiles,
      sets: sets.length,
      quests: player.questsDone,
      forecasts: Math.round(player.forecastPoints / FORECAST_VP),
      total: 0,
    };
    score.cores = player.coreCaptures || 0;
    score.total = tiles * TILE_VP + sets.length * SET_VP + player.questsDone * QUEST_VP
      + player.forecastPoints + player.corePoints;
    return score;
  }).sort((a, b) => b.total - a.total);
}

export function scoreOf(state, p) {
  const tiles = tilesOwnedBy(state, p);
  const sets = setsOf(state, p).length;
  const player = state.players[p];
  return tiles * TILE_VP + sets * SET_VP + player.questsDone * QUEST_VP
    + player.forecastPoints + player.corePoints;
}

// ---------- أدوات للواجهة ----------

export function stateSummary(state) {
  const p = currentPlayer(state);
  const player = state.players[p];
  return {
    round: state.round,
    player: p,
    name: player.name,
    ap: player.ap,
    tiles: tilesOwnedBy(state, p),
    sets: setsOf(state, p).length,
    event: state.event,
    horizon: state.horizon,
  };
}

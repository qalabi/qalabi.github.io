// المنافس الآلي: ثلاث درجات. لا يرى شيئاً مخفياً عن اللاعب: كل ما يحسبه مشتق من
// المعلومات المكشوفة (اللوح، المهملات، الأفق).
import {
  legalActions, applyAction, cloneState, currentPlayer, tilesOwnedBy, setsOf,
  ownedTiles, quadrantOf, colorOf, ownerOf, piecesAt, COLORS, DECK_COMPOSITION,
} from './engine.js';

// احتمال البطاقة القادمة إلى الأفق، من التكوين المعلوم ناقص المهملات والأفق.
export function nextCardPool(state) {
  const pool = { boom: DECK_COMPOSITION.boom, surge: DECK_COMPOSITION.surge, storm: DECK_COMPOSITION.storm, line: DECK_COMPOSITION.line, void: DECK_COMPOSITION.void };
  state.discard.forEach((card) => { pool[card.type] -= 1; });
  state.horizon.forEach((card) => { pool[card.type] -= 1; });
  const total = Object.values(pool).reduce((a, b) => a + b, 0);
  return { pool, total };
}

// البطاقات التي لم تُرَ بعد = الرزمة + البطاقة المخفية، لا الرزمة كاملة.
export function nextCardOdds(state) {
  const { pool, total } = nextCardPool(state);
  const odds = {};
  Object.keys(pool).forEach((type) => { odds[type] = total > 0 ? pool[type] / total : 0; });
  return odds;
}

export function bestForecast(state) {
  const odds = nextCardOdds(state);
  return Object.keys(odds).reduce((best, type) => (odds[type] > odds[best] ? type : best), 'boom');
}

// تقييم الموقف من وجهة نظر لاعب: ألواحه، مجموعاته، وقرب مجموعاته من الإكمال،
// وتماسك كل لون، وأمان قلبه، ومقارنة بالخصوم.
function colorCounts(state, p) {
  const counts = {};
  COLORS.forEach((color) => { counts[color] = 0; });
  ownedTiles(state, p).forEach(([r, c]) => { counts[colorOf(state, r, c)] += 1; });
  return counts;
}

function adjacencyScore(state, p) {
  let score = 0;
  ownedTiles(state, p).forEach(([r, c]) => {
    const color = colorOf(state, r, c);
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
      if (nr < 0 || nr > 5 || nc < 0 || nc > 5) return;
      if (ownerOf(state, nr, nc) === p && colorOf(state, nr, nc) === color) score += 1;
    });
  });
  return score / 2;
}

export function evaluate(state, p) {
  const tiles = tilesOwnedBy(state, p);
  const sets = setsOf(state, p).length;
  const counts = colorCounts(state, p);
  let nearSets = 0;
  Object.values(counts).forEach((n) => { if (n >= 2) nearSets += 1; });
  const player = state.players[p];
  const apNext = Math.min(2, sets);
  const core = state.pieces.find((piece) => piece.p === p && piece.t === 'core');
  let coreSafety = 0;
  if (core) {
    const enemies = state.pieces.filter((piece) => piece.p !== p);
    const nearest = Math.min(...enemies.map((e) => Math.abs(e.r - core.r) + Math.abs(e.c - core.c)));
    coreSafety = Math.min(nearest, 3) * 0.6;
  }
  const own = tiles * 1.0 + sets * 4 + nearSets * 1.2 + adjacencyScore(state, p) * 0.8
    + apNext * 1.5 + coreSafety + player.questsDone * 2;
  let rival = 0;
  state.players.forEach((_, other) => {
    if (other === p) return;
    rival = Math.max(rival, tilesOwnedBy(state, other) * 1.0 + setsOf(state, other).length * 4);
  });
  return own - rival * 0.85;
}

function oddsValue(state, type) {
  const odds = nextCardOdds(state);
  return (odds[type] || 0) * 3;
}

function scoreAction(state, action, p, level) {
  if (action.type === 'end') return -0.5;
  if (action.type === 'forecast') return 1.2 + oddsValue(state, action.cardType);
  const next = cloneState(state);
  try {
    applyAction(next, action);
  } catch (err) {
    return -99;
  }
  let value = evaluate(next, p);
  if (action.type === 'move') {
    if (action.kind === 'claim') value += 0.6;
    if (action.kind === 'seize') value += 0.4;
    if (action.kind === 'capture') value += 1.2 + (action.core ? 2 : 0);
  }
  if (action.type === 'twist') value += level >= 2 ? 0.2 : 0;
  return value;
}

export function chooseAction(state, level = 2) {
  const p = currentPlayer(state);
  const player = state.players[p];
  const actions = legalActions(state);
  const movable = actions.filter((action) => action.type !== 'end');
  if (movable.length === 0) return { type: 'end' };
  if (player.ap <= 0 && !actions.some((a) => a.cost === 0 && a.type === 'forecast')) return { type: 'end' };

  // التوقّع أولاً: مجاني، ويُنفَّذ مرة في الجولة.
  const forecast = actions.find((a) => a.type === 'forecast' && a.cardType === bestForecast(state));
  if (forecast) return forecast;

  if (level === 1) {
    const moves = actions.filter((a) => a.type === 'move');
    const pool = moves.length && Math.random() < 0.85 ? moves : movable;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (player.ap <= 0) return { type: 'end' };
    return pick;
  }

  const ranked = movable
    .map((action) => ({ action, value: scoreAction(state, action, p, level) }))
    .sort((a, b) => b.value - a.value);

  const baseline = evaluate(state, p);
  const best = ranked[0];
  if (!best || best.value < baseline + 0.15) return { type: 'end' };

  if (level === 2) return best.action;

  // خبير: ينظر رد الخصم على أفضل ثلاثة خيارات.
  let chosen = best.action;
  let chosenValue = -Infinity;
  ranked.slice(0, 3).forEach(({ action }) => {
    const next = cloneState(state);
    try {
      applyAction(next, action);
    } catch (err) {
      return;
    }
    let value = evaluate(next, p);
    const opponent = currentPlayer(next);
    if (opponent !== p && !next.finished) {
      const reply = legalActions(next)
        .filter((a) => a.type !== 'forecast' && a.type !== 'end')
        .map((a) => ({ a, v: scoreAction(next, a, opponent, 2) }))
        .sort((x, y) => y.v - x.v)[0];
      if (reply) {
        const after = cloneState(next);
        try {
          applyAction(after, reply.a);
          value = evaluate(after, p);
        } catch (err) { /* تجاهل */ }
      }
    }
    if (value > chosenValue) {
      chosenValue = value;
      chosen = action;
    }
  });
  return chosen;
}

export const AI_LEVELS = {
  1: 'مبتدئ',
  2: 'محترف',
  3: 'خبير',
};

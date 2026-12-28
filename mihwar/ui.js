// مِحوَر — الواجهة. تعتمد على محرّك القواعد وحده، وكل الحالة في الذاكرة.
import * as E from './engine.js';
import { chooseAction, nextCardOdds, nextCardPool, AI_LEVELS } from './ai.js';
import { QUESTS_BY_ID } from './quests.js';

const app = document.getElementById('app');

const PLAYER_COLORS = ['var(--p0)', 'var(--p1)', 'var(--p2)', 'var(--p3)'];
const EVENT_TEXT = {
  boom: 'كل مجموعة لديك من اللون المذكور تمنحك نقطة عمل إضافية في دورك القادم.',
  surge: 'الربع المذكور يدور 90 درجة فوراً، بلا كلفة على أحد.',
  storm: 'لا ادّعاء ولا أسر داخل الربع المذكور هذه الجولة.',
  line: 'ألواحك من اللون المذكور تُحسب متصلة هذه الجولة ولو لم تكن.',
  void: 'ألواح الربع المذكور تصير بلا مالك.',
};

const S = {
  game: null,
  config: null,
  selected: null,
  moves: [],
  twist: 'off',
  cover: null,
  toast: null,
  toastTimer: null,
  rules: false,
};

// ---------- أدوات ----------

const plural = (n, one, two, few, many) => {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
};
const tilesText = (n) => (n === 0 ? 'بلا ألواح' : plural(n, 'لوح واحد', 'لوحان', 'ألواح', 'لوحاً'));
const setsText = (n) => (n === 0 ? 'بلا مجموعات' : plural(n, 'مجموعة', 'مجموعتان', 'مجموعات', 'مجموعة'));
const pointsText = (n) => (n === 0 ? 'صفر' : plural(n, 'نقطة', 'نقطتان', 'نقاط', 'نقطة'));
const questsText = (n) => (n === 0 ? 'بلا أسفار' : plural(n, 'سفَر واحد', 'سفَران', 'أسفار', 'سفَراً'));
const forecastsText = (n) => (n === 0 ? 'بلا توقّعات' : plural(n, 'توقّع واحد', 'توقّعان', 'توقّعات', 'توقّعاً'));

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

// تقريب النسب بحيث يكون مجموع المعروض ١٠٠٪ بالضبط (أكبر البواقي).
function percentParts(odds) {
  const types = Object.keys(odds);
  const raw = types.map((type) => odds[type] * 100);
  const floors = raw.map((value) => Math.floor(value));
  let rest = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((value, i) => [value - floors[i], i])
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const out = {};
  types.forEach((type, i) => { out[type] = floors[i]; });
  for (let k = 0; k < rest; k += 1) out[types[order[k][1]]] += 1;
  return out;
}

const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function toast(message) {
  S.toast = message;
  clearTimeout(S.toastTimer);
  S.toastTimer = setTimeout(() => {
    S.toast = null;
    render();
  }, 2200);
  render();
}

function isAI(seat) {
  return S.config && S.config.aiSeats.includes(seat);
}

function humanTurn() {
  const g = S.game;
  if (!g || g.finished) return false;
  return !isAI(E.currentPlayer(g));
}

// ---------- شاشة البداية ----------

function renderStart() {
  const mode = S.config && S.config.mode ? S.config.mode : 'ai';
  const names = (S.config && S.config.names) || ['', '', '', ''];
  const level = (S.config && S.config.level) || 2;
  const count = (S.config && S.config.count) || 2;

  app.innerHTML = `
  <div class="wrap start">
    <h1 class="logo">مِ<span>حوَ</span>ر</h1>
    <p class="tagline">أربعة أرباع تدور، ثلاث قطع لكل لاعب، وألوان تُبنى في مجموعات.
      ترى البطاقات القادمة قبل أن تصل، وتوقّعك الصحيح نقاط.
      العب ضد الآلة، أو مرّر الجهاز بين رفاقك.</p>

    <div class="modes">
      <div class="mode">
        <span class="icon">◈</span>
        <h2>ضد الآلة</h2>
        <p>لعبة كاملة في نحو 25 دقيقة. ثلاث درجات: مبتدئ، محترف، خبير.</p>
        <div class="field"><label>اسمك</label><input id="name-ai" value="${esc(names[0] || '')}" placeholder="لاعب" maxlength="14"></div>
        <div class="field"><label>المستوى</label>
          <select id="level">
            <option value="1"${level === 1 ? ' selected' : ''}>مبتدئ</option>
            <option value="2"${level === 2 ? ' selected' : ''}>محترف</option>
            <option value="3"${level === 3 ? ' selected' : ''}>خبير</option>
          </select>
        </div>
        <button class="btn block" data-act="mode" data-mode="ai">ابدأ</button>
      </div>

      <div class="mode">
        <span class="icon">◍</span>
        <h2>تمرير الجهاز</h2>
        <p>من لاعبين إلى أربعة على جهاز واحد، بالتبادل، والأسفار تبقى سرّية.</p>
        <div class="field"><label>عدد اللاعبين</label>
          <select id="count">
            <option value="2"${count === 2 ? ' selected' : ''}>اثنان</option>
            <option value="3"${count === 3 ? ' selected' : ''}>ثلاثة</option>
            <option value="4"${count === 4 ? ' selected' : ''}>أربعة</option>
          </select>
        </div>
        <div class="field"><label>الاسم الأول</label><input id="name-p0" value="${esc(names[0] || '')}" placeholder="لاعب 1" maxlength="14"></div>
        <button class="btn block" data-act="mode" data-mode="pass">ابدأ</button>
      </div>

      <div class="mode">
        <span class="icon">◇</span>
        <h2>تحدّي النقاط</h2>
        <p>تلعب وحدك اثنتي عشرة جولة وتقارن نقاطك بسلم: 24 برونزية، 32 فضية، 40 ذهبية.</p>
        <div class="field"><label>اسمك</label><input id="name-solo" value="${esc(names[0] || '')}" placeholder="لاعب" maxlength="14"></div>
        <button class="btn block" data-act="mode" data-mode="solo">ابدأ</button>
      </div>
    </div>

    <details class="rules" ${S.rules ? 'open' : ''} data-act="rules">
      <summary>كيف تلعب في دقيقة</summary>
      <ol>
        <li>في دورك <b>ثلاث نقاط عمل</b>: حركة إلى لوح حر بنقطة، استيلاء على لوح خصم بنقطتين، أسر قطعة بنقطتين، أسر القلب بثلاث، ولفّ ربع بنقطتين مرة في الدور.</li>
        <li>تقف على لوح فتملكه. ملكية الألواح هي نقاطك في النهاية.</li>
        <li><b>المجموعة</b> أربعة ألواح متصلة من لون واحد، وتمنحك نقطة عمل إضافية كل دور، بحد أقصى نقطتين.</li>
        <li><b>اللفّ</b> يدير ربعاً كاملاً 90 درجة: الألواح والقطع والملكية معاً. قد يفتح لك مجموعة أو يكسرها لك.</li>
        <li><b>الأفق</b> ثلاث بطاقات مكشوفة. التوقّع على البطاقة المخفية القادمة يمنحك ثلاث نقاط، واحتمالاتها محسوبة من المهملات.</li>
        <li>لك <b>سفَران سرّيان</b>: هدف شخصي مكتمله يمنح أربع نقاط.</li>
        <li>بعد <b>اثنتي عشرة جولة</b>: ألواح + مجموعات + أسفار + توقّعات. لا إقصاء لأحد.</li>
      </ol>
    </details>
  </div>`;
}

// ---------- شاشة اللعب ----------

function colorVar(color) {
  return { Z: 'var(--z)', A: 'var(--a)', M: 'var(--m)', N: 'var(--n)' }[color];
}

function boardHTML() {
  const g = S.game;
  const targets = new Set(S.moves.map((move) => `${move.to[0]},${move.to[1]}`));
  const quads = [0, 1, 2, 3].map((q) => {
    const qr = q < 2 ? 0 : 1;
    const qc = q % 2;
    let cells = '';
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const r = qr * 3 + i;
        const c = qc * 3 + j;
        const tile = g.tiles[r][c];
        const here = g.pieces.filter((piece) => piece.r === r && piece.c === c);
        const isTarget = targets.has(`${r},${c}`);
        const isSelected = here.some((piece, index) => S.selected !== null && g.pieces[S.selected] === piece);
        const storm = g.stormQ === E.quadrantOf(r, c) ? ' storm' : '';
        const owned = tile.o >= 0 ? ' owned' : '';
        const style = tile.o >= 0 ? ` style="--own:${PLAYER_COLORS[tile.o]}"` : '';
        const pieces = here.map((piece) => `<span class="piece ${piece.t}" style="--pc:${PLAYER_COLORS[piece.p]}"></span>`).join('');
        cells += `<button class="cell ${tile.c.toLowerCase()}${owned}${storm}${isTarget ? ' target' : ''}${isSelected ? ' selected' : ''}"${style} data-act="cell" data-r="${r}" data-c="${c}" aria-label="لوح ${r + 1} ${c + 1}">${pieces}</button>`;
      }
    }
    return `<div class="quad${S.twist !== 'off' ? ' twistable' : ''}" data-act="quad" data-q="${q}">${cells}</div>`;
  });
  return `<div class="board">${quads.join('')}</div>`;
}

function eventCardHTML() {
  const g = S.game;
  const card = g.event;
  if (!card) return '';
  const name = E.EVENT_NAMES[card.type];
  const target = card.type === 'boom' || card.type === 'line' ? E.COLOR_NAMES[card.target] : `الربع ${card.target + 1}`;
  return `<div class="card">
    <h3>بطاقة الجولة</h3>
    <p class="event-name">${name} · ${target}</p>
    <p class="event-desc">${EVENT_TEXT[card.type]}</p>
  </div>`;
}

function horizonHTML() {
  const g = S.game;
  const odds = nextCardOdds(g);
  const p = E.currentPlayer(g);
  const guessed = g.forecast[p];
  const canGuess = E.canForecast(g);
  const cards = g.horizon.map((card) => {
    const name = E.EVENT_NAMES[card.type];
    const target = card.type === 'boom' || card.type === 'line' ? E.COLOR_NAMES[card.target] : `ربع ${card.target + 1}`;
    return `<div class="hcard"><b>${name}</b><span>${target}</span></div>`;
  }).join('');
  const { pool, total } = nextCardPool(g);
  const parts = percentParts(odds);
  const chips = Object.keys(odds).map((type) => {
    const pct = parts[type];
    const done = guessed === type ? ' done' : '';
    return `<button class="odds-btn${done}" data-act="forecast" data-type="${type}" title="${ar(pool[type])} من ${ar(total)} بطاقة" ${canGuess ? '' : 'disabled'}>${E.EVENT_NAMES[type]} <span dir="ltr">${ar(pct)}%</span></button>`;
  }).join('');
  return `<div class="card">
    <h3>الأفق · ثلاث بطاقات قادمة</h3>
    <div class="horizon">${cards}</div>
    <h3 style="margin-top:14px">توقّع البطاقة المخفية ${guessed ? `· توقّعت: ${E.EVENT_NAMES[guessed]}` : ''}</h3>
    <p class="hint">النسب من ${ar(total)} بطاقة لم تُرَ بعد (بعد استبعاد المهملات والأفق)، لا من الرزمة كاملة.</p>
    <div class="odds">${chips}</div>
  </div>`;
}

function playersHTML() {
  const g = S.game;
  const p = E.currentPlayer(g);
  return `<div class="card"><h3>اللاعبون</h3><div class="players">
    ${g.players.map((player, seat) => {
      const vp = E.scoreOf(g, seat);
      const tiles = E.tilesOwnedBy(g, seat);
      const sets = E.setsOf(g, seat).length;
      return `<div class="prow${seat === p ? ' active' : ''}">
        <span class="pdot" style="--pc:${PLAYER_COLORS[seat]}"></span>
        <span class="pname">${esc(player.name)}${isAI(seat) ? ' <small style="color:var(--muted)">آلي</small>' : ''}</span>
        <span class="pstat">${tilesText(tiles)} · ${setsText(sets)} · ${pointsText(vp)}</span>
      </div>`;
    }).join('')}
  </div></div>`;
}

function questsHTML() {
  const g = S.game;
  const p = E.currentPlayer(g);
  const player = g.players[p];
  const items = player.quests.map((id) => {
    const quest = QUESTS_BY_ID[id];
    if (!quest) return '';
    return `<div class="quest"><b>${quest.title}</b><span>${quest.text}</span></div>`;
  }).join('');
  return `<div class="card"><h3>أسفارك السرّية</h3><div class="quests">${items || '<div class="quest"><span>لا أسفار متبقية.</span></div>'}</div></div>`;
}

function logHTML() {
  const g = S.game;
  const rows = g.log.slice(-9).reverse().map((entry) => `<div>${esc(entry.text)}</div>`).join('');
  return `<div class="card"><h3>السجل</h3><div class="log">${rows || '<div>ابدأ اللعب.</div>'}</div></div>`;
}

function renderGame() {
  const g = S.game;
  const p = E.currentPlayer(g);
  const player = g.players[p];
  const totalAP = E.AP_PER_TURN + E.bonusAP(g, p);
  const dots = Array.from({ length: totalAP }, (_, i) => `<i class="${i < player.ap ? '' : 'spent'}"></i>`).join('');
  const twistLabel = S.twist === 'off' ? 'لفّ ربع ⟳' : S.twist === 'cw' ? 'الاتجاه: مع العقارب ⟳' : 'الاتجاه: عكس العقارب ⟲';
  const canTwist = E.canTwist(g);
  const hint = S.twist !== 'off'
    ? 'اضغط على أي لوح داخل الربع الذي تريده ليدور 90 درجة (نقطتان). اضغط الزر مرة أخرى لتغيير الاتجاه.'
    : S.selected !== null
      ? 'اختر لوحاً مضيئاً للانتقال.'
      : 'اختر قطعة من قطعك. الحلقة الملوّنة حول اللوح تعني أنه مملوك لصاحبه.';

  app.innerHTML = `
  <div class="wrap">
    <div class="topbar">
      <span class="brand">مِحوَر</span>
      <span class="meta">الجولة <b>${g.round}</b> من ${g.rounds}</span>
      <span class="meta">دور <b>${esc(player.name)}</b></span>
      <span class="ap" title="نقاط العمل">${dots}</span>
      <span class="spacer"></span>
      <button class="btn ghost" data-act="quit">خروج</button>
    </div>
    <div class="layout">
      <div>
        <div class="board-shell">${boardHTML()}</div>
        <div class="actions">
          <button class="btn ${S.twist !== 'off' ? '' : 'ghost'}" data-act="twist" ${canTwist || S.twist !== 'off' ? '' : 'disabled'}>${twistLabel}</button>
          <button class="btn" data-act="end">إنهاء الدور</button>
        </div>
        <p class="hint">${hint}</p>
      </div>
      <div class="side">
        ${eventCardHTML()}
        ${horizonHTML()}
        ${playersHTML()}
        ${questsHTML()}
        ${logHTML()}
      </div>
    </div>
  </div>
  ${overlayHTML()}`;
}

// ---------- الطبقات ----------

function overlayHTML() {
  const g = S.game;
  if (S.cover) {
    return `<div class="overlay"><div class="sheet">
      <h2>مرّر الجهاز</h2>
      <p>الدور الآن على <b style="color:var(--ink)">${esc(S.cover)}</b>. الأسفار سرّية، فلا تنظر قبل أن تستلم.</p>
      <button class="btn block" data-act="ready">أنا جاهز</button>
    </div></div>`;
  }
  if (g && g.finished) {
    const solo = S.config.mode === 'solo';
    const total = g.scores[0].total;
    const medal = total >= 40 ? 'ذهبية' : total >= 32 ? 'فضية' : total >= 24 ? 'برونزية' : 'لم تصل إلى البرونزية بعد';
    const rows = g.scores.map((row, index) => `<div class="result${index === 0 ? ' first' : ''}">
      <span class="rank">${index + 1}</span>
      <span class="who">
        <b>${esc(row.name)}</b>
        <span>${tilesText(row.tiles)} · ${setsText(row.sets)} · ${questsText(row.quests)} · ${forecastsText(row.forecasts)}</span>
      </span>
      <span class="total">${row.total}</span>
    </div>`).join('');
    return `<div class="overlay"><div class="sheet">
      <h2>${solo ? 'انتهى التحدّي' : 'انتهت اللعبة'}</h2>
      ${solo ? `<p class="big">${total}</p><p>${medal} · البرونزية 24، الفضية 32، الذهبية 40</p>` : ''}
      <div class="results">${rows}</div>
      <div class="actions">
        <button class="btn" data-act="again">لعبة جديدة</button>
        <button class="btn ghost" data-act="quit">الشاشة الرئيسية</button>
      </div>
    </div></div>`;
  }
  return '';
}

// ---------- الرسم ----------

function render() {
  if (!S.game) renderStart();
  else renderGame();
  const toastEl = S.toast ? `<div class="toast">${esc(S.toast)}</div>` : '';
  if (toastEl) app.insertAdjacentHTML('beforeend', toastEl);
}

// ---------- بدء اللعبة ----------

function readValue(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

function startGame(mode) {
  const clean = (value, fallback) => (value && value.trim() ? value.trim().slice(0, 14) : fallback);
  if (mode === 'ai') {
    const name = clean(readValue('name-ai'), 'أنت');
    const level = Number(readValue('level') || 2);
    S.config = { mode, names: [name, 'الآلة'], level, aiSeats: [1], count: 2 };
    S.game = E.createGame({ names: S.config.names, seed: Math.floor(Math.random() * 1e9) });
  } else if (mode === 'pass') {
    const count = Number(readValue('count') || 2);
    const first = clean(readValue('name-p0'), 'لاعب 1');
    const names = [first, 'لاعب 2', 'لاعب 3', 'لاعب 4'].slice(0, count);
    S.config = { mode, names, level: 2, aiSeats: [], count };
    S.game = E.createGame({ names, seed: Math.floor(Math.random() * 1e9) });
    S.cover = names[0];
  } else {
    const name = clean(readValue('name-solo'), 'أنت');
    S.config = { mode, names: [name], level: 2, aiSeats: [], count: 1 };
    S.game = E.createGame({ names: [name], seed: Math.floor(Math.random() * 1e9) });
  }
  S.selected = null;
  S.moves = [];
  S.twist = 'off';
  render();
  maybeAI();
}

function restart() {
  const config = S.config || { mode: 'ai', names: ['أنت', 'الآلة'], level: 2, aiSeats: [1], count: 2 };
  if (config.mode === 'pass') {
    const names = config.names.slice();
    S.game = E.createGame({ names, seed: Math.floor(Math.random() * 1e9) });
    S.cover = names[0];
  } else {
    S.game = E.createGame({ names: config.names.slice(), seed: Math.floor(Math.random() * 1e9) });
  }
  S.selected = null;
  S.moves = [];
  S.twist = 'off';
  render();
  maybeAI();
}

function resetToStart() {
  S.game = null;
  S.selected = null;
  S.moves = [];
  S.twist = 'off';
  S.cover = null;
  render();
}

// ---------- اللعب ----------

function selectPiece(pieceIndex) {
  const g = S.game;
  S.selected = pieceIndex;
  S.moves = E.legalMoves(g).filter((move) => move.pieceIndex === pieceIndex);
  if (S.moves.length === 0) {
    toast('لا انتقال متاح لهذه القطعة بنقاطك الحالية');
    S.selected = null;
  }
  render();
}

function doMove(move) {
  const g = S.game;
  const player = E.currentPlayer(g);
  try {
    E.applyAction(g, { type: 'move', pieceIndex: move.pieceIndex, to: move.to });
  } catch (error) {
    toast('حركة غير متاحة');
    return;
  }
  S.selected = null;
  S.moves = [];
  if (g.finished) {
    render();
    return;
  }
  if (E.currentPlayer(g) === player && g.players[player].ap > 0) {
    // نفس اللاعب يكمل
  }
  render();
  maybeAI();
}

function doTwist(q, dir = 1) {
  const g = S.game;
  if (!E.canTwist(g)) {
    toast('اللفّ يحتاج نقطتين، ومرة واحدة في الدور');
    return;
  }
  try {
    E.applyAction(g, { type: 'twist', q, dir });
  } catch (error) {
    toast('لا يمكن اللفّ الآن');
    return;
  }
  S.twist = 'off';
  S.selected = null;
  S.moves = [];
  render();
  maybeAI();
}

function endTurn() {
  const g = S.game;
  const seat = E.currentPlayer(g);
  try {
    E.applyAction(g, { type: 'end' });
  } catch (error) {
    toast('تعذّر إنهاء الدور');
    return;
  }
  S.selected = null;
  S.moves = [];
  S.twist = 'off';
  if (!g.finished && S.config.mode === 'pass') S.cover = g.players[E.currentPlayer(g)].name;
  render();
  maybeAI();
}

function maybeAI() {
  const g = S.game;
  if (!g || g.finished || S.cover) return;
  const seat = E.currentPlayer(g);
  if (!isAI(seat)) return;
  setTimeout(() => {
    if (!S.game || S.game.finished || S.cover) return;
    if (E.currentPlayer(S.game) !== seat) return;
    let action = null;
    try {
      action = chooseAction(S.game, S.config.level || 2);
    } catch (error) {
      action = { type: 'end' };
    }
    try {
      E.applyAction(S.game, action);
    } catch (error) {
      try { E.applyAction(S.game, { type: 'end' }); } catch (inner) { /* تجاهل */ }
    }
    if (!S.game.finished && S.config.mode === 'pass' && !isAI(E.currentPlayer(S.game))) {
      S.cover = S.game.players[E.currentPlayer(S.game)].name;
    }
    render();
    maybeAI();
  }, 420);
}

// ---------- الأحداث ----------

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-act]');
  if (!target) return;
  const act = target.dataset.act;

  if (act === 'mode') {
    const mode = target.dataset.mode;
    if (mode === 'ai') startGame('ai');
    else if (mode === 'pass') startGame('pass');
    else startGame('solo');
    return;
  }

  if (act === 'rules') {
    S.rules = !S.rules;
    return;
  }

  if (act === 'cell') {
    const g = S.game;
    if (!g || g.finished || S.cover) return;
    const r = Number(target.dataset.r);
    const c = Number(target.dataset.c);
    if (S.twist !== 'off') {
      doTwist(E.quadrantOf(r, c), S.twist === 'ccw' ? -1 : 1);
      return;
    }
    const move = S.moves.find((item) => item.to[0] === r && item.to[1] === c);
    if (move) {
      doMove(move);
      return;
    }
    const seat = E.currentPlayer(g);
    const index = g.pieces.findIndex((piece) => piece.r === r && piece.c === c && piece.p === seat);
    if (index >= 0) selectPiece(index);
    else if (S.selected !== null) {
      toast('هذا اللوح خارج مدى القطعة');
    }
    return;
  }

  if (act === 'twistq') {
    doTwist(Number(target.dataset.q), Number(target.dataset.dir));
    return;
  }

  if (act === 'quad') {
    if (S.twist !== 'off') doTwist(Number(target.dataset.q), S.twist === 'ccw' ? -1 : 1);
    return;
  }

  if (act === 'twist') {
    const g = S.game;
    if (!g || g.finished) return;
    if (S.twist === 'off') {
      if (!E.canTwist(g)) {
        toast('اللفّ يحتاج نقطتين، ومرة واحدة في الدور');
        return;
      }
      S.twist = 'cw';
    } else if (S.twist === 'cw') {
      S.twist = 'ccw';
    } else {
      S.twist = 'off';
    }
    S.selected = null;
    S.moves = [];
    render();
    return;
  }

  if (act === 'forecast') {
    const g = S.game;
    if (!g || g.finished) return;
    if (!E.canForecast(g)) {
      toast('توقّعت هذه الجولة');
      return;
    }
    const seat = E.currentPlayer(g);
    g.forecast[seat] = target.dataset.type;
    toast('سُجّل توقّعك');
    return;
  }

  if (act === 'end') {
    endTurn();
    return;
  }

  if (act === 'ready') {
    S.cover = null;
    render();
    maybeAI();
    return;
  }

  if (act === 'again') {
    restart();
    return;
  }

  if (act === 'quit') {
    resetToStart();
  }
});

// الاسم الافتراضي عند الكتابة
render();

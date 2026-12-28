// الأسفار: أهداف شخصية سرّية. كل سفَر يتحقق في نهاية دور صاحبه.
import { SIZE, inBoard, quadrantOf, setsOf, ownedTiles, ownPiecesAt, piecesAt } from './engine.js';

const centerTiles = [[2, 2], [2, 3], [3, 2], [3, 3]];

function ownedInQuadrant(state, p, q) {
  return ownedTiles(state, p).filter(([r, c]) => quadrantOf(r, c) === q);
}

function colorsOwned(state, p) {
  const colors = new Set();
  ownedTiles(state, p).forEach(([r, c]) => colors.add(state.tiles[r][c].c));
  return colors;
}

export const QUESTS = [
  {
    id: 'set',
    title: 'مجموعة كاملة',
    text: 'امتلك أربعة ألواح متصلة من لون واحد.',
    done: (state, p) => setsOf(state, p).length > 0,
  },
  {
    id: 'oneColorAllQuads',
    title: 'اللون الواحد في كل ربع',
    text: 'امتلك لوناً واحداً في كل ربع من الأرباع.',
    done: (state, p) => {
      const byColor = new Map();
      ownedTiles(state, p).forEach(([r, c]) => {
        const color = state.tiles[r][c].c;
        if (!byColor.has(color)) byColor.set(color, new Set());
        byColor.get(color).add(quadrantOf(r, c));
      });
      return [...byColor.values()].some((quads) => quads.size === 4);
    },
  },
  {
    id: 'center',
    title: 'قلب اللوح',
    text: 'أنهِ دورك بقطعة على أحد الألواح الأربعة الوسطى.',
    done: (state, p) => state.pieces.some((piece) => piece.p === p && centerTiles.some(([r, c]) => piece.r === r && piece.c === c)),
  },
  {
    id: 'steal',
    title: 'من كل خصم',
    text: 'خُذ لوحاً من كل خصم على اللوح.',
    done: (state, p) => {
      const opponents = state.players.length - 1;
      return opponents > 0 && state.players[p].stolenFrom.length >= opponents;
    },
  },
  {
    id: 'threeInQuadrant',
    title: 'ثلاثة في ربع',
    text: 'امتلك ثلاثة ألواح متصلة من لون واحد داخل ربع واحد.',
    done: (state, p) => {
      for (let q = 0; q < 4; q += 1) {
        const cells = ownedInQuadrant(state, p, q);
        for (const [r, c] of cells) {
          const color = state.tiles[r][c].c;
          const stack = [[r, c]];
          const seen = new Set([`${r},${c}`]);
          while (stack.length) {
            const [cr, cc] = stack.pop();
            [[cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]].forEach(([nr, nc]) => {
              if (!inBoard(nr, nc)) return;
              const key = `${nr},${nc}`;
              if (seen.has(key)) return;
              if (state.tiles[nr][nc].o !== p) return;
              if (state.tiles[nr][nc].c !== color) return;
              if (quadrantOf(nr, nc) !== q) return;
              seen.add(key);
              stack.push([nr, nc]);
            });
          }
          if (seen.size >= 3) return true;
        }
      }
      return false;
    },
  },
  {
    id: 'twoForecasts',
    title: 'قارئ الأفق',
    text: 'توقّع توقّعين صحيحين متتاليين.',
    done: (state, p) => state.players[p].forecastStreak >= 2,
  },
  {
    id: 'captureAfterTwist',
    title: 'لفّ ثم أسر',
    text: 'أسِر قطعة بعد لفّ ربع في الدور نفسه.',
    done: (state, p) => !!state.players[p].capturedAfterTwist,
  },
  {
    id: 'nineTiles',
    title: 'تسعة ألواح',
    text: 'أنهِ دورك وأنت تملك تسعة ألواح أو أكثر.',
    done: (state, p) => ownedTiles(state, p).length >= 9,
  },
  {
    id: 'twoSets',
    title: 'محرّكان',
    text: 'امتلك مجموعتين في الوقت نفسه.',
    done: (state, p) => setsOf(state, p).length >= 2,
  },
  {
    id: 'allFourColors',
    title: 'الألوان الأربعة',
    text: 'امتلك لوحاً واحداً على الأقل من كل لون.',
    done: (state, p) => colorsOwned(state, p).size === 4,
  },
  {
    id: 'quadrantFive',
    title: 'سيطرة على ربع',
    text: 'امتلك خمسة ألواح داخل ربع واحد.',
    done: (state, p) => [0, 1, 2, 3].some((q) => ownedInQuadrant(state, p, q).length >= 5),
  },
  {
    id: 'threeQuadrants',
    title: 'ثلاث جبهات',
    text: 'أنهِ دورك وقطعك الثلاث في ثلاثة أرباع مختلفة.',
    done: (state, p) => {
      const quads = new Set(state.pieces.filter((piece) => piece.p === p).map((piece) => quadrantOf(piece.r, piece.c)));
      return quads.size === 3;
    },
  },
  {
    id: 'safeCore',
    title: 'قلب سليم',
    text: 'أنهِ دورك بستة ألواح وقلبك لم يُؤسر بعد.',
    done: (state, p) => ownedTiles(state, p).length >= 6 && state.players[p].coreLost === 0,
  },
  {
    id: 'stack',
    title: 'حشد',
    text: 'أنهِ دورك بقطعتين على لوح واحد تملكه.',
    done: (state, p) => {
      for (let r = 0; r < SIZE; r += 1) {
        for (let c = 0; c < SIZE; c += 1) {
          if (state.tiles[r][c].o === p && ownPiecesAt(state, r, c, p).length >= 2) return true;
        }
      }
      return false;
    },
  },
];

export const QUESTS_BY_ID = Object.fromEntries(QUESTS.map((quest) => [quest.id, quest]));

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const A = require('../ai.js');

// Deterministic PRNG (mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Diverse opening book positions (each played from both sides to eliminate first-move bias)
const OPENINGS = [
  [],
  ['e2', 'e8'],
  ['e2', 'e8', 'e3', 'e7'],
  ['c3h', 'e8'],
  ['e2', 'd7h'],
  ['e2', 'e8', 'd2v', 'f7v'],
  ['e2', 'e8', 'd3h', 'e7'],
  ['e2', 'e8', 'e3', 'f7h'],
  ['d1', 'f9'],
  ['f1', 'd9']
];

function stateFromOpening(moves) {
  let s = E.createInitialState();
  for (const mStr of moves) {
    s = E.applyMove(s, E.strToMove(mStr));
  }
  return s;
}

function playMatch(startState, lvW, lvB, rng) {
  let s = E.cloneState(startState);
  const latencies = { [lvW]: [], [lvB]: [] };
  const maxPlies = 130;

  for (let ply = 0; ply < maxPlies && !s.winner; ply++) {
    const lv = s.turn === E.W ? lvW : lvB;
    const t0 = performance.now();
    const mv = A.chooseMove(s, lv, rng);
    const dt = performance.now() - t0;
    latencies[lv].push(dt);
    if (!mv) break;
    s = E.applyMove(s, mv);
  }

  let winner = s.winner;
  if (!winner) {
    // Adjudicate unfinished games by shortest path + remaining wall tiebreak
    const dW = E.shortestPathDist(s, E.W);
    const dB = E.shortestPathDist(s, E.B);
    const scoreW = (dB - dW) * 10 + (s.wallsLeft[0] - s.wallsLeft[1]) * 4;
    if (scoreW > 0) winner = E.W;
    else if (scoreW < 0) winner = E.B;
    else winner = 'draw';
  }
  return { winner, latencies };
}

function p95(arr) {
  if (!arr.length) return 0;
  const sorted = arr.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

// 1. Tactical guard check (L3-L6 0% missed 1-move win & 0% missed 1-move defense)
const TACTIC_WINS = [
  'e8 e2 3 3 h:- v:- w',
  'e7 e8 3 3 h:- v:- w',
  'e8 e9 3 3 h:- v:- w',
  'a8 i2 2 2 h:- v:- w',
  'e8 e2 3 3 h:- v:- b',
  'e3 e2 3 3 h:- v:- b'
];

const TACTIC_DEFS = [
  'e5 e2 2 0 h:- v:- w',
  'c5 e2 3 1 h:- v:- w',
  'e5 b2 2 0 h:- v:- w',
  'e8 e5 0 2 h:- v:- b',
  'b8 e5 0 2 h:- v:- b'
];

let tacticFails = 0;
for (let lv = 3; lv <= 6; lv++) {
  const rng = makeRng(100 + lv);
  for (const q of TACTIC_WINS) {
    const s = E.fromQFEN(q);
    const mv = A.chooseMove(s, lv, rng);
    const goal = E.goalRow(s.turn);
    if (!mv || mv.type !== 'm' || mv.r !== goal) {
      tacticFails++;
      console.error(`Tactic WIN miss at Lv.${lv} on ${q}: played ${E.moveToStr(mv)}`);
    }
  }
  for (const q of TACTIC_DEFS) {
    const s = E.fromQFEN(q);
    const mv = A.chooseMove(s, lv, rng);
    const next = mv ? E.applyMove(s, mv) : null;
    if (!next || A.findOneMoveWin(next, E.opponent(s.turn))) {
      tacticFails++;
      console.error(`Tactic DEF miss at Lv.${lv} on ${q}: played ${E.moveToStr(mv)}`);
    }
  }
}

// 2. Determinism check for L4-L6 (5 repeats on 4 positions must be 100% identical)
const DET_POS = [
  E.toQFEN(E.createInitialState()),
  'e3 e7 8 8 h:c3,f3 v:- w',
  'e5 e6 5 5 h:d6 v:c5 b',
  'd6 f4 3 4 h:c5,e3 v:f5 w'
];
let detFails = 0;
for (let lv = 4; lv <= 6; lv++) {
  for (const q of DET_POS) {
    const s = E.fromQFEN(q);
    const first = E.moveToStr(A.chooseMove(s, lv));
    for (let r = 0; r < 4; r++) {
      const again = E.moveToStr(A.chooseMove(s, lv));
      if (again !== first) {
        detFails++;
        console.error(`Determinism fail Lv.${lv} on ${q}: ${first} vs ${again}`);
      }
    }
  }
}

// 3. Adjacent level ladder matches (20 games per pair: 10 openings x 2 colors)
const allLatencies = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
const ladderResults = [];

for (let hi = 2; hi <= 6; hi++) {
  const lo = hi - 1;
  const rng = makeRng(202600 + hi * 17);
  let hiScore = 0;
  let total = 0;

  for (let i = 0; i < OPENINGS.length; i++) {
    const s0 = stateFromOpening(OPENINGS[i]);
    // Game A: hi as White, lo as Black
    const rA = playMatch(s0, hi, lo, rng);
    allLatencies[hi].push(...rA.latencies[hi]);
    allLatencies[lo].push(...rA.latencies[lo]);
    if (rA.winner === E.W) hiScore += 1;
    else if (rA.winner === 'draw') hiScore += 0.5;
    total++;

    // Game B: lo as White, hi as Black
    const rB = playMatch(s0, lo, hi, rng);
    allLatencies[hi].push(...rB.latencies[hi]);
    allLatencies[lo].push(...rB.latencies[lo]);
    if (rB.winner === E.B) hiScore += 1;
    else if (rB.winner === 'draw') hiScore += 0.5;
    total++;
  }

  const winPct = Math.round((hiScore / total) * 1000) / 10;
  const pass = winPct >= 65 && winPct <= 92;
  ladderResults.push({ pair: `L${hi} vs L${lo}`, hiScore, total, winPct, pass });
}

const latencySummary = {};
let latFails = 0;
for (let lv = 1; lv <= 6; lv++) {
  const v = Math.round(p95(allLatencies[lv]) * 10) / 10;
  const limit = lv <= 5 ? 400 : 1000;
  const ok = v <= limit;
  if (!ok) latFails++;
  latencySummary[`L${lv}`] = { p95Ms: v, limitMs: limit, ok };
}

const ladderFails = ladderResults.filter(r => !r.pass).length;
const report = {
  tacticMisses: tacticFails,
  determinismFails: detFails,
  ladderResults,
  latencySummary,
  overallPass: tacticFails === 0 && detFails === 0 && ladderFails === 0 && latFails === 0
};

console.log(JSON.stringify(report, null, 2));
if (!report.overallPass) process.exit(1);

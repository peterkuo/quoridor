import assert from 'node:assert/strict';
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

// =========================================================================
// 1. Independent Reference Model (zero shared logic with engine.js)
// =========================================================================
class ReferenceQuoridor {
  constructor() {
    this.pawns = [[8, 4], [0, 4]]; // [r, c]
    this.wallsLeft = [10, 10];
    this.h = new Set(); // "wr,wc"
    this.v = new Set(); // "wr,wc"
    this.turn = 0; // 0=W, 1=B
    this.winner = null;
  }

  hasWallBetween(r1, c1, r2, c2) {
    if (r2 < 0 || r2 > 8 || c2 < 0 || c2 > 8) return true;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return true;
    if (r1 !== r2) {
      const wr = Math.min(r1, r2);
      return this.h.has(`${wr},${c1}`) || this.h.has(`${wr},${c1 - 1}`);
    } else {
      const wc = Math.min(c1, c2);
      return this.v.has(`${r1},${wc}`) || this.v.has(`${r1 - 1},${wc}`);
    }
  }

  bfsReachable(side) {
    const goal = side === 0 ? 0 : 8;
    const [sr, sc] = this.pawns[side];
    if (sr === goal) return 0;
    const q = [[sr, sc, 0]];
    const seen = new Set([`${sr},${sc}`]);
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    while (q.length) {
      const [r, c, d] = q.shift();
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (this.hasWallBetween(r, c, nr, nc)) continue;
        if (nr === goal) return d + 1;
        const k = `${nr},${nc}`;
        if (!seen.has(k)) {
          seen.add(k);
          q.push([nr, nc, d + 1]);
        }
      }
    }
    return -1;
  }

  legalPawnMoves() {
    if (this.winner !== null) return [];
    const [r, c] = this.pawns[this.turn];
    const [or, oc] = this.pawns[1 - this.turn];
    const out = [];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (this.hasWallBetween(r, c, nr, nc)) continue;
      if (nr !== or || nc !== oc) {
        out.push(`${nr},${nc}`);
      } else {
        const jr = or + dr, jc = oc + dc;
        if (!this.hasWallBetween(or, oc, jr, jc)) {
          out.push(`${jr},${jc}`);
        } else {
          for (const [sdr, sdc] of [[-dc, dr], [dc, -dr]]) {
            const sr = or + sdr, sc = oc + sdc;
            if (!this.hasWallBetween(or, oc, sr, sc)) out.push(`${sr},${sc}`);
          }
        }
      }
    }
    return out.sort();
  }

  canPlaceWall(o, wr, wc) {
    if (this.winner !== null) return false;
    if (this.wallsLeft[this.turn] <= 0) return false;
    if (wr < 0 || wr > 7 || wc < 0 || wc > 7) return false;
    const key = `${wr},${wc}`;
    if (this.h.has(key) || this.v.has(key)) return false;
    if (o === 'h' && (this.h.has(`${wr},${wc - 1}`) || this.h.has(`${wr},${wc + 1}`))) return false;
    if (o === 'v' && (this.v.has(`${wr - 1},${wc}`) || this.v.has(`${wr + 1},${wc}`))) return false;
    const set = o === 'h' ? this.h : this.v;
    set.add(key);
    const ok = this.bfsReachable(0) >= 0 && this.bfsReachable(1) >= 0;
    set.delete(key);
    return ok;
  }

  apply(move) {
    if (move.type === 'm') {
      this.pawns[this.turn] = [move.r, move.c];
      if ((this.turn === 0 && move.r === 0) || (this.turn === 1 && move.r === 8)) {
        this.winner = this.turn;
      }
    } else {
      const set = move.o === 'h' ? this.h : this.v;
      set.add(`${move.wr},${move.wc}`);
      this.wallsLeft[this.turn]--;
    }
    this.turn = 1 - this.turn;
  }
}

export function runAllAudits(verbose = true) {
  const rng = makeRng(20261225);

  // --- Stage 1: Differential testing (1,200 random games, ~40,000+ plies) ---
  let totalGames = 0;
  let totalPlies = 0;
  let wallChecks = 0;
  let blockedPathRejects = 0;
  let diagonalJumpCount = 0;

  for (let g = 0; g < 1200; g++) {
    const ref = new ReferenceQuoridor();
    let st = E.createInitialState();
    for (let ply = 0; ply < 70 && !st.winner; ply++) {
      // Compare pawn moves 100%
      const engPawns = E.getLegalPawnMoves(st).map(m => `${m.r},${m.c}`).sort();
      const refPawns = ref.legalPawnMoves();
      assert.deepEqual(engPawns, refPawns, `Pawn moves mismatch at game ${g} ply ${ply}`);

      // Track diagonal jumps
      const meIdx = E.sideIndex(st.turn);
      for (const m of E.getLegalPawnMoves(st)) {
        if (Math.abs(m.r - st.pos[meIdx].r) === 1 && Math.abs(m.c - st.pos[meIdx].c) === 1) {
          diagonalJumpCount++;
        }
      }

      // Compare shortest path distances
      assert.equal(E.shortestPathDist(st, E.W), ref.bfsReachable(0));
      assert.equal(E.shortestPathDist(st, E.B), ref.bfsReachable(1));

      // Sample 12 random wall coordinates every ply for differential wall legality
      const legalSampleWalls = [];
      for (let k = 0; k < 12; k++) {
        const o = rng() < 0.5 ? 'h' : 'v';
        const wr = Math.floor(rng() * 8);
        const wc = Math.floor(rng() * 8);
        const engOk = E.isLegalWall(st, o, wr, wc);
        const refOk = ref.canPlaceWall(o, wr, wc);
        assert.equal(engOk, refOk, `Wall legality mismatch ${o}@(${wr},${wc}) game ${g} ply ${ply}`);
        wallChecks++;
        if (!engOk && E.checkWallReason(st, o, wr, wc) === 'blocksPath') blockedPathRejects++;
        if (engOk) legalSampleWalls.push({ type: 'w', o, wr, wc });
      }

      // Choose next move (mix of pawns and legal walls)
      const pMoves = E.getLegalPawnMoves(st);
      let chosen;
      if (legalSampleWalls.length > 0 && rng() < 0.42) {
        chosen = legalSampleWalls[Math.floor(rng() * legalSampleWalls.length)];
      } else {
        chosen = pMoves[Math.floor(rng() * pMoves.length)];
      }

      // Verify in-place make/undo symmetry & Zobrist hash conservation
      const beforeQfen = E.toQFEN(st);
      const beforeHash = st.hash;
      const rec = E.makeMoveInPlace(st, chosen);
      assert.equal(st.hash, E.computeHash(st), 'Incremental Zobrist hash mismatch after makeMove');
      E.undoMoveInPlace(st, rec);
      assert.equal(E.toQFEN(st), beforeQfen, 'Undo failed to restore QFEN');
      assert.equal(st.hash, beforeHash, 'Undo failed to restore Zobrist hash');

      st = E.applyMove(st, chosen);
      assert.ok(st, 'applyMove returned null for legal move');
      ref.apply(chosen);
      totalPlies++;
    }
    if (st.winner) {
      assert.equal(E.getLegalMoves(st).length, 0, 'Terminal state must lock out further moves');
    }
    totalGames++;
  }

  // --- Stage 2: Property-Based Invariants & Symmetry ---
  // 2a. Explicit BFS path-blocking trap test (corner corridor a1-a2 sealed by a2h without any overlap)
  const uTrap = E.fromQFEN('a1 e9 10 10 h:- v:a1 w');
  assert.ok(uTrap);
  assert.equal(E.checkWallReason(uTrap, 'h', 6, 0), 'blocksPath', 'Closing the corridor around a1-a2 must be rejected by BFS');
  assert.equal(E.isLegalWall(uTrap, 'h', 6, 0), false);

  // 2b. Crossing & overlapping wall rejection
  const crossState = E.fromQFEN('e1 e9 10 10 h:d4 v:- w');
  assert.equal(E.checkWallReason(crossState, 'v', 4, 3), 'overlap', 'Crossing vertical wall at d4v must be rejected');
  assert.equal(E.checkWallReason(crossState, 'h', 4, 2), 'overlap', 'Left-overlapping c4h must be rejected');
  assert.equal(E.checkWallReason(crossState, 'h', 4, 4), 'overlap', 'Right-overlapping e4h must be rejected');
  assert.equal(E.isLegalWall(crossState, 'h', 4, 5), true, 'Non-overlapping f4h must be legal');

  // 2c. Diagonal jump when wall behind opponent & when opponent is at board edge
  const diagWallState = E.fromQFEN('e5 e6 5 5 h:d6 v:- w');
  const diagMoves = E.getLegalPawnMoves(diagWallState).map(m => E.moveToStr(m)).sort();
  assert.ok(diagMoves.includes('d6') && diagMoves.includes('f6') && !diagMoves.includes('e7'),
    'Must allow diagonal jumps d6/f6 and disallow straight jump e7 when wall blocks behind');

  const diagEdgeState = E.fromQFEN('e8 e9 5 5 h:- v:- w');
  const edgeMoves = E.getLegalPawnMoves(diagEdgeState).map(m => E.moveToStr(m)).sort();
  assert.ok(edgeMoves.includes('d9') && edgeMoves.includes('f9'),
    'Must allow diagonal jump onto goal row when opponent is on board edge');

  // 2d. Horizontal mirror symmetry on 50 random positions
  for (let i = 0; i < 50; i++) {
    let s = E.createInitialState();
    for (let k = 0; k < 10 && !s.winner; k++) {
      const mvs = E.getLegalPawnMoves(s);
      s = E.applyMove(s, mvs[Math.floor(rng() * mvs.length)]);
    }
    const ms = E.mirrorStateH(s);
    assert.equal(E.shortestPathDist(s, E.W), E.shortestPathDist(ms, E.W));
    assert.equal(E.shortestPathDist(s, E.B), E.shortestPathDist(ms, E.B));
    const p1 = E.getLegalPawnMoves(s).map(m => E.moveToStr(E.mirrorMoveH(m))).sort();
    const p2 = E.getLegalPawnMoves(ms).map(m => E.moveToStr(m)).sort();
    assert.deepEqual(p1, p2, 'Mirrored pawn moves must match exactly');
  }

  // 2e. QFEN and MoveList round-trip
  const sampleMoves = ['e2', 'e8', 'c3h', 'f7v', 'e3', 'e7'];
  let cur = E.createInitialState();
  const parsedMoves = [];
  for (const ms of sampleMoves) {
    const m = E.strToMove(ms);
    cur = E.applyMove(cur, m);
    parsedMoves.push(m);
  }
  const qfenStr = E.toQFEN(cur);
  const restoredQfen = E.fromQFEN(qfenStr);
  assert.equal(E.toQFEN(restoredQfen), qfenStr);
  const textRecord = E.formatMoveList(parsedMoves);
  const parsedRec = E.parseMoveList(textRecord);
  assert.ok(parsedRec && parsedRec.moves.length === sampleMoves.length);

  // --- Stage 3: AI Tactical Regression & Opponent-Level Eval ---
  // 3a. Immediate 1-move win (straight step, straight jump, diagonal jump)
  const winCases = [
    E.fromQFEN('e8 e2 3 3 h:- v:- w'),
    E.fromQFEN('e7 e8 3 3 h:- v:- w'), // straight jump to e9!
    E.fromQFEN('e8 e9 3 3 h:- v:- w')  // diagonal jump to d9/f9!
  ];
  for (const stWin of winCases) {
    for (let lv = 3; lv <= 6; lv++) {
      const mv = A.chooseMove(stWin, lv);
      assert.ok(mv && mv.type === 'm' && mv.r === 0, `Lv.${lv} missed 1-move win on ${E.toQFEN(stWin)}`);
    }
  }

  // 3b. Immediate 1-move defense (opponent is 1 step from goal, we must block with a wall)
  const defState = E.fromQFEN('e5 e2 2 0 h:- v:- w');
  for (let lv = 3; lv <= 6; lv++) {
    const mv = A.chooseMove(defState, lv);
    assert.ok(mv, `Lv.${lv} returned null`);
    const next = E.applyMove(defState, mv);
    assert.equal(A.findOneMoveWin(next, E.B), null, `Lv.${lv} failed to block opponent 1-move win (played ${E.moveToStr(mv)})`);
  }

  // 3c. Zero-wall exact endgame solver
  const raceWin = E.fromQFEN('e7 e3 0 0 h:- v:- w');
  const raceEv = A.evaluatePosition(raceWin, { profile: 'deep' });
  assert.equal(raceEv.exact, true, 'Zero-wall endgame must be solved exactly');
  assert.ok(raceEv.score > 90000 && raceEv.mateIn > 0, 'White must have forced win in zero-wall race');

  // 3d. Opponent-level win probability monotonicity without masking forced loss
  const initEvL1 = A.evaluatePosition(E.createInitialState(), { opponentLevel: 1 });
  const initEvL6 = A.evaluatePosition(E.createInitialState(), { opponentLevel: 6 });
  assert.ok(initEvL1.whiteWinProb > initEvL6.whiteWinProb + 0.15, 'Lv.1 expected win prob must exceed Lv.6');

  const forcedLoss = E.fromQFEN('e3 e2 0 0 h:- v:- w');
  const lossEvL1 = A.evaluatePosition(forcedLoss, { opponentLevel: 1 });
  assert.ok(lossEvL1.whiteWinProb < 0.05, 'Forced loss must never be masked even against Lv.1');

  if (verbose) {
    console.log(JSON.stringify({
      differential: { totalGames, totalPlies, wallChecks, blockedPathRejects, diagonalJumpCount },
      invariants: 'PASS',
      tactics: 'PASS'
    }, null, 2));
  }
  return { totalGames, totalPlies, wallChecks, blockedPathRejects, diagonalJumpCount };
}

if (process.argv[1] && import.meta.url.endsWith('audit-engine.mjs')) {
  runAllAudits(true);
}

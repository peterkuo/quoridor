import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const engineSrc = readFileSync(new URL('../engine.js', import.meta.url), 'utf8');
const aiSrc = readFileSync(new URL('../ai.js', import.meta.url), 'utf8');

function loadIsolated(eCode, aCode) {
  const ctx = {
    Uint8Array, Uint32Array, Int8Array, Int16Array, Int32Array, Math, Date, Number, String, Array, Object, Set, Map, Boolean
  };
  runInNewContext(eCode + '\nthis.QuoridorEngine = QuoridorEngine;\n' + aCode + '\nthis.QuoridorAI = QuoridorAI;', ctx);
  return { E: ctx.QuoridorEngine, A: ctx.QuoridorAI };
}

function runKillChecks(E, A) {
  // 1. BFS path blocking check (sealing corner corridor a1-a2 with a2h = wr:6, wc:0)
  const uTrap = E.fromQFEN('a1 e9 10 10 h:- v:a1 w');
  assert.equal(E.isLegalWall(uTrap, 'h', 6, 0), false, 'BFS path block');

  // 2. Crossing wall check
  const cross = E.fromQFEN('e1 e9 10 10 h:d4 v:- w');
  assert.equal(E.isLegalWall(cross, 'v', 4, 3), false, 'Cross wall');

  // 3. Horizontal overlap check
  assert.equal(E.isLegalWall(cross, 'h', 4, 2), false, 'H overlap left');
  assert.equal(E.isLegalWall(cross, 'h', 4, 4), false, 'H overlap right');

  // 4. Vertical overlap check
  const vCross = E.fromQFEN('e1 e9 10 10 h:- v:d4 w');
  assert.equal(E.isLegalWall(vCross, 'v', 3, 3), false, 'V overlap up');
  assert.equal(E.isLegalWall(vCross, 'v', 5, 3), false, 'V overlap down');

  // 5. Face-to-face straight jump
  const face = E.fromQFEN('e5 e6 5 5 h:- v:- w');
  const faceMoves = E.getLegalPawnMoves(face).map(m => E.moveToStr(m));
  assert.ok(faceMoves.includes('e7'), 'Straight jump');

  // 6. Diagonal jump behind wall
  const diagW = E.fromQFEN('e5 e6 5 5 h:d6 v:- w');
  const diagWMoves = E.getLegalPawnMoves(diagW).map(m => E.moveToStr(m));
  assert.ok(diagWMoves.includes('d6') && diagWMoves.includes('f6') && !diagWMoves.includes('e7'), 'Diagonal jump wall');

  // 7. Diagonal jump at board edge
  const diagE = E.fromQFEN('e8 e9 5 5 h:- v:- w');
  const diagEMoves = E.getLegalPawnMoves(diagE).map(m => E.moveToStr(m));
  assert.ok(diagEMoves.includes('d9') && diagEMoves.includes('f9'), 'Diagonal jump edge');

  // 8. Wall count decrement & zero-wall block
  const s0 = E.createInitialState();
  const s1 = E.applyMove(s0, { type: 'w', o: 'h', wr: 4, wc: 3 });
  assert.equal(s1.wallsLeft[0], 9, 'Wall count decrement');
  const noW = E.fromQFEN('e1 e9 0 10 h:- v:- w');
  assert.equal(E.isLegalWall(noW, 'h', 4, 3), false, 'Zero walls left');

  // 9. Winner detection & terminal lock
  const nearWin = E.fromQFEN('e8 e2 3 3 h:- v:- w');
  const won = E.applyMove(nearWin, { type: 'm', r: 0, c: 4 });
  assert.equal(won.winner, 'w', 'Winner detection');
  assert.equal(E.getLegalMoves(won).length, 0, 'Terminal lock');

  // 10. Zobrist hash consistency on make/undo
  const stH = E.createInitialState();
  const h0 = stH.hash;
  const rec = E.makeMoveInPlace(stH, { type: 'm', r: 7, c: 4 });
  assert.equal(stH.hash, E.computeHash(stH), 'Zobrist make');
  E.undoMoveInPlace(stH, rec);
  assert.equal(stH.hash, h0, 'Zobrist undo');

  // 11. AI 1-move win & static distance evaluation
  const winMove = A.chooseMove(nearWin, 4);
  assert.ok(winMove && winMove.type === 'm' && winMove.r === 0, 'AI 1-move win');
  const advPos = E.fromQFEN('e7 e8 5 5 h:- v:- w');
  assert.ok(A.evaluateStatic(advPos) > 200, 'White closer to goal must evaluate positively');

  // 12. AI 1-move defense guard & exact zero-wall solver (beyond depth-5 horizon)
  const defState = E.fromQFEN('e5 e2 2 0 h:- v:- w');
  const defMove = A.chooseMove(defState, 4);
  const afterDef = E.applyMove(defState, defMove);
  assert.equal(A.findOneMoveWin(afterDef, 'b'), null, 'AI 1-move defense');
  const exactWin = E.fromQFEN('e4 e7 0 0 h:- v:- w');
  const exactEv = A.evaluatePosition(exactWin, { profile: 'fast' });
  assert.equal(exactEv.exact, true, 'Zero-wall exact endgame solver must solve deep races');
}

const MUTANTS = [
  { id: 'M01_disable_bfs_block_check', target: 'engine', from: 'const okB = okW && shortestPathDist(state, B) >= 0;', to: 'const okB = true;' },
  { id: 'M02_disable_cross_wall_check', target: 'engine', from: 'if (state.hWalls[idx] || state.vWalls[idx]) return false;', to: 'if (false) return false;' },
  { id: 'M03_disable_h_overlap', target: 'engine', from: 'if (wc > 0 && state.hWalls[idx - 1]) return false;', to: 'if (false) return false;' },
  { id: 'M04_disable_v_overlap', target: 'engine', from: 'if (wr > 0 && state.vWalls[idx - 8]) return false;', to: 'if (false) return false;' },
  { id: 'M05_disable_straight_jump', target: 'engine', from: 'moves.push({ type: \'m\', r: or + dr, c: oc + dc });', to: '/* mutated */' },
  { id: 'M06_disable_diagonal_jump', target: 'engine', from: 'moves.push({ type: \'m\', r: or + sdr, c: oc + sdc });', to: '/* mutated */' },
  { id: 'M07_disable_wall_count_check', target: 'engine', from: 'if (state.wallsLeft[idx] <= 0) return false;', to: 'if (false) return false;' },
  { id: 'M08_disable_wall_decrement', target: 'engine', from: 'state.wallsLeft[meIdx] = oldWalls - 1;', to: 'state.wallsLeft[meIdx] = oldWalls;' },
  { id: 'M09_disable_winner_detect', target: 'engine', from: 'state.winner = prevTurn;', to: 'state.winner = null;' },
  { id: 'M10_corrupt_zobrist_turn', target: 'engine', from: 'state.hash = (state.hash ^ zP[prevR * 9 + prevC] ^ zP[move.r * 9 + move.c] ^ ZOBRIST.turnB) >>> 0;', to: 'state.hash = state.hash >>> 0;' },
  { id: 'M11_invert_ai_distance_eval', target: 'ai', from: 'let score = (oppDist - myDist) * 130 + 42;', to: 'let score = (myDist - oppDist) * 130 + 42;' },
  { id: 'M12_disable_exact_endgame_solver', target: 'ai', from: 'if (work.wallsLeft[0] === 0 && work.wallsLeft[1] === 0) {', to: 'if (false) {' }
];

// Baseline must pass first
const base = loadIsolated(engineSrc, aiSrc);
runKillChecks(base.E, base.A);

let killed = 0;
const survived = [];

for (const m of MUTANTS) {
  let eCode = engineSrc;
  let aCode = aiSrc;
  if (m.target === 'engine') {
    assert.ok(eCode.includes(m.from), `Mutant anchor missing in engine.js: ${m.id}`);
    eCode = eCode.replace(m.from, m.to);
  } else {
    assert.ok(aCode.includes(m.from), `Mutant anchor missing in ai.js: ${m.id}`);
    aCode = aCode.replace(m.from, m.to);
  }
  let isKilled = false;
  try {
    const iso = loadIsolated(eCode, aCode);
    runKillChecks(iso.E, iso.A);
  } catch {
    isKilled = true;
  }
  if (isKilled) killed++;
  else survived.push(m.id);
}

console.log(`Mutation Testing: ${killed}/${MUTANTS.length} KILLED (${Math.round(killed * 100 / MUTANTS.length)}%)`);
if (survived.length) {
  console.error('SURVIVED:', survived);
  process.exit(1);
}

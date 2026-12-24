import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const P = require('../pvp.js');
const E = require('../engine.js');

// Stage 5: P2P Fault Injection & Protocol Validation
// 1. Room code generation & sanitization
for (let i = 0; i < 50; i++) {
  const code = P.generateRoomCode();
  assert.match(code, /^\d{4}$/);
}
assert.equal(P.sanitizeRoomCode('ab12-34cd5678'), '123456');
assert.equal(P.sanitizeRoomCode(''), '');

// 2. Invalid room code rejected cleanly without throwing
let lastStatus = null;
const badSess = P.joinRoom('quoridor', '12', {
  onStatus: (s, d) => { lastStatus = { s, d }; }
});
assert.equal(lastStatus.s, 'error');
assert.equal(lastStatus.d, 'invalidCode');
assert.equal(badSess.send({ type: 'move' }), false);

// 3. Rules normalization & assist permission matrix
assert.deepEqual(P.normalizeRules(null), { undo: 'consent', assist: 'off', assistCap: 3 });
assert.deepEqual(P.normalizeRules({ assist: 'both', assistCap: 99 }), { undo: 'consent', assist: 'both', assistCap: 6 });
assert.deepEqual(P.normalizeRules({ assist: 'red', assistCap: 0 }), { undo: 'consent', assist: 'red', assistCap: 1 });
assert.deepEqual(P.normalizeRules({ assist: 'injected', assistCap: 'NaN' }), { undo: 'consent', assist: 'off', assistCap: 3 });

assert.equal(P.canUseAssist({ assist: 'off' }, 'w'), false);
assert.equal(P.canUseAssist({ assist: 'both' }, 'w'), true);
assert.equal(P.canUseAssist({ assist: 'both' }, 'b'), true);
assert.equal(P.canUseAssist({ assist: 'red' }, 'w'), true);
assert.equal(P.canUseAssist({ assist: 'red' }, 'b'), false);
assert.equal(P.canUseAssist({ assist: 'black' }, 'b'), true);
assert.equal(P.canUseAssist({ assist: 'black' }, 'w'), false);

// 4. Packet fault injection against engine state machine (duplicate, out-of-order, illegal move, tampered QFEN)
let st = E.createInitialState();
const valid1 = E.strToMove('e2');
st = E.applyMove(st, valid1);
assert.ok(st);

// Duplicate / replay of same move when it's opponent's turn must be rejected
assert.equal(E.applyMove(st, valid1), null, 'Duplicate/replayed move must be rejected');

// Out-of-bounds / malformed move strings must return null
for (const bad of ['', 'z9', 'e0', 'e10', 'i8h', 'a9v', 'e4x', '__proto__']) {
  assert.equal(E.strToMove(bad), null, `Malformed move ${bad} must be rejected`);
}

// Tampered QFEN (sealed pawn or overlapping walls or identical pawn squares) must be rejected
for (const badQfen of [
  'e5 e5 10 10 h:- v:- w',
  'e1 e9 11 10 h:- v:- w',
  'e1 e9 10 10 h:d4,e4 v:- w',
  'e1 e9 10 10 h:d4 v:d4 w',
  'e1 e9 10 10 h:e1 v:d1,e1 w'
]) {
  assert.equal(E.fromQFEN(badQfen), null, `Tampered QFEN must be rejected: ${badQfen}`);
}

console.log('P2P Fault Injection & Protocol Audit: PASS');

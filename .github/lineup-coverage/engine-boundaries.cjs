const assert = require('node:assert/strict');
const test = require('node:test');
const E = require('../../engine.js');

test('invalid clues and exhausted questions cannot invent a candidate', () => {
  assert.throws(() => E.narrow([0,1], 'missing', true), /Invalid answer/);
  assert.throws(() => E.narrow([0,1], 'hat', 'false'), /Invalid answer/);
  assert.throws(() => E.chooseAction({ candidates: [], asked: [] }), /No candidates/);
  const asked=E.questions.map(q=>q.id);
  assert.deepEqual(E.chooseAction({candidates:[1,0],asked}), {type:'guess',id:1});
});
test('invalid player choices leave the current investigation untouched', () => {
  const match=E.createMatch(23,{random:()=>0});
  const original=match.view();
  assert.equal(match.guess(-1),false);
  assert.equal(match.guess(1.5),false);
  assert.equal(match.guess(24),false);
  assert.equal(match.ask('not-a-question'),false);
  assert.deepEqual(match.view(),original);
  assert.throws(()=>E.createMatch(0,{random:()=>-.01}),/Invalid random source/);
});

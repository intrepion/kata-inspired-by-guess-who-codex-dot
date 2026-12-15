'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),E=require('../engine.js');
test('24 original neighbors have unique names and observable trait signatures',()=>{assert.equal(E.people.length,24);assert.equal(new Set(E.people.map(p=>p.name)).size,24);assert.equal(new Set(E.people.map(p=>E.questions.map(q=>q.test(p)).join(','))).size,24);for(const q of E.questions){const n=E.people.filter(q.test).length;assert.ok(n>0&&n<24);}});
test('fixed example answers and elimination agree with illustrated Alba and Bram',()=>{assert.deepEqual(E.questions.map(q=>q.test(E.people[0])),[true,false,false,false,false,false,false,false,false]);assert.deepEqual(E.questions.map(q=>q.test(E.people[1])),[false,true,false,false,true,false,false,false,false]);assert.deepEqual(E.narrow([0,1,2,3],'hat',true),[1,3]);});
test('invalid secret and random source rejected',()=>{for(const n of [-1,24,1.5,null])assert.throws(()=>E.createMatch(n));assert.throws(()=>E.createMatch(0,{random:()=>1}));});
test('one question per turn; repeats and out of turn guesses cannot advance',()=>{const m=E.createMatch(0,{random:()=>0});assert.equal(m.ask('invalid'),false);assert.equal(m.ask('hat'),true);assert.equal(m.ask('glasses'),false);assert.equal(m.guess(0),false);assert.equal(m.view().history.length,1);assert.equal(m.computerTurn(),true);assert.equal(m.computerTurn(),false);assert.equal(m.ask('hat'),false);assert.equal(m.view().turn,2);});
test('correct final guess wins; wrong final guess loses; finished match is locked',()=>{for(const [guess,winner]of [[0,'player'],[1,'computer']]){const m=E.createMatch(23,{random:()=>0});assert.equal(m.guess(guess),true);assert.equal(m.view().winner,winner);assert.equal(m.view().rival,0);const before=m.view();assert.equal(m.ask('hat'),false);assert.equal(m.guess(0),false);assert.equal(m.computerTurn(),false);assert.deepEqual(m.view(),before);}});
test('concealed rival not in public view; views are defensive copies',()=>{const m=E.createMatch(0);assert.ok(!('rival' in m.view()));m.ask('hat');const v=m.view();v.asked.length=0;v.history[0].text='tamper';v.evidence[0].answer='tamper';assert.equal(m.view().asked.length,1);assert.notEqual(m.view().history[0].text,'tamper');assert.equal(typeof m.view().evidence[0].answer,'boolean');});
test('new games are independent of abandoned games',()=>{const old=E.createMatch(7);old.ask('hat');const fresh=E.createMatch(2);old.computerTurn();assert.equal(fresh.view().history.length,0);assert.equal(fresh.view().turn,1);});
test('AI decisions use only evidence; identical knowledge gives identical actions',()=>{const candidates=[0,4,8,12,16,20],asked=['hat','glasses'];const before=JSON.stringify({candidates,asked});assert.deepEqual(E.chooseAction({candidates,asked,secret:0}),E.chooseAction({candidates,asked,secret:23}));assert.equal(JSON.stringify({candidates,asked}),before);assert.deepEqual(E.chooseAction({candidates:[17],asked:[]}),{type:'guess',id:17});});
for(const secret of E.ids())test(`fair AI identifies ${E.people[secret].name} using truthful answers`,()=>{let candidates=E.ids(),asked=[];for(let turn=0;turn<10;turn++){const a=E.chooseAction({candidates,asked});if(a.type==='guess'){assert.equal(a.id,secret);return;}assert.ok(!asked.includes(a.qid));const q=E.questions.find(q=>q.id===a.qid),old=candidates.length;asked.push(a.qid);candidates=E.narrow(candidates,a.qid,q.test(E.people[secret]));assert.ok(candidates.includes(secret));assert.ok(candidates.length<old);}assert.fail('AI failed to terminate');});
test('576 complete matches: all secret pairs, truthful evidence, alternating turns, terminal winner',()=>{for(const own of E.ids())for(const rival of E.ids()){const m=E.createMatch(own,{random:()=> (rival+.1)/24});let candidates=E.ids(),asked=[];for(let t=0;t<15&&m.view().phase!=='over';t++){const a=E.chooseAction({candidates,asked});if(a.type==='guess')m.guess(a.id);else{assert.equal(m.ask(a.qid),true);const answer=m.view().evidence.at(-1).answer;assert.equal(answer,E.questions.find(q=>q.id===a.qid).test(E.people[rival]));asked.push(a.qid);candidates=E.narrow(candidates,a.qid,answer);m.computerTurn();}}assert.equal(m.view().phase,'over');assert.ok(['player','computer'].includes(m.view().winner));}});
test('AI wins when player spends turns on weak questions and computer starts',()=>{for(const own of E.ids()){const m=E.createMatch(own,{computerStarts:true,random:()=>0});m.computerTurn();for(const q of E.questions){if(m.view().phase==='over')break;m.ask(q.id);m.computerTurn();}assert.equal(m.view().winner,'computer');}});

test('clue filtering requires valid questions and Boolean answers',()=>{
 assert.throws(()=>E.narrow([0,1],'missing',true),/Invalid answer/);
 assert.throws(()=>E.narrow([0,1],'hat','yes'),/Invalid answer/);
 assert.throws(()=>E.chooseAction({candidates:[],asked:[]}),/No candidates/);
 assert.deepEqual(E.chooseAction({candidates:[5,9],asked:E.questions.map(q=>q.id)}),{type:'guess',id:5});
});

test('invalid guess IDs leave the board and evidence unchanged',()=>{
 const match=E.createMatch(4,{random:()=>0});
 const before=match.view();
 for(const value of [-1,24,0.25])assert.equal(match.guess(value),false);
 assert.deepEqual(match.view(),before);
});

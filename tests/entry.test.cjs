const {test}=require('node:test');
const assert=require('node:assert/strict');

test('actual board handlers allow earned clues, cancel a guess, then finish and replay',()=>{
 const nodes=new Map(),cards=new Map();
 let active; const documentHandlers={};
 class Element{
  constructor(id){this.id=id;this.dataset={};this.value='';this.listeners={};}
  set innerHTML(s){
   this.html=s;
   if(this.id==='question'){
    this.options=[...s.matchAll(/<option value="([^"]+)"/g)].map(([,value])=>({value}));
    this.value=this.options[0]?.value??'';
   }
  }
  get innerHTML(){return this.html??'';}
  querySelector(q){return card(Number(q.match(/data-id="(\d+)"/)?.[1]??0));}
  focus(){active=this;}
  closest(q){return q==='[data-id]'&&this.dataset.id!==undefined?this:null;}
  replaceChildren(){this.html='';}
  showModal(){this.open=true;}
  close(){this.open=false;this.listeners.close?.();}
  addEventListener(k,fn){this.listeners[k]=fn;}
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id);};
 const card=id=>{if(!cards.has(id)){const x=new Element('card:'+id);x.dataset.id=String(id);cards.set(id,x);}return cards.get(id);};
 const doc={get activeElement(){return active;},getElementById:get,querySelector:q=>q==='dialog[open]'?([...nodes.values()].find(x=>x.open)??null):null,querySelectorAll:()=>[],addEventListener(k,fn){documentHandlers[k]=fn}};
 const choose=id=>get('board').onclick({target:card(id)});
 const click=id=>get(id).onclick();
 const previous=Math.random;
 try{
  Math.random=()=>0;
  Object.assign(globalThis,{Element,HTMLElement:Element,document:doc,getComputedStyle:()=>({gridTemplateColumns:'1fr 1fr 1fr 1fr'}),Lantern:require('../engine.js')});
  require('../portraits.js');
  require('../game.js');
  click('start');
  assert.equal(get('start').disabled,true);
  choose(23); click('start');
  assert.match(get('secret-card').innerHTML,/YOUR SEALED SECRET/);
  const hat=get('question').options.find(o=>o.value==='hat');
  assert.ok(hat);
  get('question').value=hat.value;
  click('ask'); click('ask');
  assert.equal(get('clue-count').textContent,'1');
  click('tidy');
  assert.equal(get('remaining').textContent,'12');
  click('computer');
  assert.equal(get('clue-count').textContent,'2');
  choose(1);assert.equal(get('remaining').textContent,'13');
  choose(1);assert.equal(get('remaining').textContent,'12');
  click('restore');assert.equal(get('remaining').textContent,'24');
  click('guess-mode');
  documentHandlers.keydown({key:'Escape'});
  assert.equal(doc.activeElement,get('guess-mode'));
  let blocked=false;
  documentHandlers.keydown({key:'Enter',repeat:true,preventDefault(){blocked=true;}});
  assert.equal(blocked,true);
  click('guess-mode'); choose(1);
  assert.equal(get('guess-dialog').open,true);
  click('cancel-guess'); click('confirm-guess');
  assert.equal(get('guess-dialog').open,false);
  assert.equal(get('clue-count').textContent,'2');
  choose(0);click('confirm-guess');
  assert.match(get('status-label').textContent,/YOU WIN/);
  assert.match(get('outcome').innerHTML,/Alba/);
  click('replay');
  assert.equal(get('start').disabled,true);
  assert.match(get('phase').textContent,/CHOOSE/);

  // Keyboard navigation wraps at a board edge and an incorrect guess ends the new match.
  let prevented=false;
  card(23).focus();
  get('board').onkeydown({target:card(23),key:'ArrowRight',preventDefault(){prevented=true;}});
  assert.equal(prevented,true);
  assert.equal(doc.activeElement,card(0));
  choose(23);click('start');click('guess-mode');choose(1);click('confirm-guess');
  assert.match(get('status-label').textContent,/ARCHIVIST WINS/);
  const terminal=get('history').innerHTML;
  choose(2);click('ask');
  assert.equal(get('history').innerHTML,terminal);
  click('restart');
  assert.equal(get('restart-dialog').open,true);
  click('confirm-restart');
  assert.match(get('phase').textContent,/CHOOSE/);
 }finally{Math.random=previous;for(const k of ['Element','HTMLElement','document','getComputedStyle','Lantern','Portraits'])delete globalThis[k];}
});

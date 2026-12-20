import assert from 'node:assert/strict';
import {controls,actions} from '../settings.js';

const grid={children:[],replaceChildren(){this.children=[]},append(button){this.children.push(button)}};
const reset={},store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
globalThis.document={
  querySelector:id=>id==='#bindings'?grid:reset,querySelectorAll:()=>[],
  createElement:()=>({classList:{toggle(){}},append(){}})
};
function setup(){
  const events={};
  globalThis.window={addEventListener:(name,fn)=>events[name]=fn};
  const triggers=[];
  let playing=false;
  const input=controls(key=>triggers.push(key),()=>playing);
  const send=(code,repeat=false)=>events.keydown({code,repeat,preventDefault(){}});
  return {send,triggers,input,release:code=>events.keyup({code}),play:()=>playing=true};
}
let test=setup();
const codes=Object.keys(actions);
const custom=['KeyI','KeyK','KeyJ','KeyL','KeyZ','KeyX','KeyQ','KeyP'];
custom.forEach((code,i)=>{
  grid.children[i].onclick();test.send(code);
});
assert.deepEqual(test.triggers,[]);
test=setup();test.play();
for(const code of [...codes,'ArrowUp','ShiftRight'])test.send(code);
assert.equal(test.input.keys.size,0);
custom.forEach((code,i)=>{
  test.send(code);test.send(code,true);
  assert.deepEqual([...test.input.keys],[codes[i]]);
  test.release(code);assert.equal(test.input.keys.size,0);
});
assert.deepEqual(test.triggers,codes);
reset.onclick();
test.send('KeyW');test.send('ArrowUp');test.release('KeyW');
assert.ok(test.input.keys.has('KeyW'));
test.release('ArrowUp');assert.equal(test.input.keys.size,0);
grid.children[0].onclick();test.send('KeyS');
test.send('KeyW');assert.ok(test.input.keys.has('KeyS'));
test.input.clear();assert.equal(test.input.keys.size,0);
console.log('Eight bindings, persistence, repeats, aliases, reset and swaps OK');

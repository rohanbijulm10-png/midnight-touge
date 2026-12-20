// Run with Node 24. Use the same local import map as the browser.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
registerHooks({resolve(name,context,next){
  if(name==='three')return next(new URL('../vendor/three.module.min.js',import.meta.url).href,context);
  if(name.startsWith('three/addons/'))return next(new URL('../vendor/'+name.slice(13),import.meta.url).href,context);
  return next(name,context);
}});
// Only drawing is stubbed. Track geometry, vehicles and scoring run normally.
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.Path2D=class{};
const T=await import('three');
const {driver,step}=await import('../physics.js');
const {sample}=await import('../track.js');
const {race}=await import('../ai.js');
const {highway,highwayContact}=await import('../traffic.js');
const {effects}=await import('../effects.js');
const {createCar}=await import('../car.js');

for(const duel of [false,true]){
  const group=new T.Group(),d=driver(),event=race(group,d,duel);
  event.reset(d);
  const splits=[];
  let t=0;
  // A scripted driver follows the inside lane through all gates.
  for(let m=0;m<event.total+1;m+=.5){
    const p=sample(m,-5);
    d.pos.copy(p.pos);d.index=p.index;d.speed=32;d.heading=p.yaw;
    t+=1/64;
    event.tick(1/64,t,text=>splits.push(text));
    if(event.done)break;
  }
  assert.equal(event.done,true);
  assert.equal(splits.length,duel?4:12);
  assert.equal(event.order().length,duel?2:6);
  assert.ok(event.order().every(c=>c.distance>event.total*.55));
  assert.equal(event.me.time,t);
  console.log(duel?'Duel':'Circuit',event.order().map(c=>[c.name,Math.round(c.distance)]));
  event.reset(driver());
  assert.equal(event.me.distance,0);
  assert.ok(!event.done&&event.order().every(c=>!c.time));
}
const group=new T.Group(),traffic=highway(group);
const d=driver(),first=group.children[8];
function pass(speed,lateral){
  d.pos.copy(first.position);d.pos.x+=lateral;d.pos.z-=.05;d.speed=speed;
  traffic.tick(d,1/120,()=>{});
  d.pos.z=first.position.z-5;
  traffic.tick(d,1/120,()=>{});
}
pass(38,2.4);assert.equal(traffic.points,0);
traffic.reset();pass(40,2.4);assert.equal(traffic.points,125);
pass(40,2.4);assert.equal(traffic.passes,1);
traffic.reset();pass(41,.2);assert.equal(traffic.points,0);assert.ok(d.speed<20);
d.pos.z=-50000;traffic.tick(d,1/120,()=>{});
assert.ok(group.children.slice(0,8).some(g=>Math.abs(g.position.z-d.pos.z)<=32));
const car=createCar(group),fx=effects(group,car.root);
d.pos.x=0;d.speed=27;
for(let i=0;i<90;i++){
  step(d,new Set(['KeyW','Space','KeyA']),1/120,highwayContact);
  car.update(d,1/120);fx.update(d,1/120);
}
assert.ok(d.points>0);
fx.reset();
console.log('Traffic thresholds, recycling, collisions, drift effects OK');

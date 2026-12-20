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
const {cars,brands,edition}=await import('../carRoster.js');
const {economy}=await import('../economy.js');
const {race}=await import('../ai.js');
const {highway,highwayContact}=await import('../traffic.js');
const {effects}=await import('../effects.js');
const {createCar}=await import('../car.js');

const store=new Map();
globalThis.localStorage={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
const wallet=economy();
assert.equal(cars.length,51);
assert.equal(new Set(cars.map(c=>c.id)).size,51);
assert.deepEqual(brands.map(b=>cars.filter(c=>c.brand===b&&c.price).length),[7,7,6,7,6,6,6,5]);
for(const metric of ['speed','accel','grip','brake']){
  const factor=edition[metric]/Math.max(...cars.filter(c=>c.tier===4).map(c=>c[metric]));
  assert.ok(factor>1.08&&factor<1.1);
}
assert.equal(wallet.balance,15000);
assert.equal(wallet.equipped.id,'KAZE S15-R');
assert.ok(!wallet.buy(edition)&&!wallet.buy(cars[2]));
assert.ok(wallet.buy(cars[1])&&!wallet.buy(cars[1]));
wallet.equip(cars[1]);wallet.customize(cars[1],{glow:true,finish:'Matte'});
assert.equal(economy().balance,1000);
assert.ok(economy().style(economy().equipped).glow);
const demo=createCar(new T.Group());
for(const c of cars){
  demo.configure(c,wallet.style(c));
  demo.update(driver(c),.01);
  demo.root.updateMatrixWorld();
  demo.root.traverse(obj=>{
    if(!obj.isMesh)return;
    obj.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius)&&obj.matrixWorld.elements.every(Number.isFinite),c.id);
  });
}
assert.equal(wallet.settle({mode:'drift',player:{points:125}}).amount,250);
assert.equal(wallet.settle({mode:'highway',player:{pos:{z:-100}},traffic:{points:10}}).amount,180);
console.log('All 51 builds, starter, purchases, customization and performance ratios OK');

for(const duel of [false,true]){
  const group=new T.Group(),d=driver(),event=race(group,d,duel);
  event.reset(d);
  const splits=[];
  let t=0;
  // A scripted driver follows the inside lane through all gates.
  for(let m=0;m<event.total+1;m+=.5){
    const p=event.route.sample(m,duel?event.route.bounds(m).center:-5);
    d.pos.copy(p.pos);d.index=p.index;d.speed=32;d.heading=p.yaw;
    t+=1/64;
    event.tick(1/64,t,text=>splits.push(text));
    if(event.done)break;
  }
  assert.equal(event.done,true);
  assert.equal(splits.length,12);
  assert.equal(event.order().length,duel?2:6);
  assert.ok(event.order().every(c=>c.distance>event.total*.55));
  assert.equal(event.me.time,t);
  console.log(duel?'Duel':'Circuit',event.order().map(c=>[c.name,Math.round(c.distance)]));
  if(!duel)assert.equal(wallet.settle({mode:'race',race:event}).amount,85000);
  event.reset(driver());
  assert.equal(event.me.distance,0);
  assert.ok(!event.done&&event.order().every(c=>!c.time));
}
const me={};
const finish=won=>({mode:'boss',race:{done:true,me,order:()=>won?[me,{}]:[{},me]}});
wallet.settle(finish(false));assert.ok(!wallet.owns(edition));
const win=finish(true),before=wallet.balance;
wallet.settle(win);wallet.settle(win);
assert.equal(economy().balance,before+500000);
assert.ok(economy().owns(edition));
console.log('Boss defeat, one-time run settlement and persistent unlock OK');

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

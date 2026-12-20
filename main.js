import * as T from 'three';
import {createScene} from './scene.js';
import {createTrack} from './track.js';
import {createCar} from './car.js';
import {driver,step} from './physics.js';
import {engine} from './audio.js';
import {hud} from './hud.js';
import {effects} from './effects.js';

const world=createScene(),{scene,camera}=world;
createTrack(scene);
const car=createCar(scene),fx=effects(scene,car.root);
const audio=engine(),ui=hud(car,audio,world),keys=new Set();

// A session owns the drivers, rules and fixed-step updates for its mode.
function freeDrift(){
  const player=driver();
  return {player,tick(dt){step(player,keys,dt)}};
}
let session=freeDrift(),screen='title',hood=false,orbit=0,camYaw=0;
function change(next){
  screen=next;keys.clear();ui.show(next);
  if(next==='hud')audio.start();else audio.stop();
}
function start(){
  session=freeDrift();camYaw=0;hood=false;fx.reset();change('hud');
}
function menu(){
  session=freeDrift();fx.reset();change('title');
}
ui.bind(start,()=>change('hud'),menu);
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat&&screen!=='title'){
    change(screen==='hud'?'pause':'hud');return;
  }
  if(screen!=='hud')return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.code==='KeyC'&&!e.repeat)hood=!hood;
  keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(screen==='hud')change('pause')});

const target=new T.Vector3();
function view(d,dt){
  const w=innerWidth,h=innerHeight;
  if(screen==='title'){
    orbit+=dt*.19;
    const a=.84+.29*Math.sin(orbit),portrait=w<h;
    const distance=6.85*Math.max(1,1.57*h/w);
    camera.fov=44;
    camera.position.set(d.pos.x+Math.sin(a)*distance,1.68+.16*Math.sin(orbit),Math.cos(a)*distance);
    camera.lookAt(d.pos.x,1.03,0);
    camera.setViewOffset(w,h,portrait?0:-w*.195,portrait?-h*.195:0,w,h);
  }else{
    camera.clearViewOffset();
    camYaw+=Math.atan2(Math.sin(d.heading-camYaw),Math.cos(d.heading-camYaw))*(1-Math.exp(-8*dt));
    const a=hood?d.yaw:camYaw+.17*d.slip;
    const behind=hood?-.92:6.55;
    camera.position.copy(d.pos).add(target.set(Math.sin(a)*behind,(hood?1.18:2.67)-behind*d.pitch,Math.cos(a)*behind));
    camera.lookAt(target.set(-Math.sin(a)*9,(hood?.68:.86)+d.pitch*9,-Math.cos(a)*9).add(d.pos));
    camera.fov=T.MathUtils.damp(camera.fov,(hood?68:56)+(d.boosting?7:0),8,dt);
  }
  camera.updateProjectionMatrix();
}
const tick=1/120;
let last=performance.now(),accumulator=0;
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
  const d=session.player;
  if(screen==='hud'){
    accumulator+=dt;
    while(accumulator>=tick){
      session.tick(tick);
      car.update(d,tick);
      fx.update(d,tick);
      accumulator-=tick;
    }
    audio.update(d);ui.update(d);
  }else if(screen==='title')car.update(d,0);
  if(screen!=='pause')view(d,dt);
  world.render();
  requestAnimationFrame(frame);
}
frame(last);

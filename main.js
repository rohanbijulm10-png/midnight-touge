import * as T from 'three';
import {createScene} from './scene.js';
import {createTrack} from './track.js';
import {createCar} from './car.js';
import {driver,step} from './physics.js';
import {engine} from './audio.js';
import {hud,el} from './hud.js';
import {effects} from './effects.js';
import {controls} from './settings.js';
import {race} from './ai.js';
import {highway,highwayContact} from './traffic.js';
import {boss} from './boss.js';

import {economy} from './economy.js';
import {showroom} from './garageUI.js';

const wallet=economy();
const world=createScene(),{scene,camera}=world;
const mountain=new T.Group();scene.add(mountain);createTrack(mountain);
const car=createCar(scene),fx=effects(scene,car.root);
const audio=engine(),ui=hud(car,audio,world,wallet);
let screen='title',previous='title',hood=false,orbit=0,camYaw=0,impact=0;
const input=controls(action=>{
  if(action==='Escape')change(screen==='pause'?'hud':'pause');
  if(action==='KeyC')hood=!hood;
},action=>screen==='hud'||(action==='Escape'&&screen==='pause'));

const courses={};
function session(mode){
  // Reuse course meshes across retries and reset their event state.
  for(const group of Object.values(courses))group.visible=false;
  mountain.visible=mode!=='highway'&&mode!=='boss';
  const player=driver(wallet.equipped);
  const s={mode,player,time:0,top:0,base:0,message:'',until:0};
  const notify=(message,duration=1.6)=>{s.message=message;s.until=s.time+duration};
  if(mode!=='drift'){
    const group=courses[mode]??=new T.Group();
    group.visible=true;
    if(!group.parent)scene.add(group);
    if(mode==='highway'){
      s.traffic=group.userData.event??=highway(group);
      s.traffic.reset();
    }else{
      s.race=group.userData.event??=race(group,player,mode==='boss');
      s.race.reset(player);
      notify(mode==='boss'?'ROHAN  //  '+boss.start:'GO!',mode==='boss'?3:1);
    }
  }
  s.tick=dt=>{
    s.time+=dt;
    if(s.time>s.until)s.message='';
    step(player,input.keys,dt,s.traffic?highwayContact:s.race?.route.contact);
    s.race?.tick(dt,s.time,notify);
    s.traffic?.tick(player,dt,notify);
    if(player.scrape)impact=.15;
    if(player.drifting)s.top=Math.max(s.top,player.points-s.base);
    else s.base=player.points;
  };
  return s;
}
let run=session('drift');
const showroomUI=showroom(world,wallet,()=>{
  car.root.visible=true;mountain.visible=true;
  run=session('drift');change('title');
});
function openShop(garage){
  change('showroom');car.root.visible=false;mountain.visible=false;
  showroomUI.open(garage);
}
el('shop').onclick=()=>openShop(false);
el('collection').onclick=()=>openShop(true);
function change(next){
  screen=next;input.clear();ui.show(next);
  if(next==='hud')audio.start();else audio.stop();
}
function start(){
  run=session(ui.mode);camYaw=0;impact=0;hood=false;fx.reset();car.update(run.player,0);
  ui.update(run);change('hud');
}
function finish(){
  if(ui.mode==='boss')run.taunt=boss.finish(run.race.done&&run.race.order()[0]===run.race.me);
  wallet.settle(run);ui.results(run);change('results');
}
el('start').onclick=()=>ui.mode==='boss'?change('intro'):start();
el('challenge').onclick=el('retry').onclick=start;
el('resume').onclick=()=>change('hud');
el('end').onclick=finish;
el('settings').onclick=el('edit').onclick=()=>{previous=screen;change('options')};
el('back').onclick=()=>change(previous);
for(const button of document.querySelectorAll('.menu'))button.onclick=()=>{
  if(screen==='pause')wallet.settle(run);
  run=session('drift');fx.reset();change('title');
};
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
    camera.setViewOffset(w,h,portrait?0:-w*.18,portrait?-h*.19:0,w,h);
  }else{
    camera.clearViewOffset();
    camYaw+=Math.atan2(Math.sin(d.heading-camYaw),Math.cos(d.heading-camYaw))*(1-Math.exp(-8*dt));
    const a=hood?d.yaw:camYaw+.17*d.slip;
    const behind=hood?-.92:6.55;
    camera.position.copy(d.pos).add(target.set(Math.sin(a)*behind,(hood?1.18:2.67)-behind*d.pitch,Math.cos(a)*behind));
    impact=Math.max(0,impact-dt);
    const shake=impact+(d.drifting?.045:0)+(d.boosting?.04:0);
    camera.position.y+=(Math.random()-.5)*shake;
    camera.position.x+=(Math.random()-.5)*shake;
    camera.lookAt(target.set(-Math.sin(a)*9,(hood?.68:.86)+d.pitch*9,-Math.cos(a)*9).add(d.pos));
    camera.fov=T.MathUtils.damp(camera.fov,(hood?68:56)+Math.max(0,d.speed-19)*.22+(d.boosting?7:0),8,dt);
  }
  camera.updateProjectionMatrix();
}
const tick=1/120;
let last=performance.now(),accumulator=0;
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
  const d=run.player;
  if(screen==='hud'){
    accumulator+=dt;
    while(accumulator>=tick&&!run.race?.done){
      run.tick(tick);
      car.update(d,tick);
      fx.update(d,tick);
      accumulator-=tick;
    }
    audio.update(d);ui.update(run);
    if(run.race?.done){accumulator=0;finish()}
  }else if(screen==='title')car.update(d,0);
  if(screen==='title'||screen==='hud')view(d,dt);
  if(screen==='showroom')showroomUI.view(dt);
  if(['title','hud','showroom'].includes(screen))world.render();
  requestAnimationFrame(frame);
}
frame(last);

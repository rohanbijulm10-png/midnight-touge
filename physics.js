import * as T from 'three';
import {contact,halfWidth} from './track.js';

const {clamp,damp}=T.MathUtils;
export function driver(){
  return {
    pos:new T.Vector3(2.2,0,0),index:0,pitch:0,bank:0,yaw:0,heading:0,steer:0,speed:0,
    rpm:950,gear:1,boost:1,boosting:false,braking:false,slip:0,drifting:false,
    slide:0,scrape:0,points:0,multiplier:1
  };
}

export function step(d,keys,dt,surface=contact){
  const gas=keys.has('KeyW')||keys.has('ArrowUp');
  const brake=keys.has('KeyS')||keys.has('ArrowDown');
  const left=keys.has('KeyA')||keys.has('ArrowLeft');
  const right=keys.has('KeyD')||keys.has('ArrowRight');
  const handbrake=keys.has('Space');
  const turn=Number(left)-Number(right);
  d.braking=handbrake||brake;
  d.boosting=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&gas&&!d.braking&&d.boost>0;
  d.boost=clamp(d.boost+dt*(d.boosting?-.26:d.drifting?.16:.045),0,1);
  const thrust=d.boosting?20:gas?10:0;
  const drag=1.3+d.speed*d.speed*.0048;
  d.speed+=dt*(brake?(d.speed>0?-23:-6):thrust);
  d.speed-=Math.sign(d.speed)*Math.min(Math.abs(d.speed),dt*(drag+(handbrake?5:0)));
  d.speed=clamp(d.speed,-9,60);

  // Travel direction lags the body. Counter-steering catches a slide
  // without instantly reversing the lateral velocity.
  if(handbrake&&d.speed>6)d.slide=1;
  else d.slide=Math.max(0,d.slide-dt*.75);
  const moving=clamp(d.speed/10,-1,1);
  const steering=damp(d.steer,turn,9,dt);
  d.heading+=steering*moving*(1.68-Math.abs(d.speed)*.018+d.slide*.24)*dt;
  const target=steering*moving*(.095+.71*d.slide);
  const assist=turn*d.slip<0?6:0;
  d.slip=damp(d.slip,target,5+assist,dt);
  d.steer=clamp(steering,-1,1);
  d.yaw=d.heading+d.slip;
  const dx=-Math.sin(d.heading),dz=-Math.cos(d.heading);
  d.pos.x+=dx*d.speed*dt;d.pos.z+=dz*d.speed*dt;
  const hit=surface(d.pos,d.index);
  d.pos.y=hit.height;d.index=hit.index;
  d.pitch=hit.slope*(-Math.sin(d.yaw)*hit.right.z+Math.cos(d.yaw)*hit.right.x);
  d.bank=hit.slope*(Math.cos(d.yaw)*hit.right.z+Math.sin(d.yaw)*hit.right.x);
  d.scrape=0;
  const limit=halfWidth-1.12-Math.abs(Math.sin(d.yaw)*hit.right.x+Math.cos(d.yaw)*hit.right.z)*1.23;
  if(Math.abs(hit.lateral)>limit){
    const side=Math.sign(hit.lateral);
    d.pos.addScaledVector(hit.right,side*limit-hit.lateral);
    const normal=dx*hit.right.x+dz*hit.right.z;
    if(normal*side*d.speed>0){
      d.heading=Math.atan2(-dx+1.15*normal*hit.right.x,-dz+1.15*normal*hit.right.z);
      d.speed*=.987-.39*Math.abs(normal);
      d.slip*=.7;
      d.scrape=side;
    }
  }
  d.drifting=Math.abs(d.slip)>.22&&d.speed>6&&!d.scrape;
  d.multiplier=d.drifting?Math.min(5,d.multiplier+dt*.48):1;
  if(d.drifting)d.points+=Math.abs(d.slip)*d.speed*dt*d.multiplier*12;
  d.gear=d.speed<0?'R':Math.min(6,1+Math.floor(d.speed/10));
  const revs=Math.abs(d.speed)/(d.gear==='R'?1:d.gear);
  d.rpm=damp(d.rpm,Math.min(8500,950+revs*710+d.slide*1200),13,dt);
}

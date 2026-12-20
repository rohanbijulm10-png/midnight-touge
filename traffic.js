import * as T from 'three';
import {asphalt} from './track.js';
import {box,mesh,metal,basic,random,glow} from './scene.js';
import {roadCar} from './car.js';

const right=new T.Vector3(1,0,0);
export const highwayContact=pos=>({index:0,height:0,lateral:pos.x,right,slope:0});

export function highway(group){
  const r=random(724),concrete=metal(0x58617b),warm=basic(new T.Color(5,2.8,.48));
  const wet=asphalt(r);wet.map.repeat.y=wet.roughnessMap.repeat.y=4;
  const sections=Array.from({length:8},(_,i)=>{
    const piece=new T.Group();group.add(piece);
    mesh(piece,new T.PlaneGeometry(16,64),wet).rotation.x=-Math.PI/2;
    for(const s of [-1,1]){
      box(piece,concrete,s*8.15,.52,0,.3,1.04,64);
      box(piece,warm,s*8,1,0,.08,.05,64);
      box(piece,concrete,s*8,3.5,s*16,.13,7,.13);
      box(piece,concrete,s*6.65,7,s*16,2.8,.14,.12);
      box(piece,warm,s*5.5,6.9,s*16,.94,.1,.38);
      glow(piece,0xffb330,s*5.5,6.8,s*16,5);
      for(let j=0;j<3;j++){
        const h=8+r()*23,x=s*(30+r()*23),z=j*19-20;
        box(piece,metal(0x161737),x,0,z,12,h*2,14);
        for(let k=0;k<6;k++)box(piece,basic(k%3?0x6771bb:0xff9972),x-s*6.05,k*h/6,z,.1,.22,9);
      }
    }
    if(i%3===0){
      box(piece,concrete,0,6,0,16,.3,.3);
      for(const x of [-6,-2,2,6])for(const s of [-1,1]){
        box(piece,basic(0xb1ff2c),x+s*.22,5.86,.21,.64,.12,.1).rotation.z=s*.72;
      }
    }
    return piece;
  });
  const commuters=[];
  function spawn(car,z){
    let lane=Math.floor(r()*4);
    for(let i=0;i<4;i++){
      if(!commuters.some(o=>o!==car&&o.lane===lane&&Math.abs(o.z-z)<17))break;
      lane=(lane+1)%4;
    }
    Object.assign(car,{z,lane,x:lane*4-6,speed:14+lane*2+r()*9,near:false,passed:false,crashed:false});
    car.root.position.set(car.x,0,z);
  }
  for(let i=0;i<22;i++){
    const car={root:roadCar(group,[0x920932,0x708091,0x224d7a,0xddba76,0xebebee][i%5])};
    spawn(car,-36-i*18);commuters.push(car);
  }
  const state={points:0,multiplier:1,passes:0,
    reset(){
      state.points=0;state.multiplier=1;state.passes=0;
      commuters.forEach((c,i)=>spawn(c,-36-i*18));
      sections.forEach((p,i)=>p.position.z=(i-5)*64);
    },
    tick(d,dt,notify){
      const z=d.pos.z;
      const slot=Math.round(z/64);
      sections.forEach((p,i)=>p.position.z=(slot-5+T.MathUtils.euclideanModulo(i-slot+5,8))*64);
      if(d.scrape)state.multiplier=1;
      for(const car of commuters){
        // Keep a safe gap to slower vehicles in the same lane.
        let next=car.z-car.speed*dt;
        for(const other of commuters){
          if(car.lane===other.lane&&other.z<car.z)next=Math.max(next,other.z+8);
        }
        car.z=next;
        if(car.z>z+66||car.z<z-411)spawn(car,z-300-r()*105);
        car.root.position.z=car.z;
        const gap=z-car.z,side=d.pos.x-car.x;
        if(Math.abs(gap)<4.45&&Math.abs(side)<2){
          if(!car.crashed){
            state.multiplier=1;d.speed*=.36;d.scrape=-Math.sign(side)||1;
            notify('CONTACT   /   COMBO LOST');car.crashed=true;
          }
          if(gap>0)d.pos.z=car.z+4.46;
          else d.pos.x=car.x+(Math.sign(side)||1)*2.02;
        }
        if(!car.passed&&Math.abs(gap)<.5&&Math.abs(side)>=2&&Math.abs(side)<3.18){
          car.near=d.speed*3.6>=140;
        }
        if(!car.passed&&gap< -4.45){
          car.passed=true;
          if(!car.near||car.crashed||d.speed*3.6<140||d.scrape)continue;
          const earned=Math.round(125*state.multiplier);
          state.points+=earned;state.passes++;
          state.multiplier=Math.min(8,state.multiplier+.5);
          notify('NEAR MISS   +'+earned);
        }
      }
    }
  };
  return state;
}

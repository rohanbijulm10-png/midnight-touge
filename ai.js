import * as T from 'three';
import {createCar,roadCar} from './car.js';
import {mountain,gates} from './track.js';
import {spine,buildSpine,driveRohan} from './bossTrack.js';
import {boss} from './boss.js';

const rivals=['YUKI','REN','KAI','MIRA','AKI'];
const colors=[0xf10245,0x9954ff,0xffaa04,0x05dfb0,0xececee];
const {clamp,damp}=T.MathUtils;
export const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
export const ordinal=n=>n+(['','st','nd','rd'][n]||'th');

export function race(group,d,duel){
  const route=duel?spine:mountain;
  const {length:lap,progress,sample,wrap,contact}=route;
  const laps=3,total=lap*laps;
  if(duel)buildSpine(group);
  const me={name:'YOU',distance:0,lane:d.pos.x,speed:0};
  gates(group,lap,route);
  const cars=(duel?[boss.name]:rivals).map((name,i)=>{
    const spec=duel?createCar(group,true):null;
    return {name,spec,charge:1,root:spec?.root??roadCar(group,colors[i],true),
      distance:duel?0:Math.floor((i+1)/2)*7,lane:i%2?2.2:-2.2,speed:0,
      target:i%2?2.2:-2.2,skill:duel?1.15:.54+i*.09,slip:0};
  });
  const field=[me,...cars];
  function pose(c,dt){
    const p=sample(c.distance,c.lane);
    const yaw=p.yaw+c.slip;
    if(c.spec)c.spec.update({...p,yaw,speed:c.speed,bank:0,steer:-c.slip,braking:c.braking,boosting:c.boosting},dt);
    else{c.root.position.copy(p.pos);c.root.rotation.set(p.pitch,yaw,0,'YXZ')}
  }
  cars.forEach(c=>pose(c,0));
  function order(){
    return [...field].sort((a,b)=>(a.time??Infinity)-(b.time??Infinity)||b.distance-a.distance);
  }
  let last=progress(d.pos,d.index),checkpoint=1,splitStart=0;
  const state={route,me,order,lap,laps,total,split:'',draft:false,sector:1,done:false,
    reset(player){
      d=player;
      last=progress(d.pos,d.index);checkpoint=1;splitStart=0;
      Object.assign(me,{distance:0,lane:d.pos.x,speed:0,time:undefined});
      Object.assign(state,{split:'',draft:false,sector:1,done:false});
      cars.forEach((c,i)=>{
        const lane=i%2?2.2:-2.2;
        Object.assign(c,{time:undefined,speed:0,charge:1,slip:0,boosting:false,braking:false,distance:duel?0:Math.floor((i+1)/2)*7,lane,target:lane});
        c.root.visible=true;pose(c,0);
      });
    },
    tick(dt,time,notify){
      const now=progress(d.pos,d.index);
      me.distance+=wrap(now-last);last=now;
      const hit=contact(d.pos,d.index);
      me.lane=hit.lateral;me.speed=d.speed;
      state.draft=false;
      for(const c of cars){
        if(c.time)continue;
        const delta=wrap(c.distance-me.distance),offset=Math.abs(c.lane-me.lane);
        if(delta>5&&delta<21&&offset<1.7&&d.speed>13&&Math.cos(d.heading-sample(now).yaw)>.85){
          state.draft=true;
        }
        if(duel){
          driveRohan(c,dt,me);
          if(c.distance>=total){c.time=time;c.root.visible=false}
          continue;
        }
        const p=sample(c.distance),ahead=sample(c.distance+19);
        const angle=ahead.yaw-p.yaw;
        const bend=Math.atan2(Math.sin(angle),Math.cos(angle));
        const level=c.skill+.075*Math.floor(Math.max(0,c.distance)/lap);
        const top=25+level*10;
        let target=top-Math.min(15,Math.abs(bend)*26);
        const gap=o=>wrap(o.distance-c.distance);
        const leader=field.filter(o=>o!==c&&!o.time&&gap(o)>0&&gap(o)<23&&Math.abs(o.lane-c.lane)<2.3)
          .sort((a,b)=>gap(a)-gap(b))[0];
        if(leader){
          if(gap(leader)>6&&gap(leader)<21)target+=3;
          if(gap(leader)<13){
            const lane=[-5,-1.65,1.65,5].filter(x=>Math.abs(x-leader.lane)>2.6)
              .sort((a,b)=>Math.abs(a-c.lane)-Math.abs(b-c.lane))
              .find(x=>field.every(o=>o===c||Math.abs(gap(o))>14||Math.abs(o.lane-x)>2.4));
            if(lane!==undefined)c.target=lane;
            else target=Math.min(target,Math.max(0,leader.speed-2));
          }
        }
        c.lane+=clamp(c.target-c.lane,-dt*4,dt*4);
        c.slip=damp(c.slip,clamp(bend*.29,-.58,.58),6,dt);
        c.speed+=clamp(target-c.speed,-18*dt,(5+level*3.1)*dt);
        c.distance+=dt*c.speed;
        if(c.distance>=total){c.time=time;c.root.visible=false}
      }
      // Resolve contact in road coordinates, including cars a whole lap apart.
      for(let i=0;i<field.length;i++)for(const b of field.slice(i+1)){
        const a=field[i],gap=wrap(b.distance-a.distance),side=b.lane-a.lane;
        if(a.time||b.time||Math.abs(gap)>=4.6||Math.abs(side)>=2.08)continue;
        if(a===me){
          const sign=Math.sign(side)||1;
          d.pos.addScaledVector(hit.right,-sign*.045);
          d.speed*=.89;d.scrape=sign;
          if(!duel)b.lane=clamp(b.lane+sign*.3,-6.3,6.3);
          if(!duel&&gap<0)b.speed=Math.min(b.speed,Math.max(0,d.speed-1));
        }else{
          const back=gap>0?a:b,front=back===a?b:a;
          back.speed=Math.max(0,front.speed-1);
          back.distance-=4.6-Math.abs(gap);
        }
      }
      if(state.draft)d.speed=Math.min(d.model.speed/3.6*1.12,d.speed+dt*2.9);
      cars.forEach(c=>pose(c,dt));
      if(me.distance>=checkpoint*lap/4){
        state.split=clock(time-splitStart);splitStart=time;
        notify('SPLIT '+state.sector+'   /   '+state.split);
        state.sector=checkpoint%4+1;checkpoint++;
      }
      if(me.distance>=total){
        me.time=time;state.done=true;
      }
    }
  };
  return state;
}

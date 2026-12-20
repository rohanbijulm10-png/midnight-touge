import * as T from 'three';
import {halo,mesh} from './scene.js';

export function effects(scene,car){
  const marks=[];
  const ink=new T.MeshBasicMaterial({color:0x090818,transparent:true,opacity:.66,depthWrite:false});
  const particles=Array.from({length:64},()=>{
    const p=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false}));
    p.visible=false;scene.add(p);
    return {p,v:new T.Vector3(),life:0};
  });
  let index=0,cursor=0,last=null;
  function emit(x,z,spark){
    const item=particles[index++%particles.length],{p,v}=item;
    car.localToWorld(p.position.set(x,spark?.48:.14,z));
    v.set(Math.random()*2-1,1+Math.random(),Math.random()*2-1);
    if(spark)v.multiplyScalar(3);
    p.material.color.set(spark?new T.Color(6,2,.23):new T.Color(.45,.5,.7));
    p.visible=true;item.life=spark?.33:1;item.spark=spark;
  }
  return {
    reset(){
      marks.forEach(m=>m.visible=false);
      particles.forEach(item=>{item.life=0;item.p.visible=false});
      last=null;
    },
    update(d,dt){
      if(d.drifting){
        const pair=[-1,1].map(s=>car.localToWorld(new T.Vector3(.96*s,0,1.43)));
        for(const [i,p] of pair.entries()){
          emit(i?.96:-.96,1.43,false);
          if(!last)continue;
          const prev=last[i],dist=p.distanceTo(prev);
          const mark=marks[cursor]??=mesh(scene,new T.BoxGeometry(.24,.008,1),ink);
          cursor=(cursor+1)%360;
          mark.visible=true;mark.position.lerpVectors(prev,p,.5);mark.position.y+=.024;
          mark.lookAt(p.x,p.y+.024,p.z);mark.scale.z=dist+.04;
        }
        last=pair;
      }else last=null;
      if(d.scrape)for(let i=0;i<5;i++)emit(d.scrape,1,true);
      for(const item of particles){
        if(item.life<=0)continue;
        const {p,v,spark}=item;
        item.life-=dt;p.visible=item.life>0;
        p.position.addScaledVector(v,dt);
        if(spark)v.y-=16*dt;
        p.scale.setScalar(spark?.16:2-item.life*1.4);
        p.material.opacity=spark?1:item.life*.37;
      }
    }
  };
}

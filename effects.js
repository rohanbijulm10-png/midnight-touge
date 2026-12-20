import * as T from 'three';
import {halo,texture,mesh,random} from './scene.js';

const smoke=texture(128,128,c=>{
  const rand=random(314);
  for(let i=0;i<54;i++){
    const x=34+rand()*60,y=34+rand()*60;
    const fade=c.createRadialGradient(x,y,1,x,y,30);
    fade.addColorStop(0,'#fbfbff55');fade.addColorStop(1,'#dedfff00');
    c.fillStyle=fade;c.fillRect(x-31,y-31,62,62);
  }
});

// A fading triangle strip records each lamp's recent positions in world space.
function ribbon(scene,car,x){
  const geometry=new T.BufferGeometry(),coords=new Float32Array(16*6),colors=[],indices=[];
  for(let i=0;i<16;i++){
    const k=i*2,intensity=3*(1-i/15)**2;
    for(let j=0;j<2;j++)colors.push(intensity,intensity*.012,intensity*.022);
    if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.BufferAttribute(coords,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const strip=mesh(scene,geometry,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }));
  strip.frustumCulled=false;strip.visible=false;
  const p=new T.Vector3();
  return enabled=>{
    if(!enabled){strip.visible=false;return}
    coords.copyWithin(6,0,-6);
    car.localToWorld(p.set(x,.675,2.36));
    coords.set([p.x,p.y-.046,p.z,p.x,p.y+.046,p.z]);
    if(!strip.visible)for(let i=6;i<coords.length;i+=6)coords.copyWithin(i,0,6);
    strip.visible=true;geometry.attributes.position.needsUpdate=true;
  };
}

export function effects(scene,car){
  const trails=[ribbon(scene,car,-.62),ribbon(scene,car,.62)];
  const ink=new T.MeshBasicMaterial({color:0x090818,transparent:true,opacity:.72,depthWrite:false});
  const marks=new T.InstancedMesh(new T.BoxGeometry(.24,.008,1),ink,1200);
  marks.frustumCulled=false;marks.count=0;scene.add(marks);
  const mark=new T.Object3D();
  const particles=Array.from({length:120},()=>{
    const p=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false}));
    p.visible=false;scene.add(p);
    return {p,v:new T.Vector3(),life:0};
  });
  let index=0,cursor=0,last=null,tick=0;
  function emit(x,z,spark){
    const item=particles[index++%particles.length],{p,v}=item;
    car.localToWorld(p.position.set(x,spark?.48:.14,z));
    v.set(Math.random()*2-1,.5+Math.random(),Math.random()*2-1);
    if(spark)v.multiplyScalar(4);
    p.material.map=spark?halo:smoke;
    p.material.rotation=Math.random()*Math.PI;
    p.material.color.setRGB(spark?7:.45,spark?Math.random()*2:.48,spark?.04:.56);
    p.visible=true;item.life=spark?.33:1;item.spark=spark;
  }
  return {
    reset(){
      cursor=marks.count=0;
      particles.forEach(item=>{item.life=0;item.p.visible=false});
      trails.forEach(update=>update(false));last=null;
    },
    update(d,dt){
      tick++;
      if(tick%2===0)trails.forEach(update=>update(d.speed>19||d.drifting));
      if(!d.drifting)last=null;
      else if(tick%3===0){
        const pair=[-1,1].map(s=>car.localToWorld(new T.Vector3(.96*s,0,1.43)));
        for(const [i,p] of pair.entries()){
          emit(i?.96:-.96,1.43,false);
          if(!last)continue;
          const prev=last[i],dist=p.distanceTo(prev);
          mark.position.lerpVectors(prev,p,.5);mark.position.y+=.024;
          mark.lookAt(p.x,p.y+.024,p.z);mark.scale.z=dist+.04;
          mark.updateMatrix();marks.setMatrixAt(cursor,mark.matrix);
          cursor=(cursor+1)%1200;marks.count=Math.min(1200,marks.count+1);
          marks.instanceMatrix.needsUpdate=true;
        }
        last=pair;
      }
      if(d.scrape)for(let i=0;i<7;i++)emit(d.scrape,1,true);
      for(const item of particles){
        if(item.life<=0)continue;
        const {p,v,spark}=item;
        item.life-=dt;p.visible=item.life>0;
        p.position.addScaledVector(v,dt);
        if(spark)v.y-=16*dt;
        if(spark)p.scale.set(.075,.48,1);
        else p.scale.setScalar(2.7-item.life*2);
        p.material.opacity=spark?1:item.life*.28;
      }
    }
  };
}

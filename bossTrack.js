import * as T from 'three';
import {circuit,asphalt} from './track.js';
import {mesh,metal,basic,box,random,glow} from './scene.js';
import {edition} from './carRoster.js';

const path=new T.CatmullRomCurve3([
  [0,0,0],[0,1,-145],[6,4,-166],[25,7,-173],[42,10,-162],[46,12,-142],
  [46,21,-61],[54,24,-43],[73,25,-40],[88,23,-56],[91,19,-90],
  [91,7,-185],[98,5,-203],[117,3,-210],[134,2,-200],[139,0,-180],
  [141,-8,-113],[167,-13,-78],[151,-12,-38],[174,-6,-2],[169,1,37],
  [202,9,74],[207,12,109],[188,14,126],[166,16,113],[159,16,83],
  [135,21,59],[112,24,75],[109,21,113],[121,14,155],[104,9,185],
  [69,4,190],[31,0,177],[0,-3,143],[-15,-2,103],[0,0,62]
].map(p=>new T.Vector3(...p)),true);

function bounds(m){
  const hump=(center)=>Math.max(0,1-Math.abs(m-center)/23);
  const offset=2*(hump(58)-hump(101)+hump(371)-hump(414));
  return {center:offset,width:5.3-Math.abs(offset)};
}
export const spine=circuit(path,bounds);

export function buildSpine(group){
  const {n,frames,length}=spine;
  const randomize=random(359),rock=metal(0x201f32,.03,.97);
  const wall=metal(0x737888,.06,.81),amber=basic(new T.Color(2,.51,.03));
  function ribbon(a,b,mat,from=0,to=n,repeat=1){
    const xyz=[],uv=[],faces=[];
    for(let i=from;i<=to;i++){
      const frame=frames[i],limits=bounds(i*length/n);
      xyz.push(...frame.at(...a(limits,i)),...frame.at(...b(limits,i)));
      uv.push(0,i/n*repeat,1,i/n*repeat);
      const k=(i-from)*2;
      if(i<to)faces.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(faces);geo.computeVertexNormals();mat.side=T.DoubleSide;
    mesh(group,geo,mat);
  }
  ribbon(()=>[-5.42,0],()=>[5.42,0],asphalt(randomize),0,n,Math.round(length/13));
  const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),rock,n);
  group.add(rocks);rocks.count=0;
  const dummy=new T.Object3D();
  for(const s of [-1,1]){
    const edge=(height,out=0)=>({center,width})=>[center+s*(width+out),height];
    ribbon(edge(-.2),edge(1.04),wall);
    ribbon(edge(1.04),edge(1.04,.34),wall);
    ribbon(edge(.82,-.018),edge(.873,-.018),s===1?amber:basic(0xfa3858));
    ribbon(()=>[s*5.4,0],()=>[s*5.4,-45],rock);
  }
  // The downhill tunnel bends with the centerline and opens just before the switchback.
  const enter=Math.floor(348*n/length),exit=Math.floor(452*n/length);
  const arch=j=>(limits,i)=>{
    const a=Math.PI*j/14,r=5.65+.25*Math.sin(j*34+i*.42);
    return [Math.cos(a)*r,1+Math.sin(a)*r];
  };
  for(let j=0;j<14;j++)ribbon(arch(j),arch(j+1),rock,enter,exit);
  for(let i=0;i<n;i++){
    const {at,right}=frames[i],yaw=Math.atan2(-right.z,right.x);
    const tunnel=i>=enter&&i<=exit;
    if(i%3===0||tunnel){
      const s=i<n*.55?1:-1;
      dummy.position.copy(at(s*(tunnel?10:13),0));
      dummy.scale.set(tunnel?4:6,9+randomize()*16,5);
      dummy.rotation.y=yaw;dummy.updateMatrix();
      rocks.setMatrixAt(rocks.count++,dummy.matrix);
    }
    if(tunnel&&i%7===0){
      box(group,amber,...at(0,6.08),2,.08,.2).rotation.y=yaw;
      glow(group,0xff8731,...at(0,5.9),3);
    }else if(!tunnel&&i%18===0){
      box(group,wall,...at(5.51,3),.14,6,.14);
      box(group,amber,...at(4.54,6),2,.13,.19).rotation.y=yaw;
      glow(group,0xffb545,...at(3.8,5.9),4);
    }
    const limits=bounds(i*length/n);
    if(Math.abs(limits.center)>.25&&i%2===0){
      const s=-Math.sign(limits.center);
      box(group,amber,...at(limits.center+s*limits.width,1.18),.21,.37,.17).rotation.y=yaw;
    }
  }
}

// Precompute corner speeds, then propagate braking constraints backwards around the loop.
function paceTable(){
  const {n,length,sample}=spine,spacing=length/n;
  const table=Array.from({length:n},(_,i)=>{
    const m=i*spacing,a=sample(m-5),b=sample(m+5);
    const turn=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
    const {center,width}=bounds(m);
    const corner=Math.sqrt(edition.grip*.45/Math.max(.001,Math.abs(turn)/10));
    return {turn,lane:center-T.MathUtils.clamp(turn*4,-width+2.3,width-2.3),
      speed:Math.min(edition.speed/3.6,corner,width<5.3?46:Infinity)};
  });
  for(let i=2*n-1;i>=0;i--){
    const p=table[i%n],next=table[(i+1)%n];
    p.speed=Math.min(p.speed,Math.sqrt(next.speed**2+2*edition.brake*spacing));
  }
  return table;
}
const pace=paceTable();
export function driveRohan(car,dt,player){
  const {length,n}=spine;
  const p=pace[Math.floor(car.distance/length*n)%n];
  const {center,width}=bounds(car.distance%length);
  const gap=spine.wrap(player.distance-car.distance);
  const pass=gap>0&&gap<16&&Math.abs(player.lane-p.lane)<2.2;
  const limit=width-1.68;
  const target=pass?center+(player.lane>center?-limit:limit):p.lane;
  car.lane=center+T.MathUtils.clamp(T.MathUtils.damp(car.lane,target,5,dt)-center,-limit,limit);
  car.slip=T.MathUtils.damp(car.slip,T.MathUtils.clamp(p.turn*1.1,-.5,.5),7,dt);
  car.boosting=Math.abs(p.turn)<.085&&p.speed-car.speed>5&&car.charge>0&&car.speed>19;
  car.charge=T.MathUtils.clamp(car.charge+dt*(car.boosting?-.41:.14),0,1);
  car.braking=car.speed>p.speed;
  const accel=edition.accel/5-1.3+(car.boosting?edition.nitro*.18:0);
  car.speed+=T.MathUtils.clamp(p.speed-car.speed,-edition.brake*dt,accel*dt);
  car.distance+=car.speed*dt;
}

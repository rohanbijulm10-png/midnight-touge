import * as T from 'three';
import {mesh,box,metal,basic,texture,glow,random} from './scene.js';

export const halfWidth=8;
const V=T.Vector3;
const path=new T.CatmullRomCurve3([
  [0,0,0],[0,0,-95],[25,3,-152],[80,7,-162],[112,11,-122],
  [96,13,-74],[63,16,-37],[66,18,6],[106,21,18],[175,24,-51],
  [230,24,-62],[256,20,-23],[234,15,35],[174,11,85],[125,6,157],
  [55,4,181],[5,1,142],[0,0,72]
].map(p=>new V(...p)),true);
export function circuit(path,bounds=()=>({})){
  path.arcLengthDivisions=3000;
  const n=Math.round(path.getLength()/2);
  const centers=path.getSpacedPoints(n);
  const frames=centers.map((p,i)=>{
    const f=path.getTangentAt(i/n),right=new V(-f.z,0,f.x).normalize();
    return {p,f,right,at:(x,y=0)=>p.clone().addScaledVector(right,x).add(new V(0,y,0))};
  });

  // Project onto nearby segments so the road mesh and contact surface agree.
  function contact(pos,index){
    let best,dist=Infinity;
    for(let j=index-4;j<=index+4;j++){
      const i=(j+n)%n,a=centers[i],b=centers[i+1],d=b.clone().sub(a);
      const t=T.MathUtils.clamp(((pos.x-a.x)*d.x+(pos.z-a.z)*d.z)/(d.x*d.x+d.z*d.z),0,1);
      const p=a.clone().addScaledVector(d,t),dx=pos.x-p.x,dz=pos.z-p.z;
      if(dx*dx+dz*dz>=dist)continue;
      dist=dx*dx+dz*dz;
      const right=frames[i].right.clone().lerp(frames[i+1].right,t).normalize();
      best={index:i,t,height:p.y,right,lateral:dx*right.x+dz*right.z,slope:d.y/d.length()};
    }
    return {...best,...bounds((best.index+best.t)*length/n)};
  }

  const length=path.getLength();
  function progress(pos,index){
    const hit=contact(pos,index);
    return (hit.index+hit.t)*length/n;
  }
  function wrap(delta){
    return delta-length*Math.round(delta/length);
  }
  function sample(distance,lane=0){
    const u=T.MathUtils.euclideanModulo(distance/length,1)*n;
    const i=Math.floor(u),t=u-i;
    const a=frames[i],b=frames[i+1];
    const f=a.f.clone().lerp(b.f,t).normalize();
    return {pos:a.at(lane).lerp(b.at(lane),t),yaw:Math.atan2(-f.x,-f.z),pitch:Math.asin(f.y),index:i};
  }

  return {length,n,frames,contact,progress,sample,wrap,bounds};
}
export const mountain=circuit(path);
export const {length,n,frames,contact,progress,sample,wrap}=mountain;

export function asphalt(r) {
  const map=texture(512,512,(c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let i=0;i<data.data.length;i+=4){
      const a=30+r()*48;
      data.data.set([a,a+3,a+14,255],i);
    }
    c.putImageData(data,0,0);
    for(let i=0;i<7500;i++){
      c.fillStyle=r()<.5?'#06042235':'#c2ddff22';
      c.fillRect(r()*w,r()*h,r()*12,1);
    }
    c.fillStyle='#d7ddf7';c.fillRect(19,0,5,h);c.fillRect(w-24,0,5,h);
    c.fillStyle='#ffb83d';c.fillRect(251,0,3,h);c.fillRect(258,0,3,h);
    c.fillStyle='#e9edff';for(const x of [137,372])for(const y of [0,256])c.fillRect(x,y,4,116);
  });
  map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  const rough=texture(256,256,c=>{
    c.fillStyle='#636363';c.fillRect(0,0,256,256);
    for(let i=0;i<4200;i++){
      c.fillStyle=r()<.5?'#ffffff65':'#00000055';c.fillRect(r()*256,r()*256,1+r()*14,1+r()*3);
    }
  });
  rough.colorSpace=T.NoColorSpace;rough.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map,roughnessMap:rough,roughness:.58,metalness:.34,bumpMap:rough,bumpScale:.016,envMapIntensity:.59});
}

export function createTrack(scene) {
  const r=random(87);
  function ribbon(a,b,h,k,mat,repeats=1) {
    const coords=[],uv=[],idx=[];
    frames.forEach(({at},i)=>{
      coords.push(...at(a,h),...at(b,k));
      uv.push(0,i/n*repeats,1,i/n*repeats);
      const j=i*2;
      if(i<n)idx.push(j,j+1,j+2,j+2,j+1,j+3);
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    mat.side=T.DoubleSide;
    mesh(scene,geo,mat);
  }
  ribbon(-8,8,0,0,asphalt(r),Math.round(n/8));
  const stripes=texture(16,128,c=>{
    c.fillStyle='#fa234b';c.fillRect(0,0,16,64);
    c.fillStyle='#ffffff';c.fillRect(0,64,16,64);
  });
  const rail=texture(64,256,c=>{
    const g=c.createLinearGradient(0,0,64,0);
    ['#f1f6ff','#68748b','#25314d','#b1bccd','#515d7a','#c4ccdd'].forEach((v,i)=>g.addColorStop(i/5,v));
    c.fillStyle=g;c.fillRect(0,0,64,256);
    c.fillStyle='#33384c';c.fillRect(28,120,8,8);
  });
  rail.wrapT=stripes.wrapT=T.RepeatWrapping;
  for(const s of [-1,1]){
    ribbon(7.55*s,8.1*s,.012,.08,new T.MeshStandardMaterial({map:stripes}),Math.round(n/2));
    ribbon(8*s,8*s,.36,.83,new T.MeshStandardMaterial({map:rail,metalness:.6}),n);
    ribbon(8*s,8*s,.08,-16,metal(0x17172d));
    ribbon(8*s,8.17*s,.84,.84,metal(0x95a2bf));
  }

  // Batch repeated roadside geometry by material.
  const batches=[];
  function batch(geo,mat){
    const matrices=[];
    batches.push(()=>{
      const instances=new T.InstancedMesh(geo,mat,matrices.length);
      matrices.forEach((m,i)=>instances.setMatrixAt(i,m));
      scene.add(instances);
    });
    return (pos,w,h,d,yaw=0,roll=0)=>{
      const q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
      matrices.push(new T.Matrix4().compose(pos,q,new V(w,h,d)));
    };
  }
  const cube=new T.BoxGeometry(),post=batch(cube,metal(0x566078)),lamp=batch(cube,basic(new T.Color(5,3,1.3)));
  const red=batch(cube,basic(new T.Color(3,.03,.07))),pine=batch(new T.ConeGeometry(1,1,6),metal(0x0b1720,0,.99));
  const cliff=batch(new T.DodecahedronGeometry(),metal(0x25213a,0,.93));
  const chevron=texture(64,64,c=>{
    c.fillStyle='#ffac23';c.fillRect(0,0,64,64);c.fillStyle='#171326';
    c.fill(new Path2D('M10 0H32L56 32L32 64H10L34 32Z'));
  });
  const sign=batch(cube,new T.MeshBasicMaterial({map:chevron}));
  const pool=texture(128,256,c=>{
    for(let i=0;i<2600;i++){
      const x=r()*128,y=r()*256;
      const v=Math.exp(-(((x-64)/28)**2+((y-128)/75)**2));
      c.fillStyle='rgba(255,176,86,'+v*r()*.6+')';c.fillRect(x,y,6,1.6);
    }
  });
  for(let i=0;i<n;i++){
    const {at,right,f}=frames[i],yaw=Math.atan2(-right.z,right.x);
    if(i%2===0)for(const s of [-1,1]){
      post(at(s*8.12,.47),.17,.95,.17,yaw);
      if(i%4===0)red(at(s*7.97,.68),.09,.15,.27,yaw);
    }
    const turn=f.clone().cross(frames[(i+4)%n].f).y;
    if(i%4===0&&Math.abs(turn)>.14){
      const s=Math.sign(turn);
      sign(at(8*s,1.34),1,1,.08,yaw-s*.54,s>0?Math.PI:0);
      post(at(8*s,1),.08,1,.08,yaw);
    }
    if(i%2===0){
      const side=(i<66||i>n-50||r()<.78)?1:-1;
      cliff(at(side*(16+r()*2),-1),6+r()*2,6+r()*10,7,r()*6);
      const x=side*(10+r()*5),h=4+r()*10;
      for(let j=0;j<3;j++)pine(at(x,h*(.2+j*.27)),h*(.27-j*.045),h*.78,h*(.27-j*.045));
    }
    if(i%16===5){
      const s=i%32===5?1:-1;
      post(at(8.24*s,3.65),.16,7.4,.16,yaw);
      post(at(6.7*s,7.3),3.25,.13,.14,yaw);
      lamp(at(5.36*s,7.19),1.1,.12,.42,yaw);
      const p=at(5.36*s,7.1);
      glow(scene,0xffb054,...p,5);
      // Orient each reflection along the local grade.
      const m=new T.MeshBasicMaterial({map:pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
      const patch=mesh(scene,new T.PlaneGeometry(6,16),m,...at(5*s,.052));
      patch.rotation.set(-Math.PI/2+Math.asin(f.y),yaw,0,'YXZ');
    }
  }
  batches.forEach(build=>build());
}

export function gates(parent,finish,route=mountain){
  for(let i=1;i<=4;i++){
    const g=new T.Group(),p=route.sample(finish*i/4);
    parent.add(g);g.position.copy(p.pos);g.rotation.y=p.yaw;
    const light=basic(i===4?new T.Color(1.1,1.1,1.1):new T.Color(.8,2,.04));
    for(const s of [-1,1])box(g,light,s*(route===mountain?7.9:5.3),3,0,.09,6,.09);
    const map=texture(1024,96,c=>{
      for(let y=0;y<4;y++)for(let x=0;x<43;x++){
        c.fillStyle=(x+y)%2?'#161a19':'#edffdc';c.fillRect(x*24,y*24,24,24);
      }
      c.fillStyle='#111614';c.fillRect(275,0,474,96);
      c.fillStyle='#baff30';c.font='italic 900 60px sans-serif';c.textAlign='center';
      c.fillText(i===4?'FINISH':'SPLIT   0'+i,512,70);
    });
    box(g,new T.MeshBasicMaterial({map}),0,5.6,0,16,1.5,.1);
  }
}

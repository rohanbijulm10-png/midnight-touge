import * as T from 'three';
import {mesh,box,texture,basic,metal,glow,halo,random} from './scene.js';
import {edition} from './carRoster.js';

// Half length, half track, roof height, cabin offset, rear glass end, nose height.
const platforms={
  coupe:[2.26,.94,1.33,.17,1.63,.62],fastback:[2.19,.97,1.27,.18,1.9,.56],
  wide:[2.35,1.04,1.3,.16,1.72,.62],sedan:[2.28,.95,1.43,.05,1.6,.69],
  roadster:[2.11,.94,1.22,.3,1.59,.54],rear:[2.23,1,1.29,.04,1.99,.52],
  mid:[2.29,1.01,1.18,-.22,1.33,.49],spyder:[2.24,1.03,1.14,-.18,1.19,.46],
  wedge:[2.37,1.05,1.11,-.29,1.47,.42],wagon:[2.44,1,1.45,0,2.2,.68],
  muscle:[2.43,1.02,1.34,.22,1.84,.71],long:[2.35,1.01,1.24,.43,1.91,.55],
  prototype:[2.34,1.06,1.12,-.24,1.3,.43],canopy:[2.38,1.07,1.13,-.19,1.55,.45]
};
const weave=texture(256,256,c=>{
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const vertical=(x+y)%4<2;
    for(let j=0;j<8;j++){
      const value=27+Math.round(68*Math.sin(j*Math.PI/8))+(j%2)*14;
      c.fillStyle='rgb('+[value,value,value+7]+')';
      c.fillRect(8*x+(vertical?j:0),8*y+(vertical?0:j),vertical?1:8,vertical?8:1);
    }
  }
});
const flake=texture(128,128,c=>{
  const r=random(201);
  for(let i=0;i<16384;i++){
    const v=Math.floor(191+r()*64);
    c.fillStyle='rgb('+[v,v,v]+')';c.fillRect(i%128,i>>7,1,1);
  }
});
for(const map of [weave,flake]){
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1.6,1.6);map.anisotropy=4;
}

function finish(style){
  const carbon=style.finish==='Carbon',matte=style.finish==='Matte';
  const map=carbon?weave:style.finish==='Metallic'?flake:null;
  return new T.MeshPhysicalMaterial({
    color:style.color,map,bumpMap:map,bumpScale:carbon?.005:.0007,
    roughness:matte?.79:.23,metalness:style.finish==='Gloss'?.14:.62,
    clearcoat:matte?.08:1,clearcoatRoughness:.08,side:T.DoubleSide
  });
}

// Loft matching section rings along Z. Arc length around a section keeps the weave continuous.
function loft(root,material,rings){
  const xyz=[],uv=[],faces=[],n=rings[0].length;
  rings.forEach((ring,i)=>{
    let u=0;
    ring.forEach(([x,y,z],j)=>{
      if(j)u+=Math.hypot(x-ring[j-1][0],y-ring[j-1][1]);
      xyz.push(x,y,z);uv.push(u,z);
      const a=i*n+j,b=i*n+(j+1)%n;
      if(i)faces.push(a-n,b-n,b,a-n,b,a);
    });
  });
  const end=(rings.length-1)*n;
  // Separate end faces keep the bumper bevels crisp.
  for(const offset of [0,end]){
    const base=xyz.length/3;
    for(let j=0;j<n;j++){
      const [x,y,z]=rings[offset?rings.length-1:0][j];
      xyz.push(x,y,z);uv.push(x,y);
      if(j>=2)faces.push(base,base+j-(offset?1:0),base+j-(offset?0:1));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);geo.computeVertexNormals();
  return mesh(root,geo,material);
}
function ring(z,half){
  return [...half,...half.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,z]);
}

export function buildCar(root,c,style,detail=true,lights=true){
  const [L,W,H,offset,end,nose]=platforms[c.platform],axle=L*.61;
  const boss=c===edition,jet=c.platform==='canopy',low=H<1.21;
  const body=detail?finish(style):metal(style.color,.58,.24);
  const carbon=detail?finish({finish:'Carbon',color:'#858896'}):metal(0x151727);
  const glass=metal(0x071125,.7,.11),rubber=metal(0x0b0c11,.03,.88),black=basic(0x04040b);
  const alloy=metal(style.rims,.84,.21),rotor=metal(0x51515a,.7,.38),trim=basic(boss?0xff3923:0xff970b);
  const tail=basic(new T.Color(3,.008,.02)),led=basic(new T.Color(5,3.8,1.4));
  const part=(mat,...args)=>box(root,mat,...args);
  function line(mat,points,r=.02){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(root,new T.TubeGeometry(curve,Math.max(2,points.length*3),r,6),mat);
  }
  const segments=detail?96:32;
  const ribs=[];
  for(let i=0;i<=segments;i++){
    const t=2*i/segments-1,z=t*L;
    const dist=Math.abs(Math.abs(z)-axle);
    const flare=Math.exp(-((dist/.49)**2));
    const width=W*(.93+.075*flare-.12*Math.abs(t)**10);
    const arch=dist<.422?.36+Math.sqrt(.422**2-dist**2):.145;
    const crown=.81+.065*flare-(.81-nose)*Math.max(0,-t)**5+.035*Math.max(0,t);
    const shoulder=Math.max(arch+.054,crown-.04);
    ribs.push(ring(z,[[.55,.15],[width-.065,arch],[width,arch+.025],
      [width+.006,shoulder-.03],[width-.025,shoulder],[width*.83,shoulder+.024],
      [width*.66,crown-.017],[width*.35,crown]]));
  }
  loft(root,body,ribs);
  const base=.776,roofWidth=W*(jet?.52:low?.61:.68);
  const cabin=[[-1.24,.08],[-1.06,.22],[-.53,.83],[-.34,.974],[-.12,1],[.31,.986],[.52,.91],[.69,.78]];
  const windows=cabin.map(([z,h])=>[z+offset,h]);
  windows.push([end-.17,.29],[end,.08]);
  loft(root,glass,windows.map(([z,h])=>{
    const top=base+(H-base)*h,w=roofWidth+(1-h)*.16;
    return ring(z,[[W*.838,base],[W*.824,base+.05],[w+.067,top-.067],[w,top-.02],[w*.69,top]]);
  }));
  if(!jet){
    loft(root,body,cabin.slice(3,7).map(([z,h])=>{
      const y=base+(H-base)*h;
      return ring(z+offset,[[roofWidth,y-.046],[roofWidth,y-.01],[roofWidth*.7,y+.012]]);
    }));
  }
  if(c.scoop&&detail){
    loft(root,carbon,[[0,.16,.078],[.25,.19,.11],[.7,.085,-.05]].map(([z,w,h])=>ring(offset+z,[[w,H-.12],[w*.9,H+h-.036],[w*.66,H+h]])));
    part(black,0,H+.036,offset-.01,.22,.05,.012);
  }
  const rear=L+.015;
  part(carbon,0,.156,-L+.1,W*1.83,.065,.35);
  part(carbon,0,.24,L-.107,W*1.68,.205,.27);
  part(black,0,.335,-L-.008,W*1.42,.185,.024);
  part(black,0,.658,L+.005,W*1.64,.204,.022);
  if(detail){
    for(let k=-3;k<=3;k++)part(carbon,k*.21,.174,L-.04,.022,.141,.32);
    part(alloy,0,.465,rear,.435,.135,.015);
    part(black,0,.465,rear+.01,.39,.09,.015);
    // Hood insert follows the crown of the body.
    if(low||c.tier>=3||c.aero==='GT'){
      loft(root,carbon,ribs.slice(3,Math.round(segments*(.5+(offset-1.02)/(2*L)))).map(row=>{
        const [x,y,z]=row[7];
        return ring(z,[[x*1.54,y-.022],[x*1.54,y+.002],[x,y+.01]]);
      }));
    }
  }
  const wheels=[],tips=[];
  for(const s of [-1,1]){
    const path=(m,points,r)=>line(m,points.map(([x,y,z])=>[x*s,y,z]),r);
    part(carbon,s*W*.925,.167,0,.115,.094,2*axle-.84);
    if(detail){
      if(!jet){
        path(body,[[W*.8,.816,offset-1.14],[roofWidth+.045,H-.055,offset-.34],[roofWidth,H-.014,offset]],.033);
        path(body,[[roofWidth,H-.039,offset+.33],[W*.765,.85,end-.16]],.071);
      }
      path(carbon,[[W*.8,.86,offset-.81],[W*1.04,.934,offset-.73]],.028);
      mesh(root,new T.SphereGeometry(1,16,8),body,s*W*1.046,.94,offset-.75).scale.set(.13,.06,.117);
      if(low){
        path(black,[[W*.946,.31,.16],[W*.97,.47,.65],[W*.98,.73,.86]],.049);
      }else part(alloy,s*W*.947,.701,.35,.02,.024,.15);
      if(boss)for(let j=0;j<3;j++){
        part(carbon,s*W*.84,.21+j*.08,-L+.18,.27,.023,.42).rotation.x=.14;
        part(trim,s*W*.94,.21+j*.08,-L+.18,.013,.027,.39).rotation.x=.14;
      }
    }

    const z=-L-.025,y=nose-.097;
    if(c.front==='rings'){
      for(const x of [.49,.692])mesh(root,new T.TorusGeometry(.078,.014,6,20),led,s*x,y,z);
    }else if(c.front==='pop'){
      part(carbon,s*.59,nose+.099,-L+.26,.33,.145,.245).rotation.x=.27;
      part(led,s*.59,nose+.104,-L+.117,.28,.068,.025);
    }else{
      path(led,[[.35,y,z],[.7,y+.048,z],[W*.84,y+.083,z+.05]],c.front==='razor'?.012:.021);
      if(c.front==='blade'||c.front==='razor')path(led,[[.48,y-.042,z],[.79,y+.005,z]],.013);
      if(c.front==='Y')path(led,[[.6,y+.03,z],[.74,y-.065,z]],.018);
    }
    if(lights){
      const beam=new T.SpotLight(0xffdc95,98,46,.46,.55,1.75);
      beam.position.set(s*.63,y,z-.04);beam.target.position.set(s*1.4,-1,-16);
      root.add(beam,beam.target);
    }
    const rz=rear+.02;
    if(c.rear==='rings'){
      for(const x of [.43,.69])mesh(root,new T.TorusGeometry(.084,.019,7,24),tail,s*x,.658,rz);
    }else{
      path(tail,[[c.rear==='bar'?0:.31,.66,rz],[.61,.682,rz],[W*.81,.708,rz]],.022);
      if(c.rear==='triangle')path(tail,[[.32,.66,rz],[.66,.591,rz],[W*.81,.708,rz]],.016);
      if(c.rear==='split'||c.rear==='blade')path(tail,[[.46,.611,rz],[.74,.64,rz]],.016);
    }
    if(detail){
      glow(root,0xff1321,.63*s,.66,rz+.05,.95,.48);
      for(let i=0;i<(c.tier>=2?2:1);i++){
        const x=s*(boss?.106:.53+i*.19);
        mesh(root,new T.TorusGeometry(.081,.014,8,20),alloy,x,.253,rear+.075);
        tips.push(mesh(root,new T.CircleGeometry(.078,20),black,x,.253,rear+.073));
      }
    }
    for(const wz of [-axle,axle]){
      const radius=.355;
      const hub=new T.Group(),wheel=new T.Group();
      hub.position.set(s*(W-.128),radius,wz);root.add(hub);hub.add(wheel);
      function disk(parent,m,r,depth,x){
        const obj=mesh(parent,new T.CylinderGeometry(r,r,depth,detail?40:16),m,s*x,0,0);
        obj.rotation.z=Math.PI/2;
      }
      disk(hub,black,.399,.028,-.17);
      disk(wheel,rubber,radius,.252,0);
      disk(wheel,black,.281,.012,.124);
      disk(wheel,rotor,.222,.016,.132);
      if(detail){
        mesh(wheel,new T.TorusGeometry(.262,.012,8,36),alloy,s*.142).rotation.y=Math.PI/2;
        box(hub,trim,s*.15,0,.171,.027,.159,.056);
        for(let j=0;j<c.spokes;j++){
          const a=j*2*Math.PI/c.spokes;
          const spoke=box(wheel,alloy,s*.167,.143*Math.cos(a),.143*Math.sin(a),.023,.231,.026);
          spoke.rotation.x=a+.11;
        }
        disk(wheel,alloy,.058,.02,.179);
      }
      wheels.push({wheel,hub,front:wz<0});
    }
  }
  const high=['GT','popGT','swan','boomerang'].includes(c.aero);
  const wing=new T.Group();root.add(wing);
  wing.position.set(0,boss?1.29:high?1.152:.91,L-.18);
  const span=W*(boss?1.16:high?1.04:.86);
  for(const s of [-1,1]){
    if(high){
      const x=s*W*.53;
      const points=[[x,.831,L-.33],[x,wing.position.y+.025,L-.29],[x,wing.position.y,L-.15]];
      if(['swan','boomerang'].includes(c.aero))points.splice(1,0,[x,wing.position.y+.093,L-.45]);
      line(carbon,points,.038);
      box(wing,carbon,s*span,0,0,.025,.19,.34);
    }
    const blade=box(wing,c.aero==='duck'?body:carbon,s*span*.5,0,0,span+.05,c.aero==='duck'?.106:.053,c.aero==='lip'?.1:.26);
    blade.rotation.y=boss?-s*.24:0;
    if(boss)box(wing,trim,s*span*.5,.03,.12,span,.013,.02).rotation.y=-s*.24;
  }
  if(detail){
    const floor=(color,opacity,w,l,add=false)=>{
      const mat=new T.MeshBasicMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});
      mesh(root,new T.PlaneGeometry(w,l),mat,0,.018,0).rotation.x=-Math.PI/2;
    };
    floor(0x000000,1,5,9);
    if(style.glow)floor(style.color,.88,6,10,true);
  }
  const flame=basic(new T.Color(.3,1.8,5));
  return (d,dt)=>{
    for(const {hub,wheel,front} of wheels){
      if(front)hub.rotation.y=T.MathUtils.clamp(d.steer*.46-d.slip*.8,-.42,.42);
      wheel.rotation.x-=d.speed*dt/.355;
    }
    if(c.aero==='active')wing.position.y=.91+Math.min(.22,Math.abs(d.speed)*.005);
    rotor.emissive.setHex(d.braking?0xff4010:0x360905);
    tail.color.r=d.braking?8:2.65;
    for(const tip of tips)tip.material=d.boosting?flame:black;
  };
}

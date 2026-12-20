import * as T from 'three';
import {mesh,box,metal,basic,texture,glow,halo} from './scene.js';

export const paints=[
  ['BAYSIDE BLUE','#168bff'],['PEARL WHITE','#ebefff'],['SIGNAL RED','#ff2448'],['SOLAR YELLOW','#ffb20d']
];

export function createCar(scene,boss=false){
  const root=new T.Group();scene.add(root);
  const paint=new T.MeshPhysicalMaterial({color:paints[0][1],metalness:.65,roughness:.22,clearcoat:1,clearcoatRoughness:.09});
  const carbon=metal(0x0c0e18,.5,.36), glass=metal(0x091432,.63,.14),chrome=metal(0xd0d4e6,.91,.2);
  const black=basic(0x050411),rubber=metal(0x10111a,0,.94);
  const tail=basic(new T.Color(3,.006,.016)),white=basic(new T.Color(5,3.5,.38));
  const wheels=[],flares=[];
  const panel=(mat,...args)=>box(root,mat,...args);
  // Each section defines longitudinal position, half-width, sill, crown and roof taper.
  function shell(mat,sections){
    const vertices=[],indices=[];
    for(const [z,w,b,t,taper] of sections){
      const profile=[[w*.93,b],[w,b+.07],[w,t-.10],[w*taper,t-.018],[0,t]];
      const ring=[...profile,...profile.slice(0,4).reverse().map(([x,y])=>[-x,y])];
      const base=vertices.length/3;
      ring.forEach(([x,y],j)=>{
        vertices.push(x,y,z);
        const a=base+j,k=base+(j+1)%9;
        if(base) indices.push(a-9,k-9,k,a-9,k,a);
      });
    }
    const end=vertices.length/3-9;
    for(let j=1;j<8;j++)indices.push(0,j+1,j,end,end+j,end+j+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    mesh(root,geo,mat);
  }
  shell(paint,[[-2.32,.84,.18,.56,.94],[-2.17,.95,.16,.68,.95],[-1.48,.99,.15,.81,.92],
    [-.88,.935,.155,.84,.91],[.5,.94,.16,.86,.94],[1.38,1,.16,.94,.93],
    [2.08,.98,.17,.92,.95],[2.27,.9,.22,.88,.96]]);
  shell(glass,[[-1.02,.86,.72,.88,.96],[-.32,.78,.76,1.32,.87],[-.1,.77,.76,1.37,.87],
    [.65,.78,.77,1.36,.87],[1.56,.86,.78,.94,.96]]);
  shell(paint,[[-.35,.69,1.23,1.34,.94],[-.14,.71,1.27,1.39,.96],[.64,.7,1.26,1.38,.96],[.78,.69,1.21,1.33,.96]]);
  panel(carbon,0,.15,-2.23,1.94,.07,.32);
  panel(black,0,.35,-2.315,1.48,.22,.05);
  panel(carbon,0,.66,2.245,1.83,.32,.087);
  panel(carbon,0,.24,2.225,1.78,.18,.19);
  panel(black,0,.44,2.29,.68,.31,.05);
  panel(chrome,0,.72,2.3,.16,.045,.02);
  for(let i=-2;i<=2;i++)panel(carbon,i*.18,.161,2.22,.03,.13,.27);
  const plate=texture(256,108,c=>{
    c.fillStyle='#ecebd9';c.fillRect(0,0,256,108);
    c.fillStyle='#172c36';c.textAlign='center';c.font='bold 24px sans-serif';c.fillText('群馬   330',128,30);
    c.font='900 69px monospace';c.fillText('86-01',128,95);
  });
  mesh(root,new T.PlaneGeometry(.54,.228),new T.MeshBasicMaterial({map:plate}),0,.44,2.32);
  panel(carbon,0,1.22,2.02,2.13,.065,.28).rotation.x=-.09;
  panel(paint,0,1.254,2.145,2.14,.025,.04);
  for(const s of [-1,1]){
    const beam=new T.SpotLight(0xffd679,85,46,.46,.55,1.75);
    beam.position.set(s*.63,.6,-2.34);
    beam.target.position.set(s*1.4,-1,-16);
    if(!boss)root.add(beam,beam.target);
    panel(paint,.76*s,1.11,1.12,.14,.11,1).rotation.x=.46;
    panel(paint,.77*s,1.09,-.66,.074,.065,.87).rotation.x=-.58;
    panel(carbon,.788*s,1.09,.424,.052,.5,.094);
    panel(paint,.983*s,.945,-.62,.23,.11,.18);
    panel(carbon,.943*s,.18,0,.103,.11,2.14);
    panel(chrome,.944*s,.736,.42,.032,.035,.17);
    panel(carbon,.6*s,1.06,2,.064,.34,.14).rotation.x=.28;
    panel(carbon,1.058*s,1.21,2.02,.036,.18,.37);
    panel(white,.63*s,.555,-2.284,.49,.075,.075).rotation.y=-s*.16;
    glow(root,0xffcd32,.62*s,.56,-2.36,1.1,.5);
    for(let i=0;i<2;i++){
      const x=s*(.44+i*.324);
      mesh(root,new T.TorusGeometry(.112,.024,8,32),carbon,x,.675,2.301);
      mesh(root,new T.TorusGeometry(.087,.022,8,32),tail,x,.675,2.328);
      flares.push(glow(root,0xff0926,x,.675,2.37,.8,.62));
      const pipe=mesh(root,new T.CylinderGeometry(.08,.08,.24,20),chrome,s*(.59+i*.176),.242,2.28);
      pipe.rotation.x=Math.PI/2;
      mesh(root,new T.CircleGeometry(.066,20),black,pipe.position.x,.242,2.402);
    }
    const reflection=mesh(root,new T.PlaneGeometry(1.18,4.8),new T.MeshBasicMaterial({
      map:halo,color:0xff0826,blending:T.AdditiveBlending,depthWrite:false,transparent:true
    }),s*.63,.028,3);
    reflection.rotation.x=-Math.PI/2;flares.push(reflection);
    for(const z of [-1.44,1.43]){
      const arch=mesh(root,new T.TorusGeometry(.418,.05,8,32,Math.PI),paint,s*.988,.36,z);
      arch.rotation.y=Math.PI/2;
      const hub=new T.Group(),wheel=new T.Group();
      hub.position.set(.962*s,.364,z);root.add(hub);hub.add(wheel);
      const cylinder=(mat,r,width,x)=>mesh(wheel,new T.CylinderGeometry(r,r,width,32),mat,x*s,0,0).rotation.z=Math.PI/2;
      cylinder(rubber,.364,.265,0);cylinder(carbon,.278,.028,.135);
      cylinder(chrome,.068,.055,.152);
      mesh(wheel,new T.TorusGeometry(.264,.013,8,32),chrome,.155*s).rotation.y=Math.PI/2;
      for(let j=0;j<5;j++)box(wheel,chrome,.155*s,0,0,.025,.507,.027).rotation.x=j*Math.PI/5;
      wheels.push({hub,wheel,front:z<0});
    }
  }
  if(boss){
    paint.color.set(0x303338);
    const lime=basic(0xaaff12);
    panel(lime,0,1.269,2.14,2.14,.026,.07);
    for(const s of [-1,1]){
      panel(lime,.994*s,.27,0,.06,.09,2);
      for(let j=0;j<3;j++)panel(lime,.956*s,.55,j*.26,.04,.56,.12).rotation.x=-.5;
    }
  }
  const shadow=mesh(root,new T.PlaneGeometry(4.2,8),new T.MeshBasicMaterial({
    transparent:true,map:halo,color:0x000000,depthWrite:false,opacity:1
  }),0,.022,0);
  shadow.rotation.x=-Math.PI/2;
  return {root,paint(color){paint.color.set(color)},update(state,dt){
    root.position.copy(state.pos);
    root.rotation.set(state.pitch,state.yaw,state.bank-state.steer*state.speed*.0005,'YXZ');
    for(const {hub,wheel,front} of wheels){
      if(front)hub.rotation.y=state.steer*.46-state.slip*.8;
      wheel.rotation.x-=state.speed*dt/.364;
    }
    tail.color.r=state.braking?9:2.6;
    for(const obj of flares)obj.material.opacity=state.braking?1:.56;
  }};
}

// Lightweight cars share body geometry and avoid extra real-time lights.
const unit=new T.BoxGeometry();
export function roadCar(scene,color,sport=false){
  const root=new T.Group();scene.add(root);
  const body=metal(color,.58,.24),glass=metal(0x0b1420,.58,.12),dark=metal(0x12111b);
  function part(m,x,y,z,w,h,d){
    const obj=mesh(root,unit,m,x,y,z);obj.scale.set(w,h,d);return obj;
  }
  part(body,0,.54,0,1.87,.68,4.38);
  part(glass,0,1,.22,1.66,.59,2.24);
  part(body,0,1.32,.24,1.68,.09,1.92);
  part(glass,0,1,-.96,1.64,.14,.79).rotation.x=-.75;
  part(glass,0,1,1.39,1.64,.13,.74).rotation.x=.8;
  part(dark,0,.62,2.2,1.84,.33,.065);
  part(basic(0xededcc),0,.45,2.25,.42,.19,.05);
  for(const s of [-1,1]){
    part(basic(new T.Color(4,.014,.01)),s*.61,.69,2.25,.51,.14,.04);
    glow(root,0xff1300,s*.61,.69,2.33,1.22,.52);
    part(basic(new T.Color(4,2.6,.5)),s*.61,.61,-2.2,.55,.17,.04);
    for(const z of [-1.4,1.4]){
      mesh(root,new T.CylinderGeometry(.35,.35,.25,12),dark,s*.87,.35,z).rotation.z=Math.PI/2;
      mesh(root,new T.CylinderGeometry(.21,.21,.26,12),metal(0x787987),s*.88,.35,z).rotation.z=Math.PI/2;
    }
    if(sport)part(dark,s*.65,1,1.94,.08,.39,.14);
  }
  if(sport)part(dark,0,1.21,1.94,2.1,.09,.34);
  return root;
}

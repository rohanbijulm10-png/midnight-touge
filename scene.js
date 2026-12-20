import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function texture(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function random(seed) {
  return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
}

export function mesh(parent,geo,mat,x=0,y=0,z=0) {
  const obj=new T.Mesh(geo,mat);
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
export const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
export const basic=color=>new T.MeshBasicMaterial({color});
export const metal=(color,metalness=.35,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness});

export const halo=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  ['#fff','#ffffff65','#ffffff1c','#ffffff00'].forEach((v,i)=>g.addColorStop([0,.12,.45,1][i],v));
  c.fillStyle=g;c.fillRect(0,0,128,128);
});
export function glow(parent,color,x,y,z,w,h=w) {
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,blending:T.AdditiveBlending,depthWrite:false}));
  s.position.set(x,y,z);s.scale.set(w,h,1);parent.add(s);
  return s;
}

function panorama() {
  const r=random(412);
  return texture(6144,1536,(c,w,h)=>{
    const sky=c.createLinearGradient(0,250,0,810);
    ['#080e32','#252369','#753b96','#fa668c','#352249'].forEach((v,i)=>sky.addColorStop([0,.47,.75,.902,1][i],v));
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(let i=0;i<5400;i++){
      c.fillStyle='rgba(210,226,255,'+r()+')';
      c.fillRect(r()*w,r()*610,1.6,1.6);
    }
    for(let layer=0;layer<3;layer++){
      c.fillStyle=['#704281','#442e67','#201e48'][layer];
      let y=0;
      for(let x=0;x<w;x+=4){
        y=.90*y+r()*9-4.5;
        c.fillRect(x,648+layer*36+y+28*Math.sin(x*.011+layer)+17*Math.sin(x*.029),4,900);
      }
    }
    for(let layer=0;layer<3;layer++){
      for(let x=0;x<w;){
        const width=10+r()*27, y=754+layer*31-r()**2*118;
        c.fillStyle=['#362962','#211e4c','#101535'][layer];
        c.fillRect(x,y,width,850);
        if(r()<.27){
          c.fillRect(x+width/2,y-18,2,20);
          c.fillStyle='#ff486e';c.fillRect(x+width/2,y-19,3,3);
        }
        const light=['#77ceff','#ff9fb5','#ffda99','#adadff'][Math.floor(r()*4)];
        if(r()<.25){c.fillStyle=light;c.fillRect(x,y,width,2)}
        for(let a=x+3;a<x+width-3;a+=5) for(let b=y+6;b<850;b+=6){
          if(r()<.35){c.fillStyle=light;c.fillRect(a,b,2.5,2)}
        }
        x+=width+r()*5;
      }
    }
  });
}

function studio() {
  const map=texture(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    ['#5062ad','#a3bfff','#4945ae','#ff82ae','#151832','#283363'].forEach((v,i)=>g.addColorStop([0,.24,.39,.48,.51,1][i],v));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const r=random(453);
    for(let x=0;x<w;x+=14){
      const y=245-r()*48;
      c.fillStyle='#10152b';c.fillRect(x,y,14,260-y);
      for(let b=y+2;b<254;b+=5){
        c.fillStyle=r()>.55?'#ffd483':'#91dfff';c.fillRect(x+3,b,6,2);
      }
    }
    for(let i=0;i<8;i++){
      c.fillStyle=i%2?'#fff6d8':'#c6fdff';c.fillRect(i*128,126+i%3*24,110,12);
    }
  });
  map.mapping=T.EquirectangularReflectionMapping;
  return map;
}

export function createScene() {
  const renderer=new T.WebGLRenderer({powerPreference:'high-performance'});
  document.body.prepend(renderer.domElement);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(57,1,.05,700);
  scene.fog=new T.FogExp2(0x211936,.008);
  const pmrem=new T.PMREMGenerator(renderer),city=studio();
  scene.environment=pmrem.fromEquirectangular(city).texture;
  city.dispose();pmrem.dispose();
  const sky=mesh(scene,new T.CylinderGeometry(460,460,736,128,1,true),
    new T.MeshBasicMaterial({map:panorama(),side:T.BackSide,fog:false,toneMapped:false}));
  const moon=mesh(sky,new T.SphereGeometry(13,32,24),new T.MeshBasicMaterial({color:0xffebdd,fog:false}),-242,91,-294);
  glow(moon,0xffc4ec,0,0,0,128).material.fog=false;
  scene.add(new T.HemisphereLight(0xabbaff,0x684585,1.15));
  const key=new T.DirectionalLight(0xb2dfff,2.1);
  key.position.set(5,9,-6);scene.add(key);
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new UnrealBloomPass(new T.Vector2(1,1),.51,.29,.93));
  composer.addPass(new OutputPass());
  let high=false;
  function resize(){
    const ratio=Math.min(window.devicePixelRatio,2);
    renderer.setPixelRatio(high?ratio:Math.min(1,ratio));
    renderer.setSize(innerWidth,innerHeight);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);resize();
  return {scene,camera,sky,quality(value){high=value;resize()},render(){
    sky.position.copy(camera.position);composer.render();
  }};
}

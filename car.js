import * as T from 'three';
import {buildCar} from './carBuilder.js';
import {starter,cars,edition} from './carRoster.js';

export const paints=[
  ['BAYSIDE BLUE','#168bff'],['PEARL WHITE','#ebefff'],['SIGNAL RED','#ff2448'],['SOLAR YELLOW','#ffb20d']
];

export function createCar(scene,boss=false,lights=!boss){
  const root=new T.Group();scene.add(root);
  let animate;
  function configure(model,style){
    const materials=new Set();
    root.traverse(node=>{
      if(node.isMesh)node.geometry.dispose();
      if(node.material)materials.add(node.material);
    });
    materials.forEach(m=>m.dispose());
    root.clear();
    animate=buildCar(root,model,style,true,lights);
  }
  configure(boss?edition:starter,{color:boss?'#acafbb':starter.color,finish:boss?'Carbon':'Metallic',rims:'#bbc4d2'});
  return {root,configure,update(d,dt){
    root.position.copy(d.pos);
    root.rotation.set(d.pitch,d.yaw,d.bank-d.steer*d.speed*.0005,'YXZ');
    animate(d,dt);
  }};
}

let variant=0;
export function roadCar(scene,color,sport=false){
  const root=new T.Group();scene.add(root);
  const list=sport?[3,9,14,24,33]:[0,1,2,9,30,28];
  const model=cars[list[variant++%list.length]];
  buildCar(root,model,{color,rims:'#aaaabb'},false,false);
  return root;
}

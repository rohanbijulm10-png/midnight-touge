import * as T from 'three';
import {box,basic,metal,mesh,texture,random} from './scene.js';
import {createCar} from './car.js';
import {cars,brands,edition,credits} from './carRoster.js';

const el=id=>document.getElementById(id);
const tiers=['','Street','Sport / Tuner','Supercar','Hypercar'];
const metrics=[['speed','KM/H',480],['accel','ACCEL',110],['grip','GRIP',110],['drift','DRIFT',110],['nitro','NITRO',110]];

function studio(world){
  const room=new T.Group();
  world.scene.add(room);room.visible=false;
  const demo=createCar(room,false,false);
  const r=random(52);
  const ripple=texture(512,512,c=>{
    c.fillStyle='#888';c.fillRect(0,0,512,512);
    for(let i=0;i<8000;i++){
      c.fillStyle=r()<.5?'#ffffff33':'#04061444';
      c.fillRect(r()*512,r()*512,15*r(),1);
    }
  });
  ripple.wrapS=ripple.wrapT=T.RepeatWrapping;ripple.repeat.set(12,12);
  const floor=new T.MeshStandardMaterial({color:0x17212c,roughness:.21,metalness:.74,
    transparent:true,opacity:.79,bumpMap:ripple,bumpScale:.016,depthWrite:false});
  mesh(room,new T.PlaneGeometry(50,50),floor).rotation.x=-Math.PI/2;
  const wall=metal(0x090d18,.14,.74);wall.side=T.BackSide;
  mesh(room,new T.CylinderGeometry(12,12,14,36),wall);
  const cool=basic(new T.Color(1.4,2,2.6));
  const ring=mesh(room,new T.TorusGeometry(3.38,.012,6,96),cool,0,.009,0);
  ring.rotation.x=Math.PI/2;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const strip=box(room,i%4===0?basic(0xabff24):cool,Math.sin(a)*11.6,1.85,Math.cos(a)*11.6,.058,3.65,.058);
    strip.rotation.y=a;
  }
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++)box(room,cool,s*2,3.35,i*2,.18,.045,1.85);
    const lamp=new T.PointLight(s>0?0xb4dcff:0xe2ffca,20,9);
    lamp.position.set(2*s,3.25,s);room.add(lamp);
  }
  // A mirrored instance shares the car's geometry beneath the translucent floor.
  let mirror;
  return {room,display(model,style){
    if(mirror)room.remove(mirror);
    demo.configure(model,style);
    mirror=demo.root.clone();
    mirror.scale.y=-1;room.add(mirror);
  }};
}

export function showroom(world,wallet,close){
  const {room,display}=studio(world);
  let garage=false,selected=wallet.equipped,angle=0;
  for(const b of brands)el('brand').add(new Option(b,b));
  for(let t=1;t<5;t++)el('tier').add(new Option('T'+t+' · '+tiers[t],t));
  el('tier').add(new Option('Boss','X'));

  function preview(){
    const c=selected,own=wallet.owns(c),active=c===wallet.equipped,style=wallet.style(c);
    display(c,style);
    el('className').textContent=c.brand+'   /   '+(c===edition?'TIER X':'T'+c.tier+' · '+tiers[c.tier].toUpperCase());
    el('model').textContent=c.model.toUpperCase();
    el('edition').textContent=c===edition?'ROHAN CARBON EDITION':c.platform.toUpperCase()+'   /   '+c.aero.toUpperCase()+' AERO';
    el('compare').textContent='SELECTED    /    vs. '+wallet.equipped.id;
    el('stats').innerHTML=metrics.map(([prop,name,max])=>{
      const value=c[prop],other=wallet.equipped[prop];
      return '<div class="metric">'+name+'<b>'+value+'</b><span><i style="width:'+value/max*100+'%"></i><i style="width:'+other/max*100+'%"></i></span>'+other+'</div>';
    }).join('');
    el('purchase').hidden=garage;el('custom').hidden=!garage;
    el('price').textContent=c===edition?'BOSS EXCLUSIVE':credits(c.price);
    const short=!own&&c.price>wallet.balance;
    el('buy').textContent=own?'OWNED  /  GARAGE':c===edition?'LOCKED':'BUY CAR';
    el('buy').disabled=!own&&(short||c===edition);
    el('reason').textContent=own?'Open Garage to equip':c===edition?'Defeat Boss ROHAN to Unlock':short?'Need '+credits(c.price-wallet.balance)+' more':'';
    el('equip').textContent=active?'EQUIPPED':'EQUIP CAR';el('equip').disabled=active;
    el('paint').value=style.color;el('rim').value=style.rims;
    el('finish').value=style.finish;el('neon').checked=style.glow;
  }

  function refresh(){
    const list=cars.filter(c=>(!garage||wallet.owns(c))&&(!el('brand').value||el('brand').value===c.brand)
      &&(!el('tier').value||el('tier').value===String(c.tier)));
    if(!list.includes(selected))selected=list[0];
    el('dealTab').setAttribute('aria-pressed',!garage);
    el('garageTab').setAttribute('aria-pressed',garage);
    el('fleet').textContent=cars.filter(wallet.owns).length+' OWNED';
    el('count').textContent=list.length+' VEHICLES';
    for(const b of document.querySelectorAll('.balance'))b.textContent=credits(wallet.balance);
    el('inventory').replaceChildren();
    el('modelTitle').hidden=el('specs').hidden=!list.length;
    room.visible=!!list.length;
    if(!list.length){el('inventory').textContent='No matches. Change a filter.';return}
    for(const c of list){
      const button=document.createElement('button');
      const status=c===wallet.equipped?'EQUIPPED':wallet.owns(c)?'OWNED':c===edition?'LOCKED':credits(c.price);
      button.innerHTML='<span>T'+c.tier+'</span><div>'+c.id+'<small>'+status+'</small></div>';
      button.setAttribute('aria-pressed',c===selected);
      button.onclick=()=>{
        selected=c;
        for(const b of el('inventory').children)b.setAttribute('aria-pressed',b===button);
        preview();
      };
      el('inventory').append(button);
    }
    preview();
  }
  function open(owned,car=wallet.equipped){
    garage=owned;selected=car;angle=owned?.88:2.28;
    el('brand').value=el('tier').value='';
    refresh();
    el('inventory').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }
  el('brand').onchange=el('tier').onchange=refresh;
  el('dealTab').onclick=()=>open(false);
  el('garageTab').onclick=()=>open(true);
  el('buy').onclick=()=>{
    if(wallet.owns(selected)||wallet.buy(selected))open(true,selected);
  };
  el('equip').onclick=()=>{wallet.equip(selected);refresh()};
  for(const [id,prop] of [['paint','color'],['rim','rims'],['finish','finish'],['neon','glow']]){
    el(id).onchange=e=>{
      wallet.customize(selected,{[prop]:id==='neon'?e.target.checked:e.target.value});
      preview();
    };
  }
  el('closeShow').onclick=()=>{room.visible=false;close()};
  return {open,view(dt){
    angle+=dt*.23;
    const camera=world.camera,w=innerWidth,h=innerHeight;
    const dist=7.75*Math.max(1,1.45*h/w);
    camera.position.set(Math.sin(angle)*dist,1.55,Math.cos(angle)*dist);
    camera.fov=41;camera.lookAt(0,.6,0);
    camera.setViewOffset(w,h,-w*.15,h*.055,w,h);
  }};
}

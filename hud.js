import {paints} from './car.js';

const el=id=>document.getElementById(id);
export function hud(car,audio,world){
  let best=0,saved=0,high=false;
  try{saved=best=Number(localStorage.getItem('touge.best'))||0}catch{}
  el('best').textContent=best.toLocaleString();
  for(const [name,color] of paints){
    const chip=document.createElement('button');
    chip.style.setProperty('--paint',color);
    chip.setAttribute('aria-label',name);
    chip.onclick=()=>{
      car.paint(color);el('color').textContent=name;
      for(const button of el('chips').children)button.setAttribute('aria-pressed',button===chip);
    };
    el('chips').append(chip);
  }
  el('chips').firstChild.click();
  el('quality').onclick=()=>{
    high=!high;world.quality(high);
    el('quality').querySelector('span').textContent=high?'HIGH':'MEDIUM';
  };
  el('sound').onclick=()=>{
    const muted=audio.mute();
    el('waves').setAttribute('d',muted?'M14 8l5 5m0-5l-5 5':'M14 7q3 3 0 6m2-9q6 6 0 12');
    el('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');
  };
  function save(){
    if(best<=saved)return;
    try{localStorage.setItem('touge.best',best);saved=best}catch{}
  }
  window.addEventListener('pagehide',save);
  return {
    bind(start,resume,menu){
      el('start').onclick=start;el('resume').onclick=resume;el('menu').onclick=menu;
      el('start').disabled=false;el('start').textContent='START DRIVE';
    },
    show(mode){
      save();
      document.body.classList.toggle('play',mode!=='title');
      for(const id of ['title','hud','pause'])el(id).hidden=id!==mode;
      document.activeElement.blur();
    },
    update(d){
      el('speed').textContent=String(Math.round(Math.abs(d.speed)*3.6)).padStart(3,'0');
      el('gear').textContent=d.gear;
      el('rpm').value=d.rpm;el('boost').value=d.boost;
      const score=Math.floor(d.points);
      el('points').textContent=score.toLocaleString();
      el('combo').textContent='×'+d.multiplier.toFixed(1);
      if(score>best){best=score;el('best').textContent=best.toLocaleString()}
      if(!d.drifting)save();
    }
  };
}

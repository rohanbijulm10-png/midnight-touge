export const actions={
  KeyW:'Throttle',KeyS:'Brake',KeyA:'Steer left',KeyD:'Steer right',
  Space:'Handbrake / drift',ShiftLeft:'Nitrous',KeyC:'Camera',Escape:'Pause'
};
const aliases={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'};
const defaults=Object.fromEntries(Object.keys(actions).map(code=>[code,code]));
export const label=code=>code.replace(/^Key|^Digit/,'').replace('Arrow','').replace('ShiftLeft','Shift').replace('Escape','Esc');

export function load(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}

export function controls(onAction,playing){
  let binds={...defaults,...load('touge.binds',{})},pending=null;
  const held=new Map(),keys=new Set();
  const grid=document.querySelector('#bindings');
  function draw(){
    grid.replaceChildren();
    for(const [action,name] of Object.entries(actions)){
      const button=document.createElement('button'),key=document.createElement('kbd');
      button.textContent=name;
      key.textContent=pending===action?'PRESS KEY':label(binds[action]);
      button.classList.toggle('listening',pending===action);
      button.append(key);
      button.onclick=()=>{pending=action;draw()};
      grid.append(button);
    }
    for(const hint of document.querySelectorAll('[data-key]'))hint.textContent=label(binds[hint.dataset.key]);
  }
  function clear(){held.clear();keys.clear();pending=null;draw()}
  document.querySelector('#reset').onclick=()=>{
    binds={...defaults};save('touge.binds',binds);clear();
  };
  function resolve(code){
    const explicit=Object.keys(actions).find(a=>binds[a]===code);
    const alt=aliases[code];
    return explicit||(alt&&binds[alt]===alt?alt:null);
  }
  window.addEventListener('keydown',e=>{
    if(pending){
      e.preventDefault();
      if(e.repeat||!e.code||e.code==='Unidentified')return;
      const other=Object.keys(actions).find(a=>binds[a]===e.code);
      if(other)binds[other]=binds[pending];
      binds[pending]=e.code;
      save('touge.binds',binds);clear();return;
    }
    const action=resolve(e.code);
    if(!action||!playing(action))return;
    e.preventDefault();
    if(e.repeat)return;
    held.set(e.code,action);keys.add(action);
    onAction(action);
  });
  window.addEventListener('keyup',e=>{
    const action=held.get(e.code);
    held.delete(e.code);
    if(![...held.values()].includes(action))keys.delete(action);
  });
  clear();
  return {keys,clear};
}

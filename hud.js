import {credits} from './carRoster.js';
import {paints} from './car.js';
import {load,save} from './settings.js';
import {clock,ordinal} from './ai.js';

export const el=id=>document.getElementById(id);
const format=n=>Math.floor(n).toLocaleString();
const info={
  drift:'Open session  /  Chain slides for a high score',
  race:'3 laps  /  5 rivals  /  Mount Touge',
  highway:'Endless traffic  /  Near misses at 140+ km/h',
  boss:'Devil’s Spine  /  3 laps  /  Extreme'
};

export function hud(car,audio,world,wallet){
  let high=false,mode='drift',best=0;
  function refreshCar(){
    const model=wallet.equipped,style=wallet.style(model);
    car.configure(model,style);
    el('equipped').textContent=model.id;
    el('color').textContent=style.finish.toUpperCase();
    for(const b of document.querySelectorAll('.balance'))b.textContent=credits(wallet.balance);
    for(const button of el('chips').children)button.setAttribute('aria-pressed',button.dataset.paint===style.color);
  }
  for(const [name,color] of paints){
    const chip=document.createElement('button');
    chip.style.setProperty('--paint',color);
    chip.setAttribute('aria-label',name);
    chip.dataset.paint=color;
    chip.onclick=()=>{
      wallet.customize(wallet.equipped,{color});refreshCar();el('color').textContent=name;
      for(const button of el('chips').children)button.setAttribute('aria-pressed',button===chip);
    };
    el('chips').append(chip);
  }
  refreshCar();
  el('quality').onclick=()=>{
    high=!high;world.quality(high);
    el('quality').querySelector('span').textContent=high?'HIGH':'MEDIUM';
  };
  el('sound').onclick=()=>{
    const muted=audio.mute();
    el('waves').setAttribute('d',muted?'M14 8l5 5m0-5l-5 5':'M14 7q3 3 0 6m2-9q6 6 0 12');
    el('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');
  };
  el('music').onclick=()=>{
    const enabled=audio.music();
    el('music').setAttribute('aria-pressed',enabled);
    el('music').querySelector('span').textContent=enabled?'ON':'OFF';
  };
  const buttons=[...document.querySelectorAll('[data-mode]')];
  const key=()=>mode==='highway'?'touge.highway':'touge.best';
  function select(button){
    mode=button.dataset.mode;
    best=Number(load(key(),0));
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
    el('modeInfo').textContent=info[mode];
    el('start').textContent=mode==='boss'?'MEET ROHAN':'START DRIVE';
    el('currentMode').textContent=button.textContent.slice(2).toUpperCase();
    el('scoreType').textContent=mode==='highway'?'NEAR MISS':'DRIFT';
  }
  buttons.forEach(b=>b.onclick=()=>select(b));
  select(buttons[0]);
  el('start').disabled=false;
  function store(){if(best>load(key(),0))save(key(),best)}
  window.addEventListener('pagehide',store);
  function leaderboard(r){
    const order=r.order();
    el('progress').textContent=(
      'LAP '+Math.max(1,Math.min(3,Math.floor(r.me.distance/r.lap)+1))+'/3')+'   •   '+ordinal(order.indexOf(r.me)+1)+'/'+order.length;
    el('board').innerHTML=order.map((c,i)=>{
      const delta=Math.round(c.distance-r.me.distance);
      return '<div class="row '+(c===r.me?'me':'')+'">'+(i+1)+'　'+c.name+'<span>'+
        (c.time?clock(c.time):c===r.me?'◆':(delta>0?'+':'')+delta+' m')+'</span></div>';
    }).join('');
    el('split').textContent=r.split?'LAST SPLIT   '+r.split:'SECTOR 01';
  }
  return {
    get mode(){return mode},
    show(screen){
      store();
      if(screen==='title')refreshCar();
      document.body.dataset.screen=screen;
      for(const id of ['title','hud','pause','options','results','intro','showroom'])el(id).hidden=id!==screen;
      document.activeElement.blur();
      if(screen!=='hud')el('rush').style.opacity=0;
    },
    update(s){
      const d=s.player,score=s.traffic||d;
      el('speed').textContent=String(Math.round(Math.abs(d.speed)*3.6)).padStart(3,'0');
      el('gear').textContent=d.gear;
      el('rpm').value=d.rpm;el('boost').value=d.boost;
      el('points').textContent=format(score.points);
      el('combo').textContent='×'+score.multiplier.toFixed(1);
      best=Math.max(best,Math.floor(score.points));
      el('best').textContent=format(best);
      el('timer').textContent=clock(s.time);
      el('raceInfo').hidden=!s.race;
      if(s.race)leaderboard(s.race);
      const banner=s.message||(s.race?.draft?'SLIPSTREAM':'');
      el('banner').textContent=banner;el('banner').hidden=!banner;
      el('rush').style.opacity=Math.min(.82,Math.max(0,d.speed-28)/54+(d.boosting?.4:0));
    },
    results(s){
      const r=s.race,order=r?.order(),place=order?.indexOf(r.me)+1;
      el('status').textContent=r?(r.done?'FINISH  //  '+ordinal(place)+' PLACE':'RACE RETIRED'):'SESSION COMPLETE';
      el('resultTitle').textContent=r?(r.done?(place===1?'VICTORY':'FINISH'):'DNF'):'RUN STATS';
      if(s.reward.win){
        el('status').textContent='BOSS DEFEATED // PINK SLIP CLAIMED';
        el('resultTitle').textContent='JSK-C';
      }
      const row=(k,v)=>'<div class="row">'+k+'<b>'+v+'</b></div>';
      el('summary').innerHTML=row('EARNED','+'+credits(s.reward.amount))+row('BALANCE',credits(wallet.balance))+
        row('RUN TIME',clock(s.time))+row('TOP DRIFT',format(s.top))+
        row('DRIFT SCORE',format(s.player.points))+
        (s.traffic?row('NEAR MISSES',s.traffic.passes)+row('TRAFFIC SCORE',format(s.traffic.points)):'')+
        (!r?row('PERSONAL BEST',format(best)):'')+
        (r?.done?'<hr> PODIUM'+order.slice(0,3).map((c,i)=>row(ordinal(i+1)+'　'+c.name,c.time?clock(c.time):Math.ceil(r.total-c.distance)+' m left')).join(''):'')+
        (s.taunt?'<p>ROHAN　/　'+s.taunt+'</p>':'');
    }
  };
}

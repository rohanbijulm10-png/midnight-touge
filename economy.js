import {starter,edition,findCar} from './carRoster.js';
import {load,save} from './settings.js';

const key='touge.garage.v3';
export function economy(){
  const stored=load(key,null);
  const state=stored?.owned?.[starter.id]&&stored.owned[stored.equipped]&&findCar(stored.equipped)
    ?stored:{balance:15000,equipped:starter.id,owned:{[starter.id]:{}}};
  const persist=()=>save(key,state);
  const owns=c=>Object.hasOwn(state.owned,c.id);
  persist();
  return {
    get balance(){return state.balance},
    get equipped(){return findCar(state.equipped)},
    owns,
    style(c){
      return {color:c===edition?'#acafbb':c.color,finish:c===edition?'Carbon':'Metallic',
        rims:'#bcc8d7',glow:false,...state.owned[c.id]};
    },
    customize(c,patch){
      if(!owns(c))return;
      Object.assign(state.owned[c.id],patch);persist();
    },
    buy(c){
      if(!c||c===edition||owns(c)||c.price>state.balance)return false;
      state.balance-=c.price;state.owned[c.id]={};persist();return true;
    },
    equip(c){
      if(!owns(c))return;
      state.equipped=c.id;persist();
    },
    settle(run){
      if(run.reward)return run.reward;
      const {player,traffic,race,mode}=run;
      const place=race?.done?race.order().indexOf(race.me)+1:0;
      const win=mode==='boss'&&place===1;
      const amount=mode==='drift'?Math.floor(player.points*2):
        traffic?Math.floor(traffic.points*3+Math.max(0,-player.pos.z)*1.5):
        win?500000:mode==='race'?([0,85000,50000,30000][place]||0):0;
      state.balance+=amount;
      if(win)state.owned[edition.id]??={};
      run.reward={amount,win};persist();
      return run.reward;
    }
  };
}

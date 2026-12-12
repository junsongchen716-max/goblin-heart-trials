import { route, foe, encounters, bossQuestions, rewards } from './world.js';

const MAX_HP = 100;
const BOSS_PERIOD = 5.5;
export const bounds = { left:24, right:616 };
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

export function newRun() {
  const game = { index:0, hp:100, power:5, armor:0, gear:['木棍'], answered:0, right:0, mode:'ready' };
  return enter(game,0);
}
function enter(g,index) {
  const area = route[index];
  Object.assign(g,{ index, area, x:49, facing:1, hp:clamp(g.hp+(index?8:0),0,MAX_HP),
    elapsed:0, dash:0, dashCooldown:0, hurt:0, swing:0, stagger:0, charges:0, nextBoss:BOSS_PERIOD,
    bossTarget:null, question:null, asked:false, qIndex:0, note:'', enemy:null, mode:index?'play':g.mode });
  if (area.enemy) g.enemy = { ...foe[area.enemy], type:area.enemy, x:540, tell:0, flash:0, cooldown:0, attackX:null, active:false };
  if (area.id === 35) g.mode = 'won';
  return g;
}
export const isBoss = (g) => g.enemy?.type === 'boss' && g.enemy.hp > 0;
export const power = (g) => Math.max(2,g.power-(g.stagger>0?2:0));
function hitPlayer(g,amount) {
  if (g.hurt>0 || g.dash>0) return;
  g.hp = Math.max(0,g.hp-Math.max(3,amount-g.armor));
  g.hurt = .65;
  if (!g.hp) { g.mode='lost'; g.question=null; }
}
export function answer(g,n) {
  if (g.mode!=='play' || !g.question || !g.question.options[n]) return false;
  const q = g.question;
  g.answered++;
  if (n === q.correct) {
    g.right++;
    if (isBoss(g)) {
      g.charges++;
      g.note = `攻击次数 +1。 ${q.why}`;
    } else {
      const reward = rewards[q.reward];
      g.power += reward.attack;
      g.armor += reward.armor;
      g.hp = Math.min(MAX_HP,g.hp+reward.heal);
      if (q.reward!=='tonic') g.gear.push(reward.name);
      g.note = `获得${reward.name}。 ${q.why}`;
    }
  } else {
    g.power = Math.max(2,g.power-1);
    g.stagger = 7;
    g.hp = Math.max(0,g.hp-(isBoss(g)?9:7));
    g.note = `武力下降，陷入疲惫。 ${q.why}`;
    if (!g.hp) g.mode='lost';
  }
  if (g.mode==='play' && isBoss(g)) g.question=bossQuestions[++g.qIndex%bossQuestions.length];
  else g.question=null;
  return true;
}
export function dash(g) {
  if(g.mode!=='play'||g.dashCooldown>0)return;
  g.dash=.18;
  g.dashCooldown=.86;
}
export function strike(g) {
  if (g.mode!=='play'||g.swing>0) return;
  const e=g.enemy;
  if (isBoss(g)) {
    if (!g.charges) { g.note='答对一题才会获得出手次数。'; return; }
    // Ranged charm strike makes each earned charge usable even while dodging.
    g.charges--;
  }
  g.swing=.33;
  if(!e || e.hp<=0 || (!isBoss(g) && Math.abs(e.x-g.x)>78))return;
  e.hp=Math.max(0,e.hp-power(g));
  e.flash=.24;
  if (e.hp===0) {
    g.question=null;
    g.note=e.type==='boss'?'露弥的法阵熄灭了。向右走，离开观星殿。':`击退${e.name}。继续向右。`;
    g.hp=Math.min(MAX_HP,g.hp+5);
  }
}
function stepEnemy(g,dt) {
  const e=g.enemy;
  if(!e || e.hp<=0)return;
  e.flash=Math.max(0,e.flash-dt);
  if(e.type==='boss'){
    if(!e.active && g.x>110) {
      e.active=true;
      g.nextBoss=g.elapsed+BOSS_PERIOD;
      g.question=bossQuestions[0];
    }
    if(!e.active)return;
    if(g.nextBoss-g.elapsed<=1.15 && g.bossTarget===null)g.bossTarget=g.x;
    if(g.elapsed>=g.nextBoss){
      if(Math.abs(g.x-g.bossTarget)<74)hitPlayer(g,e.dmg);
      g.bossTarget=null;
      g.nextBoss+=BOSS_PERIOD;
      g.blast=.34;
    }
    return;
  }
  const delta=g.x-e.x;
  if(Math.abs(delta)<255)e.active=true;
  if(!e.active)return;
  e.cooldown=Math.max(0,e.cooldown-dt);
  if(e.tell>0){
    e.tell-=dt;
    if(e.tell<=0){
      e.x=clamp(e.attackX,bounds.left,bounds.right);
      if(Math.abs(g.x-e.x)<e.r+18)hitPlayer(g,e.dmg);
      e.cooldown=1.15;
      e.attackX=null;
    }
  } else if(e.cooldown<=0){
    if(Math.abs(delta)<e.r+44){
      e.tell=e.wind;
      e.attackX=e.type==='boar'?e.x+Math.sign(delta)*81:g.x;
    }else e.x+=Math.sign(delta)*e.pace*dt;
  }
}
export function tick(g,dt,move) {
  if(g.mode!=='play')return;
  g.elapsed+=dt;
  for(const timer of ['dash','dashCooldown','hurt','swing','stagger','blast']) g[timer]=Math.max(0,(g[timer]??0)-dt);
  if(move && !g.dash) g.facing=move;
  const speed=g.dash>0?490:g.stagger>0?148:205;
  g.x=clamp(g.x+(g.dash>0?g.facing:move)*speed*dt,bounds.left,bounds.right);
  const q=encounters[g.area.id];
  if(q&&!g.asked&&g.x>=132){g.asked=true; g.question=q;}
  stepEnemy(g,dt);
  if(g.mode==='play'&&g.x>=bounds.right&&!(g.enemy?.hp>0)&&!g.question&&g.index<route.length-1)enter(g,g.index+1);
}

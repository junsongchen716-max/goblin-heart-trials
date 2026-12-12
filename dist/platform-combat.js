import {levels} from './campaign.js';
export const W=640, H=360, FLOOR=274, END=1696;
export const arenas=[
  {at:440, type:'boar', name:'獠牙野猪', hp:5, pace:63, attacks:['charge']},
  {at:740, type:'slime', name:'溪谷水怪', hp:15, pace:57, attacks:['water','leap']},
  {at:970, type:'fox', name:'赤尾火狐', hp:15, pace:73, attacks:['fire','charge']},
  {at:1160, type:'elf', name:'月庭女精灵', hp:50, pace:64, attacks:['blade','leap','rain']},
  {at:1350, type:'boss', name:'精灵王子', hp:100, pace:53, attacks:['blade','fire','rain','charge','water','leap']},
];
export const ledges=[
  {x:500,w:105,y:222},{x:626,w:106,y:178},{x:762,w:115,y:222},
  {x:932,w:105,y:222},{x:1062,w:112,y:178},{x:1206,w:85,y:222},
  {x:1340,w:94,y:222},{x:1460,w:106,y:179},{x:1580,w:104,y:222},
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const gravity=760;
export const bodyHeight = type => ({boss:66,elf:56,boar:25,slime:27,fox:25}[type]??35);
const bodyWidth = type => ['boss','elf'].includes(type)?21:15;
export const camera = g=>g.lock??g.cam;
export const damage = ()=>5;
export function newGame(level=0,coop=false){
  const config=levels[level];
  const players=Array.from({length:coop?2:1},(_,i)=>({x:320-i*35,y:FLOOR,vy:0,grounded:true,face:1,cooldown:0,slide:0,slideCooldown:0}));
  const waves=[];
  for(let i=0;i<config.mobs;){
    const count=Math.min(config.mobs-i,level===0?1:level<5?2:3);
    waves.push({mobs:Array.from({length:count},(_,n)=>({...arenas[(i+n+level)%3],hp:5*config.mobHits[i+n]}))});
    i+=count;
  }
  waves.forEach((wave,i)=>wave.at=440+Math.round(590*i/Math.max(1,waves.length-1)));
  waves.push({...arenas[3],hp:5*config.miniHits,name:`月庭${config.speaker}精灵`},
    {...arenas[4],hp:5*config.bossHits,name:config.speaker==='女'?'精灵王子':'精灵公主'});
  return {mode:'ready',level,config,players,hero:players[0],waves, enemies:[], get enemy(){return this.enemies.find(e=>e.hp>0)??this.enemies[0]??null;}, hp:100,
    invuln:0, time:0, ammo:0, streak:0, correct:0, answered:0, stage:0, shots:[],
    danger:[], lock:null, cam:0, question:false, note:'先向右走。答对一题可获得 5 支矛。',
    special:0, super:0, effect:null, scene:0, challenge:false, retries:[], quizIndex:0, portal:null};
}
export function answerQuestion(g,correct,explanation) {
  if(g.mode!=='play'||!g.question||g.scene||g.enemy?.type==='elf')return;
  if(g.answered<g.config.quiz){
    if(!correct)g.retries.push(g.quizIndex);
  }else if(!correct)g.retries.push(g.quizIndex);
  g.answered++;
  if(correct){
    g.correct++;g.streak++;g.ammo+=5;
    const notices=['答对 · 长矛 +5'];
    if(g.streak%3===0){g.special++;notices.push('获得大招「回响贯矛」');}
    if(g.streak%5===0){g.super++;notices.push('获得超级大招「星陨」');}
    if(g.correct%5===0){
      const restored=Math.min(10,100-g.hp);
      g.hp+=restored;
      notices.push(restored?`恢复 ${restored} 点生命`:'触发回复，生命已满');
    }
    g.note=`${notices.join(' · ')}。 ${explanation}`;
  }else{
    g.streak=0;
    g.note=`答错 · 连对计数归零。 ${explanation}`;
  }
  g.quizIndex=g.answered<g.config.quiz?g.answered:(g.retries.shift()??null);
  g.question=g.quizIndex!==null;
}
export function acceptDuel(g){
  if(!g.challenge)return;
  g.challenge=false;g.ammo+=g.config.miniHits;
  g.note=`接受挑战 · 获得 ${g.config.miniHits} 支决斗长矛。`;
}
export function jump(g,index=0){
  const p=g.players[index];
  if(p&&g.mode==='play'&&p.grounded&&!g.scene&&!g.challenge&&!p.slide){p.vy=-337;p.grounded=false;}
}
export function useSkill(g,kind){
  const e=g.enemy;
  if(!e||e.entrance>0||g.mode!=='play'||g.scene||g.challenge||!g[kind]||g.effect)return false;
  g[kind]--;
  g.effect={kind,t:.85,x:e.x,y:e.y};
  e.hp=Math.max(0,e.hp-(kind==='super'?25:12));
  e.flash=.3;
  g.note=kind==='super'?'超级大招 · 星陨':'大招 · 回响贯矛';
  return true;
}
export function throwSpear(g,index=0){
  const p=g.players[index];
  if(!p||g.mode!=='play'||p.cooldown>0||g.scene||g.challenge)return false;
  if(g.ammo===0){
    g.note=g.question&&g.enemy?.type!=='elf'?'没有长矛了，答对一题可补 5 支。':g.enemy?'木矛已用尽：拾起一支旧矛，稍后可再投。':'沿路前进，寻找下一场战斗。';
    if(g.enemy&&(!g.question||g.enemy.type==='elf')){g.ammo=1;p.cooldown=.85;}
    return false;
  }
  g.ammo--;p.cooldown=.24;
  g.shots.push({x:p.x+p.face*12,y:p.y-(p.slide>0?10:21),v:p.face*520,dmg:damage(g)});
  return true;
}
function drop(body,dt){
  const oldY=body.y;
  body.vy+=gravity*dt;
  body.y+=body.vy*dt;
  body.grounded=false;
  if(body.vy<0)return;
  let bottom=FLOOR;
  for(const shelf of ledges){
    if(body.x>=shelf.x&&body.x<=shelf.x+shelf.w&&oldY<=shelf.y&&body.y>=shelf.y)bottom=Math.min(bottom,shelf.y);
  }
  if(body.y>=bottom){body.y=bottom;body.vy=0;body.grounded=true;}
}
function hurt(g,count){
  if(g.invuln>0)return;
  g.invuln=1.1;g.hp=Math.max(0,g.hp-count);
  if(!g.hp)g.mode='lost';
}
function makeEnemy(def,x,y,entrance){
  return {...def,x,y,vy:0,grounded:true,face:-1,
    hp:def.hp,max:def.hp,wait:2.3,turn:0,tell:0,charge:0,flash:0,move:'',entrance,landing:null};
}
function spawn(g,def){
  g.lock=camera(g);
  g.enemies=(def.mobs??[def]).map((mob,i)=>{
    const e=makeEnemy(mob,g.lock+W+27+i*25,FLOOR,.87+i*.14);
    e.lane=i;
    e.wait+=i*.68;
    return e;
  });
  g.shots=[];
  g.challenge=def.type==='elf';
  g.note=g.challenge?'答题暂停。选择迎战后领取决斗长矛。':`${g.enemies.map(e=>e.name).join('、')}挡住了去路。`;
}
const target=(g,e)=>g.players.reduce((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)<Math.hypot(b.x-e.x,b.y-e.y)?a:b);
function attack(g,e){
  const x=e.x,y=e.y-(e.type==='boss'||e.type==='elf'?22:17), v=e.face;
  if(e.move==='charge'){e.charge=.58;return;}
  if(e.move==='leap'){if(e.grounded){e.vy=-310;e.grounded=false;}return;}
  if(e.move==='rain'){
    for(const spread of [-78,0,78])g.danger.push({x:clamp(e.mark+spread,g.lock+14,g.lock+W-14),y:62,vx:0,vy:123,kind:'rain',r:12});
    return;
  }
  if(e.move==='water')g.danger.push({x,y,vx:145*v,vy:0,kind:'water',r:10});
  if(e.move==='fire')for(const spread of [-26,13])g.danger.push({x,y:y+spread,vx:154*v,vy:0,kind:'fire',r:9});
  if(e.move==='blade')g.danger.push({x,y:e.y-37,vx:245*v,vy:0,kind:'blade',r:9});
}
function chase(g,e,dt,p){
  const direction=Math.sign(p.x-e.x);
  const advance=(target,speed)=>{e.x+=clamp(target-e.x,-speed*dt,speed*dt);};
  if(e.landing!==null){
    advance(e.landing,157);
    if(e.grounded)e.landing=null;
    return;
  }
  if(!e.grounded){advance(p.x,e.pace);return;}
  const support=ledges.find(s=>s.y===e.y&&e.x>=s.x&&e.x<=s.x+s.w);
  const ranked=ledges.filter(s=>s.y<e.y&&e.y-s.y<=55&&s.y>=p.y-6&&s.x+s.w>g.lock+25&&s.x<g.lock+W-25)
    .map(s=>{
      const left=Math.max(s.x+7,g.lock+25),right=Math.min(s.x+s.w-7,g.lock+W-25);
      const land=clamp(p.x,Math.max(left,(support?.x??left)-75),Math.min(right,(support?support.x+support.w:right)+75));
      const launch=clamp(e.x,Math.max(land-75,support?.x??g.lock+23),Math.min(land+75,support?support.x+support.w:g.lock+W-23));
      return {land,launch,cost:Math.abs(e.x-launch)+Math.abs(land-p.x)*.7};
    }).filter(s=>Math.abs(s.launch-s.land)<=75).sort((a,b)=>a.cost-b.cost);
  const route=ranked[0];
  if(route&&p.y<e.y-30){
    if(Math.abs(route.launch-e.x)<5){e.landing=route.land;e.vy=-310;e.grounded=false;}
    else advance(route.launch,e.pace);
  }else if(direction&&Math.abs(p.x-e.x)>(e.type==='boss'?112:30)){
    advance(p.x,e.pace);
  }
}
function enemyStep(g,dt,e){
  if(e.hp<=0)return;
  if(e.entrance>0){e.entrance=Math.max(0,e.entrance-dt);e.x=Math.max(g.lock+W-96+(e.lane??0)*31,e.x-167*dt);return;}
  const p=target(g,e);
  const dx=p.x-e.x;
  e.flash=Math.max(0,e.flash-dt);
  if(e.charge>0){
    e.charge-=dt;e.x+=e.face*223*dt;
    if(g.players.some(p=>Math.abs(p.x-e.x)<bodyWidth(e.type)+8&&Math.abs(p.y-e.y)<24))hurt(g,8);
  }else if(e.tell>0){
    e.tell-=dt;
    if(e.tell<=0){attack(g,e);e.wait=e.type==='boss'?3.25:2.4;}
  }else{
    e.face=Math.sign(dx)||e.face;
    chase(g,e,dt,p);
    if(e.landing===null&&(e.wait-=dt)<=0){e.move=e.attacks[e.turn++%e.attacks.length];e.tell=1.05;e.mark=p.x;}
  }
  e.x=clamp(e.x,g.lock+23,g.lock+W-23);
  drop(e,dt);
  if(e.grounded)e.landing=null;
  if(g.players.some(p=>Math.abs(p.x-e.x)<bodyWidth(e.type)+4&&Math.abs(p.y-e.y)<23))hurt(g,6);
}
function projectiles(g,dt){
  for(const shot of g.shots){
    const from=shot.x;
    shot.x+=shot.v*dt;
    const e=g.enemies.filter(e=>e.hp>0&&e.entrance<=0&&Math.min(from,shot.x)<=e.x+bodyWidth(e.type)
      &&Math.max(from,shot.x)>=e.x-bodyWidth(e.type)&&shot.y>=e.y-bodyHeight(e.type)&&shot.y<=e.y+1)
      .sort((a,b)=>Math.sign(shot.v)*(a.x-b.x))[0];
    if(e){
      e.hp=Math.max(0,e.hp-shot.dmg);e.flash=.17;shot.hit=true;
    }
  }
  const left=camera(g);
  g.shots=g.shots.filter(s=>!s.hit&&s.x>=left-20&&s.x<=left+W+20);
  g.danger=g.danger.filter(b=>{
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(g.players.some(p=>Math.abs(b.x-p.x)<b.r+10&&b.y>=p.y-(p.slide>0?15:35)-b.r&&b.y<=p.y+b.r)){hurt(g,b.kind==='water'?7:9);return false;}
    return b.x>left-20&&b.x<left+W+20&&b.y<FLOOR+8;
  });
  const defeated=g.enemies.filter(e=>e.hp===0);
  g.enemies=g.enemies.filter(e=>e.hp>0);
  if(defeated.length&&!g.enemies.length){
    const e=defeated.at(-1);
    g.note=e.type==='boss'?'大 Boss 已击败。走进右侧传送门，返回选关。':'这波怪物已击败。继续向右。';
    g.stage++;g.danger=[];
    if(e.type==='elf'){
      g.scene=3.8;g.sceneX=e.x;g.sceneY=e.y;
      g.enemies=[makeEnemy(g.waves[g.stage],g.lock+W+25,e.y,0)];
      g.sceneBossX=clamp(e.x+36,g.lock+23,g.lock+W-23);
      g.shots=[];
      g.note=`${g.enemy.name}从右侧走来。`;
    }
    else{
      if(e.type==='boss'){
        const front=Math.max(...g.players.map(p=>p.x));
        g.portal={x:Math.min(END-12,Math.max(camera(g)+W-33,front+45)),y:FLOOR};
        g.question=false;g.shots=[];
      }
      g.lock=null;
    }
  }
}
export function step(g,dt,move,down=false){
  if(g.mode!=='play')return;
  g.time+=dt;g.invuln=Math.max(0,g.invuln-dt);
  if(g.effect&&(g.effect.t-=dt)<=0)g.effect=null;
  if(g.scene){
    g.scene=Math.max(0,g.scene-dt);
    g.enemy.x=Math.max(g.sceneBossX,g.enemy.x-210*dt);
    if(!g.scene)g.note=`${g.enemy.name}：接下来，换我。`;
    return;
  }
  if(g.challenge)return;
  const inputs=Array.isArray(move)?move:[{move,down}];
  for(const [i,p] of g.players.entries()){
    const {move=0,down=false}=inputs[i]??{};
    p.cooldown=Math.max(0,p.cooldown-dt);
    p.slideCooldown=Math.max(0,p.slideCooldown-dt);
    p.slide=Math.max(0,p.slide-dt);
    if(down&&move&&p.grounded&&!p.slideCooldown){p.slide=.42;p.slideCooldown=.68;}
    if(move)p.face=move;
    p.x=clamp(p.x+(p.slide>0?p.face*244:move*156)*dt,g.lock===null?Math.max(16,g.cam-10):g.lock+16,g.lock===null?Math.min(END,g.cam+W+10):g.lock+W-16);
    drop(p,dt);
  }
  const front=Math.max(...g.players.map(p=>p.x));
  if(g.lock===null){
    const focus=front-(g.players.length===2?Math.min(110,(front-Math.min(...g.players.map(p=>p.x)))/2):0);
    const target=clamp(focus-W/2,0,END+40-W);
    if(inputs.some(x=>x.move))g.cam+=clamp((target-g.cam)*dt*5,-220*dt,220*dt);
  }
  if(g.players.length>1&&g.lock===null){
    for(const p of g.players)p.x=Math.max(p.x,g.cam+16);
  }
  const next=g.waves[g.stage];
  if(!g.enemy&&next&&front>=next.at)spawn(g,next);
  if(g.challenge)return;
  for(const e of g.enemies)enemyStep(g,dt,e);
  projectiles(g,dt);
  if(g.portal&&g.players.some(p=>Math.abs(p.x-g.portal.x)<=14&&p.y>=g.portal.y-55))g.mode='won';
}

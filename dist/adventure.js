import { route, encounters } from './world.js';
import { newRun, tick, answer, strike, dash, isBoss, power } from './combat.js';
import { draw, preload, backdropReady } from './adventure-art.js';

const ids=['view','chapter','hp','health','attack','condition','gear','message','place','event','bossbar','boss-hp','boss-meter','timer','splash','splash-title','splash-body','start','pause','restart','charges','speaker','dialogue','feedback','choices'];
const $=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
const ctx=$.view.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const held=new Set();
const keys={arrowleft:'left',a:'left',arrowright:'right',d:'right',' ':'attack',shift:'dash',p:'pause',escape:'pause'};
const ambientLines=[
  '我先走一步。峡谷那边风大，小心脚下。',
  '听得到吗？你的传声贝刚才静了好一阵。',
  '见面的时候再说吧。你继续往前走。',
  '如果路上太累，找个地方坐一下也行。',
  '我的消息到了，你可以走完这一段再回。',
  '别让传声贝把这一路的声音都盖住了。',
];
let g=newRun(),paused=false,shownArea=null,shownQuestion=null,shownState=null,last=performance.now(),visualClock=0;

const set=(name,value)=>{const s=String(value);if($[name].textContent!==s)$[name].textContent=s;};
const activeBoss=()=>isBoss(g)&&g.enemy.active;
function render(){
  const q=g.question;
  const boss=activeBoss();
  if(shownArea!==g.area){
    shownArea=g.area;
    preload(g.area.path);
    for(const area of route.slice(g.index+1,g.index+3))preload(area.path);
    set('place',g.area.name);
    set('chapter',`${g.area.chapter} · ${g.index+1} / ${route.length}`);
  }
  if(shownQuestion!==q){
    shownQuestion=q;
    $.choices.replaceChildren();
    if(q)q.options.forEach((label,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=`${i+1} · ${label}`;
      button.addEventListener('click',()=>choose(i));
      $.choices.append(button);
    });
  }
  const msg=q?.message??encounters[g.area.id]?.message??ambientLines[(g.index+Math.floor(g.elapsed/9))%ambientLines.length];
  set('message',msg);
  set('speaker',boss?'决战 · 判断题':q?'传声贝 · 判断题':'冒险日志');
  set('dialogue',q?`${q.context} ${q.ask}`:g.enemy?.hp>0?`前方有${g.enemy.name}。靠近后攻击，看到预警可闪避。`:'向右穿过场景。留意上方的传声贝消息。');
  set('feedback',g.note);
  set('event',g.enemy?.hp>0?g.enemy.name:'向右前进');
  $.hp.value=g.hp;set('health',g.hp);set('attack',power(g));
  set('condition',g.stagger>0?'疲惫':g.hurt>0?'受伤':'正常');
  set('gear',g.gear.join(' · '));
  $.bossbar.hidden=!boss;
  if(boss){
    $['boss-meter'].value=g.enemy.hp;
    set('boss-hp',`${g.enemy.hp} / 52`);
    set('timer',g.bossTarget!==null?'法术即将落下 · 闪避':`下次施法 ${Math.max(0,g.nextBoss-g.elapsed).toFixed(1)} 秒`);
  }
  set('charges',boss?`· ${g.charges} 次`:'');
  const mode=paused?'paused':g.mode;
  if(shownState!==mode){
    shownState=mode;
    $.splash.hidden=mode==='play';
    set('pause',paused?'继续':'暂停');
    $.pause.disabled=g.mode!=='play';
    if(mode==='ready'){set('splash-title','传声贝又响了');set('splash-body','向右走、迎战小怪，从消息里判断该怎么回应。');set('start','开始冒险');}
    if(mode==='paused'){set('splash-title','暂歇');set('splash-body','战斗已暂停。');set('start','继续');}
    if(mode==='lost'){set('splash-title','哥布林倒下了');set('splash-body','小怪有攻击预警。留意地面的法术标记，也可以先拿齐沿途装备。');set('start','再试一次');}
    if(mode==='won'){set('splash-title','你走出了观星殿');set('splash-body',`通关。答对 ${g.right} / ${g.answered} 题，剩余 ${g.hp} 点生命。`);set('start','再玩一次');}
  }
}
function toggle(){
  if(g.mode!=='play')return;
  paused=!paused;held.clear();render();
}
function reset(){
  g=newRun();paused=false;held.clear();render();
}
function choose(i){
  if (!paused && answer(g,i))render();
}
function perform(action){
  if(action==='pause'){toggle();return;}
  if(paused)return;
  if(action==='attack')strike(g);
  if(action==='dash')dash(g);
  render();
}
$.start.addEventListener('click',()=>{
  if(paused){toggle();return;}
  if(g.mode==='lost'||g.mode==='won')reset();
  g.mode='play';render();
});
$.pause.addEventListener('click',toggle);
$.restart.addEventListener('click',reset);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const key=e.key.toLowerCase(), action=keys[key];
  if(key===' ' && document.activeElement?.tagName==='BUTTON' && !$.splash.hidden)return;
  if(action){
    e.preventDefault();
    if(action==='left'||action==='right')held.add(action);
    else if(!e.repeat)perform(action);
  }
  if(!e.repeat&&/^[123]$/.test(key))choose(Number(key)-1);
});
document.addEventListener('keyup',e=>held.delete(keys[e.key.toLowerCase()]));
window.addEventListener('blur',()=>{held.clear();if(g.mode==='play'&&!paused)toggle();});
document.querySelectorAll('[data-key]').forEach(button=>{
  const action=button.dataset.key;
  if(action==='left'||action==='right'){
    button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);held.add(action);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>held.delete(action));
  } else button.addEventListener('click',()=>perform(action));
});
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);
  last=now;
  const move=Number(held.has('right'))-Number(held.has('left'));
  if(!paused){
    visualClock+=dt*1000;
    if(backdropReady(g.area.path))tick(g,dt,move);
  }
  render();
  draw(ctx,g,visualClock,!paused&&g.mode==='play'&&(move||g.dash>0));
  requestAnimationFrame(frame);
}
render();requestAnimationFrame(frame);

import { newGame, step, jump, throwSpear, answerQuestion, damage, useSkill, acceptDuel } from './platform-combat.js';
import { loadPlates, paint } from './platform-art.js';
import { createVoice } from './voices.js';
import { levels, questionDeck, portraitFor } from './campaign.js';
import { progressFor } from './progress.js';

const $=id=>document.getElementById(id);
const ctx=$('view').getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const primary={KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'down',KeyF:'attack',Space:'attack',KeyQ:'special',KeyR:'super'};
const secondary={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'down',KeyL:'attack',Slash:'attack',KeyO:'special',KeyP:'super'};
const tells={charge:'冲撞 · 跳过它',water:'喷水 · 跳上平台',fire:'火弹 · 换一层躲避',rain:'落星 · 离开粉色落点',leap:'跳跃追击 · 拉开距离',blade:'剑气 · 按 ↓ 加方向滑铲'};
const lines=['出来走走吧。沿着灯火一直往东。','林子里有野猪。它刨地时，记得跳。','看见溪谷的石台了吗？往高处走可以躲开水弹。','你到观星殿了。让我看看你攒了多少支矛。'];
const held=[new Set(),new Set()];
const clearHeld=()=>held.forEach(keys=>keys.clear());
const [initialPlates,...banks]=await Promise.all([loadPlates(0),...['questions.json','questions-2.json'].map(url=>fetch(url).then(res=>{
  if(!res.ok)throw Error('无法读取题库');return res.json();
}))]).catch(err=>{
  $('begin').textContent='加载失败 · 刷新重试';
  $('begin').addEventListener('click',()=>location.reload());
  throw err;
});
const voice=createVoice(status=>message('voice-feedback',status));
const elfVoice=q=>q.speaker==='女'?'female':'male';
const speakQuestion=(q,replace)=>{if(q?.volume===1)voice.say(q.text,elfVoice(q),replace,`${q.id}-ask`);};
const source=q=>`${q.volume===1?'第一辑':'第二辑'} · 原题 ${q.id}`;
let campaign='solo', level=0, plates=initialPlates, deck=[], loading=false, shownDuel=false, screen='title';
const attempts={solo:[],duo:[]};
let storage;
try{storage=window.localStorage;}catch{}
const progress=Object.fromEntries(['solo','duo'].map(mode=>[mode,progressFor(storage,mode,levels.length)]));
let lastCutscene=false;
let g=newGame(), paused=false, drawnQuestion=null, displayedMode='', elapsed=0, clock=0, last=performance.now();
const message=(id,value)=>{const el=$(id);const text=String(value);if(el.textContent!==text)el.textContent=text;};

function pick(index){
  const q=deck[g.quizIndex];
  if(paused||g.mode!=='play'||!g.question||g.scene||g.enemy?.type==='elf'||!q?.options[index])return;
  const correct=index===q.correct;
  answerQuestion(g,correct,q.explanation);
  voice.tone(correct);
  if(correct&&q.volume===1)voice.say(q.options[index],'player',false,`${q.id}-reply`);
  render();
}
function render(){
  if(screen!=='game')return;
  if(g.mode==='won'){
    const result=progress[campaign].finish(level,g.correct,g.hp,g.config.quiz);
    showAtlas({...result,index:level});
    return;
  }
  const playing=g.mode==='play';
  const duel=playing&&g.enemy?.type==='elf';
  const q=g.question&&playing&&!g.scene&&!duel?deck[g.quizIndex]??null:null;
  const place=g.hero.x<490?0:g.hero.x<870?1:g.hero.x<1260?2:3;
  message('chapter',`第 ${level+1} / 20 关 · ${g.config.name} · ${campaign==='duo'?'双人':'单人'}`);
  message('place',g.config.name);
  message('event',g.portal?'传送门已开启':g.scene?'月庭来客':g.enemy?`遭遇战 · ${g.enemies.length} 个敌人`:'沿路向右');
  if(g.scene&&!lastCutscene&&g.config.speaker==='女')voice.say('没用。接下来，换我。','male',true,'prince-cutscene');
  lastCutscene=Boolean(g.scene);
  message('message',g.portal?'走进右侧传送门，结算并返回选关。':g.scene?(g.scene>1.25?`${g.enemy.name}：没用。接下来，换我。`:'剑光闪过，精灵变成哥布林，消失在雾里。'):duel?'月庭决斗 · 暂停答题':q?`${q.speaker}精灵来信 · ${Math.min(g.answered+1,g.config.quiz)} / ${g.config.quiz}`:lines[place]);
  const speaker=duel?g.config.speaker:q?.speaker;
  message('speaker',duel?`${speaker}精灵 · 决斗`:q?`${speaker}精灵 · ${source(q)}`:'战斗通报');
  message('dialogue',g.portal?'试炼结束。不用再答题。':duel?'哥布林，是我，你最爱的精灵，你舍得打我吗？':q?q.text:'向右探索。遇敌后，击败怪物才能继续前进。');
  message('feedback',g.note);
  if(drawnQuestion!==q||shownDuel!==g.challenge){
    if(duel||g.portal)voice.stop();
    shownDuel=g.challenge;
    drawnQuestion=q;$('choices').replaceChildren();
    const options=g.challenge?[`1 · 迎战（领取 ${g.config.miniHits} 支长矛）`,'2 · 暂不迎战']:q?.options.map((option,i)=>`${i+1} · ${option}`)??[];
    $('replay-elf').hidden=q?.volume!==1;
    if(q?.volume===2)message('voice-feedback','第二辑 · 暂无配音');
    else if(!q)message('voice-feedback','');
    if(q)speakQuestion(q,false);
    options.forEach((option,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=option;
      button.addEventListener('click',()=>choose(index));
      $('choices').append(button);
    });
  }
  const portrait=$('portrait'),image=portraitFor(speaker);
  portrait.hidden=!image;
  if(image&&portrait.getAttribute('src')!==image)portrait.src=image;
  if(image)portrait.alt=`${speaker}精灵`;
  $('hp').value=g.hp;
  message('health',g.hp);
  message('attack',damage(g));
  message('condition',g.streak);
  message('gear',g.ammo);
  for(const [key,label] of [['special','大招'],['super','超级大招']]){
    message(key,`${label} · ${g[key]}`);
  }
  const e=g.scene?null:g.enemy;
  $('bossbar').hidden=!e;
  if(e){
    message('enemy-name',`${e.name} ${e.hp} / ${e.max}`);
    $('boss-meter').max=e.max;$('boss-meter').value=e.hp;
    message('timer',e.tell>0?tells[e.move]:e.charge>0?'冲撞中':`下次攻击 ${Math.max(0,e.wait).toFixed(1)} 秒`);
  }
  const mode=loading?'loading':paused?'paused':g.mode;
  if(displayedMode===mode)return;
  displayedMode=mode;
  $('splash').hidden=mode==='play';$('pause').disabled=!playing;
  message('pause',paused?'继续':'暂停');
  if(mode==='paused'){message('splash-title','暂歇');message('splash-body','战斗已暂停。');message('start','继续');}
  if(mode==='lost'){message('splash-title','哥布林倒下了');message('splash-body','留意攻击前的提示。可以边答题边绕开怪物。');message('start','再试一次');}
}
function choose(index){
  if(paused)return;
  if(g.challenge){if(index===0)acceptDuel(g);else if(index===1)g.note='精灵在等你。准备好后按 1 迎战。';render();}
  else pick(index);
}
function show(name,focus){
  screen=name;
  for(const id of ['title','mode','atlas','game'])$(`${id}-screen`).hidden=id!==name;
  $('front-end').hidden=name==='game';
  window.scrollTo(0,0);
  if(focus)$(focus).focus({preventScroll:true});
}
function showAtlas(result){
  voice.stop();clearHeld();paused=false;
  const save=progress[campaign];
  const grid=$('level-grid');
  grid.replaceChildren();
  message('atlas-mode',campaign==='duo'?'同屏双人':'单人冒险');
  message('atlas-count',`已解锁 ${save.unlocked} / ${levels.length}`);
  $('atlas-error').hidden=true;
  $('run-result').hidden=!result;
  if(result)message('run-result',`第 ${result.index+1} 关通关 · ${result.rank}（${result.score} 分） · 答对 ${result.correct} 题 · 剩余 ${result.hp} 点生命${result.improved?' · 刷新纪录':''}`);
  for(const [i,config] of levels.entries()){
    const button=document.createElement('button');
    const best=save.record(i);
    const cleared=best||i<save.unlocked-1;
    button.type='button';button.className='level-tile';button.disabled=i>=save.unlocked;
    button.style.setProperty('--land',`url("art/${config.art[0]}.jpg")`);
    button.setAttribute('aria-label',`第 ${i+1} 关，${config.name}，${best?`最高评级 ${best.rank}`:cleared?'已通关，暂无评级':button.disabled?'未解锁':'可挑战'}`);
    if(result?.index===i)button.classList.add('tile-latest');
    for(const [label,value] of [['number',String(i+1).padStart(2,'0')],['name',config.name],['mark',best?.rank??(cleared?'已通关':button.disabled?'未解锁':'可挑战')]]){
      const child=document.createElement('span');child.className=`tile-${label}`;child.textContent=value;
      if(label==='mark'&&best)child.dataset.rank=best.rank;
      button.append(child);
    }
    button.addEventListener('click',()=>prepare(i));
    grid.append(button);
  }
  show('atlas','atlas-heading');
}
async function prepare(i){
  if(loading||i>=progress[campaign].unlocked)return;
  voice.stop();paused=false;clearHeld();loading=true;
  $('atlas-error').hidden=true;message('atlas-hint','正在载入关卡…');
  $('back-mode').disabled=true;$('start').disabled=true;
  try{
    const art=await loadPlates(i);
    plates=art;level=i;g=newGame(level,campaign==='duo');
    const attempt=attempts[campaign][i]??0;
    deck=questionDeck(banks,i,attempt);
    g.mode='play';g.question=true;attempts[campaign][i]=attempt+1;
    message('controls-help',campaign==='duo'?'1P：WASD · F 投矛 · Q / R 大招　｜　2P：方向键 · L 投矛 · O / P 大招':'WASD / 方向键 · F / 空格投矛 · Q / R 大招');
    displayedMode='';lastCutscene=false;
    show('game');
    $('view').focus({preventScroll:true});
  }catch{
    if(screen==='game')showAtlas();
    $('atlas-error').hidden=false;message('atlas-error','该关场景没有加载成功，请重新点选关卡。');
  }finally{
    loading=false;$('back-mode').disabled=false;$('start').disabled=false;
    message('atlas-hint','选择一关开始试炼。');render();
  }
}
function perform(action,i=0){
  if(loading)return;
  if(action==='pause'&&g.mode==='play'){paused=!paused;clearHeld();}
  if(!paused&&action==='jump')jump(g,i);
  if(!paused&&action==='attack')throwSpear(g,i);
  if(!paused&&(action==='special'||action==='super')&&useSkill(g,action))voice.tone(true);
  render();
}
$('start').addEventListener('click',()=>{
  if(paused){perform('pause');return;}
  if(g.mode==='lost')prepare(level);
});
$('begin').addEventListener('click',()=>show('mode','mode-heading'));
$('back-title').addEventListener('click',()=>show('title','begin'));
$('back-mode').addEventListener('click',()=>show('mode','mode-heading'));
for(const button of document.querySelectorAll('[data-mode]')){
  button.addEventListener('click',()=>{campaign=button.dataset.mode;showAtlas();});
}
$('pause').addEventListener('click',()=>perform('pause'));
$('restart').addEventListener('click',()=>{if(!loading)showAtlas();});
$('voice').addEventListener('click',()=>{
  voice.enabled=!voice.enabled;
  $('voice').setAttribute('aria-pressed',String(voice.enabled));
  message('voice',voice.enabled?'语音开启':'语音关闭');
  message('voice-feedback','');
  if(voice.enabled&&drawnQuestion)speakQuestion(drawnQuestion,true);
});
$('replay-elf').addEventListener('click',()=>{
  if(!drawnQuestion)return;
  if(!voice.enabled){
    voice.enabled=true;
    $('voice').setAttribute('aria-pressed',String(voice.enabled));
    message('voice',voice.enabled?'语音开启':'语音关闭');
  }
  if(voice.enabled)speakQuestion(drawnQuestion,true);
  else message('voice-feedback','此浏览器没有可用的朗读功能。');
});
function command(code){
  if(code==='Escape')return ['pause',0];
  if(secondary[code]&&campaign==='duo')return [secondary[code],1];
  return [primary[code]??(code.startsWith('Arrow')?secondary[code]:null),0];
}
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(screen!=='game'||g.mode!=='play'||loading)return;
  const [action,i]=command(event.code);
  if(action){
    event.preventDefault();
    if(action==='left'||action==='right'||action==='down')held[i].add(action);
    else if(!event.repeat)perform(action,i);
  }
  if(!event.repeat&&/^[1-4]$/.test(event.key))choose(Number(event.key)-1);
});
document.addEventListener('keyup',event=>{const [action,i]=command(event.code);held[i].delete(action);});
window.addEventListener('blur',clearHeld);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game'&&g.mode==='play'&&!paused)perform('pause');});
function frame(now){
  const dt=Math.min(.066,(now-last)/1000);
  last=now;
  const input=held.map(keys=>({move:Number(keys.has('right'))-Number(keys.has('left')),down:keys.has('down')}));
  if(screen==='game'&&!paused&&!loading){
    clock+=dt;
    elapsed+=dt;
    while(elapsed>=1/60){step(g,1/60,input);elapsed-=1/60;}
  }
  render();
  if(screen==='game')paint(ctx,plates,g,clock,input.map(p=>p.move&&!paused&&g.mode==='play'));
  requestAnimationFrame(frame);
}
// Read-only state for the local browser smoke test.
window.__trial=()=>({screen,mode:g.mode,x:g.hero.x,y:g.hero.y,lock:g.lock,ammo:g.ammo,hp:g.hp,
  stage:g.stage,enemy:g.enemy?.type??null,enemies:g.enemies.length,level:level+1,campaign,
  players:g.players.map(({x,y})=>({x,y})),remainingEncounters:g.waves.length-g.stage,question:g.answered});
requestAnimationFrame(frame);

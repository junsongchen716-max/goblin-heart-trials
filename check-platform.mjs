import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {levels,questionDeck,portraitFor} from './dist/campaign.js';
import {progressFor,rateRun} from './dist/progress.js';
import {newGame,step,jump,throwSpear,answerQuestion,acceptDuel,camera,END} from './dist/platform-combat.js';

const asset=p=>new URL(`./dist/${p}`,import.meta.url);
const banks=['questions.json','questions-2.json'].map(f=>JSON.parse(readFileSync(asset(f))));
for(const bank of banks){
  assert.equal(bank.length,200);
  assert.equal(bank.filter(q=>q.speaker==='女').length,100);
  assert.ok(bank.every((q,i)=>q.id===i+1&&q.options.length===4&&q.options[q.correct]&&q.explanation&&existsSync(asset(portraitFor(q.speaker)))));
}
assert.notEqual(portraitFor('女'),portraitFor('男'));
assert.equal(levels.length,20);
assert.equal(levels[0].hits,20);
assert.ok(levels[0].quiz>=6&&levels[0].quiz<=8);
assert.equal(levels[19].mobs,30);
const play=(l=0,coop=false)=>Object.assign(newGame(l,coop),{mode:'play',question:true});
const tick=(g,n=1,move=0,down=false)=>{for(let i=0;i<n;i++)step(g,1/60,move,down);};
const seen=new Set();
for(const [i,level] of levels.entries()){
  assert.ok(!i||level.mobs>levels[i-1].mobs);
  assert.ok(level.art.every(name=>existsSync(asset(`art/${name}.jpg`))));
  assert.ok(level.quiz*5>=level.hits-level.miniHits+10);
  for(let attempt=0;attempt<20;attempt++)for(const q of questionDeck(banks,i,attempt)){
    assert.equal(q.speaker,banks[q.volume-1][q.id-1].speaker);
    seen.add(`${q.volume}-${q.id}`);
  }
  const g=play(i);
  assert.equal(g.waves.reduce((total,w)=>total+(w.mobs?.length??0),0),level.mobs);
  assert.ok(g.waves.every(w=>!w.mobs||w.mobs.length<=3));
  for(const [j,w] of g.waves.entries()){
    if(!w.mobs)break;
    g.stage=j;g.hero.x=w.at;g.cam=w.at-320;tick(g);
    assert.equal(g.enemies.length,w.mobs.length);
    assert.ok(g.enemies.every(e=>e.x>g.lock+640));
    tick(g,80);
    assert.ok(g.enemies.every(e=>e.x<g.lock+640));
    for(const e of g.enemies)e.hp=0;
    tick(g);
    assert.equal(g.lock,null);
  }
}
assert.equal(seen.size,400);
const training=play();
training.hp=73;
answerQuestion(training,false,'错');
for(let i=0;i<6;i++)answerQuestion(training,true,'对');
assert.equal(training.quizIndex,0);
assert.equal(training.hp,83);
assert.equal(training.special,2);
assert.equal(training.super,1);
answerQuestion(training,true,'改对');
assert.equal(training.question,false);
assert.equal(training.ammo,35);

const coop=play(0,true);
const [a,b]=coop.players, startA=a.x,startB=b.x;
tick(coop,12,[{move:1},{move:-1}]);
assert.ok(a.x>startA&&b.x<startB);
jump(coop,1);tick(coop,12);
assert.ok(b.y<a.y&&b.vy<0);
coop.ammo=2;
assert.ok(throwSpear(coop,0)&&throwSpear(coop,1));
assert.equal(coop.ammo,0);
assert.equal(coop.shots.length,2);
assert.notEqual(coop.shots[0].v,coop.shots[1].v);

const chase=play();
chase.hero.x=440;chase.cam=120;tick(chase,80);
chase.hero.x=674;chase.hero.y=178;chase.enemy.wait=90;
const shelves=new Set();
for(let i=0;i<500;i++){tick(chase);if(chase.enemy.grounded)shelves.add(chase.enemy.y);}
assert.ok(shelves.has(222)&&shelves.has(178));
assert.ok(chase.hp<100);

for(const level of [0,1,19]){
  const g=play(level);
  g.stage=g.waves.length-2;g.hero.x=1160;g.cam=840;tick(g);
  assert.ok(g.challenge);
  answerQuestion(g,true,'blocked');
  assert.equal(g.answered,0);
  assert.equal(throwSpear(g),false);
  acceptDuel(g);acceptDuel(g);
  assert.equal(g.ammo,g.config.miniHits);
  tick(g,65);
  for(let i=0;i<g.config.miniHits;i++){
    g.enemy.wait=90;
    g.hero.x=g.enemy.x-70;g.hero.y=g.enemy.y;g.hero.face=1;
    assert.ok(throwSpear(g));tick(g,16);
  }
  assert.equal(g.ammo,0);
  const incoming=g.enemy,locked=camera(g);
  assert.equal(incoming.type,'boss');
  assert.ok(g.scene>0);
  while(g.scene)tick(g);
  assert.equal(g.enemy,incoming);
  assert.equal(camera(g),locked);
  assert.equal(incoming.hp,g.config.bossHits*5);
  g.hero.cooldown=0;
  assert.equal(throwSpear(g),false);
  g.question=false;
  assert.equal(throwSpear(g),false);
  assert.equal(g.ammo,1);
  assert.equal(g.portal,null);
  incoming.hp=0;tick(g);
  assert.equal(g.mode,'play');
  assert.ok(g.portal.x>g.hero.x);
  assert.equal(g.question,false);
  tick(g,280,1);
  assert.equal(g.answered,0);
  assert.equal(g.mode,'won');
}
const saves=new Map([['goblin-trials:campaign-v1:solo','3']]);
const storage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const solo=progressFor(storage,'solo',20),duo=progressFor(storage,'duo',20);
assert.equal(solo.unlocked,3);
assert.deepEqual(rateRun(7,100,7),{rank:'SSS',score:100});
assert.equal(rateRun(0,10,7).rank,'E');
assert.equal(rateRun(4,50,7).rank,'C');
assert.equal(solo.finish(2,7,100,7).improved,true);
assert.equal(solo.finish(2,0,20,7).improved,false);
assert.equal(progressFor(storage,'solo',20).record(2).rank,'SSS');
assert.equal(solo.unlocked,4);
assert.equal(duo.unlocked,1);
assert.equal(duo.record(2),undefined);
console.log('20 levels, 400 questions, coop controls, continuous boss, optional quizzes, portal, legacy saves and best ranks verified.');

import assert from 'node:assert/strict';

const heard=[];
const voices=[
  {name:'Microsoft Huihui',lang:'zh-CN'},
  {name:'Microsoft Xiaoxiao Natural',lang:'zh-CN'},
  {name:'Microsoft Yunyang Natural',lang:'zh-CN'},
  {name:'Microsoft Yunjian Natural',lang:'zh-CN'},
];
const recordings=[];
class FakeAudio {
  play(){recordings.push(this.src);return Promise.resolve();}
  pause(){}
}
globalThis.window={Audio:FakeAudio,speechSynthesis:{
  getVoices:()=>voices,
  cancel:()=>{},
  resume:()=>{},
  speak:line=>{heard.push(line);line.onstart();},
}};
globalThis.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
const {createVoice}=await import('./dist/voices.js');
const speech=createVoice();
speech.say('公主开口','female',false);
speech.say('哥布林接话','player',false);
speech.say('王子问下一题','male',false);
assert.equal(heard.length,1);
heard[0].onend();
heard[1].onend();
heard[2].onend();
assert.deepEqual(heard.map(l=>l.text),['公主开口','哥布林接话','王子问下一题']);
assert.deepEqual(heard.map(l=>l.voice),voices.slice(1).map((_,i)=>voices[[1,3,2][i]]));
speech.say('重听公主','female');
assert.equal(heard[3].text,'重听公主');
heard[3].onend();
let player;
FakeAudio.prototype.play=function(){player=this;recordings.push(this.src);return Promise.resolve();};
speech.say('公主开口','female',false,'1-ask');
speech.say('哥布林接话','player',false,'1-reply');
speech.say('王子出题','male',false,'74-ask');
assert.deepEqual(recordings,['dialogue-audio/1-ask.mp3']);
player.onended();
player.onended();
player.onended();
assert.deepEqual(recordings,['dialogue-audio/1-ask.mp3','dialogue-audio/1-reply.mp3','dialogue-audio/74-ask.mp3']);
speech.say('重听','male',true,'74-ask');
assert.equal(recordings.at(-1),'dialogue-audio/74-ask.mp3');
player.onended();
speech.enabled=false;
speech.say('静音中','male');
assert.equal(heard.length,4);
console.log('Voice selection, sequence, manual replay and mute verified.');

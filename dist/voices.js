const speech=window.speechSynthesis;
function voiceFor(role){
  const voices=speech?.getVoices().filter(v=>/^zh(?:[-_]|$)/i.test(v.lang))??[];
  const feminine=/Xiao\w+|Huihui|Yaoyao|晓.|小.|慧慧|婷婷/i;
  const masculine=/Yun\w+|Kangkang|云.|康康/i;
  const match=role==='female'?feminine:masculine;
  const natural=v=>/natural|neural|自然|神经/i.test(v.name);
  const preferred=role==='player'?/Yunjian|Yunxi|云健|云希/i:role==='female'?/Xiaoxiao|晓晓/i:/Yunyang|云扬/i;
  return voices.find(v=>natural(v)&&preferred.test(v.name))
    ??voices.find(v=>natural(v)&&match.test(v.name))
    ??voices.find(v=>match.test(v.name))
    ??voices.find(natural)??voices[0];
}
export function createVoice(report=()=>{}){
  let enabled=Boolean(speech||window.Audio), channel=null;
  const recorded=window.Audio?new window.Audio():null;
  if(recorded)recorded.preload='auto';
  let current=null;
  const pending=[];
  speech?.getVoices();
  function tone(correct){
    if(!enabled)return;
    const Audio=window.AudioContext??window.webkitAudioContext;
    if(!Audio)return;
    channel??=new Audio();
    channel.resume().catch(()=>{});
    const start=channel.currentTime;
    (correct?[440,660,880]:[190,135]).forEach((hz,i)=>{
      const a=channel.createOscillator(),v=channel.createGain(),t=start+i*.085;
      a.type='triangle';a.frequency.value=hz;
      v.gain.setValueAtTime(.075,t);v.gain.exponentialRampToValueAtTime(.001,t+.14);
      a.connect(v).connect(channel.destination);a.start(t);a.stop(t+.15);
    });
  }
  function playNext(){
    if(!enabled||current||!pending.length)return;
    const {text,role,clip}=pending.shift();
    if(clip&&recorded){
      const ticket={};
      current=ticket;
      function finish(failed){
        if(current!==ticket)return;
        recorded.onended=recorded.onerror=null;
        current=null;
        if(failed){
          report('这句配音未能播放，可点「重听精灵」重试。');
          playSpeech(text,role);
        }else playNext();
      }
      recorded.onended=()=>finish(false);
      recorded.onerror=()=>finish(true);
      recorded.src=`dialogue-audio/${clip}.mp3`;
      recorded.play().then(()=>{if(current===ticket)report('');},()=>finish(true));
      return;
    }
    playSpeech(text,role);
  }
  function playSpeech(text,role){
    if(!speech||typeof SpeechSynthesisUtterance==='undefined'){playNext();return;}
    const line=new SpeechSynthesisUtterance(text);
    current=line;
    const selected=voiceFor(role);
    if(selected)line.voice=selected;
    line.lang=selected?.lang??'zh-CN';
    line.rate=role==='player'?.96:.97;
    line.pitch=role==='player'?.91:role==='female'?1.04:.98;
    line.volume=1;
    let watchdog=setTimeout(()=>{if(current===line){stop();report('语音启动失败，可点「重听精灵」重试。');}},4500);
    line.onstart=()=>{clearTimeout(watchdog);if(current===line)report('');};
    line.onend=()=>{
      clearTimeout(watchdog);
      if(current!==line)return;
      current=null;
      playNext();
    };
    line.onerror=event=>{
      clearTimeout(watchdog);
      if(current!==line)return;
      current=null;
      if(event.error!=='canceled'&&event.error!=='interrupted')report('浏览器未播放语音，可点「重听精灵」重试。');
      playNext();
    };
    try{speech.resume();speech.speak(line);}
    catch{clearTimeout(watchdog);current=null;pending.length=0;report('浏览器语音不可用。');}
  }
  function stop(){
    pending.length=0;
    current=null;
    if(recorded){
      recorded.onended=recorded.onerror=null;
      recorded.pause();
    }
    speech?.cancel();
  }
  function say(text,role,replace=true,clip=null){
    if(!enabled||!text)return;
    if(replace)stop();
    pending.push({text,role,clip});
    playNext();
  }
  return {tone,say,stop,get enabled(){return enabled;},set enabled(value){enabled=value&&Boolean(speech||recorded);if(!enabled)stop();}};
}

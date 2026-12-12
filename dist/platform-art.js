import { hash1, hash2 } from './engine/core/rng.js';
import { W,H,FLOOR,END,camera,ledges,bodyHeight } from './platform-combat.js';
import { drawSprite } from './adventure-art.js';

import {levels} from './campaign.js';
const spacing=528;
const loaded=new Map();
const tau=Math.PI*2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

function makePanel(image,i){
  const layer=document.createElement('canvas');layer.width=640;layer.height=360;
  const c=layer.getContext('2d');c.imageSmoothingEnabled=false;
  c.drawImage(image,0,0,640,360);
  // Dissolve the next plate into the previous one over 112 world pixels.
  if(i){
    const alpha=c.createLinearGradient(0,0,112,0);
    alpha.addColorStop(0,'#0000');alpha.addColorStop(1,'#000');
    c.globalCompositeOperation='destination-in';c.fillStyle=alpha;c.fillRect(0,0,640,360);
  }
  return layer;
}
export const loadPlates=level=>{
  if(!loaded.has(level))loaded.set(level,Promise.all(levels[level].art.map(async(name,i)=>{
    const image=new Image();image.src=`art/${name}.jpg`;await image.decode();return makePanel(image,i);
  })).catch(error=>{loaded.delete(level);throw error;}));
  return loaded.get(level);
};

function pixels(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
const rgb=(r,g,b)=>`rgb(${r|0},${g|0},${b|0})`;
function polygon(ctx,points,color){
  ctx.fillStyle=color;ctx.beginPath();
  for(const [i,[x,y]] of points.entries())i?ctx.lineTo(x|0,y|0):ctx.moveTo(x|0,y|0);
  ctx.closePath();ctx.fill();
}
function leaves(ctx,t,cam){
  // Each stem bends from an anchored base. Per-leaf light is computed from its angle to the key.
  for(let i=0;i<28;i++){
    const root=i*71+22+hash1(i,42)*36;
    const x=root-cam*1.12;
    if(x< -65||x>W+65)continue;
    const y=H-4+hash1(i,19)*12;
    const height=21+hash1(i,8)*58, direction=i%2?1:-1;
    const forest=root<1210, wind=Math.sin(t*tau/6+root*.005)*6;
    const shades=forest?[25,49,40]:[40,29,52];
    for(let j=1;j<=7;j++){
      const portion=j/7, px=x+(direction*17+wind)*portion**2, py=y-height*portion;
      pixels(ctx,px,py,3,Math.ceil(height/7)+2,rgb(...shades));
      for(const side of [-1,1]){
        const leaf=side*(8+28*Math.sin(portion*Math.PI)*(0.6+hash2(i,j+side,9)*.4));
        const yy=py-4-5*portion;
        const lit=.88+Math.max(0,side*-.22+wind*.024);
        polygon(ctx,[[px,py+2],[px+leaf*.4,yy-4],[px+leaf,yy-1],[px+leaf*.69,yy+4],[px+leaf*.3,py+3]],rgb(...shades.map(a=>a*lit)));
        if(forest)pixels(ctx,px+leaf*.36,yy+1,2,2,'#576a45');
      }
    }
  }
}
function atmosphere(ctx,t,cam){
  const light=.65+.22*Math.sin(t*tau/6);
  for(const [x,y,kind] of [[190,155,'warm'],[607,130,'warm'],[866,139,'warm'],[1298,126,'moon'],[1577,155,'moon']]){
    const sx=x-cam*.96;
    if(sx< -100||sx>W+100)continue;
    const shade=kind==='moon'?'#a9aaff':'#ffbd6d';
    const glow=ctx.createRadialGradient(sx,y,0,sx,y,86);
    glow.addColorStop(0,shade+'48');glow.addColorStop(1,shade+'00');
    ctx.globalAlpha=light+.1*Math.sin(t*tau*2+x);
    ctx.globalCompositeOperation='screen';ctx.fillStyle=glow;ctx.fillRect(sx-86,y-86,172,172);
    ctx.globalCompositeOperation='source-over';
  }
  for(let i=0;i<16;i++){
    let x=(hash1(i,52)*1800-cam*.74+Math.sin(t*tau/6+i)*30);
    const y=148+hash1(i,41)*115;
    if(x<-132||x>W+132)continue;
    const mist=ctx.createLinearGradient(x-124,y,x+124,y);
    mist.addColorStop(0,'#a1b7c700');mist.addColorStop(.5,'#a1b7c746');mist.addColorStop(1,'#a1b7c700');
    ctx.globalAlpha=.18+.19*Math.sin(t*tau/6+i)**2;
    ctx.fillStyle=mist;
    ctx.fillRect(x-124,y,248,3+i%8);
  }
  for(let i=0;i<54;i++){
    const x=hash1(i,71)*(END+210)-cam*.9+13*Math.sin(t*tau/6+i);
    const y=55+hash1(i,16)*198+9*Math.cos(t*tau/6+i);
    if(x<0||x>W)continue;
    ctx.globalAlpha=.23+.35*Math.sin(t*tau/3+i)**2;
    pixels(ctx,x,y,i%8?2:3,i%8?1:2,i%5?'#ffe2a6':'#a9e3ce');
  }
  ctx.globalAlpha=1;
}
function shelf(ctx,s,cam){
  const x=s.x-cam;
  if(x+s.w<0||x>W)return;
  polygon(ctx,[[x,s.y],[x+s.w,s.y],[x+s.w-7,s.y+12],[x+s.w-26,s.y+19],[x+17,s.y+17],[x+5,s.y+11]],'#362e37');
  pixels(ctx,x,s.y,s.w,3,'#ceb38b');
  pixels(ctx,x+3,s.y+3,s.w-6,5,'#826759');
  for(let i=5;i<s.w-8;i+=8){
    const tone=hash2(i,s.x,4);
    pixels(ctx,x+i,s.y+5+tone*7,4+tone*6,2,tone>.45?'#655048':'#987860');
    if(tone>.72)pixels(ctx,x+i,s.y-2,5,2,'#829764');
  }
}
function warn(ctx,e,cam){
  const x=e.x-cam;
  const color={charge:'#f1c579',water:'#90ddf6',fire:'#ff927a',rain:'#f598ce',leap:'#a3e294',blade:'#ebc5ff'}[e.move];
  ctx.globalAlpha=.58;
  if(e.move==='rain'){
    for(const d of [-78,0,78])pixels(ctx,e.mark-cam+d-11,62,22,FLOOR-62,color);
  }else if(e.move==='leap'){
    pixels(ctx,x-30,e.y-73,60,3,color);
  }else{
    const width=e.move==='charge'?134:174;
    pixels(ctx,e.face>0?x:x-width,e.y-(e.move==='charge'?6:e.move==='blade'?37:31),width,3,color);
  }
  ctx.globalAlpha=1;
}
export function paint(ctx,layers,g,clock,moving){
  const cam=Math.round(camera(g)),t=reduced?0:Math.floor(clock*30)/30;
  pixels(ctx,0,0,W,H,'#121925');
  layers?.forEach((plate,i)=>{
    let x=i*spacing-Math.round(cam*.96);
    if(i===layers.length-1)ctx.drawImage(plate,x,0,672,H);
    else ctx.drawImage(plate,x,0);
  });
  atmosphere(ctx,t,cam);
  for(const s of ledges)shelf(ctx,s,cam);
  if(g.portal){
    const x=g.portal.x-cam,y=g.portal.y;
    const arch=(w,h,c,base=y)=>polygon(ctx,[[x-w,base],[x-w,base-h+14],[x-w+6,base-h+6],[x-6,base-h],[x+6,base-h],[x+w-6,base-h+6],[x+w,base-h+14],[x+w,base]],c);
    arch(18,64,'#17242f');arch(15,60,'#57978f');arch(11,55,'#b9ffe3');arch(9,52,'#2e777c');
    for(let i=0;i<7;i++){
      const py=y-5-(i*7+Math.floor(t*24))%41;
      pixels(ctx,x-6+(i*7)%9,py,5,2,i%2?'#77e7d7':'#d8ffe6');
    }
    pixels(ctx,x-22,y-2,44,3,'#7ec0a9');
    ctx.font='bold 12px sans-serif';ctx.textAlign='center';
    ctx.fillStyle='#111b28';ctx.fillRect(x-31,y-86,62,17);
    ctx.fillStyle='#d8ffe6';ctx.fillText('返回选关',x,y-73);
  }
  if(g.lock!==null){
    for(const x of [6,634])for(let y=45;y<FLOOR;y+=10)pixels(ctx,x,y,2,5,'#f4c384a0');
  }
  if(!g.scene)for(const e of g.enemies){
    if(e.tell>0)warn(ctx,e,cam);
    const x=e.x-cam;
    const sprite=e.type==='boss'?(g.config.speaker==='女'?'prince':'boss'):e.type==='elf'?(g.config.speaker==='女'?'boss':'prince'):e.type;
    drawSprite(ctx,sprite,x,e.y,e.type==='boss'?5:e.type==='elf'?4:2.7,e.face,t,e.tell<=0,e.flash>0);
    if(e.entrance<=0){
      const w=['boss','elf'].includes(e.type)?52:30;
      pixels(ctx,x-w/2,e.y-bodyHeight(e.type)-10,w,3,'#211b2b');
      pixels(ctx,x-w/2,e.y-bodyHeight(e.type)-10,w*e.hp/e.max,3,'#e9758d');
    }
  }
  for(const p of g.danger){
    const color={fire:'#ff9465',water:'#62d5ed',rain:'#e989ca',blade:'#e0a7ff'}[p.kind];
    const x=p.x-cam;
    if(p.kind==='blade'){
      const d=Math.sign(p.vx);
      polygon(ctx,[[x-d*35,p.y+8],[x-d*13,p.y-5],[x+d*16,p.y-9],[x+d*7,p.y+1],[x-d*4,p.y+7]],color);
      pixels(ctx,x-d*9,p.y-1,20,2,'#fff0ff');
      continue;
    }
    pixels(ctx,x-7,p.y-5,15,10,color);
    pixels(ctx,x-3,p.y-2,7,4,'#fff1d0');
    pixels(ctx,x-Math.sign(p.vx)*13-3,p.y-1,5,3,color);
  }
  for(const p of g.shots){
    const x=p.x-cam,d=Math.sign(p.v);
    pixels(ctx,x-d*13,p.y,d*19,2,'#c99e63');pixels(ctx,x+d*4,p.y-1,d*5,4,'#ffedb9');
  }
  const p=g.hero;
  if(g.invuln===0||Math.floor(g.invuln*17)%2){
    for(const [i,player] of g.players.entries()){
      if(i)ctx.filter='hue-rotate(78deg)';
      drawSprite(ctx,'goblin',player.x-cam,player.y,2.65,player.face,t,moving[i]&&player.grounded&&!player.slide,false,player.slide>0?.37:1);
      ctx.filter='none';
      if(g.players.length>1){
        ctx.font='bold 9px monospace';ctx.textAlign='center';
        ctx.fillStyle=i?'#a8e9ff':'#fff0aa';ctx.fillText(`${i+1}P`,player.x-cam,player.y-(player.slide?18:38));
      }
    }
  }
  if(g.scene){
    const e=g.enemy;
    const x=g.sceneX-cam,y=g.sceneY, prince=e.x-cam;
    drawSprite(ctx,g.config.speaker==='女'?'prince':'boss',prince,e.y,5,e.face,t,e.x>g.sceneBossX,false);
    if(g.scene>1.25)drawSprite(ctx,g.config.speaker==='女'?'boss':'prince',x,y,4,-1,t,false,false);
    else if(g.scene>.42){
      ctx.globalAlpha=Math.min(1,(g.scene-.42)*2);
      drawSprite(ctx,'goblin',x,y,3,-1,t,false,false);
      ctx.globalAlpha=1;
    }
    if(g.scene>=.84&&g.scene<=1.4)polygon(ctx,[[x-49,y-11],[x+35,y-62],[x+65,y-63],[x+12,y-28]],'#fff1d8');
  }
  if(g.effect){
    const {t:life,kind,x,y}=g.effect;
    const progress=1-life/.85, sx=x-cam;
    ctx.globalAlpha=Math.min(1,life*2.8);
    if(kind==='super'){
      const ray=24+Math.sin(progress*Math.PI)*80;
      polygon(ctx,[[sx-ray,0],[sx+ray,0],[sx+22,y],[sx-22,y]],'#cfa7f88a');
      polygon(ctx,[[sx-9,0],[sx+10,0],[sx+13,y],[sx-12,y]],'#fff0d4');
      for(let i=0;i<30;i++){
        const angle=i*.87, radius=progress*(40+hash1(i,70)*153);
        pixels(ctx,sx+Math.cos(angle)*radius,y-16+Math.sin(angle)*radius*.55,2+i%4,3,i%2?'#e1a9ff':'#fff1aa');
      }
    }else{
      const from=p.x-cam, yy=y-22;
      polygon(ctx,[[from,yy],[sx,yy-9],[sx+30,yy],[sx,yy+9]],'#edb661');
      pixels(ctx,Math.min(from,sx),yy-1,Math.abs(sx-from),3,'#fff7d4');
    }
    ctx.globalAlpha=1;
  }
  leaves(ctx,t,cam);
}

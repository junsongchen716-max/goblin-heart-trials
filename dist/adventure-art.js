const W=640,H=360;
const sprites={
  goblin:['.....oooo.....','....oggggo....','oo.oggggggo.oo','ogooggggggoogo','oggggggggggggo','..ogwkggkwgo..','...oggglgggo..','....ogddgoo...','...obbbbboo...','..obbsbbgbo...','..obbbsbgbo...','...ossssoo....','...ob..bo.....','..ooo..ooo....'],
  boss:['.....oooo.....','....ohhhho....','...ohhhhhho...','..ohhffffho.oo','..ohfkwffhofo.','..ohfffffffho.','..ohhffffhho..','...ohhqqhho...','....oqqqqo....','...oqkqqkqo...','...oqqqqqqo...','..oqkqqqkqo...','..ooooooo.....','....oo.oo.....'],
  boar:['.....oooooo......','...obbsssssoo....','.oobbbbbbbbbboo..','obbdbbbbbbdbkkow.','obbbbbbbbbbbfffo.','.ooobbbbbboowo...','...oo..oo.o......','...oo..oo........'],
  fox:['........o...o....','...o...oso.oso...','..oso..osssso....','.owssoossskkso...','..osssssssssfwo..','...osssssffooo...','.....osoo.so.....','.....ooo..oo.....'],
  prince:['....ohho......','...owhhwo.....','...ohhhho.....','..ohffffho....','..ohfkwfhoo...','..ohfffffoo...','...ohqqho.....','....oqqo......','...okqqko.....','..okkkqqkoo...','..okqkqkkwo...','..okkkkkoo....','...oo.oo......','..ooo.ooo.....'],
  bat:['oo...........oo','oqo...ooo...oqo','oqqo.oqkqo.oqqo','.ooqqqkqkqqqoo.','...ooqqqqqoo...','.....oo.oo.....'],
  slime:['......oooo.....','....ooggggoo...','..oogllgggggo..','.ogggggkgkgggo.','ogggggggggggggo','oobbgggggggboo.','.ooooooooooo...'],
  guard:['.....oooo.....','....odggdo....','...odggggdo...','...odkkggdo...','....odddoo....','...odgdgdgo...','..odgggggddo..','..oddddgddoo..','...odgddgdo...','...oddo.ddo...','..ooo..ooo....']
};
const palette={o:'#261b2b',g:'#84ad65',w:'#f4e2a0',k:'#3e2644',l:'#c8d477',d:'#4c6b50',b:'#94664d',s:'#bd8557',h:'#e9cd94',f:'#edb396',q:'#aa77ad'};
const colors={ember:'#ffc575',forest:'#f4d695',mine:'#75ead9',water:'#97c9db',wind:'#cec1e6',moon:'#d8b4f5'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const backdrops=new Map();
export function preload(path){
  if(backdrops.has(path))return;
  const img=new Image();
  img.src=path;
  backdrops.set(path,img);
}
export const backdropReady=path=>Boolean(backdrops.get(path)?.complete);
const rand = i => ((i*2654435761>>>0)%997)/997;
function hangingLeaves(ctx,t,cam,side){
  const origin=side===1?-6:W+6;
  ctx.fillStyle='#111e22';
  for(let i=0;i<6;i++){
    const sway=Math.round(Math.sin(t*.84+i*.27)*(2+i*.65));
    const x=origin+side*(i*12+5)-cam;
    const y=i*3;
    ctx.fillRect(x+sway,y,side*16,3);
    for(let j=0;j<5;j++){
      const drop=y+5+j*3;
      const left=x+side*(8-j*2)+sway;
      ctx.fillRect(left,drop,side*Math.max(2,12-j*2),3);
    }
  }
}
function ambient(ctx,area,t,cam,ground){
  ctx.fillStyle=colors[area.effect];
  if(area.effect==='water'){
    for(let i=1;i<30;i++){
      const x=((rand(i)*W+Math.sin(t*.65+i)*17-cam*.4+W)%W)|0,y=(ground+11+rand(i+54)*(H-ground-14))|0;
      ctx.globalAlpha=.06+.14*Math.sin(t*.9+i)**2;
      ctx.fillRect(x,y,6+rand(i+88)*36,1);
    }
  } else if(area.effect==='wind') {
    for(let i=1;i<9;i++){
      const x=((rand(i)*W+t*(12+i)-cam*.6)%W)|0,y=(ground+19+rand(i+62)*55)|0;
      const g=ctx.createLinearGradient(x-80,y,x+120,y);
      g.addColorStop(0,'#cbbddd00');g.addColorStop(.55,'#cbbddd25');g.addColorStop(1,'#cbbddd00');
      ctx.fillStyle=g;ctx.fillRect(x-80,y,200,2+(i%3));
    }
  } else {
    for(let i=1;i<34;i++){
      const leaf=area.effect==='forest'&&i%4===0;
      const x=((rand(i)*W+Math.sin(t*(leaf?.6:.3)+i)*(leaf?14:6)+W-cam*.6)%W)|0;
      const span=ground-61;
      const y=(43+(rand(i+42)*span+t*(leaf?9:-3)+10000*span)%span)|0;
      ctx.globalAlpha=.16+.42*Math.sin(t*.76+i)**2;
      ctx.fillRect(x,y,leaf?4:i%5===0?2:1,leaf?2:1);
    }
    if(area.effect==='ember'||area.effect==='mine'||area.effect==='moon'){
      const lampX=area.effect==='ember'?173:area.effect==='mine'?132:464;
      const glow=ctx.createRadialGradient(lampX,111,0,lampX,111,77);
      glow.addColorStop(0,area.effect==='moon'?'#dba5ff29':'#ffae5227');glow.addColorStop(1,'#00000000');
      ctx.globalAlpha=.68+.29*Math.sin(t*1.9)**2+.04*Math.sin(t*11);ctx.fillStyle=glow;ctx.fillRect(lampX-77,34,154,154);
    }
  }
  ctx.globalAlpha=1;
}
export function drawSprite(ctx,type,x,ground,scale,face,t,moving,flash,flatten=1){
  const pixel=sprites[type];
  const width=pixel[0].length*scale,height=pixel.length*scale;
  const walk=moving?Math.round(Math.sin(t*18)*scale):0;
  const bounce=type==='bat'?-23-Math.round(6*Math.sin(t*9)):walk<0?walk:0;
  ctx.fillStyle='#130e1980';ctx.fillRect(Math.round(x-width*.37),ground-2,Math.round(width*.74),4);
  ctx.save();ctx.translate(Math.round(x),Math.round(ground-height*flatten+bounce));ctx.scale(face,flatten);
  pixel.forEach((row,j)=>[...row].forEach((c,i)=>{
    if(c==='.')return;
    const offset=j>=pixel.length-2 ? (i<pixel[0].length/2?walk:-walk) : 0;
    ctx.fillStyle=flash?'#ffdbc5':palette[c];
    ctx.fillRect(Math.round(i*scale-width/2+offset),j*scale,scale,scale);
  }));
  ctx.restore();
}
export function draw(ctx,g,ms,moving){
  const t=reduced?0:ms/1000;
  const {area}=g;
  const img=backdrops.get(area.path);
  const ground=Math.round(area.ground*H);
  const cam=Math.round((g.x-W/2)/34);
  ctx.fillStyle='#191929';ctx.fillRect(0,0,W,H);
  if(img?.complete&&img.naturalWidth)ctx.drawImage(img,-10-cam,0,W+20,H);
  else if(!img?.complete)return;
  ambient(ctx,area,t,cam,ground);
  const e=g.enemy;
  if(g.bossTarget!==null&&e?.hp>0){
    ctx.fillStyle='#f887ae55';ctx.fillRect(g.bossTarget-73,ground-9,146,9);
    ctx.fillStyle='#ffcecf';ctx.fillRect(g.bossTarget-73,ground,146,2);
  }
  if(g.blast>0){ctx.fillStyle=`rgba(236,145,201,${g.blast*.45})`;ctx.fillRect(0,0,W,H);}
  if(e?.hp>0){
    const scale=e.type==='boss'?5:e.type==='bat'?3:4;
    drawSprite(ctx,e.type,e.x,ground,scale,1,t,e.active&&!e.tell&&e.type!=='boss',e.flash>0);
    if(e.type!=='boss'){
      const y=ground-(sprites[e.type].length*scale)-(e.type==='bat'?43:22);
      ctx.fillStyle='#211929';ctx.fillRect(e.x-24,y,48,4);
      ctx.fillStyle=e.tell?'#ffd388':'#ee7d8d';ctx.fillRect(e.x-24,y,48*e.hp/({boar:14,bat:10,slime:12,guard:21}[e.type]),4);
      if(e.tell){ctx.fillStyle='#ffd388';ctx.fillRect(e.x-1,y-14,3,8);ctx.fillRect(e.x-1,y-4,3,3);}
    }
  }
  if(g.hurt<=0||Math.floor(g.hurt*20)%2===0)drawSprite(ctx,'goblin',g.x,ground,4,g.facing,t,Boolean(moving),g.hurt>.45);
  if(g.swing>0){
    ctx.fillStyle='#ffe2a7';const x=g.x+g.facing*22,y=ground-29;
    for(let i=0;i<7;i++)ctx.fillRect(x+g.facing*i*4,y+i,5,2);
    if(e?.type==='boss'&&e.flash>0){
      ctx.fillStyle='#ffd9fa';for(let i=0;i<32;i++)ctx.fillRect(g.x+(e.x-g.x)*i/32,ground-29-Math.sin(i/32*Math.PI)*27,3,2);
    }
  }
  if(area.effect==='forest')hangingLeaves(ctx,t,cam,1);
}

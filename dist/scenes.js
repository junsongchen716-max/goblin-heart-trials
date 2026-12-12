import {
  createApp, setFrame, blockoutScene, bakeScene, buildPalette, registerPalette, hexToLinear,
  shapeOf, formOf, materialOf, paintSurface,
} from './engine/pixelcore.js';

const W = 384;
const H = 192;
const flat = { kind: 'flat' };
const relief = { kind: 'relief' };
const round = { kind: 'round', of: 'cylinder' };
const floor = { kind: 'plane', pitch: 56, horizon: 0.52 };
const ridge = { kind: 'plane', pitch: 28, ridged: { along: 'v', period: .022, profile: 'step' } };
const outline = (...points) => ({ outline: points });
const box = (x, y, w, h, kind = 'rect') => ({ box: [x, y, w, h], kind });
function shape(id, plane, geometry, tone, form = flat, pattern = 'none', extra = {}) {
  return {
    id, plane, shape: geometry, tone, form,
    role: extra.emis ? 'light' : 'mass',
    material: { ramp: [tone], body: tone, cast: 'none', pattern: { kind: pattern, cell: .046 }, ...extra },
  };
}
const lamp = (x,y,color,radius=.28) => ({ x, y, color, radius, plane: 'play' });
const point = (x, y, i) => shape(`glow-${i}`, 'play', box(x-.005,y-.014,.01,.024),0xffc781,flat,'none',{emis:110});
const hill = (id, plane, color, height, phase) => shape(id,plane,outline(
  ...Array.from({length:25},(_,i)=>[i/24,height+Math.sin(i*.65+phase)*.055+Math.sin(i*1.4+phase)*.025]),
  [1,.87],[0,.87],
),color,relief,'clumps');
const tree = (i, x, y, w, h, plane, colors) => [
  shape(`trunk-${i}`, plane, outline([x-w*.18,y+h],[x+w*.2,y+h],[x+w*.08,y],[x-w*.07,y]), colors[0],round,'streaks'),
  shape(`crown-${i}`, plane, outline([x-w*.57,y+h*.68],[x-w*.33,y+h*.36],[x-w*.4,y+h*.32],[x-w*.15,y+h*.12],[x,y-h*.12],[x+w*.23,y+h*.12],[x+w*.25,y+h*.32],[x+w*.55,y+h*.64],[x+w*.36,y+h*.72]),colors[1],relief,'clumps'),
];

function woods() {
  return [
    hill('ridge','far',0x48485e,.39,1), hill('mist-bank','mid',0x495b5b,.48,4),
    ...[.08,.17,.28,.39,.51,.62,.72,.83,.95].flatMap((x,i)=>tree(i,x,.24+(i%3)*.035,.13,.51-(i%4)*.036,'mid',[0x334047,0x3f5355])),
    shape('path','play',outline([0,.75],[.32,.73],[.46,.64],[.62,.65],[.81,.77],[1,.84],[1,1],[0,1]),0x65715a,floor,'clumps'),
    ...tree('a',.10,-.08,.32,.93,'fore',[0x24293a,0x283945]),
    ...tree('b',.95,-.12,.23,.88,'fore',[0x292538,0x253943]),
    shape('post','play',box(.59,.36,.21,.38),0x6c4949,flat,'boards'),
    shape('roof','play',outline([.56,.40],[.70,.25],[.83,.39],[.81,.42],[.58,.42]),0x87565b,ridge,'scales'),
    shape('mailbox','play',box(.63,.48,.10,.14),0x392a3e,flat,'panels'),
    shape('sign','play',box(.65,.52,.065,.023),0xc7af93),
    point(.768,.48,0),
  ];
}

function market() {
  const stall = (i,x,y,w,c) => [
    shape(`vendor-${i}`,'mid',box(x,y,w,.31),0x665063,flat,'boards'),
    shape(`tent-${i}`,'mid',outline([x-.02,y+.03],[x+w*.48,y-.18],[x+w+.025,y+.02],[x+w,y+.11],[x,y+.10]),c,ridge,'weave'),
  ];
  return [
    hill('ridge','far',0x64617c,.44,3),
    ...stall(0,.02,.42,.24,0x9b726b), ...stall(1,.30,.44,.24,0x776990), ...stall(2,.79,.47,.22,0x8d637b),
    shape('plaza','play',box(0,.715,1,.285),0x867080,floor,'tiles'),
    shape('shop','play',box(.48,.35,.34,.39),0x765769,flat,'boards'),
    shape('counter-hole','play',box(.51,.44,.275,.20),0x3f2d47),
    shape('counter','play',box(.48,.65,.34,.07),0x9c675f,ridge,'boards'),
    shape('awning','play',outline([.47,.43],[.52,.31],[.78,.31],[.84,.43],[.81,.46],[.77,.45],[.74,.46],[.68,.45],[.64,.46],[.60,.45],[.55,.46],[.50,.45]),0xc27a77,ridge,'weave'),
    ...[.54,.59,.64,.72,.76].map((x,i)=>shape(`flowers-${i}`,'play',box(x,.54+(i%3)*.018,.035,.10,'ellipse'),[0xdd8f99,0xe9ac77,0xaca8c3][i%3],relief,'clumps')),
    ...[.24,.49,.81,.91].map((x,i)=>point(x,.468+(i%2)*.035,i)),
    shape('box-left','fore',box(0,.80,.14,.20),0x4e354b,flat,'boards'),
    shape('box-right','fore',box(.93,.82,.07,.18),0x513349,flat,'boards'),
  ];
}

function lake() {
  return [
    shape('moon','sky',box(.72,.09,.104,.207,'ellipse'),0xe9cf9c,flat,'none',{light:{unlit:true}}),
    hill('ridge','far',0x4e4d77,.37,5), hill('shore','mid',0x47566e,.53,0),
    shape('water','play',box(0,.58,1,.42),0x4a6883,floor,'streaks',{reflect:.25,gloss:.6}),
    ...Array.from({length:21},(_,i)=>shape(`ripples-${i}`,'play',box(.08+((i*37)%81)/100,.62+i*.016,.018+(i%5)*.012,.006),i%3?0x66899b:0xc499a0)),
    shape('bridge','play',outline([0,.78],[.20,.74],[.35,.69],[.55,.68],[.75,.71],[1,.76],[1,.86],[.77,.80],[.57,.79],[.39,.80],[.2,.83],[0,.87]),0x8f727d,ridge,'courses'),
    ...[.20,.41,.65,.84].map((x,i)=>shape(`pier-${i}`,'play',box(x,.74,.038,.14+(i%2)*.016),0x67526a,round,'courses')),
    ...[.32,.58,.78].flatMap((x,i)=>[shape(`lightpost-${i}`,'play',box(x,.54,.013,.17),0x5a4b65),point(x+.005,.55,i)]),
    ...tree('reeds-a',.02,.63,.18,.38,'fore',[0x393752,0x36465f]),
    ...tree('reeds-b',.98,.61,.15,.43,'fore',[0x42354f,0x39445f]),
  ];
}

const scenePlans = [
  { ink: 0x333d58, haze: 0x777f83, accent: 0xffba7e, shapes: woods(), lamps: [lamp(.768,.48,0xffae75)] },
  { ink: 0x785b7b, haze: 0x8c758e, accent: 0xffbc80, shapes: market(), lamps: [lamp(.49,.51,0xffa171),lamp(.81,.46,0xffbf88)] },
  { ink: 0x414675, haze: 0x687596, accent: 0xffc393, shapes: lake(), lamps: [lamp(.32,.55,0xffbb84),lamp(.58,.55,0xffad7d)], mirrors:[{ axis:'y',line:.60,plane:'play' }] },
];
const planes = [
  { name:'fore',depth:-.24,value:[22,42] },
  { name:'play',depth:0,value:[36,72] },
  { name:'mid',depth:.49,value:[37,64] },
  { name:'far',depth:.75,value:[42,63] },
  { name:'sky',depth:1,value:[36,66] },
];
const goblin = [
  '.....oooo.....','....oggggo....','oo.oggggggo.oo','ogooggggggoogo','oggggggggggggo','..ogwkggkwgo..','...oggglgggo..',
  '....ogddgoo...','...obbbbboo...','..obbsbbgbo...','..obbbsbgbo...','...ossssoo....','...ob..bo.....','..ooo..ooo....',
];
const elf = [
  '.....oooo.....','....ohhhho....','...ohhhhhho...','..ohhffffho.oo','..ohfkwffhofo.','..ohfffffffho.','..ohhffffhho..',
  '...ohhqqhho...','....oqqqqo....','...oqkqqkqo...','...oqqqqqqo...','..oqkqqqkqo...','..ooooooo.....','....oo.oo.....',
];
const colors = { o:'#272033',g:'#91b96e',w:'#f7e7b9',k:'#362a45',l:'#b6ce7c',d:'#617e57',b:'#8e644e',s:'#b67d50',h:'#d7c08d',f:'#f1be9d',q:'#b696bc' };
function figure(ctx, pixels, x, y, s) {
  ctx.fillStyle = '#231a3070';
  ctx.fillRect(x-2,y+pixels.length*s-2,pixels[0].length*s+4,5);
  pixels.forEach((row,j) => [...row].forEach((pixel,i) => {
    if (pixel === '.') return;
    ctx.fillStyle = colors[pixel];
    ctx.fillRect(x+i*s,y+j*s,s,s);
  }));
}

export async function startScenes(canvas, overlay) {
  setFrame(W,H);
  const ctx = overlay.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  function paintActors(ms) {
    const t = reduced ? 0 : ms / 1000;
    ctx.clearRect(0,0,W,H);
    for (let i=0;i<26;i++) {
      const x = Math.round((i*71+29+Math.sin(t*.55+i)*5)%W);
      const y = Math.round(34+(i*47)%133+Math.cos(t*.7+i)*3);
      ctx.fillStyle = i%3 ? '#f6bf7c88' : '#e1cdf8b5';
      ctx.globalAlpha = .42 + .4 * Math.sin(t+i)**2;
      ctx.fillRect(x,y,i%5===0?2:1,1);
    }
    ctx.globalAlpha = 1;
    figure(ctx,goblin,[151,105,139][current],[126,125,115][current],3);
    if (current > 0) figure(ctx,elf,[0,277,226][current],[0,121,111][current],3);
    if (!reduced) requestAnimationFrame(paintActors);
  }
  paintActors(0);
  const scenes = Object.fromEntries(scenePlans.map((plan,i)=>[`level${i}`, app => {
    const sky = shape('open-sky','sky',box(0,0,1,1),plan.ink);
    const built = blockoutScene({
      version: 1, size:[W,H], scene:[W,H], planes, shapes:[sky,...plan.shapes],
      light:{key:{azimuth:114,elevation:40,color:0xffe0c1,intensity:.88},fill:{near:.56,far:.64},
        haze:{color:plan.haze,from:.12,to:.69},lamps:plan.lamps,mirrors:plan.mirrors??[]},
      motion:[],regions:[],
    }, { view:[W,H], paint:{shapeOf,formOf,materialOf,paintSurface} });
    const palette = `goblin-${i}`;
    return {
      camera:{x:built.first[0],y:built.first[1]},
      enter() {
        registerPalette(palette,buildPalette({colors:built.colors}));
        app.renderer.setEnvironment(built.stack.apply({...built.env,palette,bloom:{halo:0},lights:{dither:.015}}));
        app.renderer.preloadPalette(palette);
        app.setLayers(bakeScene({layers:built.stack.layers,stages:built.stages,view:[W,H],size:built.size,seed:built.seed}));
        canvas.dataset.scene=String(i);
      },
      render(renderer) {
        built.lamps.forEach((source,j)=>renderer.addLight({...source,name:`lantern-${j}`,kind:'point',color:hexToLinear(source.color),soft:true,intensity:.38}));
      },
    };
  }]));
  const app = await createApp({
    canvas,width:W,height:H,seed:57,scenes,initial:'level0',
    rendererOptions:{autoResize:false},
  });
  app.start();
  return { show(index) {
    if (current === index) return;
    current = index;
    app.replace(`level${index}`);
    if (reduced) paintActors(0);
  } };
}

const themes = [
  ['月影森林','01-home','02-boarwoods','05-boss'],
  ['风车田野','06-chimney-lane','07-old-mill','24-windmill-field'],
  ['蘑菇溪岸','08-mushroom-bank','11-fern-valley','12-hollow-oak'],
  ['猎人的沼地','09-hunters-camp','10-boar-mire','21-marsh-boardwalk'],
  ['石衣峡谷','13-scree-ravine','04-bridge','25-rope-span'],
  ['矿灯之下','03-mine','14-mine-hoist','16-miners-bunkhouse'],
  ['荧河洞窟','17-bat-grotto','15-glow-river','18-rail-junction'],
  ['废弃渡口','19-fallen-shrine','20-lantern-ferry','22-abandoned-market'],
  ['炉火坡道','24-windmill-field','23-forge-veranda','26-thorn-gate'],
  ['荆棘哨塔','25-rope-span','26-thorn-gate','27-gate-watchtower'],
  ['苔石回廊','19-fallen-shrine','28-moss-cloister','29-herbal-orangerie'],
  ['玻璃温室','11-fern-valley','29-herbal-orangerie','30-silver-hot-springs'],
  ['银雾温泉','15-glow-river','30-silver-hot-springs','31-mirror-gallery'],
  ['幻镜长廊','28-moss-cloister','31-mirror-gallery','32-moonstone-archive'],
  ['月石档案馆','31-mirror-gallery','32-moonstone-archive','33-astrolabe-workshop'],
  ['星盘高地','27-gate-watchtower','33-astrolabe-workshop','25-rope-span'],
  ['荆冠外庭','22-abandoned-market','26-thorn-gate','34-thorn-crown-hall'],
  ['无月回廊','17-bat-grotto','32-moonstone-archive','34-thorn-crown-hall'],
  ['归月之路','35-moonlit-homeward','30-silver-hot-springs','33-astrolabe-workshop'],
  ['月蚀王庭','35-moonlit-homeward','34-thorn-crown-hall','05-boss']
];
export const levels=themes.map(([name,...art],i)=>{
  const mobs=2+Math.round(i*28/19), miniHits=10, bossHits=i===0?8:10+Math.round(i*10/19);
  const mobHits=Array.from({length:mobs},(_,n)=>1+Number(i>=5&&n%4===2)+Number(i>=13&&n%9===5));
  const hits=mobHits.reduce((a,b)=>a+b,0)+miniHits+bossHits;
  return {name,art,mobs,mobHits,miniHits,bossHits,hits,
    quiz:Math.max(7,Math.ceil((hits-miniHits)/5)+3),speaker:i%2?'男':'女'};
});
export function questionDeck(banks,level,attempt=0){
  // Each bank contributes ten distinct source questions per level. Attempts rotate
  // within that pool; the original question numbers also identify recorded clips.
  const offset=(attempt*7)%20;
  return Array.from({length:20},(_,i)=>{
    const p=(i+offset)%20, volume=p%2+1, row=level*10+Math.floor(p/2);
    const index=volume===1?(row*73)%200:row;
    return {...banks[volume-1][index],volume};
  }).slice(0,levels[level].quiz);
}
export const portraitFor=speaker=>({'女':'art/elf-princess.png','男':'art/elf-prince.png'})[speaker]??null;

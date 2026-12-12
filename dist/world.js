// The route starts at the burrow and ends at the observatory; the last plate is the epilogue.
const plates = {
  1:['home','洞口营地'],2:['boarwoods','獠牙林'],3:['mine','回声矿道'],4:['bridge','荆棘断桥'],5:['boss','月蚀观星殿'],
  6:['chimney-lane','烟囱巷'],
  7:['old-mill','旧磨坊'],
  8:['mushroom-bank','蘑菇坡'],
  9:['hunters-camp','猎人营地'],
  10:['boar-mire','獠牙泥沼'],
  11:['fern-valley','紫蕨谷'],
  12:['hollow-oak','古树腹道'],
  13:['scree-ravine','碎石峡'],
  14:['mine-hoist','矿井升降台'],
  15:['glow-river','荧石暗河'],
  16:['miners-bunkhouse','废矿工棚'],
  17:['bat-grotto','蝙蝠钟乳洞'],
  18:['rail-junction','铁轨岔口'],
  19:['fallen-shrine','坍塌神龛'],
  20:['lantern-ferry','漂灯渡口'],
  21:['marsh-boardwalk','雾沼栈道'],
  22:['abandoned-market','荒村集市'],
  23:['forge-veranda','铁匠门廊'],
  24:['windmill-field','风车旷野'],
  25:['rope-span','绞索吊桥'],
  26:['thorn-gate','藤蔓关门'],
  27:['gate-watchtower','守门箭楼'],
  28:['moss-cloister','苔阶回廊'],
  29:['herbal-orangerie','玻璃药园'],
  30:['silver-hot-springs','银叶温泉'],
  31:['mirror-gallery','镜水长廊'],
  32:['moonstone-archive','月石档案馆'],
  33:['astrolabe-workshop','星盘工房'],
  34:['thorn-crown-hall','荆冠礼厅'],
  35:['moonlit-homeward','月下归途'],
};
const phases = [
  ['地穴边境','ember',[1,6,7,9]],
  ['獠牙森林','forest',[8,2,10,11,12,13]],
  ['回声矿脉','mine',[3,14,17,18,16,15]],
  ['雾河南岸','water',[19,20,21,22,23,24]],
  ['荆棘要塞','wind',[25,4,26,27]],
  ['精灵旧庭','moon',[28,29,30,31,32,33,34,5]],
  ['月下归途','moon',[35]],
];
const enemies = {
  2:'boar',10:'boar',12:'slime',3:'bat',17:'bat',18:'slime',15:'slime',21:'slime',
  24:'boar',25:'bat',26:'guard',27:'guard',29:'slime',32:'bat',34:'guard',5:'boss',
};
const ground = {4:.666,5:.755,7:.76,12:.746,14:.743,15:.742,17:.746,20:.744,21:.735,23:.755,25:.748,30:.743,31:.755};
export const route = phases.flatMap(([chapter,effect,ids]) => ids.map(id => {
  const [slug,name] = plates[id];
  return { id,name,chapter,path:`art/${String(id).padStart(2,'0')}-${slug}.jpg`,
    effect:id===15||id===30||id===31?'water':effect, ground:ground[id]??.764, enemy:enemies[id] };
}));
export const foe = {
  boar:{name:'獠牙野猪',hp:14,pace:89,wind:.67,dmg:11,r:34},
  bat:{name:'矿洞蝙蝠',hp:10,pace:100,wind:.48,dmg:8,r:27},
  slime:{name:'回声泥怪',hp:12,pace:53,wind:.82,dmg:9,r:29},
  guard:{name:'荆棘守卫',hp:21,pace:58,wind:.66,dmg:15,r:39},
  boss:{name:'精灵 · 露弥',hp:52,pace:0,wind:1,dmg:16,r:42},
};

// Correctness comes from explicit behaviour described in each fictional message.
export const encounters = {
  2: { message:'我没说要你熬夜呀。不过猜我有没有回消息，应该挺好玩的？', context:'贝壳每隔三分钟就闪，说明书写着“闪烁与新消息无关”。明早你得巡林。',
    ask:'如何处理这条消息？', options:['等到看到她的新消息','告诉她明天聊，先去休息','再追问几遍是不是在生气'], correct:1, reward:'shield', why:'闪烁没有提供任何新信息。说明你什么时候有空，然后去休息。'},
  3: { message:'他们都不理解我。等我没别人可找时，就来找你吧。', context:'她三次只在和别人吵架后联系你。上次你提过自己的困难，她推掉了话题。',
    ask:'回应之前，最该留意哪一点？', options:['照顾她是我唯一的责任','只要我一直陪着，她就会把我放在第一位','相处长期只照顾一方的需要'], correct:2,reward:'sword',why:'对方几次索取安慰，却回避你的需要。这是有记录的相处模式。'},
  20: { message:'周末想一起去渡口吗？你上次说周六要值班，周日也行。', context:'她记得你的安排，主动提出备选时间。此前你拒绝过一次邀请，她也照常联系你。',
    ask:'这次邀请体现了什么？',options:['尊重你的时间，也愿意协调','问两次就是施压','必须答应才能证明在乎'],correct:0,reward:'tonic',why:'对方给你留了拒绝和改时间的空间。'},
  26: { message:'你要是真在乎我，就把你的所有补给留给我。', context:'你说还要靠补给过桥。她拒绝讨论数量，继续要求你全交出来。',
    ask:'你怎么回应？',options:['全交出去，好证明感情','说清自己的需求，给出能承担的帮助','假装答应，背后偷偷拿走'],correct:1,reward:'charm',why:'你可以表达关心，也可以保留过桥需要的补给。'},
  32: { message:'昨天我到得太迟，今天我早点出门。你要改时间的话，告诉我。', context:'她承认了迟到，也给了可验证的改变。之前她有变更都会提前说明。',
    ask:'现在最合适的判断？',options:['一次迟到足以推断她的感情','她道歉了，我就永远不能提这事','可以先接受道歉，再看后续行动'],correct:2,reward:'edge',why:'承诺能否兑现，可以从之后的行动里看出来。'},
};
export const bossQuestions = [
  {message:'要是再没人喜欢我，我就跟你在一起。',context:'每次分手她都来找你，这样说过不止一次。每次复合，她又对你失联。',ask:'在这段相处里，她把你放在什么位置？',options:['好朋友','备胎','心爱且信任的人'],correct:1,why:'她把在一起明确写成了没别人时才用的选项。'},
  {message:'我只想当朋友。上次你难过，我答应来找你，也确实来了。',context:'她有伴侣时依旧正常联系。你拒绝邀约后，她尊重你的安排。',ask:'最符合这些线索的关系是什么？',options:['好朋友','备胎','恋爱承诺'],correct:0,why:'她说清了边界，也在友情里有来有往。'},
  {message:'你忙的话明天回。今天照原定时间见面，好吗？',context:'你们已经明确在交往。她说过的事，多数都有做到。',ask:'这段关系有哪条更有力的证据？',options:['消息回复得很快','你从来不敢拒绝','承诺、行动和对你时间的尊重'],correct:2,why:'把实际行动和承诺对照，比猜回复速度更有依据。'},
  {message:'我不会说我喜欢你，不过不许你跟别人约会。',context:'你已两次要求确认关系。她都回避回答，却继续对你的交友提要求。',ask:'哪一点最值得直接问清？',options:['她如何定义双方的关系和约定','她发消息用的表情','她是不是比你更受欢迎'],correct:0,why:'对方要求排他，却没有与你共同确认这份约定。'},
  {message:'昨晚没回，我在山里没有信号。',context:'这是第一次。她回来后说明情况，也提出改天见。',ask:'现有信息允许你作出什么判断？',options:['一定把我当备胎','一次晚回还不足以推断感情','一定在欲擒故纵'],correct:1,why:'一次晚回复的解释合理，长期行为才提供更强的线索。'},
  {message:'你要是不回，我就让大家都来骂你。',context:'你已经说过晚饭时不会看传声贝。她仍借别人施压。',ask:'优先做什么？',options:['证明自己足够爱她','靠同样的方式反击','停止这一轮对话，保留证据并找支持'],correct:2,why:'威胁已经越过协商范围。先保全自己。'},
  {message:'我还喜欢你，但你说想停一停，我会给你空间。',context:'她提出你们约一个双方都接受的时间再谈，期间没有不断催促。',ask:'什么让这句话可信？',options:['她真的按约定给了空间','语气里有叹号','她提到“喜欢”的次数'],correct:0,why:'实际遵守边界让这句话有了分量。'},
  {message:'别告诉别人我们在来往。我和他吵架了，今晚你陪我。',context:'她只在吵架时约你，而且反复取消了你主动提出的公开见面。',ask:'哪种做法最能澄清处境？',options:['继续等她自己改变','明确问清这段关系并决定自己能接受什么','把所有邀约都当作承诺'],correct:1,why:'明确的问答让你能依据自己的需求作决定。'},
];

export const rewards = {
  shield:{name:'木盾',attack:0,armor:4,heal:8},
  sword:{name:'矿工铁剑',attack:4,armor:0,heal:4},
  tonic:{name:'渡口补给',attack:0,armor:0,heal:28},
  charm:{name:'荆棘护符',attack:2,armor:3,heal:12},
  edge:{name:'月石磨刃',attack:3,armor:0,heal:6},
};

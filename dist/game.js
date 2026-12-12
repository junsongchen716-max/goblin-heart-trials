import { startScenes } from './scenes.js';

const levels = [
  {
    short: '回音邮亭', place: '雾林 · 回音邮亭', speaker: '传声贝 · 02:17',
    line: '精灵说了晚安。传声贝每隔三分钟就闪一次：“对方可能在输入……” 你明早还得下矿。',
    clue: '你把贝壳转了个面。背面刻着小字：“闪烁来自回音，与对方无关。”',
    choices: [
      ['守着贝壳，等一个确定的回复', -2, '贝壳又闪了十七次。你记住了闪烁间隔，还是没收到新消息。'],
      ['留一句“明天聊”，收好贝壳去睡', 0, '你合上盖子。最后一声叮咚，是你的床头闹钟。'],
      ['连发三条，问对方是不是生气了', -2, '你多了三条待回复的消息，也多了三件睡前要想的事。'],
    ],
  },
  {
    short: '许愿集市', place: '灯火集市 · 许愿摊', speaker: '许愿摊老板',
    line: '“买下这束月光花，喜欢的人就能看见你的诚意！” 标价正好是你今天剩下的全部精力。',
    clue: '你翻到花牌背面。精灵下午留了一张便条：“面包摊见。我带果酱，你带面包就好。”',
    choices: [
      ['加钱买最大的花束', -2, '花束很气派。你搬着它走了三条街，连面包铺的门都挤不进去。'],
      ['测试对方会不会先送你花', -1, '你在摊位前来回绕路。对方只看见你错过了面包铺。'],
      ['带面包赴约，把做不动的事留给明天', 0, '精灵拿出一罐酸莓果酱。你们刚好凑齐一顿夜宵。'],
    ],
  },
  {
    short: '月下石桥', place: '月湖 · 三孔石桥', speaker: '精灵 · 露弥',
    line: '“刚才我有点走神。” 你忽然想到这几天攒下的二十七个猜测。夜风把桥灯吹得一明一暗。',
    clue: '露弥一直揉着脚踝，靴边有一道新的划痕。她把另一半面包递给了你。',
    choices: [
      ['问问发生了什么，也说说自己累了', 0, '“鞋磨脚，我走神是在数还有几步。” 她在桥边坐下，给你留了个位置。'],
      ['把二十七个猜测一次全问完', -2, '问到第六个，你们已经忘了第一个问题是什么。'],
      ['说自己一点都不累，继续装没事', -2, '你努力挺直背。露弥只好猜你为什么突然开始走军步。'],
    ],
  },
];

const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries(['restart','route','meter','points','chapter','place','inspect','speaker','dialogue','clue','feedback','choices'].map(id => [id, byId(id)]));
let state;
let art;

function reset() {
  state = { level: 0, energy: 6, clues: 0, observed: false, mode: 'play', message: '', tone: '' };
  render();
}

function control(label, action, number) {
  const button = document.createElement('button');
  button.type = 'button';
  if (number) {
    const key = document.createElement('b');
    key.textContent = number;
    key.setAttribute('aria-hidden', 'true');
    button.append(key);
  }
  button.append(label);
  button.addEventListener('click', action);
  ui.choices.append(button);
}

function choose(index) {
  if (state.mode !== 'play') return;
  const choice = levels[state.level].choices[index];
  if (!choice) return;
  const [, delta, message] = choice;
  state.energy = Math.max(0, state.energy + delta);
  state.message = delta ? `精力 ${delta} · ${message}` : `识破陷阱 · ${message}`;
  state.tone = delta ? 'bad' : 'good';
  state.mode = state.energy === 0 ? 'lost' : delta ? 'retry' : 'clear';
  render(true);
}

function advance() {
  if (state.level === levels.length - 1) state.mode = 'won';
  else Object.assign(state, { level: state.level + 1, observed: false, mode: 'play', message: '', tone: '' });
  render(true);
}

function inspect() {
  if (state.mode !== 'play' || state.observed) return;
  state.observed = true;
  state.clues++;
  render();
}

function render(focusChoice = false) {
  const level = levels[state.level];
  const finished = state.mode === 'won' || state.mode === 'lost';
  ui.chapter.textContent = finished ? '旅程结算' : `第 ${state.level + 1} / ${levels.length} 关`;
  ui.place.textContent = level.place;
  ui.points.textContent = `${state.energy} / 6`;
  ui.meter.replaceChildren();
  for (let i = 0; i < 6; i++) {
    const segment = document.createElement('i');
    segment.classList.toggle('on', i < state.energy);
    ui.meter.append(segment);
  }
  ui.route.replaceChildren();
  levels.forEach(({ short }, i) => {
    const step = document.createElement('li');
    step.textContent = short;
    if (i < state.level || state.mode === 'won') step.className = 'cleared';
    else if (i === state.level) step.setAttribute('aria-current', 'step');
    ui.route.append(step);
  });
  ui.inspect.hidden = state.mode !== 'play' || state.observed;
  ui.speaker.textContent = finished ? '哥布林的冒险日志' : level.speaker;
  ui.dialogue.textContent = state.mode === 'won'
    ? `通关！你带着 ${state.energy} 点精力走到月湖，观察了 ${state.clues} 条线索。露弥问：“明天还散步吗？” 你翻开日历：“下午有空。”`
    : state.mode === 'lost' ? '精力归零。哥布林就地睡着了，冒险日志上多了一行字：“下次先睡饱再出门。”' : level.line;
  ui.clue.hidden = finished || !state.observed;
  ui.clue.textContent = `线索 · ${level.clue}`;
  ui.feedback.hidden = !state.message;
  ui.feedback.className = state.tone;
  ui.feedback.textContent = state.message;
  ui.choices.replaceChildren();
  if (finished) control('再玩一次', () => { reset(); ui.choices.firstElementChild.focus(); }, 1);
  else if (state.mode === 'clear') control(state.level === 2 ? '查看结局' : '前往下一关', advance, 1);
  else if (state.mode === 'retry') control('冷静一下，再选一次', () => {
    Object.assign(state, { mode: 'play', message: '', tone: '' });
    render(true);
  }, 1);
  else level.choices.forEach(([label], i) => control(label, () => choose(i), i + 1));
  art?.show(state.level);
  if (focusChoice) ui.choices.firstElementChild.focus();
}

ui.inspect.addEventListener('click', () => { inspect(); ui.choices.firstElementChild.focus(); });
ui.restart.addEventListener('click', () => { reset(); ui.choices.firstElementChild.focus(); });
document.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (key === 'e') inspect();
  if (/^[123]$/.test(key)) ui.choices.children[Number(key) - 1]?.click();
});

reset();
try {
  art = await startScenes(byId('view'), byId('actors'));
  art.show(state.level);
} catch (error) {
  console.error('Pixelcore render failed', error);
  byId('view').hidden = true;
}

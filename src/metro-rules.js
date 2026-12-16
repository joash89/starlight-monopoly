import { METRO } from './network.js';
import { EVENTS } from './events.js';

export { EVENTS };
export const CARDS = {
  pick:   { name: '遥控骰子', price: 350, description: '指定本次骰子点数，岔路仍可选方向。' },
  double: { name: '双骰卡', price: 180, description: '同时掷两颗骰子，按总点数移动。' },
  shield: { name: '免租卡', price: 450, description: '自动免除下一笔租金，跨回合有效。' },
  build:  { name: '建设卡', price: 550, description: '远程免费升级一处未抵押的自有房产。' },
  bubble: { name: '泡泡陷阱', price: 400, description: '对手停在泡泡上会住院 2 回合，付 500 金币。通缉值 +1。' },
  block:  { name: '路障卡', price: 180, description: '下一位经过的对手必须在此停下。通缉值 +1。' },
  guard:  { name: '守护卡', price: 320, description: '抵挡下一次恶作剧、陷阱或倒霉事件，不能抵租。' },
  heal:   { name: '出院卡', price: 240, description: '住院时可在回合开始立即出院并掷骰。' },
  pardon: { name: '赦免卡', price: 300, description: '清空通缉值，也可在警局免除处罚。' },
  triple: { name: '三骰卡', price: 300, description: '同时掷三颗骰子，按总点数移动。' },
  down:   { name: '降级卡', price: 450, description: '对手一处未抵押的房产降一级，最低 1 级。通缉值 +1。' },
  swap:   { name: '换位卡', price: 350, description: '与另一名行动自由的玩家交换位置，再掷骰。通缉值 +1。' },
  rent:   { name: '加租卡', price: 430, description: '使一处自有房产下次实收租金翻倍。' },
  warp:   { name: '任意门', price: 450, description: '直接前往一座公共建筑并办理业务，代替掷骰。' },
  sleep:  { name: '瞌睡卡', price: 390, description: '让一名对手暂停下个回合。通缉值 +1。' },
  clear:  { name: '清道夫', price: 200, description: '清除全城的泡泡陷阱和路障。' },
};
const CARD_KEYS = Object.keys(CARDS);
const TRANSIT = ['metro','bus','airport'];
const PUBLIC = ['bank','shop','park','hospital','police',...TRANSIT];
const PRANKS = ['bubble','block','sleep','swap','down'];
const MISSIONS = [
  { key: 'villa', name: '别墅收藏家', description: '同时拥有 3 处 2 级或以上房产', goal: 3, reward: 1800, card: 'rent' },
  { key: 'tour', name: '城市探险家', description: '走过 4 个不同街区', goal: 4, reward: 1200, card: 'warp' },
  { key: 'rent', name: '金牌房东', description: '累计收到 3000 金币租金', goal: 3000, reward: 2200, card: 'triple' },
  { key: 'district', name: '街区大亨', description: '集齐任一街区的全部房产', goal: 1, reward: 3000, card: 'build' },
];
const PROPERTIES = METRO.filter(t => t.type === 'property');
const DISTRICTS = [...new Set(PROPERTIES.map(t => t.district))].map(name =>
  PROPERTIES.filter(t => t.district === name).map(t => t.id));
const districtOf = METRO.map(t => DISTRICTS.find(ids => ids.includes(t.id)));
const current = g => g.players[g.turn];
const owned = (g,id) => METRO.filter(t => g.lands[t.id].owner === id);
const emptyLand = () => ({ owner: null, level: 0, mortgage: 0, doubled: false });
const action = () => ({ messages: [], payments: [] });
const choice = (n,label,hint='') => ({ n,label,hint });
// Scope the shared random stream to one synchronous rule step.
let drawRandom=()=>Math.random();
export function withRuleRandom(source,step){
  const previous=drawRandom;
  drawRandom=source;
  try{return step();}finally{drawRandom=previous;}
}
const draw = a => a[Math.floor(drawRandom()*a.length)];
const dice = () => 1 + Math.floor(drawRandom()*6);
function shuffle(list) {
  const bag = [...list];
  for (let i=bag.length-1; i>0; i--) {
    const j = Math.floor(drawRandom()*(i+1));
    [bag[i],bag[j]] = [bag[j],bag[i]];
  }
  return bag;
}

export function createGame({ humans=1, rounds=30, mode='timed' }={}) {
  const seats = Math.max(1,Math.min(4,Math.trunc(humans)||1));
  const missions = shuffle(MISSIONS);
  // Seat zero is always human. Rotate the four styles so no CPU strategy
  // is permanently hidden behind a local seat.
  const players = shuffle(['经营型','稳健型','恶作剧型','策略型']).map((personality,id) => {
    const items = Object.fromEntries(CARD_KEYS.map(k => [k,0]));
    for (const key of ['pick','double','shield','build','bubble','guard','warp','block']) items[key] = 1;
    return {
      id, human: id < seats, personality, pos: 0, prev: 59, coins: 8000, out: false, items,
      shield: false, guard: false, heat: 0, hospital: 0, detention: 0, sleep: 0,
      deposit: 0, loan: 0, blackout: 0, rentBoost: 0, metroPass: 0,
      visited: [], collected: 0, mission: { ...missions[id], done: false },
    };
  });
  return {
    map: 'metro', mode: ['timed','classic','target'].includes(mode) ? mode : 'timed',
    players, lands: METRO.map(emptyLand), traps: {}, deck: shuffle(EVENTS.keys()),
    round: 1, rounds: Math.max(1,Math.trunc(rounds)||30), target: 50000, winners: [],
    turn: 0, phase: 'roll', used: null, pick: null, dice: [], remaining: 0,
    service: '', daytime: 'night', weather: 'clear',
  };
}

export function status(g,id) {
  const p = g.players[id];
  if (p.out) return '已出局';
  return [
    p.hospital && '住院 '+p.hospital+' 回合', p.detention && '拘留 '+p.detention+' 回合',
    p.sleep && '暂停 '+p.sleep+' 回合', p.heat && '通缉 '+p.heat+'/3',
    p.shield && '免租', p.guard && '守护', p.blackout && '停租 '+p.blackout+' 回合',
    p.rentBoost && '双倍租金 '+p.rentBoost+' 回合', p.metroPass && '地铁券 ×'+p.metroPass,
  ].filter(Boolean).join(' · ');
}

export function isMonopoly(g,index) {
  const id = g.lands[index]?.owner;
  return id != null && districtOf[index].every(i => g.lands[i].owner === id);
}

function progress(g,p) {
  if (p.mission.done) return p.mission.goal;
  switch (p.mission.key) {
    case 'villa': return owned(g,p.id).filter(t => g.lands[t.id].level >= 2).length;
    case 'tour': return p.visited.length;
    case 'rent': return p.collected;
    case 'district': return Number(DISTRICTS.some(ids => ids.every(i => g.lands[i].owner === p.id)));
  }
}
export function missionProgress(g,id) {
  const p = g.players[id];
  return Math.min(progress(g,p),p.mission.goal)+' / '+p.mission.goal;
}

// Money events report actual wallet changes. A null endpoint represents the bank.
function transfer(result,from,to,amount,reason) {
  if (amount <= 0) return;
  if (from) from.coins -= amount;
  if (to) to.coins += amount;
  result.payments.push({ from: from?.id ?? null, to: to?.id ?? null, amount, reason });
}
function receive(result,p,amount,reason) {
  transfer(result,null,p,amount,reason);
  result.messages.push(reason+'，获得 '+amount+' 金币');
}
function give(result,p,type=draw(CARD_KEYS)) {
  p.items[type]++;
  result.messages.push('获得'+CARDS[type].name+' ×1');
}
function mission(g,result) {
  const p = current(g), m = p.mission;
  if (p.out || m.done || progress(g,p)<m.goal) return;
  m.done = true;
  receive(result,p,m.reward,'完成秘密任务');
  give(result,p,m.card);
}

const halfPrice = i => Math.round(METRO[i].price/2);
const value = (g,i) => METRO[i].price + (g.lands[i].level-1)*halfPrice(i);
const equity = (g,i) => value(g,i)-g.lands[i].mortgage;
export function worth(g,id) {
  const p = g.players[id];
  return p.out ? 0 : owned(g,id).reduce((v,t) => v+equity(g,t.id),p.coins+p.deposit-p.loan);
}
function reachedTarget(g,p) {
  return g.mode === 'target' && worth(g,p.id) >= g.target;
}
export function upgradeCost(g,index) {
  return METRO[index]?.type === 'property' && g.lands[index].level < 5 ? halfPrice(index) : 0;
}
export function rent(g,index,level=g.lands[index].level||1) {
  const t = METRO[index], l = g.lands[index];
  if (!t?.price || l.mortgage) return 0;
  const id = l.owner ?? g.turn, p = g.players[id];
  if (p.blackout) return 0;
  const area = districtOf[index];
  const count = area.filter(i => i === index || g.lands[i].owner === id).length;
  const synergy = count === area.length ? 2 : count >= 2 ? 1.5 : 1;
  const bonus = (l.doubled ? 2 : 1)*(p.rentBoost ? 2 : 1);
  const inflation = g.mode === 'timed' ? 1 : 1+Math.max(0,g.round-30)*.025;
  return 5*Math.round(t.price*[0,.3,.6,1,1.5,2.2][level]*synergy*bonus*inflation/5);
}

// Settle bills against cash, deposits and finally the cheapest property equity.
// A mortgaged property's sale only releases the part not already borrowed.
function charge(g,result,amount,reason,creditor=null) {
  const p = current(g);
  if (p.coins < amount && p.deposit) {
    const n = Math.min(p.deposit,amount-p.coins);
    p.deposit -= n;
    receive(result,p,n,'自动提取存款');
  }
  if (p.coins < amount) {
    const sale = owned(g,p.id).sort((a,b) => equity(g,a.id)-equity(g,b.id));
    for (const t of sale) {
      receive(result,p,equity(g,t.id),'出售'+t.name);
      g.lands[t.id] = emptyLand();
      if (p.coins >= amount) break;
    }
  }
  const paid = Math.min(amount,p.coins);
  transfer(result,p,creditor,paid,reason);
  if (creditor) creditor.collected += paid;
  if (paid) result.messages.push(reason+'，支付 '+paid+' 金币');
  if (paid < amount) {
    p.out = true;
    p.loan = 0;
    for (const i of Object.keys(g.traps)) if (g.traps[i].owner === p.id) delete g.traps[i];
    result.messages.push('破产：无法结清费用，已退出比赛');
  }
  return paid;
}

export function decide(g,yes) {
  const result = action();
  if (!['buy','upgrade'].includes(g.phase)) return result;
  const buying = g.phase === 'buy';
  const p = current(g), t = METRO[p.pos], plot = g.lands[p.pos];
  const cost = buying ? t.price : upgradeCost(g,p.pos);
  g.phase = 'end';
  if (!yes) result.messages.push(buying ? '暂不购买' : '暂不升级');
  else if (p.coins < cost) result.messages.push('金币不足');
  else {
    charge(g,result,cost,(buying ? '购买' : '升级')+t.name);
    plot.owner = p.id;
    plot.level++;
    result.messages.push(t.name+'升至 '+plot.level+' 级');
    if (isMonopoly(g,p.pos)) result.messages.push(t.district+'全区集齐，地标加成生效');
    else if (buying && districtOf[p.pos].some(i => i !== p.pos && g.lands[i].owner === p.id)) {
      result.messages.push(t.district+'租金 +50%');
    }
    mission(g,result);
  }
  return result;
}

function visitProperty(g,result) {
  const p = current(g), i = p.pos, t = METRO[i], l = g.lands[i];
  if (l.owner === null) {
    if (p.coins >= t.price) g.phase = 'buy';
    else result.messages.push('金币不足，暂时无法购买');
  } else if (l.mortgage) result.messages.push(t.name+'已抵押，暂停收租');
  else if (l.owner === p.id) {
    if (l.level === 5) result.messages.push(t.name+'已满级');
    else if (p.coins >= upgradeCost(g,i)) g.phase = 'upgrade';
    else result.messages.push('金币不足，暂时无法升级');
  } else if (!rent(g,i)) result.messages.push('街区停电，本次免租');
  else if (p.shield) {
    p.shield = false;
    result.messages.push('免租卡生效，省下 '+rent(g,i)+' 金币');
  } else if (charge(g,result,rent(g,i),t.name+'租金',g.players[l.owner])) l.doubled = false;
}

function openService(g,kind,title=METRO[current(g).pos].name) {
  g.phase = 'service';
  g.service = title;
  g.pending = kind;
}
function teleport(g,result,id) {
  const p = current(g);
  p.pos = id;
  p.prev = null;
  result.teleport = id;
}
function nearest(g,type) {
  const from = METRO[current(g).pos];
  const distance = t => Math.abs(from.x-t.x)+Math.abs(from.z-t.z);
  return METRO.filter(t => t.type === type).sort((a,b) => distance(a)-distance(b))[0].id;
}
function hospital(g,result,turns) {
  const p = current(g);
  g.remaining = 0;
  g.phase = 'end';
  charge(g,result,500,'医疗费');
  if (p.out) return;
  p.hospital = turns;
  teleport(g,result,nearest(g,'hospital'));
  result.messages.push('送往医院，休养 '+turns+' 回合');
}
function wanted(g,result) {
  const p = current(g);
  p.heat++;
  result.messages.push('通缉值 '+p.heat+'/3');
  if (p.heat >= 3) {
    g.remaining = 0;
    teleport(g,result,nearest(g,'police'));
    openService(g,'fine','警局处罚');
  }
}
function protectedByGuard(p,result) {
  if (!p.guard) return false;
  p.guard = false;
  result.messages.push('守护卡抵消了一次负面效果');
  return true;
}
function incident(g,result) {
  if (!g.deck.length) g.deck = shuffle(EVENTS.keys());
  const index = g.deck.pop(), event = EVENTS[index];
  const p = current(g), { name } = event;
  result.event = index;
  if (index >= EVENTS.length/2 && p.guard) {
    result.messages.push(name);
    protectedByGuard(p,result);
    return;
  }
  const reward = n => receive(result,p,n,name);
  const fee = n => charge(g,result,n,name);
  const note = text => result.messages.push(name+'，'+text);
  const buildings = owned(g,p.id);
  switch (event.effect) {
    case 'coins': reward(event.amount); break;
    case 'fee': fee(event.amount); break;
    case 'festival': p.rentBoost = 2; note('房租翻倍 2 回合'); break;
    case 'upgrade': {
      const t = draw(buildings.filter(t => !g.lands[t.id].mortgage && g.lands[t.id].level < 5));
      if (t) {
        g.lands[t.id].level++;
        note(t.name+'免费升一级');
      } else { result.messages.push(name); give(result,p,'build'); }
      break;
    }
    case 'gift': result.messages.push(name); give(result,p); give(result,p); break;
    case 'metro': p.metroPass++; note('下次地铁免费'); break;
    case 'guard':
    case 'shield':
      if (p[event.effect]) { result.messages.push(name); give(result,p,event.effect); }
      else {
        p[event.effect] = true;
        note(CARDS[event.effect].name+'已生效');
      }
      break;
    case 'property': reward(200+100*buildings.length); break;
    case 'tour': reward(150+75*p.visited.length); break;
    case 'card': result.messages.push(name); give(result,p,event.card); break;
    case 'record':
      if (p.heat) result.messages.push('通缉值已清空');
      p.heat = 0;
      reward(350);
      break;
    case 'photo': reward(g.daytime === 'night' ? 800 : 300); break;
    case 'rainbow': g.weather = 'rainbow'; reward(250); break;
    case 'concert': reward(150*g.players.filter(q => !q.out).length); break;
    case 'clean':
      reward(200+100*Object.keys(g.traps).length);
      g.traps = {};
      result.messages.push('全城陷阱已清除');
      break;
    case 'sleep': p.sleep = 1; note('暂停 1 回合'); break;
    case 'blackout': p.blackout = 1; note('暂停收租 1 回合'); break;
    case 'hospital': result.messages.push(name); hospital(g,result,1); break;
    case 'inspection': fee(120+80*buildings.filter(t => g.lands[t.id].level>=3).length); break;
    case 'lose': {
      const type = draw(CARD_KEYS.filter(k => p.items[k]>0));
      if (type) {
        p.items[type]--;
        note('丢失一张'+CARDS[type].name);
      } else fee(100);
      break;
    }
    case 'heat': result.messages.push(name); wanted(g,result); break;
    case 'down': {
      const t = draw(buildings.filter(t => !g.lands[t.id].mortgage && g.lands[t.id].level>1));
      if (t) {
        g.lands[t.id].level--;
        note(t.name+'降一级');
      } else fee(250);
      break;
    }
    case 'ride':
      if (p.metroPass) { p.metroPass--; note('损失一张地铁券'); }
      else fee(160);
      break;
    case 'storm': g.weather = 'storm'; fee(200); break;
    case 'detour': teleport(g,result,nearest(g,'bus')); note('绕行至'+METRO[p.pos].name); break;
    case 'plumbing': fee(100+60*buildings.length); break;
    case 'overtime': fee(g.daytime === 'night' ? 450 : 150); break;
    case 'poster': fee(180); if (!p.out) wanted(g,result); break;
    case 'fare': fee(100+p.visited.length*30); break;
  }
}

function arrive(g,result) {
  const p = current(g), t = METRO[p.pos];
  g.phase = 'end';
  switch (t.type) {
    case 'property': visitProperty(g,result); break;
    case 'chance': incident(g,result); break;
    case 'gift': give(result,p); break;
    case 'festival': receive(result,p,g.daytime === 'night' ? 1000 : 600,'星光节奖励'); break;
    case 'hospital': give(result,p,'heal'); break;
    case 'police':
      if (p.heat) { p.heat = 0; result.messages.push('协助社区服务，清空通缉值'); }
      else give(result,p,'pardon');
      break;
    case 'park': receive(result,p,300,'公园义工补贴'); break;
    case 'bank':
    case 'shop':
    case 'bus':
    case 'metro':
    case 'airport': openService(g,t.type); break;
  }
}

// Decisions are rebuilt from state, including after save/load. A service visit
// handles one transaction, so arriving by transit cannot lead to an endless loop.
function serviceMenu(g) {
  if (g.phase !== 'service') return [];
  const p = current(g), kind = g.pending;
  const menu = [];
  const add = (n,label,hint,op,amount=0,target=null) => menu.push({ n,label,hint,op,amount,target });
  if (kind === 'hospital' || kind === 'detention') {
    const heal = kind === 'hospital';
    const type = heal ? 'heal' : 'pardon';
    if (p.items[type]) add(1,'使用'+CARDS[type].name,'立即恢复行动',type);
    add(0,heal ? '继续休养' : '接受拘留','暂停本回合','wait');
    return menu;
  }
  if (kind === 'fine') {
    if (p.items.pardon) add(2,'使用赦免卡','免除罚款和拘留','pardon');
    if (p.coins >= 800) add(1,'缴纳罚款','支付 800 金币，免除拘留','fine',800);
    add(0,'接受拘留','暂停接下来 2 回合','detain');
    return menu;
  }
  if (kind === 'shop') {
    CARD_KEYS.forEach((type,i) => {
      const card = CARDS[type], amount = Math.round(card.price*(g.daytime === 'day' ? .8 : 1));
      if (p.coins >= amount) add(i+1,card.name+' · '+amount+' 金币',card.description,'shop',amount,type);
    });
  } else if (kind === 'bank') {
    if (p.coins >= 500) add(1,'存入 500','每回合利息 2%，最高 100','deposit',500);
    if (p.coins >= 2000) add(2,'存入 2000','每回合利息 2%，最高 100','deposit',2000);
    if (p.deposit > 500) add(3,'取出 500','转入现金','withdraw',500);
    if (p.deposit) add(4,'取出全部存款',p.deposit+' 金币','withdraw',p.deposit);
    if (!p.loan) add(5,'贷款 2000','每回合利息 5%，本金计入负债','loan',2000);
    if (p.loan && p.coins) {
      const amount = Math.min(p.coins,p.loan);
      add(6,'偿还贷款','归还 '+amount+' 金币','repay',amount);
    }
    for (const t of owned(g,p.id)) {
      const debt = g.lands[t.id].mortgage;
      if (!debt) {
        const amount = Math.floor(value(g,t.id)/2);
        add(100+t.id,'抵押'+t.name,'获得 '+amount+' 金币，暂停收租及升级','mortgage',amount,t.id);
      } else if (p.coins >= debt) {
        add(100+t.id,'赎回'+t.name,'支付 '+debt+' 金币，恢复收租','redeem',debt,t.id);
      }
    }
  } else if (TRANSIT.includes(kind)) {
    const free = kind === 'metro' && p.metroPass>0;
    const price = { metro: 120, bus: 80, airport: 300 }[kind];
    const fare = free ? 0 : Math.round(price*(g.weather === 'rain' ? 1.5 : 1)*(g.daytime === 'sunset' ? .75 : 1));
    if (p.coins >= fare) {
      for (const t of METRO) {
        if (t.id !== p.pos && t.type === kind) {
          add(t.id,t.name,free ? '使用免费地铁券' : '车票 '+fare+' 金币','travel',fare,t.id);
        }
      }
    }
  }
  add(0,'离开','结束本回合','exit');
  return menu;
}
export const services = g => serviceMenu(g).map(({n,label,hint}) => choice(n,label,hint));

export function service(g,n) {
  const result = action(), item = serviceMenu(g).find(a => a.n === n);
  if (!item) return result;
  const { op,amount,target } = item, p = current(g), kind = g.pending;
  g.phase = 'end';
  g.service = '';
  delete g.pending;
  switch (op) {
    case 'heal':
    case 'pardon':
      p.items[op]--;
      p.hospital = p.detention = 0;
      if (op === 'pardon') p.heat = 0;
      result.messages.push('使用'+CARDS[op].name+'，解除限制');
      if (kind !== 'fine') { g.used = op; g.phase = 'roll'; }
      break;
    case 'wait': p[kind]--; result.messages.push('暂停本回合'); break;
    case 'detain': p.heat = 0; p.detention = 2; result.messages.push('拘留 2 回合'); break;
    case 'fine': p.heat = 0; charge(g,result,amount,'警局罚款'); break;
    case 'shop': charge(g,result,amount,'购买'+CARDS[target].name); give(result,p,target); break;
    case 'deposit': p.deposit += amount; charge(g,result,amount,'银行存款'); break;
    case 'withdraw': p.deposit -= amount; receive(result,p,amount,'提取存款'); break;
    case 'loan': p.loan += amount; receive(result,p,amount,'银行贷款'); break;
    case 'repay': p.loan -= amount; charge(g,result,amount,'偿还贷款'); break;
    case 'mortgage': g.lands[target].mortgage = amount; receive(result,p,amount,item.label); break;
    case 'redeem': g.lands[target].mortgage = 0; charge(g,result,amount,item.label); break;
    case 'travel':
      if (g.weather === 'storm' && drawRandom()<.25) {
        result.messages.push('雷雨延误，未扣票款');
        break;
      }
      if (!amount) p.metroPass--;
      else charge(g,result,amount,'前往'+METRO[target].name);
      teleport(g,result,target);
      result.messages.push('抵达'+METRO[target].name);
      break;
  }
  return result;
}

export function roll(g) {
  if (g.phase !== 'roll') return [];
  const count = g.used === 'triple' ? 3 : g.used === 'double' ? 2 : 1;
  g.dice = g.pick ? [g.pick] : Array.from({ length: count },dice);
  g.remaining = g.dice.reduce((a,b) => a+b,0);
  g.phase = 'moving';
  return g.dice.slice();
}

function exits(pos,prev) {
  const links = METRO[pos].links;
  return links.length === 1 ? links : links.filter(i => i !== prev);
}
export function options(g) {
  const p = current(g);
  return g.phase === 'moving' ? exits(p.pos,p.prev) : [];
}

export function step(g,nextId) {
  const result = action();
  if (!options(g).includes(nextId) || g.remaining <= 0) return result;
  const p = current(g), tile = METRO[nextId], trap = g.traps[nextId];
  p.prev = p.pos;
  p.pos = nextId;
  g.remaining--;
  if (nextId === 0) receive(result,p,1000,g.remaining ? '经过起点' : '回到起点');
  if (tile.district && !p.visited.includes(tile.district)) p.visited.push(tile.district);
  mission(g,result);
  // Crossing start or completing a mission can win before the final step.
  if (reachedTarget(g,p)) {
    g.phase = 'end';
    g.remaining = 0;
    return result;
  }
  if (trap && trap.owner !== p.id && (trap.type === 'block' || !g.remaining)) {
    delete g.traps[nextId];
    if (!protectedByGuard(p,result)) {
      if (trap.type === 'bubble') { hospital(g,result,2); return result; }
      g.remaining = 0;
      result.messages.push('遇到路障，提前停下');
    }
  }
  if (!g.remaining) {
    arrive(g,result);
    mission(g,result);
  }
  return result;
}

// Trap placement uses the same streets as movement, not straight-line distance.
function nearStreets(start) {
  const queue = [start], distance = new Map([[start,0]]);
  for (const pos of queue) {
    if (distance.get(pos) >= 6) continue;
    for (const next of METRO[pos].links) if (!distance.has(next)) {
      distance.set(next,distance.get(pos)+1);
      queue.push(next);
    }
  }
  return [...distance].filter(([i]) => i !== start);
}
function pickHint(p,n) {
  let at = p.pos, prev = p.prev;
  for (let step=0; step<n; step++) {
    const links = exits(at,prev);
    if (links.length>1) return '经过'+METRO[at].name+'，途中选择方向';
    [prev,at] = [at,links[0]];
  }
  const t = METRO[at];
  return t.name+(t.price ? ' · '+t.district+'区' : '');
}
export function itemTargets(g,type) {
  const p = current(g);
  if (!Object.hasOwn(CARDS,type) || !p.items[type] || p.out) return [];
  const now = () => [choice(0,'立即使用',CARDS[type].description)];
  if (g.phase === 'service') {
    return serviceMenu(g).some(item => item.op === type) ? now() : [];
  }
  if (g.phase !== 'roll' || g.used) return [];
  switch (type) {
    case 'pick': return Array.from({ length: 6 },(_,i) => choice(i+1,i+1+' 步',pickHint(p,i+1)));
    case 'shield': return p.shield ? [] : now();
    case 'guard': return p.guard ? [] : now();
    case 'pardon': return p.heat ? now() : [];
    case 'heal': return [];
    case 'clear': return Object.keys(g.traps).length ? now() : [];
    case 'warp': return METRO.filter(t => PUBLIC.includes(t.type) && t.id !== p.pos)
      .map(t => choice(t.id,t.name,'直接抵达，本回合不掷骰'));
    case 'sleep':
    case 'swap': return g.players.filter(q => !q.out && q.id !== p.id && !q.hospital &&
      !q.detention && !q.sleep && (type !== 'swap' || q.pos !== p.pos))
      .map(q => choice(q.id,'玩家 '+(q.id+1),METRO[q.pos].name+(q.guard ? ' · 守护中' : '')));
    case 'block':
    case 'bubble': return nearStreets(p.pos)
      .filter(([i]) => i && !g.traps[i] && !PUBLIC.includes(METRO[i].type))
      .map(([i,n]) => choice(i,METRO[i].name+' #'+i,'距离 '+n+' 格'));
    case 'build':
    case 'down':
    case 'rent': return METRO.filter(t => {
      const l = g.lands[t.id];
      if (l.owner === null || l.mortgage) return false;
      if (type === 'down') return l.owner !== p.id && l.level>1;
      return l.owner === p.id && (type === 'build' ? l.level<5 : !l.doubled);
    }).map(t => {
      const l = g.lands[t.id];
      return choice(t.id,t.name,'玩家 '+(l.owner+1)+' · '+l.level+' 级 · 租金 '+rent(g,t.id));
    });
    default: return now();
  }
}

export function useItem(g,type,n=0) {
  const result = { ...action(), ok: false };
  if (!itemTargets(g,type).some(t => t.n === n)) return result;
  if (g.phase === 'service') {
    const option = serviceMenu(g).find(a => a.op === type);
    return { ...service(g,option.n), ok: true };
  }
  const p = current(g);
  result.ok = true;
  g.used = type;
  p.items[type]--;
  result.messages.push('使用'+CARDS[type].name);
  switch (type) {
    case 'pick': g.pick = n; break;
    case 'shield':
    case 'guard': p[type] = true; break;
    case 'pardon': p.heat = 0; break;
    case 'build':
      g.lands[n].level++;
      g.built = n;
      result.messages.push(METRO[n].name+'升至 '+g.lands[n].level+' 级');
      break;
    case 'rent':
      g.lands[n].doubled = true;
      result.messages.push(METRO[n].name+'下次租金翻倍');
      break;
    case 'down':
      if (!protectedByGuard(g.players[g.lands[n].owner],result)) {
        g.lands[n].level--;
        result.messages.push(METRO[n].name+'降一级');
      }
      break;
    case 'swap':
    case 'sleep': {
      const q = g.players[n];
      if (!protectedByGuard(q,result)) {
        if (type === 'sleep') q.sleep = 1;
        else {
          [p.pos,q.pos] = [q.pos,p.pos];
          [p.prev,q.prev] = [q.prev,p.prev];
          result.teleport = p.pos;
        }
      }
      break;
    }
    case 'block':
    case 'bubble':
      g.traps[n] = { type, owner: p.id };
      result.messages.push('已放置在'+METRO[n].name);
      break;
    case 'clear': g.traps = {}; break;
    case 'warp': teleport(g,result,n); arrive(g,result); break;
  }
  if (PRANKS.includes(type)) wanted(g,result);
  mission(g,result);
  if (g.phase === 'roll' && reachedTarget(g,p)) g.phase = 'end';
  return result;
}

function finish(g,players) {
  g.phase = 'over';
  const best = Math.max(...players.map(p => worth(g,p.id)));
  g.winners = players.filter(p => worth(g,p.id) === best).map(p => p.id);
}
export function advance(g) {
  const result = action();
  if (g.phase !== 'end') return result;
  const active = g.players.filter(p => !p.out);
  if (active.length <= 1 || active.some(p => reachedTarget(g,p))) {
    finish(g,active);
    return result;
  }
  const next = active.find(p => p.id>g.turn) ?? active[0];
  if (next.id < g.turn) {
    if (g.mode === 'timed' && g.round >= g.rounds) {
      finish(g,active);
      return result;
    }
    g.round++;
    g.daytime = ['night','day','sunset'][(g.round-1+(g.theme?1:0))%3];
    g.weather = draw(['clear','clear','clear','rain','rain','storm','rainbow']);
  }
  g.turn = next.id;
  g.phase = 'begin';
  g.used = g.pick = null;
  g.dice = [];
  g.remaining = 0;
  delete g.built;
  return result;
}

export function begin(g) {
  const result = action(), p = current(g);
  if (g.phase !== 'begin') return result;
  g.phase = 'end';
  if (p.rentBoost) p.rentBoost--;
  if (p.blackout) p.blackout--;
  mission(g,result);
  if (g.weather === 'rainbow') receive(result,p,300,'彩虹奖励');
  const interest = Math.min(100,Math.floor(p.deposit*.02));
  if (interest) receive(result,p,interest,'存款利息');
  if (p.loan) charge(g,result,Math.ceil(p.loan*.05),'贷款利息');
  if (p.out) return result;
  if (g.round > 30) {
    if (g.mode === 'classic') charge(g,result,(g.round-30)*60,'城市管理费');
    if (g.mode === 'target') receive(result,p,Math.min(1000,(g.round-30)*30),'城市发展奖金');
  }
  if (p.out || reachedTarget(g,p)) return result;
  for (const [kind,card,label] of [['hospital','heal','住院休养'],['detention','pardon','警局拘留']]) {
    if (!p[kind]) continue;
    if (p.items[card]) openService(g,kind,label);
    else {
      p[kind]--;
      result.messages.push(label+'，暂停本回合');
    }
    return result;
  }
  if (p.sleep) { p.sleep--; result.messages.push('暂停本回合'); }
  else g.phase = 'roll';
  return result;
}

// Short-horizon route search. For each junction compare legal continuations
// all the way to the rolled destination, including forced stops and bonuses.
function destinationScore(g,i) {
  const p = current(g), t = METRO[i], l = g.lands[i];
  if (t.type === 'property') {
    if (l.owner === p.id) return l.level<5 && !l.mortgage && p.coins>=upgradeCost(g,i) ? 440 : 0;
    if (l.owner !== null) return p.shield ? 0 : -rent(g,i);
    if (p.coins<t.price) return 0;
    const neighbors = districtOf[i].filter(j => g.lands[j].owner === p.id).length;
    return 230+t.price*.17+neighbors*180+(neighbors===3 ? 1400 : 0)+(p.personality==='经营型' ? 320 : 0);
  }
  switch (t.type) {
    case 'festival': return g.daytime==='night' ? 1000 : 600;
    case 'bank': return p.coins<700 || p.loan ? 480 : 80;
    case 'gift': return p.personality==='恶作剧型' ? 420 : 270;
    case 'chance': return p.personality==='稳健型' ? -150 : 80;
    case 'police': return p.heat ? 300 : 60;
    case 'park': return 300;
    case 'hospital': return p.items.heal ? 0 : 120;
    default: return 20;
  }
}
function routeSearch(g) {
  const p = current(g), cache = new Map();
  function best(pos,prev,steps) {
    const key = (pos*113+(prev??112))*20+steps;
    if (cache.has(key)) return cache.get(key);
    let result = { score: -Infinity };
    for (const i of exits(pos,prev)) {
      const trap = g.traps[i];
      const hit = trap && trap.owner !== p.id && !p.guard;
      const stop = steps === 1 || (hit && trap.type === 'block');
      let score = i === 0 ? 1000 : 0;
      if (stop) score += hit && trap.type==='bubble' ? -1700 : destinationScore(g,i);
      else score += best(i,pos,steps-1).score;
      if (score>result.score) result = { i, score };
    }
    cache.set(key,result);
    return result;
  }
  return steps => best(p.pos,p.prev,steps);
}
export function cpuStep(g) {
  const choices = options(g);
  return choices.length<2 ? choices[0] : routeSearch(g)(g.remaining).i;
}
export function cpuBuy(g) {
  if (!['buy','upgrade'].includes(g.phase)) return false;
  const p = current(g), i = p.pos;
  const cost = g.phase==='buy' ? METRO[i].price : upgradeCost(g,i);
  const reserve = p.personality==='稳健型' ? 750 : p.personality==='经营型' ? 0 : 250;
  const combo = districtOf[i].some(j => j!==i && g.lands[j].owner===p.id);
  return p.coins>=cost && (combo || p.coins+p.deposit>=cost+reserve);
}
export function cpuService(g) {
  const menu = serviceMenu(g), p = current(g);
  if (!menu.length) return 0;
  switch (g.pending) {
    case 'hospital':
    case 'detention':
    case 'fine': return menu[0].n;
    case 'bank': {
      const priority = p.coins<1200 ? ['withdraw','loan','mortgage'] :
        ['repay','redeem',...(p.coins>3000 && p.deposit<5000 ? ['deposit'] : [])];
      for (const op of priority) {
        const item = menu.filter(m => m.op===op).sort((a,b) => b.amount-a.amount)[0];
        if (item) return item.n;
      }
      break;
    }
    case 'shop': {
      const preferences = {
        '稳健型': ['shield','guard','heal','build'],
        '经营型': ['build','rent','pick','double'],
        '恶作剧型': ['sleep','bubble','down','pardon'],
        '策略型': ['pick','shield','triple','build'],
      };
      for (const type of preferences[p.personality]) {
        const item = menu.find(m => m.target===type);
        if (item && !p.items[type] && p.coins>=item.amount+700) return item.n;
      }
      break;
    }
    default: {
      const score = i => Math.max(...METRO[i].links.map(j => destinationScore(g,j)));
      const item = menu.filter(m => m.op==='travel' && (m.amount===0 || p.coins>m.amount+500))
        .sort((a,b) => score(b.target)-score(a.target))[0];
      if (item && score(item.target)>=score(p.pos)-100) return item.n;
    }
  }
  return 0;
}
export function cpuItem(g) {
  if (g.phase!=='roll' || g.used) return null;
  const p = current(g), items = p.items;
  const route = routeSearch(g);
  const paths = Array.from({ length: 6 },(_,i) => ({ n: i+1, score: route(i+1).score }))
    .sort((a,b) => b.score-a.score);
  const risk = paths.at(-1).score < -150;
  if (p.heat>=2 && items.pardon) return { type: 'pardon', n: 0 };
  if (items.warp && (p.coins<500 || (p.personality==='稳健型' && p.coins>6000))) {
    const bank = itemTargets(g,'warp').find(t => METRO[t.n].type==='bank');
    if (bank) return { type: 'warp', n: bank.n };
  }
  if (items.pick && (risk || paths[0].score>=600 || p.personality==='策略型')) {
    return { type: 'pick', n: paths[0].n };
  }
  if (items.shield && risk && !p.shield) return { type: 'shield', n: 0 };
  if (items.guard && !p.guard && (p.personality==='稳健型' || Object.keys(g.traps).length)) {
    return { type: 'guard', n: 0 };
  }
  if (p.personality==='恶作剧型' || g.round>5) {
    if (p.heat<2 || p.items.pardon) {
      for (const type of ['sleep','down','bubble','block','swap']) {
        const targets = itemTargets(g,type);
        if (!targets.length) continue;
        if (type==='block' || type==='bubble') {
          const others = g.players.filter(q => q.id!==p.id && !q.out && !q.guard);
          const path = others.flatMap(q => exits(q.pos,q.prev));
          const target = targets.find(t => path.includes(t.n));
          if (target) return { type, n: target.n };
          if (p.personality!=='恶作剧型') continue;
        }
        return { type, n: draw(targets).n };
      }
    }
  }
  for (const type of ['build','rent']) {
    const targets = itemTargets(g,type);
    if (targets.length) return { type, n: targets.sort((a,b) => rent(g,b.n)-rent(g,a.n))[0].n };
  }
  if (risk && items.clear && Object.keys(g.traps).length) return { type: 'clear', n: 0 };
  if (items.triple) return { type: 'triple', n: 0 };
  if (items.double) return { type: 'double', n: 0 };
  if (items.pick && g.round>2) return { type: 'pick', n: paths[0].n };
  return null;
}

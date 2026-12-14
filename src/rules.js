const districts = [
  ['海岸', '#19bfc4'],
  ['花园', '#f8729b'],
  ['港口', '#478ff6'],
  ['森林', '#77c74d'],
  ['乐园', '#f6a439'],
];

function property(name, price, area) {
  const [district, color] = districts[area];
  return { name, type: 'property', price, district, color };
}

export const TILES = [
  { name: '起点', type: 'start' },
  property('贝壳滩', 400, 0),
  property('椰子湾', 450, 0),
  { name: '道具屋', type: 'gift' },
  property('珊瑚礁', 500, 0),
  property('白沙湾', 500, 0),
  property('花田', 500, 1),
  property('甜品屋', 550, 1),
  { name: '礼物站', type: 'gift' },
  property('蜜桃园', 600, 1),
  property('草莓街', 600, 1),
  { name: '奇遇', type: 'chance' },
  property('灯塔街', 600, 2),
  property('船坞', 650, 2),
  { name: '飞艇港', type: 'airship' },
  property('渔人港', 650, 2),
  property('风帆街', 700, 2),
  property('风车丘', 600, 3),
  { name: '道具屋', type: 'gift' },
  property('雨林谷', 650, 3),
  property('竹林', 700, 3),
  property('萤火村', 750, 3),
  { name: '星光节', type: 'festival' },
  property('彩虹桥', 700, 4),
  property('气球镇', 750, 4),
  { name: '奇遇', type: 'chance' },
  property('水乐园', 800, 4),
  property('星光城', 850, 4),
];

const ITEM_NAMES = { pick: '遥控骰子', double: '双骰卡', shield: '免租卡', build: '建设卡' };
const MAX_LEVEL = 3;
const SALARY = 500;
const FESTIVAL = 600;
const randomInt = count => Math.floor(Math.random() * count);
const current = g => g.players[g.turn];
const emptyLand = () => ({ owner: null, level: 0 });

export function createGame({ humans = 1, rounds = 20 } = {}) {
  const seats = Math.max(1, Math.min(4, Math.trunc(humans) || 1));
  return {
    players: Array.from({ length: 4 }, (_, id) => ({
      id, human: id < seats, coins: 5000, pos: 0, out: false,
      items: { pick: 1, double: 1, shield: 1, build: 1 }, shield: false,
    })),
    lands: TILES.map(emptyLand),
    round: 1, rounds: Math.max(1, Math.trunc(rounds) || 20),
    turn: 0, phase: 'roll', used: null, pick: null, dice: [],
  };
}

function hasNeighbor(g, index, owner) {
  return g.lands.some((land, i) =>
    i !== index && land.owner === owner && TILES[i].district === TILES[index].district);
}

// Preview vacant plots as if the active player just bought them.
export function rent(g, index, level = g.lands[index].level || 1) {
  const tile = TILES[index];
  if (tile.type !== 'property') return 0;
  const owner = g.lands[index].owner ?? g.turn;
  const rate = [0, 0.3, 0.6, 1][level];
  return Math.round(tile.price * rate * (hasNeighbor(g, index, owner) ? 1.5 : 1) / 5) * 5;
}

export function upgradeCost(g, index) {
  if (g.lands[index].level >= MAX_LEVEL) return 0;
  return (TILES[index].price ?? 0) / 2;
}

function value(g, index) {
  return TILES[index].price * (1 + (g.lands[index].level - 1) / 2);
}

export function worth(g, id) {
  return g.lands.reduce((sum, land, i) =>
    land.owner === id ? sum + value(g, i) : sum, g.players[id].coins);
}

export function useItem(g, type, n) {
  const player = current(g);
  if (g.phase !== 'roll' || g.used || !Object.hasOwn(ITEM_NAMES, type) ||
      !(player.items[type] > 0) || (type === 'shield' && player.shield)) return false;
  if (type === 'pick') {
    if (!Number.isInteger(n) || n < 1 || n > 6) return false;
    g.pick = n;
  }
  if (type === 'shield') player.shield = true;
  if (type === 'build') {
    const plot = g.lands[n];
    if (!Number.isInteger(n) || !plot || plot.owner !== player.id || plot.level >= MAX_LEVEL) return false;
    plot.level++;
    g.built = n;
  }
  player.items[type]--;
  g.used = type;
  return true;
}

export function roll(g) {
  if (g.phase !== 'roll') return [];
  g.dice = [g.pick ?? randomInt(6) + 1];
  if (g.used === 'double') g.dice.push(randomInt(6) + 1);
  g.phase = 'moving';
  return g.dice.slice();
}

// Payments are per action, never stored in the save. A null endpoint is the bank.
function transfer(result, from, to, amount, reason) {
  if (amount <= 0) return;
  if (from) from.coins -= amount;
  if (to) to.coins += amount;
  result.payments.push({ from: from?.id ?? null, to: to?.id ?? null, amount, reason });
}

function reward(result, player, amount, reason, verb = '领取') {
  transfer(result, null, player, amount, reason);
  result.messages.push(`${reason}，${verb} ${amount} 金币`);
}

// Convert the cheapest holdings to cash first. A creditor only receives
// the amount actually paid, even if the debtor runs out of assets.
function pay(g, amount, reason, result, creditor = null) {
  const player = current(g);
  const { messages } = result;
  if (player.coins < amount) {
    const owned = g.lands.map((_, i) => i)
      .filter(i => g.lands[i].owner === player.id)
      .sort((a, b) => value(g, a) - value(g, b));
    let sold = 0;
    for (const index of owned) {
      transfer(result, null, player, value(g, index), `出售${TILES[index].name}`);
      g.lands[index] = emptyLand();
      sold++;
      if (player.coins >= amount) break;
    }
    if (sold) messages.push(`自动出售 ${sold} 处房产`);
  }
  const paid = Math.min(amount, player.coins);
  transfer(result, player, creditor, paid, reason);
  if (paid < amount) {
    player.out = true;
    player.shield = false;
    messages.push('破产：无法结清费用，已退出比赛');
  } else {
    messages.push(`${reason}，支付 ${paid} 金币`);
  }
}

function giveItem(player, messages) {
  const keys = Object.keys(ITEM_NAMES);
  const item = keys[randomInt(keys.length)];
  player.items[item]++;
  messages.push(`获得${ITEM_NAMES[item]} ×1`);
}

function chance(g, result) {
  const player = current(g);
  const { messages } = result;
  switch (randomInt(5)) {
    case 0:
      giveItem(player, messages);
      break;
    case 1:
      pay(g, 150, '修理小船', result);
      break;
    case 2: {
      const i = g.lands.findIndex(l => l.owner === player.id && l.level < MAX_LEVEL);
      if (i >= 0) {
        g.lands[i].level++;
        messages.push(`${TILES[i].name}免费升至 ${g.lands[i].level} 级`);
      } else {
        reward(result, player, 300, '小岛津贴');
      }
      break;
    }
    case 3:
      reward(result, player, 400, '沙堡赛夺冠', '奖励');
      break;
    default:
      reward(result, player, 250, '清洁海滩', '奖励');
  }
}

function visitProperty(g, result) {
  const player = current(g);
  const { messages } = result;
  const i = player.pos;
  const plot = g.lands[i];
  const tile = TILES[i];
  if (plot.owner === null) {
    if (player.coins >= tile.price) g.phase = 'buy';
    else messages.push('金币不足，暂时无法购买');
  } else if (plot.owner === player.id) {
    if (plot.level === MAX_LEVEL) messages.push(`${tile.name}已满级`);
    else if (player.coins >= upgradeCost(g, i)) g.phase = 'upgrade';
    else messages.push('金币不足，暂时无法升级');
  } else if (player.shield) {
    player.shield = false;
    messages.push(`免租卡生效，省下 ${rent(g, i)} 金币`);
  } else {
    pay(g, rent(g, i), `${tile.name}租金`, result, g.players[plot.owner]);
  }
}

export function land(g) {
  const result = { messages: [], payments: [] };
  if (g.phase !== 'moving') return result;
  const player = current(g);
  const destination = player.pos + g.dice.reduce((a, b) => a + b, 0);
  player.pos = destination % TILES.length;
  g.phase = 'end';
  if (destination >= TILES.length) {
    reward(result, player, SALARY, player.pos === 0 ? '回到起点' : '经过起点');
  }
  switch (TILES[player.pos].type) {
    case 'property':
      visitProperty(g, result);
      break;
    case 'gift':
      giveItem(player, result.messages);
      break;
    case 'chance':
      chance(g, result);
      break;
    case 'festival':
      transfer(result, null, player, FESTIVAL, '星光节奖励');
      result.messages.push(`星光节奖励 ${FESTIVAL} 金币`);
      break;
    case 'airship':
      player.pos = 0;
      reward(result, player, SALARY, '乘飞艇回起点');
      result.teleport = 0;
      break;
  }
  return result;
}

export function decide(g, yes) {
  const result = { messages: [], payments: [] };
  const { messages } = result;
  if (g.phase !== 'buy' && g.phase !== 'upgrade') return result;
  const buying = g.phase === 'buy';
  g.phase = 'end';
  if (!yes) {
    messages.push(buying ? '暂不购买' : '暂不升级');
    return result;
  }
  const player = current(g);
  const i = player.pos;
  const plot = g.lands[i];
  const tile = TILES[i];
  const price = buying ? tile.price : upgradeCost(g, i);
  if (player.coins < price) {
    messages.push('金币不足');
    return result;
  }
  transfer(result, player, null, price, `${buying ? '购入' : '升级'}${tile.name}`);
  plot.owner = player.id;
  plot.level++;
  messages.push(buying ? `购入${tile.name}` : `${tile.name}升至 ${plot.level} 级`);
  if (buying && hasNeighbor(g, i, player.id)) messages.push(`${tile.district}区租金 +50%`);
  return result;
}

export function advance(g) {
  if (g.phase !== 'end') return;
  if (g.players.filter(p => !p.out).length <= 1) {
    g.phase = 'over';
    return;
  }
  let next = g.turn;
  do {
    next = (next + 1) % g.players.length;
  } while (g.players[next].out);
  if (next < g.turn) {
    if (g.round >= g.rounds) {
      g.phase = 'over';
      return;
    }
    g.round++;
  }
  g.turn = next;
  g.phase = 'roll';
  g.used = g.pick = null;
  delete g.built;
  g.dice = [];
}

// Consider every possible one-die landing before spending a card.
function outlook(g) {
  const player = current(g);
  return Array.from({ length: 6 }, (_, n) => {
    const step = n + 1;
    const i = (player.pos + step) % TILES.length;
    const tile = TILES[i];
    const plot = g.lands[i];
    let risk = 0;
    let score = i < player.pos ? SALARY : 0;
    if (tile.type === 'property') {
      if (plot.owner === null) {
        if (player.coins + score >= tile.price) {
          score += rent(g, i) + (hasNeighbor(g, i, player.id) ? 420 : 0);
        }
      } else if (plot.owner === player.id) {
        if (plot.level < MAX_LEVEL && player.coins + score >= upgradeCost(g, i)) {
          score += 250 + rent(g, i);
        }
      } else if (!player.shield) {
        risk = rent(g, i);
      }
    } else if (tile.type === 'festival') score += FESTIVAL;
    else if (tile.type === 'airship') score += SALARY;
    else if (tile.type === 'gift') score += 180;
    else if (tile.type === 'chance') score += 150;
    return { step, score: score - risk, risk };
  });
}

export function cpuItem(g) {
  if (g.phase !== 'roll' || g.used) return null;
  const player = current(g);
  const { items } = player;
  const choices = outlook(g);
  const best = choices.reduce((a, b) => a.score > b.score ? a : b);
  const danger = Math.max(...choices.map(c => c.risk));
  if (items.pick && (best.score >= 550 || danger > player.coins || g.round === g.rounds)) {
    return { type: 'pick', n: best.step };
  }
  if (items.shield && !player.shield && danger) return { type: 'shield' };
  if (items.build) {
    const upgrades = g.lands.map((_, i) => i)
      .filter(i => g.lands[i].owner === player.id && g.lands[i].level < MAX_LEVEL);
    if (upgrades.length) {
      const gain = i => rent(g, i, g.lands[i].level + 1) - rent(g, i);
      upgrades.sort((a, b) => gain(b) - gain(a));
      return { type: 'build', n: upgrades[0] };
    }
  }
  if (items.double && (!danger || player.coins < 900 || g.round === g.rounds)) {
    return { type: 'double' };
  }
  if (items.pick && danger && best.score > 0) return { type: 'pick', n: best.step };
  return null;
}

export function cpuBuy(g) {
  if (g.phase !== 'buy' && g.phase !== 'upgrade') return false;
  const player = current(g);
  const i = player.pos;
  const cost = g.phase === 'buy' ? TILES[i].price : upgradeCost(g, i);
  const risk = Math.max(...outlook(g).map(c => c.risk));
  const reserve = g.round === g.rounds || player.items.shield ? 0 : risk / 2;
  return player.coins >= cost + reserve;
}

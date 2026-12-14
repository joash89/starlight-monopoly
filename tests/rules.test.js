import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TILES, createGame, useItem, roll, land, decide, advance, rent, upgradeCost, worth,
  cpuItem, cpuBuy,
} from '../src/rules.js';

// Place the active player within one step of a given tile.
function visit(g, index) {
  g.players[g.turn].pos = (index + TILES.length - 1) % TILES.length;
  g.phase = 'moving';
  g.dice = [1];
  return land(g);
}

// Replaying transfers from the old balances must exactly reproduce the new ones.
function checkPayments(g, action) {
  const balances = g.players.map(p => p.coins);
  const { payments } = action();
  assert.ok(Array.isArray(payments));
  for (const { from, to, amount, reason } of payments) {
    assert.ok(Number.isInteger(amount) && amount > 0);
    assert.ok(typeof reason === 'string' && reason.trim());
    assert.notEqual(from, to);
    for (const id of [from, to]) {
      assert.ok(id === null || (Number.isInteger(id) && id >= 0 && id < balances.length));
    }
    if (from !== null) {
      balances[from] -= amount;
      assert.ok(balances[from] >= 0);
    }
    if (to !== null) balances[to] += amount;
  }
  assert.deepEqual(balances, g.players.map(p => p.coins));
  assert.ok(!Object.hasOwn(g, 'payments'));
  return payments;
}

test('board, local seats and independent starting inventories', () => {
  assert.equal(TILES.length, 28);
  assert.equal(TILES.filter(t => t.type === 'property').length, 20);
  for (let humans = 1; humans <= 4; humans++) {
    const g = createGame({ humans });
    assert.equal(g.players.length, 4);
    assert.equal(g.players.filter(p => p.human).length, humans);
    assert.ok(g.players.every(p => p.coins === 5000 && !p.out));
    assert.equal(g.rounds, 20);
    assert.deepEqual(JSON.parse(JSON.stringify(g)), g);
    assert.ok(useItem(g, 'pick', 6));
    assert.equal(g.players[1].items.pick, 1);
    assert.equal(createGame().players[0].items.pick, 1);
  }
});

test('one card per turn, chosen die, save mid-roll, no duplicate actions', () => {
  let g = createGame();
  const p = g.players[0];
  for (const n of [undefined, -1, 0, 7, 1.5, '3']) assert.equal(useItem(g, 'pick', n), false);
  assert.equal(useItem(g, 'unknown'), false);
  assert.equal(p.items.pick, 1);
  assert.ok(useItem(g, 'pick', 2));
  assert.equal(useItem(g, 'double'), false);
  assert.equal(p.items.pick, 0);
  assert.deepEqual(roll(g), [2]);
  assert.deepEqual(roll(g), []);
  assert.equal(p.pos, 0);
  g = JSON.parse(JSON.stringify(g));
  land(g);
  assert.equal(g.players[0].pos, 2);
  assert.equal(g.phase, 'buy');
  land(g);
  advance(g);
  assert.equal(g.turn, 0);
  assert.equal(useItem(g, 'double'), false);
  decide(g, false);
  decide(g, true);
  assert.equal(g.lands[2].owner, null);
  advance(g);
  assert.equal(g.turn, 1);
  assert.equal(g.used, null);
  assert.ok(useItem(g, 'double'));
  const dice = roll(g);
  assert.equal(dice.length, 2);
  assert.ok(dice.every(n => n >= 1 && n <= 6));
});

test('salary is credited once when passing, landing or flying to start', () => {
  const g = createGame();
  const p = g.players[0];
  assert.deepEqual(visit(g, 0).payments, [{ from: null, to: 0, amount: 500, reason: '回到起点' }]);
  assert.equal(p.coins, 5500);
  p.pos = 26;
  g.phase = 'moving';
  g.dice = [3, 1];
  land(g);
  assert.equal(p.pos, 2);
  assert.equal(p.coins, 6000);
  assert.equal(g.phase, 'buy');
  decide(g, false);
  const flight = visit(g, 14);
  assert.equal(flight.teleport, 0);
  assert.deepEqual(flight.payments, [{ from: null, to: 0, amount: 500, reason: '乘飞艇回起点' }]);
  assert.equal(p.pos, 0);
  assert.equal(g.phase, 'end');
  assert.deepEqual(land(g).payments, []);
  assert.equal(p.coins, 6500);
});

test('properties retain invested value and two related plots boost both rents', () => {
  const g = createGame();
  assert.equal(rent(g, 0), 0);
  assert.equal(rent(g, 1), 120);
  visit(g, 1);
  decide(g, true);
  assert.equal(g.players[0].coins, 4600);
  assert.equal(rent(g, 1), 120);
  assert.equal(rent(g, 2), 205);
  visit(g, 2);
  decide(g, true);
  assert.equal(rent(g, 1), 180);
  assert.equal(rent(g, 1, 2), 360);
  for (let level = 2; level <= 3; level++) {
    visit(g, 1);
    assert.equal(g.phase, 'upgrade');
    assert.equal(upgradeCost(g, 1), 200);
    decide(g, true);
    assert.equal(g.lands[1].level, level);
    assert.equal(worth(g, 0), 5000);
  }
  assert.equal(upgradeCost(g, 1), 0);
  assert.equal(rent(g, 1), 600);
  visit(g, 1);
  assert.equal(g.phase, 'end');
  advance(g);
  visit(g, 1);
  assert.equal(g.players[1].coins, 4400);
  assert.equal(worth(g, 0), 5600);
});

test('insufficient cash skips purchases and upgrades', () => {
  const g = createGame();
  g.players[0].coins = 410;
  assert.deepEqual(visit(g, 2).payments, []);
  assert.equal(g.phase, 'end');
  assert.deepEqual(visit(g, 1).payments, []);
  decide(g, true);
  assert.deepEqual(visit(g, 1).payments, []);
  assert.equal(g.phase, 'end');
  assert.equal(g.players[0].coins, 10);
  assert.equal(g.lands[1].level, 1);
});

test('shield persists until rent, can neither stack nor cancel an entire turn', () => {
  const g = createGame();
  const p = g.players[0];
  p.items.shield++;
  assert.ok(useItem(g, 'shield'));
  visit(g, 22);
  assert.equal(p.coins, 5600);
  for (let i = 0; i < 4; i++) {
    advance(g);
    if (i !== 3) visit(g, 22);
  }
  assert.equal(g.round, 2);
  assert.equal(g.turn, 0);
  assert.equal(useItem(g, 'shield'), false);
  g.lands[1] = { owner: 1, level: 1 };
  assert.deepEqual(visit(g, 1).payments, []);
  assert.equal(p.shield, false);
  assert.equal(g.players[1].coins, 5600);
  visit(g, 1);
  assert.equal(p.coins, 5480);
  assert.equal(g.players[1].coins, 5720);
});

test('gift, surprise income, improvements, ship repair and festival resolve immediately', t => {
  const g = createGame();
  const p = g.players[0];
  let random = 0;
  t.mock.method(Math, 'random', () => random);
  assert.deepEqual(visit(g, 8).payments, []);
  assert.deepEqual(visit(g, 11).payments, []);
  assert.equal(p.items.pick, 3);
  random = 0.45;
  assert.deepEqual(visit(g, 25).payments, [{ from: null, to: 0, amount: 300, reason: '小岛津贴' }]);
  assert.equal(p.coins, 5300);
  g.lands[1] = { owner: 0, level: 2 };
  assert.deepEqual(visit(g, 11).payments, []);
  assert.equal(g.lands[1].level, 3);
  random = 0.25;
  assert.deepEqual(visit(g, 11).payments, [{ from: 0, to: null, amount: 150, reason: '修理小船' }]);
  assert.equal(p.coins, 5150);
  assert.deepEqual(visit(g, 22).payments, [{ from: null, to: 0, amount: 600, reason: '星光节奖励' }]);
  assert.equal(p.coins, 5750);
  assert.equal(g.phase, 'end');
  random = 0.66;
  assert.deepEqual(visit(g, 11).payments, [{ from: null, to: 0, amount: 400, reason: '沙堡赛夺冠' }]);
  random = 0.92;
  assert.deepEqual(visit(g, 25).payments, [{ from: null, to: 0, amount: 250, reason: '清洁海滩' }]);
});

test('only confirmed purchases and upgrades pay the bank', () => {
  const g = createGame();
  const decision = yes => checkPayments(g, () => decide(g, yes));
  assert.deepEqual(decision(true), []);
  assert.deepEqual(visit(g, 1).payments, []);
  assert.deepEqual(decision(false), []);
  visit(g, 1);
  assert.deepEqual(decision(true), [{ from: 0, to: null, amount: 400, reason: '购入贝壳滩' }]);
  assert.deepEqual(decision(true), []);
  assert.deepEqual(visit(g, 1).payments, []);
  assert.deepEqual(decision(false), []);
  visit(g, 1);
  assert.deepEqual(decision(true), [{ from: 0, to: null, amount: 200, reason: '升级贝壳滩' }]);
  visit(g, 1);
  g.players[0].coins = 0;
  assert.deepEqual(decision(true), []);
});

test('salary then rent produces two ordered events even when the net change is zero', () => {
  const g = createGame();
  g.players[0].pos = 27;
  g.players[0].coins = 0;
  g.dice = [3, 4];
  g.phase = 'moving';
  g.lands[6] = { owner: 1, level: 3 };
  assert.deepEqual(checkPayments(g, () => land(g)), [
    { from: null, to: 0, amount: 500, reason: '经过起点' },
    { from: 0, to: 1, amount: 500, reason: '花田租金' },
  ]);
  assert.equal(g.players[0].coins, 0);
  assert.equal(g.players[0].out, false);
  assert.deepEqual(land(g).payments, []);
});

test('automatic sales each precede a partial rent transfer, zero cash emits nothing', () => {
  const g = createGame();
  g.turn = 3;
  g.players[3].coins = 20;
  g.lands[1] = { owner: 3, level: 1 };
  g.lands[2] = { owner: 3, level: 1 };
  g.lands[26] = { owner: 0, level: 1 };
  g.lands[27] = { owner: 0, level: 3 };
  assert.equal(rent(g, 27), 1275);
  assert.deepEqual(checkPayments(g, () => visit(g, 27)), [
    { from: null, to: 3, amount: 400, reason: '出售贝壳滩' },
    { from: null, to: 3, amount: 450, reason: '出售椰子湾' },
    { from: 3, to: 0, amount: 870, reason: '星光城租金' },
  ]);
  assert.ok(g.players[3].out);
  g.turn = 2;
  g.players[2].coins = 0;
  assert.deepEqual(checkPayments(g, () => visit(g, 27)), []);
  assert.ok(g.players[2].out);
});

test('sell lowest-value plot first, transfer actual funds and skip insolvent players', () => {
  const g = createGame();
  const p = g.players[0];
  p.coins = 0;
  g.lands[2] = { owner: 0, level: 2 };
  g.lands[4] = { owner: 0, level: 1 };
  g.lands[6] = { owner: 1, level: 3 };
  visit(g, 6);
  assert.equal(p.coins, 0);
  assert.equal(p.out, false);
  assert.equal(g.lands[4].owner, null);
  assert.equal(g.lands[2].owner, 0);
  g.lands[7] = { owner: 1, level: 3 };
  visit(g, 7);
  assert.equal(p.out, true);
  assert.equal(worth(g, 0), 0);
  assert.equal(g.players[1].coins, 6175);
  g.players[2].out = true;
  advance(g);
  assert.equal(g.turn, 1);
  visit(g, 8);
  advance(g);
  assert.equal(g.turn, 3);
  visit(g, 8);
  advance(g);
  assert.equal(g.turn, 1);
  assert.equal(g.round, 2);
  g.players[3].out = true;
  visit(g, 8);
  advance(g);
  assert.equal(g.phase, 'over');
});

test('complete seeded games stay valid with CPU decisions and save/resume', t => {
  let seed = 777;
  t.mock.method(Math, 'random', () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  for (const rounds of [1, 5, 10, 20, 30, 50]) {
    let g = createGame({ rounds });
    let turns = 0;
    while (g.phase !== 'over') {
      assert.ok(++turns <= rounds * 4);
      assert.equal(g.phase, 'roll');
      assert.ok(!g.players[g.turn].out);
      const choice = cpuItem(g);
      if (choice) assert.ok(useItem(g, choice.type, choice.n));
      roll(g);
      g = JSON.parse(JSON.stringify(g));
      checkPayments(g, () => land(g));
      if (g.phase === 'buy' || g.phase === 'upgrade') checkPayments(g, () => decide(g, cpuBuy(g)));
      assert.equal(g.phase, 'end');
      for (const p of g.players) {
        assert.ok(Number.isInteger(p.coins) && p.coins >= 0);
        assert.ok(p.pos >= 0 && p.pos < TILES.length);
        if (p.out) assert.equal(worth(g, p.id), 0);
      }
      for (const plot of g.lands) {
        if (!plot.level) assert.equal(plot.owner, null);
        else assert.ok(plot.level <= 3 && !g.players[plot.owner].out);
      }
      advance(g);
    }
    assert.ok(g.round === rounds || g.players.filter(p => !p.out).length === 1);
    if (rounds === 1) assert.equal(turns, 4);
  }
});

test('a construction card only upgrades a valid property once, at no coin cost', () => {
  const g = createGame();
  g.lands[1] = { owner: 0, level: 3 };
  g.lands[2] = { owner: 1, level: 1 };
  g.lands[4] = { owner: 0, level: 1 };
  for (const i of [0,1,2,3,5,-1,undefined]) assert.equal(useItem(g, 'build', i), false);
  assert.equal(g.players[0].items.build, 1);
  assert.ok(useItem(g, 'build', 4));
  assert.equal(g.players[0].coins, 5000);
  assert.equal(g.players[0].items.build, 0);
  assert.equal(g.lands[4].level, 2);
  assert.equal(g.players[0].pos, 0);
  assert.equal(useItem(g, 'build', 4), false);
  assert.equal(useItem(g, 'double'), false);
  assert.equal(roll(g).length, 1);
});

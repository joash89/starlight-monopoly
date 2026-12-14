import test from 'node:test';
import assert from 'node:assert/strict';
import { METRO } from '../src/network.js';
import {
  CARDS, EVENTS, createGame, status, worth, isMonopoly, missionProgress, rent, upgradeCost,
  itemTargets, useItem, roll, step, options, begin, advance, decide, services, service,
  cpuStep, cpuItem, cpuService, cpuBuy,
} from '../src/metro-rules.js';

// Replay each payment from the original wallets. This also checks the animation
// contract: each event must touch the actor's wallet, in the correct order.
function run(g,fn,...args) {
  const wallet = g.players.map(p => p.coins), actor = g.turn;
  const result = fn(g,...args);
  assert.ok(Array.isArray(result.messages));
  assert.ok(Array.isArray(result.payments));
  for (const {from,to,amount,reason} of result.payments) {
    assert.notEqual(from,to);
    assert.ok(from===actor || to===actor);
    assert.ok(Number.isInteger(amount) && amount>0 && reason);
    if (from!==null) assert.ok((wallet[from]-=amount)>=0);
    if (to!==null) wallet[to]+=amount;
  }
  assert.deepEqual(g.players.map(p => p.coins),wallet);
  return result;
}

// Move one legal step to a specific destination, independently of the last test action.
function arrive(g,i) {
  Object.assign(g.players[g.turn],{pos:METRO[i].links[0],prev:null});
  g.phase='moving';
  g.remaining=1;
  return run(g,step,i);
}
function own(g,i,owner=0,level=1) {
  Object.assign(g.lands[i],{owner,level});
}
function beginTurn(g,id=0) {
  Object.assign(g,{turn:id,phase:'begin',used:null,pick:null,dice:[],remaining:0});
  return run(g,begin);
}
function playCard(g,type,n=0) {
  g.players[g.turn].items[type] ||= 1;
  const result = run(g,useItem,type,n);
  assert.ok(result.ok,'should play '+type+' on '+n);
  return result;
}
function event(g,effect) {
  g.deck = [EVENTS.findIndex(e => e.effect===effect)];
  return arrive(g,5);
}

test('metro starts with four independent seats, unique missions, 112 connected tiles and 64 plots', () => {
  assert.equal(METRO.length,112);
  assert.equal(METRO.filter(t=>t.type==='property').length,64);
  const seen = new Set([0]);
  for(const i of seen) for (const j of METRO[i].links) {
    assert.ok(METRO[j].links.includes(i));
    seen.add(j);
  }
  assert.equal(seen.size,112);
  for (let humans=1;humans<=4;humans++) {
    const g = createGame({humans});
    assert.equal(g.map,'metro');
    assert.equal(g.players.filter(p => p.human).length,humans);
    assert.equal(g.players.length,4);
    assert.equal(new Set(g.players.map(p=>p.mission.key)).size,4);
    assert.equal(new Set(g.players.map(p=>p.personality)).size,4);
    assert.equal(Object.keys(CARDS).length,16);
    assert.equal(g.rounds,30);
    assert.equal(g.daytime,'night');
    assert.deepEqual(g,JSON.parse(JSON.stringify(g)));
  }
});

test('chosen steps, fork direction, save/resume, no reversing or duplicate actions', () => {
  let g=createGame();
  assert.equal(itemTargets(g,'pick').length,6);
  assert.equal(useItem(g,'pick',0).ok,false);
  playCard(g,'pick',6);
  assert.equal(useItem(g,'double').ok,false);
  assert.deepEqual(roll(g),[6]);
  assert.deepEqual(roll(g),[]);
  assert.deepEqual(options(g),[1]);
  run(g,step,59);
  assert.equal(g.remaining,6);
  for(let i=1;i<=5;i++) run(g,step,i);
  g=JSON.parse(JSON.stringify(g));
  assert.equal(g.remaining,1);
  assert.ok(options(g).length>=2);
  assert.ok(!options(g).includes(4));
  run(g,step,6);
  assert.equal(g.phase,'buy');
  run(g,decide,true);
  assert.equal(g.phase,'end');
  assert.deepEqual(run(g,decide,true).payments,[]);
  assert.equal(g.lands[6].level,1);
  for(const [type,count] of [['double',2],['triple',3]]) {
    beginTurn(g);
    playCard(g,type);
    const dice=roll(g);
    assert.equal(dice.length,count);
    assert.equal(g.remaining,dice.reduce((a,b)=>a+b));
  }
});

test('passing start emits salary once and resolves the actual landing afterwards', () => {
  const g=createGame();
  g.players[0].pos=59;
  g.players[0].prev=58;
  own(g,1,1);
  playCard(g,'pick',2);
  roll(g);
  assert.deepEqual(run(g,step,0).payments,[{from:null,to:0,amount:1000,reason:'经过起点'}]);
  assert.equal(g.phase,'moving');
  assert.deepEqual(run(g,step,1).payments,[{from:0,to:1,amount:120,reason:'贝壳滩租金'}]);
  assert.equal(g.players[1].collected,120);
  assert.deepEqual(run(g,step,1).payments,[]);
});

test('target victory stops movement when salary reaches the goal before landing', () => {
  const g=createGame({mode:'target'});
  Object.assign(g.players[0],{pos:59,prev:58,coins:49000});
  own(g,1,1);
  playCard(g,'pick',2);
  roll(g);
  run(g,step,0);
  assert.equal(g.remaining,0);
  assert.equal(g.phase,'end');
  run(g,advance);
  assert.deepEqual(g.winners,[0]);
  assert.equal(g.players[1].coins,8000);
});

test('five building levels, district income, full ownership and rent card vs shield', () => {
  const g=createGame();
  const district=METRO.filter(t=>t.district===METRO[1].district).map(t=>t.id);
  for(let level=1;level<=5;level++) {
    arrive(g,1);
    assert.equal(g.phase,level===1?'buy':'upgrade');
    run(g,decide,true);
    assert.equal(g.lands[1].level,level);
    assert.equal(worth(g,0),8000);
  }
  assert.equal(upgradeCost(g,1),0);
  assert.equal(rent(g,1),880);
  arrive(g,1);
  assert.equal(g.phase,'end');
  own(g,2);
  assert.equal(rent(g,1),1320);
  assert.equal(isMonopoly(g,1),false);
  for(const i of district.slice(2)) own(g,i);
  assert.equal(isMonopoly(g,1),true);
  assert.equal(rent(g,1),1760);
  beginTurn(g);
  playCard(g,'rent',1);
  beginTurn(g,1);
  playCard(g,'shield');
  assert.deepEqual(arrive(g,1).payments,[]);
  assert.equal(rent(g,1),3520);
  assert.equal(arrive(g,1).payments[0].amount,3520);
  assert.equal(rent(g,1),1760);
});

test('bubble triggers on stopping only, costs 500 and skips exactly two upcoming turns', () => {
  const g=createGame();
  playCard(g,'bubble',1);
  beginTurn(g,1);
  playCard(g,'pick',2);
  roll(g);
  run(g,step,1);
  assert.ok(g.traps[1]);
  assert.equal(g.players[1].hospital,0);
  const hit=arrive(g,1);
  assert.equal(hit.payments[0].amount,500);
  assert.equal(METRO[hit.teleport].type,'hospital');
  assert.equal(g.traps[1],undefined);
  assert.match(status(g,1),/住院/);
  for (let i=0;i<2;i++) {
    beginTurn(g,1);
    assert.equal(g.phase,'end');
    assert.equal(g.players[1].hospital,1-i);
  }
  beginTurn(g,1);
  assert.equal(g.phase,'roll');
  g.traps[1]={type:'bubble',owner:0};
  g.players[1].items.heal=1;
  arrive(g,1);
  beginTurn(g,1);
  assert.equal(g.phase,'service');
  assert.ok(itemTargets(g,'heal').length);
  run(g,service,cpuService(g));
  assert.equal(g.phase,'roll');
  assert.equal(g.players[1].hospital,0);
  assert.equal(g.players[1].items.heal,0);
});

test('bubble insolvency exits movement even when medical bill is only partly paid', () => {
  const g=createGame();
  g.traps[1]={type:'bubble',owner:1};
  g.players[0].coins=42;
  assert.equal(arrive(g,1).payments[0].amount,42);
  assert.ok(g.players[0].out);
  assert.equal(g.phase,'end');
  run(g,advance);
  assert.equal(g.turn,1);
});

test('roadblocks force landing, guards cancel a single trap, clearing removes all', () => {
  const g=createGame();
  playCard(g,'block',1);
  beginTurn(g,1);
  playCard(g,'pick',4);
  roll(g);
  run(g,step,1);
  assert.equal(g.remaining,0);
  assert.equal(g.phase,'buy');
  assert.equal(g.traps[1],undefined);
  beginTurn(g,2);
  playCard(g,'guard');
  g.traps[1]={type:'bubble',owner:1};
  assert.deepEqual(arrive(g,1).payments,[]);
  assert.equal(g.players[2].guard,false);
  assert.equal(g.phase,'buy');
  g.traps[1]={type:'bubble',owner:1};
  g.traps[2]={type:'block',owner:2};
  beginTurn(g);
  playCard(g,'clear');
  assert.deepEqual(g.traps,{});
});

test('build, downgrade, swap, sleep, police fine, detention and pardon', () => {
  const g=createGame();
  own(g,1);
  playCard(g,'build',1);
  assert.equal(g.lands[1].level,2);
  beginTurn(g,1);
  playCard(g,'down',1);
  assert.equal(g.lands[1].level,1);
  g.players[0].pos=7;
  beginTurn(g,1);
  playCard(g,'swap',0);
  assert.equal(g.players[1].pos,7);
  assert.equal(g.players[0].pos,0);
  beginTurn(g,1);
  const result=playCard(g,'sleep',0);
  assert.equal(METRO[result.teleport].type,'police');
  assert.equal(g.players[1].heat,3);
  assert.equal(g.phase,'service');
  const saved=JSON.stringify(g);
  assert.equal(run(g,service,1).payments[0].amount,800);
  assert.equal(g.players[1].heat,0);
  beginTurn(g);
  assert.equal(g.phase,'end');
  beginTurn(g);
  assert.equal(g.phase,'roll');
  const detention=JSON.parse(saved);
  run(detention,service,0);
  assert.equal(detention.players[1].detention,2);
  beginTurn(detention,1);
  assert.equal(detention.players[1].detention,1);
  detention.players[1].items.pardon=1;
  beginTurn(detention,1);
  playCard(detention,'pardon');
  assert.equal(detention.phase,'roll');
  assert.equal(detention.players[1].detention,0);
  const pardon=JSON.parse(saved);
  pardon.players[1].items.pardon=1;
  assert.deepEqual(run(pardon,service,2).payments,[]);
  assert.equal(pardon.players[1].heat,0);
});

test('bank transactions preserve equity, debit interest once, and service choices expire', () => {
  const g=createGame(), p=g.players[0];
  const bank=n=>{ arrive(g,22); return run(g,service,n); };
  bank(2);
  assert.equal(p.deposit,2000);
  assert.equal(worth(g,0),8000);
  assert.deepEqual(run(g,service,2).payments,[]);
  assert.equal(beginTurn(g).payments[0].amount,40);
  assert.deepEqual(run(g,begin).payments,[]);
  bank(4);
  assert.equal(p.deposit,0);
  bank(5);
  assert.equal(p.loan,2000);
  assert.equal(worth(g,0),8040);
  assert.equal(beginTurn(g).payments[0].amount,100);
  bank(6);
  assert.equal(p.loan,0);
  own(g,1);
  const before=worth(g,0);
  bank(101);
  assert.equal(g.lands[1].mortgage,200);
  assert.equal(worth(g,0),before);
  assert.equal(rent(g,1),0);
  bank(101);
  assert.equal(worth(g,0),before);
  assert.equal(rent(g,1),120);
});

test('bank draws and sales precede partial rent, mortgage debt is not counted twice', () => {
  const g=createGame(), p=g.players[0];
  p.coins=5;
  p.deposit=120;
  own(g,1);
  g.lands[1].mortgage=200;
  own(g,2,1,5);
  const result=arrive(g,2);
  assert.deepEqual(result.payments.map(x=>x.amount),[120,200,325]);
  assert.equal(p.out,true);
  assert.equal(worth(g,0),0);
  assert.equal(g.lands[1].owner,null);
  assert.equal(g.players[1].collected,325);
});

test('warp shop purchase, public transit fares, weather and day/night effects', t => {
  const g=createGame();
  g.daytime='day';
  assert.equal(playCard(g,'warp',3).teleport,3);
  assert.equal(g.phase,'service');
  assert.equal(services(g).length,17);
  assert.equal(run(g,service,1).payments[0].amount,280);
  assert.equal(g.players[0].items.pick,2);
  for (const [origin,dest,fare] of [[13,48,300],[32,106,80],[17,57,120]]) {
    arrive(g,origin);
    const ride=run(g,service,dest);
    assert.equal(ride.teleport,dest);
    assert.equal(ride.payments[0].amount,fare);
    assert.equal(g.phase,'end');
  }
  g.daytime='sunset';
  g.weather='rain';
  arrive(g,17);
  assert.equal(run(g,service,76).payments[0].amount,135);
  event(g,'metro');
  arrive(g,17);
  assert.deepEqual(run(g,service,76).payments,[]);
  assert.equal(g.players[0].metroPass,0);
  g.weather='rainbow';
  assert.equal(beginTurn(g).payments[0].amount,300);
  t.mock.method(Math,'random',()=>0);
  g.weather='storm';
  arrive(g,13);
  assert.deepEqual(run(g,service,48).payments,[]);
  assert.equal(g.players[0].pos,13);
});

test('all 40 unique incidents resolve once, turnover and protected losses', () => {
  const g=createGame(), seen=new Set();
  assert.equal(EVENTS.length,40);
  assert.equal(new Set(EVENTS.map(e=>e.name)).size,40);
  for (let j=0;j<40;j++) {
    g.players[0].guard=false;
    const result=arrive(g,5);
    assert.ok(result.messages.length);
    assert.notEqual(g.phase,'moving');
    seen.add(result.event);
    if (g.phase==='service') run(g,service,0);
  }
  assert.equal(seen.size,40);
  assert.equal(g.deck.length,0);
  arrive(g,5);
  assert.equal(g.deck.length,39);
  const q=createGame();
  playCard(q,'guard');
  assert.deepEqual(event(q,'fee').payments,[]);
  assert.equal(q.players[0].guard,false);
  assert.equal(event(q,'fee').payments[0].amount,500);
  own(q,1);
  event(q,'upgrade');
  assert.equal(q.lands[1].level,2);
  event(q,'festival');
  assert.equal(rent(q,1),480);
  beginTurn(q);
  assert.equal(rent(q,1),480);
  beginTurn(q);
  assert.equal(rent(q,1),240);
  event(q,'blackout');
  assert.equal(rent(q,1),0);
  beginTurn(q);
  assert.equal(rent(q,1),240);
  event(q,'hospital');
  assert.equal(q.players[0].hospital,1);
});

test('private missions grant exactly one reward, timed ties and sudden victory', () => {
  const g=createGame();
  for (const p of g.players) {
    const m=p.mission;
    if (m.key==='villa') [1,2,4].forEach(i=>own(g,i,p.id,2));
    if (m.key==='tour') p.visited=['滨海','花园','商业','金融'];
    if (m.key==='rent') p.collected=3000;
    if (m.key==='district') METRO.filter(t=>t.district==='星耀').forEach(t=>own(g,t.id,p.id));
    const before=p.items[m.card];
    assert.equal(beginTurn(g,p.id).payments[0].amount,m.reward);
    assert.ok(m.done);
    assert.equal(p.items[m.card],before+1);
    assert.equal(missionProgress(g,p.id),m.goal+' / '+m.goal);
    assert.deepEqual(beginTurn(g,p.id).payments,[]);
  }
  for (const mode of ['timed','target','classic']) {
    const game=createGame({mode,rounds:1});
    game.turn=3;
    game.phase='end';
    if (mode==='target') game.players[0].coins=50000;
    if (mode==='classic') game.players.slice(1).forEach(p=>{p.out=true;});
    run(game,advance);
    assert.equal(game.phase,'over');
    assert.deepEqual(game.winners,mode==='timed' ? [0,1,2,3] : [0]);
  }
});

test('complete CPU seasons survive save/reload in each phase and settle all three modes', t => {
  let seed = 12345;
  t.mock.method(Math,'random',() => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/2**32;
  });
  for (const mode of ['timed','classic','target']) {
    let g = createGame({mode,rounds:100});
    for (let i=0;g.phase!=='over';i++) {
      assert.ok(i<5000,'turn flow must terminate');
      if (i%13===0) g=JSON.parse(JSON.stringify(g));
      switch (g.phase) {
        case 'begin': run(g,begin); break;
        case 'roll': {
          const card=cpuItem(g);
          if (card) assert.ok(run(g,useItem,card.type,card.n).ok);
          if (g.phase==='roll') roll(g);
          break;
        }
        case 'moving': {
          const next=cpuStep(g);
          assert.ok(options(g).includes(next));
          assert.ok(g.remaining>0);
          run(g,step,next);
          break;
        }
        case 'service': {
          const n=cpuService(g);
          assert.ok(services(g).some(s=>s.n===n));
          run(g,service,n);
          break;
        }
        case 'buy':
        case 'upgrade': run(g,decide,cpuBuy(g)); break;
        case 'end': run(g,advance); break;
        default: assert.fail('unknown phase '+g.phase);
      }
    }
    assert.ok(g.winners.length);
    if (mode==='timed') assert.equal(g.round,100);
    if (mode==='target') assert.ok(worth(g,g.winners[0])>=50000);
    if (mode==='classic') assert.equal(g.players.filter(p=>!p.out).length,1);
  }
});

import {createGame} from '../src/rules.js';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.setDefaultTimeout(25000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
page.on('console',m=>{if(m.type()==='error')console.log(m.text());});
await mkdir('.test-output',{recursive:true});
const shot=async name=>{await page.waitForTimeout(400);await page.screenshot({path:'.test-output/'+name+'.png'});console.log(name);};
const hit=selector=>page.locator(selector).click();
const cmd=op=>hit('[data-do="'+op+'"]');
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('moonlight-estates-v1.auto')).g);
const waitForRoll=turn=>page.waitForFunction(turn=>{
  const g=JSON.parse(localStorage.getItem('moonlight-estates-v1.auto')).g;
  return g.phase==='roll'&&g.turn===turn;
},turn,{timeout:50000});
try{
  await page.addInitScript(g=>{
    const key='moonlight-estates-v1.';
    if(!localStorage.getItem(key+'auto'))localStorage.setItem(key+'auto',JSON.stringify({g,log:[]}));
    localStorage.setItem(key+'upgraded','true');
  },{...createGame({humans:1,rounds:20}),map:'city'});
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.waitForSelector('.roll');
  await shot('first');
  await cmd('map');await shot('map');await cmd('map');
  await cmd('settings');await hit('[data-do="speed"][data-n="4"]');await cmd('close');
  await cmd('save');await cmd('write');
  await hit('[data-do="item"][data-type="pick"]');await shot('pick');
  await hit('[data-do="use"][data-n="1"]');await page.waitForSelector('[data-do="yes"]');await shot('buy');
  await cmd('yes');
  await waitForRoll(0);
  let g=await state();
  assert.equal(g.round,2);assert.equal(g.lands[1].owner,0);assert.equal(g.players[0].items.pick,0);
  await shot('second');
  await page.reload();await page.waitForSelector('.roll');assert.deepEqual(await state(),g);
  await hit('[data-do="item"][data-type="build"]');await cmd('use');
  assert.equal((await state()).lands[1].level,2);
  await cmd('load');await cmd('read');assert.equal((await state()).players[0].pos,0);
  await cmd('setup');await hit('[data-do="config"][data-n="4"]');await shot('four');await cmd('new');
  assert((await state()).players.every(p=>p.human));
  await hit('[data-do="item"][data-type="shield"]');await cmd('use');
  await page.waitForFunction(()=>!!document.querySelector('[data-do="yes"]')||JSON.parse(localStorage.getItem('moonlight-estates-v1.auto')).g.turn===1);
  if(await page.locator('[data-do="yes"]').count())await cmd('no');
  await waitForRoll(1);assert((await state()).players[0].shield);
  await hit('[data-do="item"][data-type="double"]');await cmd('use');
  assert.equal((await state()).dice.length,2);
  await cmd('setup');await hit('[data-do="config"][data-map="island"]');await cmd('new');
  await shot('island');assert.equal((await state()).map,'island');
  await cmd('load');await cmd('read');
  await page.setViewportSize({width:390,height:844});await shot('mobile');
  await cmd('setup');await shot('setup-mobile');await cmd('close');
  await page.setViewportSize({width:1080,height:720});
  // Resume a saved position on the last seat of the last round.
  await page.evaluate(()=>{
    const key='moonlight-estates-v1.auto',state=JSON.parse(localStorage.getItem(key));
    state.g.turn=3;state.g.round=state.g.rounds;
    state.g.players.forEach(p=>p.human=true);
    state.g.players[3].pos=21;
    localStorage.setItem(key,JSON.stringify(state));
  });
  await page.reload();await page.waitForSelector('.roll');
  await shot('final-turn');
  await hit('[data-do="item"][data-type="pick"]');await hit('[data-do="use"][data-n="1"]');
  await page.waitForSelector('.ranking');
  await shot('end');assert.equal((await state()).phase,'over');
  await hit('#modal [data-do="setup"]');await cmd('new');
  assert.equal((await state()).round,1);
  assert.deepEqual(errors,[]);
  console.log('Browser smoke test passed');
}finally{await browser.close();}


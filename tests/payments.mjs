import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createGame} from '../src/rules.js';

const initial={...createGame({humans:4}),map:'city'};
initial.players[0].pos=27;
initial.players[1].shield=true;
initial.lands[1]={owner:3,level:1};
const key='moonlight-estates-v1.auto';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.setDefaultTimeout(30000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e);});

// Observe every notification in the page, including ones that come and go
// between two Playwright operations on a slow software renderer.
await page.addInitScript(({key,initial})=>{
  localStorage.setItem('moonlight-estates-v1.upgraded','true');
  if(!localStorage.getItem(key)){
    localStorage.setItem(key,JSON.stringify({g:initial,log:[]}));
    localStorage.setItem('moonlight-estates-v1.prefs',JSON.stringify({speed:4,sound:true}));
  }
  const trace=window.cashTrace={events:[],balances:[],sounds:[],save:null};
  const start=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args) {
    const panel=document.querySelector('#payment:not([hidden])');
    if(panel)trace.sounds.push(panel.querySelectorAll('[data-player]').length);
    return start.apply(this,args);
  };
  let previous='';
  new MutationObserver(()=>{
    const balance=document.querySelector('.wallet [data-balance]')?.textContent.trim();
    if(balance&&balance!==trace.balances.at(-1))trace.balances.push(balance);
    const rows=[...document.querySelectorAll('#payment .debit,#payment .credit')]
      .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible')
      .map(el=>{
        const text=el.textContent.replace(/[\s,]/g,'').replace(/[−－]/g,'-');
        return [el.matches('.debit')?'debit':'credit',el.dataset.player,text.match(/[+-]\d+/)?.[0]];
      }).sort();
    const current=JSON.stringify(rows);
    if(rows.length&&current!==previous){
      trace.events.push(rows);
      const save=JSON.parse(localStorage.getItem(key));
      if(save.g.phase==='end'&&save.g.turn===0)trace.save=save;
    }
    previous=current;
  }).observe(document,{subtree:true,childList:true,characterData:true,attributeFilter:['hidden','class']});
},{key,initial});

const hit=selector=>page.locator(selector).click();
async function pick(n) {
  await hit('[data-do="item"][data-type="pick"]');
  await hit('[data-do="use"][data-type="pick"][data-n="'+n+'"]');
}
const trace=()=>page.evaluate(()=>window.cashTrace);
async function ready(turn,balances) {
  await page.waitForFunction(({key,turn})=>{
    const {g}=JSON.parse(localStorage.getItem(key));
    return g.phase==='roll'&&g.turn===turn&&document.querySelector('.roll:enabled');
  },{key,turn});
  const g=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).g,key);
  assert.deepEqual(g.players.map(p=>p.coins),balances);
  assert.equal(await page.locator('.wallet [data-balance]').innerText(),balances[turn].toLocaleString('en-US'));
  assert.equal(await page.locator('#payment .debit:visible,#payment .credit:visible').count(),0);
  return g;
}

try {
  await mkdir('.test-output',{recursive:true});
  await page.goto(new URL('../index.html',import.meta.url).href);
  await ready(0,[5000,5000,5000,5000]);

  // Crossing start and paying rent must show both events, in that order.
  await pick(2);
  await page.waitForSelector('#payment .debit[data-player="0"]');
  await page.screenshot({path:'.test-output/cash-rent.png'});
  const settled=await ready(1,[5380,5000,5000,5120]);
  const rent=await trace();
  assert.deepEqual(rent.events,[
    [['credit','0','+500']],
    [['credit','3','+120'],['debit','0','-120']],
  ]);
  assert.ok(rent.balances.includes('5,500'),'Wallet must show salary before rent');
  assert.ok(rent.balances.includes('5,380'),'Wallet must show the final payer balance');
  assert.ok(rent.sounds.includes(1)&&rent.sounds.includes(2),'Expected both reward and transfer sounds');

  // Restore the autosave written during the effect, before the turn advanced.
  assert.ok(rent.save,'Missing committed autosave during rent');
  await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save:rent.save});
  await page.reload();
  assert.deepEqual(await ready(1,[5380,5000,5000,5120]),settled);
  assert.deepEqual((await trace()).events,[]);

  // The shield is consumed without changing either player's balance.
  await pick(1);
  const shield=await ready(2,[5380,5000,5000,5120]);
  assert.equal(shield.players[1].shield,false);
  assert.deepEqual((await trace()).events,[]);
  assert.deepEqual((await trace()).sounds,[]);

  await page.setViewportSize({width:390,height:844});
  const expected=[];
  for(const [seat,plot,level,cost,balances] of [
    [2,2,1,450,[5380,5000,4550,5120]],
    [3,1,2,200,[5380,5000,4550,4920]],
  ]){
    // Mute before purchase and unmute before upgrading. Both should animate.
    await hit('.tools [data-do="sound"]');
    await pick(plot);
    await page.waitForSelector('[data-do="yes"]');
    assert.deepEqual((await trace()).events,expected,'No charge before confirmation');
    await hit('[data-do="yes"]');
    const g=await ready((seat+1)%4,balances);
    assert.deepEqual(g.lands[plot],{owner:seat,level});
    expected.push([['debit',String(seat),'-'+cost]]);
    const after=await trace();
    assert.deepEqual(after.events,expected);
    assert.ok(after.balances.includes(balances[seat].toLocaleString('en-US')));
    assert.equal(after.sounds.length>0,seat===3,'Payment must respect the sound toggle');
  }
  assert.deepEqual(errors,[]);
  console.log('Payment UI passed: salary, rent, restore, shield, mute, mobile purchase and upgrade');
} finally {await browser.close();}

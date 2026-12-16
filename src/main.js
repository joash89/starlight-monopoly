import {online} from './online.js';
import {random} from './shapes.js';
import {options,withRuleRandom} from './metro-rules.js';
let net;
import {makeTargeting} from './targeting.js';
let aim;
import {createGame as metroGame} from './metro-rules.js';
import {makeMetroFlow} from './metro-flow.js';
let run,ruleRandom;
import {makeAudio} from './audio.js';
import {makeWorld} from './world.js';
import {createGame,TILES,advance,land,roll,decide,useItem,cpuBuy,cpuItem} from './rules.js';
import {makeHUD,ITEMS} from './hud.js';
import {NAMES} from './board.js';

const modal=document.querySelector('#modal');
const key='moonlight-estates-v1.';
function store(name,data){
  try { localStorage.setItem(key+name,JSON.stringify(data));return true; }
  catch {return false;}
}
function read(name) {
  try {return JSON.parse(localStorage.getItem(key+name));}catch{return null;}
}
function slot(name) {
  const data=read(name);
  return data?.g?.players?.length===4&&data.g.lands?.length===(data.g.map==='metro'?112:28)&&Array.isArray(data.log)?data:null;
}
const prefs=read('prefs')||{speed:1,sound:true};
const audio=makeAudio(prefs);
const {chime,unlock:enableSound}=audio;
let g,log,world,ui,task,wait,elapsed,last,temporary=0;
const menu=document.querySelector('#main-menu');
let inMenu=false,menuStarted=false;
function showMenu(){
  inMenu=true;menu.hidden=false;document.body.classList.add('at-menu');
  menu.querySelector('[data-do="menu-resume"]').hidden=!slot('auto');
  ui.close();ui.payments.clear();ui.dice([]);say('');
  if(!menuStarted){
    const preview=fresh();g=preview.g;log=[];
    world.load(g);ui.view(false,true);menuStarted=true;
  }
}
function hideMenu(){
  inMenu=false;menu.hidden=true;document.body.classList.remove('at-menu');last=undefined;
}
const fresh=(humans=1,rounds=30,map='metro',mode='timed')=>({g:['sky','lagoon'].includes(map)?{...metroGame({humans,rounds,mode}),theme:map,daytime:'day'}:map==='metro'?metroGame({humans,rounds,mode}):{...createGame({humans,rounds}),map},log:[]});
const current=()=>g.players[g.turn];
const snapshot=()=>({g,log});
const choosing=()=>g.phase==='buy'||g.phase==='upgrade';
function record(text) {
  log.push({round:g.round,id:g.turn,text});
  if(log.length>180)log.shift();
}
function refresh(){
  world.sync(g);ui.refresh(g,prefs);if(net.active){
    net.paint();
  }else store('auto',snapshot());
}
function say(text,ms=0){ui.say(text);temporary=ms;}
function speed(){return current().human?1:(!net.host&&net.playback?net.playback.speed:prefs.speed);}
function next(){
  const result=net.playback?withRuleRandom(ruleRandom,()=>task.next()):task.next();
  if(result.done){
    task=null;
    if(net.active&&net.host&&current().human&&net.seat!==g.turn&&g.phase!=='over'){
      ui.close();ui.metro.hideRoute();
    }
    net.sync();return;
  }
  wait=result.value;elapsed=0;net.cue(speed());
}
function schedule(flow) {
  task=flow;
  next();
}
function tick(ms) {
  const dt=Math.min(ms-(last??ms),120);last=ms;
  if(inMenu)return;
  if(ui.open)return;
  ui.metro.reposition();
  if(temporary>0&&(temporary-=dt)<=0)say('');
  if(!task)return;
  elapsed+=dt*Math.min(speed(),wait.speedLimit??Infinity);
  const fraction=Math.min(1,elapsed/wait.time);
  wait.frame?.(fraction);
  if(fraction>=1){
    if(net.playback&&!net.host){wait.frame=null;return;}
    next();
  }
}
function* move() {
  const p=current(),from=p.pos;
  const steps=g.dice.reduce((sum,n)=>sum+n,0);
  let start=world.position();
  for(let k=1;k<=steps;k++){
    const dest=world.spot((from+k)%28);dest.y=.035;
    const heading=Math.atan2(dest.x-start.x,dest.z-start.z);
    if(p.human||prefs.speed===1||k===steps)chime([375+k*33],.03,.065);
    yield {time:p.human?218:149,frame:f=>{
      const pos=start.clone().lerp(dest,f);
      pos.y+=Math.sin(Math.PI*f)*.367;
      world.walk(pos,heading,false,from+k-1+f);
    }};
    start=dest;
  }
  const result=land(g);
  if(result.teleport!==undefined) {
    const dest=world.spot(result.teleport);dest.y=.035;
    say('搭乘飞艇，返回起点');chime([660,880,990]);
    yield {time:1320,frame:f=>{
      const t=f*f*(3-2*f),pos=start.clone().lerp(dest,t);
      pos.y+=Math.sin(Math.PI*f)*3.8;
      world.walk(pos,f*Math.PI*2,true,14+14*t);
    }};
  }
  world.stop();
  say('');
  if(result.messages.length)record(result.messages.join(' · '));
  refresh();
  yield* settle(result);
}
// There may be several distinct transactions even when the net change is
// zero. Show each one once, without writing intermediate balances to a save.
function* showPayments({payments,messages}) {
  const p=current();
  const delta=payment=>payment.to===p.id?payment.amount:-payment.amount;
  let balance=p.coins-payments.reduce((sum,payment)=>sum+delta(payment),0);
  for(const payment of payments){
    const after=balance+delta(payment);
    const final=payment===payments.at(-1);
    const detail=final && (p.out||messages.length>payments.length) ? messages.at(-1) : '';
    say([payment.reason,detail].filter(Boolean).join(' · '));
    const frame=ui.payments.show(payment,balance,after);
    audio.payment(payment);
    // Preserve readability at 4× CPU speed, including both sides of a rent payment.
    const time=final && !choosing() ? (p.human?1320:985) : 940;
    yield {time,frame,speedLimit:time/490};
    ui.payments.clear();
    balance=after;
  }
  say('');
}
function* settle(result={messages:[],payments:[]}) {
  const p=current();
  if(result.payments.length)yield* showPayments(result);
  if(choosing()){
    if(p.human){
      if(!result.payments.length)yield {time:290};
      ui.tile(g,p.pos,true,result.messages.join(' · '));return;
    }
    result=transaction(cpuBuy(g));
    if(result.payments.length)yield* showPayments(result);
  }
  if(g.phase==='end'){
    if(!result.payments.length&&result.messages.length){
      say(NAMES[p.id]+' · '+result.messages.join(' · '));
      yield {time:p.human?1320:985};
    }
    advance(g);say('');refresh();
  }
  yield* turn();
}
function transaction(yes) {
  const result=decide(g,yes);
  record(result.messages.join(' · '));refresh();return result;
}
function* play() {
  const p=current(),dice=g.phase==='moving'?g.dice:roll(g);
  refresh();
  const total=dice.reduce((a,b)=>a+b,0);
  const msg=g.used==='build'?TILES[g.built].name+'升至 '+g.lands[g.built].level+' 级 · '+total+' 步':(g.used?ITEMS[g.used]+' · ':'')+total+' 步';
  say(NAMES[p.id]+' · '+msg);ui.dice(dice,(p.human?580:420)/speed());
  chime([248,392,311,494,622],.039,.08);
  yield {time:p.human?1030:795};ui.dice([]);
  record(msg+' → '+TILES[(p.pos+total)%28].name);
  yield* move();
}
function* turn(){
  if(g.phase==='over'){
    chime([392,523,659,784,1047],.082,.4);ui.finish(g);return;
  }
  if(g.phase==='moving'){yield* play();return;}
  if(g.phase!=='roll'){yield* settle();return;}
  if(current().human){
    if(log.length){say('轮到'+NAMES[g.turn]+'了',1050);chime([660,880]);}return;
  }
  say(NAMES[g.turn]+' 正在行动');
  yield {time:655};
  const choice=cpuItem(g);
  if(choice)useItem(g,choice.type,choice.n);
  yield* play();
}
function load(data,remote=false) {
  aim.stop();
  hideMenu();
  task=null;ui.close();ui.metro.hideRoute();ui.metro.incident([]);ui.payments.clear();ui.dice([]);say('');
  g=data.g;log=data.log;
  if(!remote)for(const player of g.players)player.items.build??=1;
  if(remote&&document.body.classList.contains('network')&&!current().human&&g.phase!=='over'){
    refresh();say(NAMES[g.turn]+' 行动中',800);return;
  }
  world.load(g);ui.view(false,g.map!=='island');refresh();
  if(remote){
    if(g.phase==='over')ui.finish(g);
    else if(net.seat===g.turn){
      if(choosing())ui.tile(g,current().pos,true);
      else if(g.phase==='service')ui.metro.service(g);
      else if(g.phase==='moving')ui.metro.route(g,options(g),world.screen);
      else say('轮到你了',1200);
    }else say('等待'+NAMES[g.turn]+'行动',1200);
    return;
  }
  schedule(g.map==='metro'?run(g):turn());
}
function changeSpeed(n) {
  prefs.speed=n;store('prefs',prefs);ui.refresh(g,prefs);
}
function startRoll(){
  if(g.phase==='over'){ui.finish(g);return;}
  if(!current().human){changeSpeed(prefs.speed===4?1:prefs.speed*2);return;}
  if(!task&&g.phase==='roll')schedule(g.map==='metro'?run(g,{action:'roll'}):play());
}
function mapView() {ui.view(world.overview(),g.map!=='island');}
function perform({do:action,id,type,n,rounds,map,mode}){
  const index=Number(id),count=Number(n);
  if(aim.active){
    const confirmed=aim.action(action,index,count);
    if(confirmed)perform(confirmed);
    return;
  }
  if(net.handle({do:action,id,type,n,rounds,map,mode}))return;
  switch(action) {
    case 'menu-new':ui.setup(g);break;
    case 'menu-resume':{const saved=slot('auto');if(saved)load(saved);break;}
    case 'menu-help':ui.help(g);break;
    case 'main-menu':showMenu();break;
    case 'close':ui.close();break;
    case 'players':ui.allPlayers(g);break;
    case 'player':ui.player(g,index);break;
    case 'item':if(!task&&!aim.start(g,type))ui.item(g,type);break;
    case 'bag':if(!task)ui.metro.bag(g);break;
    case 'mission':ui.metro.mission(g);break;
    case 'atlas':ui.metro.fullMap(g);break;
    case 'atlasTile':ui.metro.fullMap(g,index);break;
    case 'details':ui.tile(g,index);break;
    case 'branch':if(!task&&g.phase==='moving')schedule(run(g,{action,branch:index}));break;
    case 'service':
      if(!task&&g.phase==='service'){ui.close();schedule(run(g,{action,n:count}));}break;
    case 'roll':startRoll();break;
    case 'use':
      if(g.map==='metro'){
        if(!task&&current().human&&g.phase==='roll'){ui.close();schedule(run(g,{action,type,n:count}));}
        break;
      }
      if(!task&&current().human&&useItem(g,type,count)){ui.close();startRoll();}
      break;
    case 'yes':case 'no':
      if(choosing()&&!task&&current().human){
        ui.close();schedule(g.map==='metro'?run(g,{action}):settle(transaction(action==='yes')));
      }
      break;
    case 'new':load(fresh(count,Number(rounds),map,mode));break;
    case 'setup':ui.setup(g);break;
    case 'config':ui.setup(g,count,Number(rounds),map,mode);break;
    case 'help':ui.help(g);break;
    case 'log':ui.log(log);break;
    case 'settings':ui.settings(prefs);break;
    case 'speed':changeSpeed(count);ui.settings(prefs);break;
    case 'sound':
      audio.toggle();store('prefs',prefs);ui.refresh(g,prefs);
      if(ui.open)ui.settings(prefs);break;
    case 'center':ui.close();world.reset();ui.view(false,g.map!=='island');break;
    case 'map':mapView();break;
    case 'save':case 'load':ui.confirmSlot(action==='save',slot('manual'),slot('previous'));break;
    case 'write':
      ui.close();say(store('manual',snapshot())?'已保存当前进度':'浏览器未允许本地存储',1700);break;
    case 'previous':load(slot('previous'));break;
    case 'read':{
      const data=slot('manual');if(data)load(data);else ui.confirmSlot(false,null);break;
    }
  }
}
// Compare only on entry. Never interrupt a room or a running local game.
async function checkBuild(){
  const build='__POCKET_BUILD__';
  if(!/^https?:$/.test(location.protocol)||!inMenu||net.inRoom)return;
  const url=new URL(location.href);
  try{
    const response=await fetch('./version.json?t='+Date.now(),{cache:'no-store'});
    if(!response.ok)return;
    const {version}=await response.json();
    if(!/^[a-f0-9]{20}$/.test(version)||version===build||!inMenu||net.inRoom||location.href!==url.href)return;
    // A CDN may briefly serve different releases. Retry only once per navigation.
    if(url.searchParams.has('updating'))return;
    url.searchParams.set('v',version);
    url.searchParams.set('updating','1');
    location.replace(url.href);
  }catch{/* Offline or unavailable manifest: keep the loaded game playable. */}
}
function init() {
  world=makeWorld(document.querySelector('#island'),document.querySelector('#marker'),
    i=>{if(!ui.open&&!inMenu){if(aim.active)aim.pick(i);else ui.tile(g,i);}},tick);
  ui=makeHUD(world.faces);
  aim=makeTargeting(world,ui);
  net=online(ui,fresh,load,snapshot,(m,seed)=>{
    ruleRandom=random(seed);
    const action=m.do;
    schedule(run(g,{action,type:m.type,n:Number(m.n),branch:action==='branch'?Number(m.id):undefined}));
  },count=>{
    let advanced=0;
    while(task&&advanced<count){
      wait.frame?.(1);next();advanced++;
    }
    return advanced;
  },()=>{task=null;aim.stop();ui.metro.hideRoute();ui.metro.incident([]);menuStarted=false;showMenu();});
  document.querySelector('.viewtools').insertAdjacentHTML('beforeend','<button class="circle menu-return" data-do="main-menu" title="主菜单" aria-label="主菜单">⌂</button>');
  run=makeMetroFlow({world,ui,record,refresh,say,showPayments,speed,chime});
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button,[data-do=atlasTile]');
    if(!btn||btn.disabled)return;
    enableSound();perform(btn.dataset);
    if(btn.dataset.do!=='yes')chime([706],.026,.036);
  });
  document.addEventListener('keydown',e=>{
    if(inMenu||e.repeat||ui.open||e.metaKey||e.ctrlKey||e.altKey)return;
    if(aim.active){if(e.code==='Escape')aim.stop();return;}
    if(e.code==='Space'&&(e.target.tagName!=='BUTTON'||!e.target.matches(':focus-visible'))){e.preventDefault();enableSound();perform({do:'roll'});}
    if(e.code==='KeyM')mapView();
    if(e.code==='Escape'){world.reset();ui.view(false,g.map!=='island');}
  });
  modal.addEventListener('cancel',e=>{if(modal.dataset.lock)e.preventDefault();});
  modal.addEventListener('click',e=>{if(e.target===modal&&!modal.dataset.lock)ui.close();});
  const resume=slot('auto');
  if(!read('upgraded')){
    if(resume&&resume.g.map!=='metro'&&!slot('previous'))store('previous',resume);
    store('upgraded',true);
  }
  showMenu();
  const entry=new URL(location.href);
  if(entry.searchParams.has('updating')){
    entry.searchParams.delete('updating');
    history.replaceState(history.state,'',entry.href);
  }else checkBuild();
  window.addEventListener('pageshow',e=>{if(e.persisted)checkBuild();});
  net.openInvite();
  window.addEventListener('hashchange',()=>{if(inMenu)net.openInvite();});
  document.querySelector('#loading').remove();
}
try{init();}catch(error) {
  console.error(error);
  document.querySelector('#loading').textContent='3D 场景加载失败。请使用支持 WebGL 2 的新版浏览器并启用硬件加速。';
}

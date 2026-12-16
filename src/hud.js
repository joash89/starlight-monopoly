import {makeMetroUI,maps,modes} from './metro-ui.js';
import * as R from './metro-rules.js';
import { icon, itemIcon, diceArt } from './icons.js';
import { COLORS, NAMES } from './board.js';
import { rent, upgradeCost, TILES, worth as legacyWorth } from './rules.js';
import { createPayments } from './payments.js';

const cash=n=>icon('coin')+n.toLocaleString('en-US');
const modal=document.querySelector('#modal');
const marker=document.querySelector('#marker');
const notice=document.querySelector('#notice');
const roundButton=(action,art,label)=>`<button class="circle" data-do="${action}" title="${label}" aria-label="${label}">${icon(art)}</button>`;
const primary=(action,label)=>`<button class="primary" data-do="${action}">${label}</button>`;
const itemTypes=['pick','double','shield','build'];
export const ITEMS={pick:'遥控骰子',double:'双骰卡',shield:'免租卡',build:'建设卡'};
const effects={
  build:'选择一处自己的房产，免费升一级，然后掷骰。不必停在这块地上。',
  pick:'指定这次的骰子点数，直接走到选中的地点。',
  double:'本次同时掷出两颗骰子，前进两颗骰子的点数之和。',
  shield:'自动抵消下一笔租金。没有遇到收费地产时，效果会保留到之后的回合。',
};
const special={
  start:'经过或回到起点，可领取 500 金币。',
  chance:'触发随机事件，可能获得金币、道具、免费升级，或需要支付修船费。',
  gift:'随机获得一张道具卡。下次掷骰前可以使用。',
  airship:'搭乘观光飞艇返回起点，立即领取 500 金币。',
  festival:'参加星光节，领取 600 金币。',
};
const data=(name,value)=>`<div class="datum"><span>${name}</span><b>${value}</b></div>`;
const humans=g=>g.players.filter(p=>p.human).length;
const humanName=['','单人游戏','双人游戏','三人游戏','四人游戏'];
const avatar=(id,faces)=>`<div class="portrait-art" style="--pc:${COLORS[id]}"><img src="${faces[id]}" alt="" draggable="false"></div>`;

export function makeHUD(faces) {
  const hud=document.querySelector('#hud');
  const nav=(cmd,svg,title)=>`<button data-do="${cmd}">${icon(svg)}<span>${title}</span></button>`;
  hud.innerHTML=`<div class="round"></div>
    <div class="tools">
    <button class="mode" data-do="setup" title="切换人数和回合数">${icon('user')}<span></span>${icon('down')}</button>
    ${nav('map','map','全图')}${nav('players','user','玩家')}${nav('log','log','记录')}${nav('help','help','帮助')}
    ${nav('settings','settings','设置')}${nav('save','save','存档')}${nav('load','load','读档')}
    <button data-do="sound" class="sound"></button>
    </div>
    <div class="footer"><div class="roster"></div><div class="assets">
      <b class="wallet">${icon('coin')}<span data-balance></span></b>
      <b>${icon('house')}<span data-homes></span></b>
    </div></div>
    <div class="viewtools">${roundButton('center','center','还原视角')}</div>
    <div class="dock">
      <div class="bag"></div>
      <button data-do="roll" class="roll" aria-label="掷骰子"><div class="rolldie">${diceArt}</div><span>掷骰子</span><i></i></button>
    </div>`;
  const el=selector=>hud.querySelector(selector);
  const sound=el('[data-do="sound"]'),roll=el('.roll');
  const rolling=document.querySelector('#rolling');
  const payments=createPayments(el('.wallet'), id=>avatar(id,faces));

  const metro=makeMetroUI(hud,show,id=>avatar(id,faces),data,primary);
  function refresh(g,prefs) {
    metro.refresh(g);
    const active=g.players[g.turn],playing=active.human&&g.phase==='roll';
    const n=humans(g);
    const stage=g.round;
    el('.round').innerHTML=g.map==='metro'&&g.mode!=='timed'?`<b>${modes[g.mode].slice(0,2)}</b><span>${stage}<em>轮</em></span>`:`<b>轮 数</b><span>${stage}<em>/${g.rounds}</em></span>`;
    el('.mode span').textContent=document.body.classList.contains('network')?'退出房间':humanName[n];
    sound.innerHTML=icon(prefs.sound?'sound':'mute');
    sound.title=prefs.sound?'关闭音效':'打开音效';
    sound.setAttribute('aria-label',sound.title);
    const roster=(g)=>g.players.map((p,i)=>`<button class="player ${i===g.turn?'active':''} ${p.out?'out':''}" data-do="player" data-id="${i}" style="--pc:${COLORS[i]}">
      ${avatar(i,faces)}
      <span class="playertext"><span class="nameline"><b>${NAMES[i]}</b><small>${p.human?(n===1?'你':'P'+(i+1)):'CPU'}</small>${p.shield?itemIcon('shield'):''}</span>
      <span class="balance">${p.out?'已出局':cash(p.coins)}<span class="owned">${icon('house')}${g.lands.filter(l=>l.owner===i).length}</span></span></span>
    </button>`).join('');
    el('.roster').innerHTML=roster(g);
    payments.balance(active.coins);
    el('[data-homes]').textContent=g.lands.filter(l=>l.owner===active.id).length+' 处';
    marker.textContent=active.human?'P'+(active.id+1):'CPU';
    marker.style.setProperty('--pc',COLORS[g.turn]);
    el('.bag').innerHTML=(g.map==='metro'?['pick','bubble','double','shield']:itemTypes).map(type=>{
      const left=active.items[type];
      const off=!left||g.used||(type==='shield'&&active.shield);
      return `<button data-do="item" data-type="${type}" class="tool ${type} ${off?'empty':''}" ${playing?'':'disabled'}>
       <span class="itembox">${itemIcon(type)}<b>${left}</b></span><span>${g.map==='metro'?R.CARDS[type].name:ITEMS[type]}</span></button>`;
    }).join('');
    roll.disabled=!playing&&active.human&&g.phase!=='over';
    roll.classList.toggle('cpu',!active.human&&g.phase!=='over');
    el('.roll span').textContent=g.phase==='over'?'查看排名':active.human?playing?'GO':'···':`${prefs.speed}× 加速`;
    roll.setAttribute('aria-label',playing?'掷骰子':el('.roll span').textContent);
    el('.rolldie').innerHTML=!active.human&&g.phase!=='over'?icon('speed'):diceArt;
  }
  function show(title,body,lock=false,cls=''){
    modal.className=cls;
    modal.dataset.lock=lock?'yes':'';
    modal.innerHTML=`<div class="sheet">${lock?'':roundButton('close','close','关闭')}<h2>${title}</h2>${body}</div>`;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    modal.querySelector('button:focus')?.blur();
  }
  function setup(g,n=humans(g),rounds=g.rounds,map=g.theme||g.map,mode=g.mode||'timed'){
    if(!['lagoon','sky'].includes(map))map='metro';
    const times=[30,50,80,100];
    if(!times.includes(rounds))rounds=30;

    const state={map,n,rounds,mode};
    const attrs=obj=>Object.entries(obj).map(([k,v])=>`data-${k}="${v}"`).join(' ');
    const select=(key,values,label)=>`<div class="selection">${values.map(v=>`<button data-do="config" ${attrs({...state,[key]:v})} class="${v===state[key]?'selected':''}">${label(v)}</button>`).join('')}</div>`;
    show('新游戏',`<h3>地图 · 112 格</h3>${select('map',['metro','lagoon','sky'],v=>maps[v])}
      <h3>同屏玩家</h3>${select('n',[1,2,3,4],v=>v+' 人')}
      <div class="seats">${NAMES.map((name,i)=>`<div>${avatar(i,faces)}<b>${name}</b><small>${i<n?'玩家 '+(i+1):'CPU'}</small></div>`).join('')}</div>
      ${select('mode',Object.keys(modes),v=>modes[v])}
      ${mode==='timed'?select('rounds',times,v=>v+' 轮'):''}
      <p>${mode==='classic'?'坚持到最后一人获胜。':mode==='target'?'总资产率先达到 50,000 获胜。':'最后一轮结束时总资产最高者获胜。'}开始后会替换当前进度。</p>
      <button class="primary" data-do="new" ${attrs(state)}>开始游戏</button>`,false,'big-menu');
  }
  function tile(g,i,choosing=false,extra='') {
    if(g.map==='metro')return metro.tile(g,i,choosing,extra);
    const t=TILES[i], l=g.lands[i], owner=l.owner, buying=owner===null;
    const level=l.level+1;
    const bonus=g.lands.some((land,j)=>j!==i&&land.owner===(owner??g.turn)&&t.district===TILES[j].district);
    const info=t.price?`<div class="district" style="--dc:${t.color}">${icon('house')}${t.district}区 · ${buying?'无主地块':NAMES[owner]+'的 '+l.level+' 级房产'}</div>
      <div class="stats">
        ${choosing?data(buying?'购买价格':'升级至 '+level+' 级',cash(buying?t.price:upgradeCost(g,i)))+data(buying?'每次租金':'升级后租金',(!buying?rent(g,i)+' → ':'')+cash(rent(g,i,level)))+data('可用金币',cash(g.players[g.turn].coins)):
        data('地价',cash(t.price))+data(buying?'购入后租金':'当前租金',cash(rent(g,i)))+(l.level<3?data('升级费用',cash(upgradeCost(g,i))):'')}
      </div><p>${bonus?'同区加成已计入租金，额外收取 50%。':'拥有同一区的两处地产，区内租金提高 50%。'}</p>`:`<p class="special">${special[t.type]}</p>`;
    show(t.name,`${extra?'<p>'+extra+'</p>':''}${info}${choosing?
      `<div class="actions"><button data-do="no">跳过</button>${primary('yes',buying?'购买地产':'确认升级')}</div>`:primary('close','知道了')}`,choosing);
  }
  function item(g,type){
    if(g.map==='metro')return metro.item(g,type);
    const p=g.players[g.turn],num=p.items[type];
    const upgrades=g.lands.map((land,i)=>land.owner===g.turn&&land.level<3?
      `<button data-do="use" data-type="build" data-n="${i}">${TILES[i].name}<small>${land.level} → ${land.level+1} 级</small><small>租金 ${rent(g,i,land.level+1)}</small></button>`:'').join('');
    const reason=g.used?'本回合已经用过道具了。':type==='shield'&&p.shield?'免租效果仍然有效。':!num?'暂时没有这张卡，停在礼盒格可以获得道具。':type==='build'&&!upgrades?'暂无可升级的房产，先购买一块地产吧。':'';
    const choices=Array.from({length:6},(_,i)=>{
      const n=i+1,j=(p.pos+n)%TILES.length,t=TILES[j],l=g.lands[j];
      const details=!t.price?t.type==='gift'?'领道具':t.type==='chance'?'随机事件':t.type==='festival'?'+600':'+500':
        l.owner===null?`地价 ${t.price}`:l.owner===p.id?'自有地产':p.shield?'免租':`租金 ${rent(g,j)}`;
      return `<button data-do="use" data-type="pick" data-n="${n}"><b>${n}</b>${t.name}<small>${details}</small></button>`;
    }).join('');
    show(ITEMS[type],`<div class="explain ${type}">${itemIcon(type)}<p>${effects[type]}</p></div>
    ${reason?`<p>${reason}</p>${primary('close','知道了')}`:
        type==='build'?`<h3>选择要升级的房产</h3><div class="choices">${upgrades}</div>`:
        type==='pick'?`<h3>选择步数</h3><div class="choices">${choices}</div>`:
        `<button class="primary" data-do="use" data-type="${type}">${type==='double'?'使用并掷骰':'开启免租并掷骰'}</button>`}`);
  }
  function settings(prefs) {
    show('游戏设置',`<h3>CPU 行动速度</h3><div class="selection">${[1,2,4].map(x=>`<button class="${x===prefs.speed?'selected':''}" data-do="speed" data-n="${x}">${x}×</button>`).join('')}</div>
    <button class="setting" data-do="sound">${icon(prefs.sound?'sound':'mute')}游戏音效 <b>${prefs.sound?'已开启':'已关闭'}</b></button>
    <button class="setting" data-do="center">${icon('center')}还原视角</button>
    ${document.body.classList.contains('network')?'<p>联机对局不会自动保存。</p>'+primary('setup','退出房间'):'<p>游戏会自动保存到此浏览器。</p>'+primary('setup','新游戏')}`);
  }
  function player(g,i) {
    if(g.map==='metro')return metro.player(g,i);
    const p=g.players[i];
    const properties=TILES.map((t,j)=>g.lands[j].owner===i?`<span class="tag" style="--dc:${t.color}">${t.name} · ${g.lands[j].level} 级</span>`:'').join('');
    show(NAMES[i],`${avatar(i,faces)}
    <div class="stats">${data('持有金币',cash(p.coins))}${data('地产价值',cash(legacyWorth(g,i)-p.coins))}${data('总资产',cash(legacyWorth(g,i)))}</div>
    <div class="inventory">${itemTypes.map(t=>`<span>${itemIcon(t)} ×${p.items[t]}</span>`).join('')}</div>
    ${p.shield?'<p>下次支付租金时自动免租。</p>':''}
    <div class="properties">${properties||'还没有购入地产'}</div>`);
  }
  function help(g) {
    if(g.map==='metro')return metro.help(g);
    show('游戏规则',`<div class="instructions">
      <h3>怎样获胜</h3><p>四位玩家轮流行动，空位由 CPU 补齐。第 ${g.rounds} 轮结束时，金币和房产投入之和最高的人获胜。</p>
      <h3>地产与租金</h3><p>从起点出发，绕行一圈领 500 金币。落在空地可购买，回到自己的地块可升级。其他玩家到访时要支付租金。1 至 3 级租金分别为地价的 30%、60%、100%。同色区拥有至少两处地产，租金再提高 50%。</p>
      <p>支付费用时会先使用现金和存款，再按低价顺序变卖地产。仍无法结清欠款才算破产并出局。资产刚好为零但没有欠款时仍可继续游戏。只剩一人时提前获胜。</p>
      <h3>道具与特殊格</h3><p>每回合掷骰前可用一张卡。遥控骰子自选点数，双骰卡让你走得更远，免租卡抵消下次租金，建设卡可远程免费升级。礼盒补充道具，问号触发奇遇，星光节奖励 600 金币，飞艇会直接送你回起点。</p>
      <h3>查看棋盘</h3><p>点地块或头像查看详情。拖动旋转，滚轮或双指缩放，夜景镜头跟随角色移动。点击全图查看路线，点击左下角还原视角，空格键掷骰。</p></div>
      ${primary('close','明白了')}`);
  }
  function log(entries) {
    show('对局记录',`<div class="records">${entries.slice().reverse().map(e=>`<div><small>第 ${e.round} 轮</small><b style="color:${COLORS[e.id]}">${NAMES[e.id]}</b><span>${e.text}</span></div>`).join('')||'<p>掷出第一颗骰子后，行动会记录在这里。</p>'}</div>`);
  }
  function finish(g) {
    const worth=g.map==='metro'?R.worth:legacyWorth;
    const ranking=g.players.slice().sort((a,b)=>(a.out-b.out)||worth(g,b.id)-worth(g,a.id));
    const rankOf=p=>ranking.findIndex(q=>q.out===p.out&&worth(g,q.id)===worth(g,p.id))+1;
    const winners=ranking.filter(p=>!p.out&&worth(g,p.id)===worth(g,ranking[0].id));
    show(winners.length===1?NAMES[winners[0].id]+' 获胜！':'并列第一！',`<p>第 ${g.round} 轮 · 总资产排名</p>
    <div class="ranking">${ranking.map(p=>`<div><strong>${rankOf(p)}</strong>${avatar(p.id,faces)}${NAMES[p.id]}<b>${p.out?'已出局':cash(worth(g,p.id))}</b></div>`).join('')}</div>
    ${primary('setup','再来一局')}`);
  }
  function dice(values,fast){
    rolling.innerHTML=values.map(n=>`<div class="cube" style="--rx:${[0,0,0,90,-90,0,180][n]}deg;--ry:${[0,0,-90,0,0,90,0][n]}deg;--dur:${fast}ms">
      ${[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]].map(pips=>`<div class="dieface">${pips.map(j=>`<i style="grid-area:${Math.ceil(j/3)}/${(j-1)%3+1}"></i>`).join('')}</div>`).join('')}
      </div>`).join('');
  }
  function allPlayers(g) {
    show('玩家详情',`<div class="allplayers">${el('.roster').innerHTML}</div><p>点击玩家查看地产、道具和总资产。</p>`);
  }
  function confirmSlot(save,slot,previous) {
    const label=slot?maps[slot.g.theme||slot.g.map]+' · '+humanName[humans(slot.g)]+' · 第 '+slot.g.round+' 轮':'';
    show(save?'存档':'读档', `<p>${slot?'已存进度　'+label:'这里还没有手动存档。'}</p>${!save&&previous?`<button class="setting" data-do="previous">继续旧版 · ${maps[previous.g.map]} · 第 ${previous.g.round} 轮</button>`:''}
      ${slot||save?`<p>${save?'当前进度将保存到本机的手动存档位。':'读取后将替换本局进度。'}</p>${primary(save?'write':'read',save?(slot?'覆盖存档':'保存进度'):'读取进度')}`:primary('close','知道了')}`);
  }
  return {show,metro,payments,allPlayers,confirmSlot,view(wide,night){el('[data-do="map"] span').textContent=night?(wide?'跟随':'全图'):(wide?'全图':'放大');},refresh,setup,tile,item,settings,player,log,finish,help,dice,
    say(text){notice.textContent=text;notice.classList.toggle('on',!!text);},
    get open(){return modal.open;},close(){modal.close();}};
}

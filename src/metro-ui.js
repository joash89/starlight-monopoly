import {METRO} from './network.js';
import * as R from './metro-rules.js';
import {NAMES,COLORS} from './board.js';
import {atlas,atlasKey} from './atlas.js';
import {itemIcon,icon} from './icons.js';

export const modes={timed:'限时模式',classic:'经典模式',target:'目标模式'};
export const maps={sky:'云端天城',lagoon:'珊瑚群岛',metro:'星光都会',city:'星光之城',island:'晴空海岛'};
const levels=['空地','小屋','别墅','公寓','商场','摩天大楼'];
const weather={clear:'晴朗',rain:'降雨',storm:'雷雨',rainbow:'彩虹'};
const daytime={day:'白天',sunset:'黄昏',night:'夜晚'};
const periods={day:'☀',sunset:'◒',night:'☾'};
const about={
  start:'经过起点或回到起点，领取 1,000 金币。',
  chance:'抽取一张机会卡。40 张卡抽完后才重新洗牌，可能获得奖励、特殊状态或遇上意外。',
  festival:'在星光节领取 600 金币，夜晚奖励增加到 1,000 金币。',
  park:'完成公园志愿服务，领取 300 金币。',gift:'抽取一张随机道具卡。',
  hospital:'到访可获得出院卡。因泡泡陷阱入院时付 500 金币，休养 2 回合。出院卡可以提前结束休养。',
  police:'主动到访可清空通缉值，无通缉时获得赦免卡。通缉值满 3 时，缴纳 800 金币、使用赦免卡或接受拘留 2 回合。',
  bank:'可存取款、贷款、还款或抵押和赎回地产。存款每回合产生 2% 利息，最多 100 金币。贷款每回合收取 5% 利息。',
  shop:'选择一张道具卡购买，白天享受八折。每次停留可交易一次。',
  metro:'乘坐地铁前往另一座地铁站，基础票价 120 金币。',bus:'乘坐巴士前往另一站，基础票价 80 金币。',
  airport:'飞往另一座机场，基础票价 300 金币。'
};
const current=g=>g.players[g.turn];
const cash=n=>icon('coin')+n.toLocaleString('en-US');
const statusLine=(g,id)=>R.status(g,id)||'状态良好';
const count=p=>Object.values(p.items).reduce((a,b)=>a+b,0);
const backpack=`<svg viewBox="0 0 70 70" aria-hidden="true"><rect x="25" y="6" width="20" height="20" rx="7" fill="none" stroke="#904326" stroke-width="6"/><rect x="4" y="33" width="62" height="29" rx="7" fill="#a55023"/><rect x="10" y="12" width="50" height="54" rx="14" fill="#c36422"/><rect x="12" y="11" width="46" height="50" rx="13" fill="#ffb832"/><rect x="15" y="14" width="40" height="22" rx="10" fill="#ffdf63"/><rect x="17" y="37" width="36" height="21" rx="7" fill="#f27d22"/><path d="M19 44H51M27 45V50" stroke="white" stroke-width="3" stroke-linecap="round"/><path d="M35 14L39 21 47 22 41 28 42 35 35 31 28 35 29 28 23 22 31 21Z" fill="#fff9cb" stroke="#f07a12" stroke-width="1.5"/></svg>`;

export function makeMetroUI(hud,show,avatar,data,primary){
  const layer=document.createElement('div');
  layer.className='metro-ui';
  layer.innerHTML=`<div class="meteo"></div>
    <button class="mission-tab" data-do="mission">${icon('flag')}秘密任务</button>
    <button data-do="atlas" class="city-mini" aria-label="打开城市导览图"></button>
    <button data-do="bag" class="bag-open">${backpack}<b></b><span>道具包</span></button>
    <div class="stamps"></div>
    <div class="path-choice" hidden></div><div class="signposts"></div>
    <div id="incident" role="status" hidden></div>`;
  hud.append(layer);
  const el=q=>layer.querySelector(q);
  let branchUI=null;
  function location(g){
    const p=current(g),tile=METRO[p.pos];
    el('.city-mini').innerHTML=atlas(g,true)+`<div>${icon('map')}${tile.name} <span>${g.phase==='moving'?'余 '+g.remaining+' 步':'#'+p.pos}</span></div>`;
  }
  function refresh(g){
    layer.hidden=g.map!=='metro';
    if(layer.hidden)return;
    const p=current(g);
    location(g);
    el('.meteo').innerHTML=`<b>${periods[g.daytime]}</b>${daytime[g.daytime]} · ${weather[g.weather]}`;
    el('.mission-tab').hidden=!p.human;
    el('.mission-tab').innerHTML=icon('flag')+(p.mission.done?'已达成':'秘密任务');
    el('.bag-open b').textContent=count(p);
    el('.bag-open').disabled=!p.human||g.phase!=='roll';
    el('.stamps').textContent=R.status(g,p.id);
  }

  function fullMap(g,selected=current(g).pos) {
    const p=METRO[selected],l=g.lands[selected],trap=g.traps[selected];
    const meta=p.price?`${p.district}区 · ${l.owner===null?'地价 '+p.price:NAMES[l.owner]+' · '+levels[l.level]+' · 租金 '+R.rent(g,p.id)}`:p.name;
    show(maps[g.theme||g.map],`<div class="atlas-box">${atlas(g,false,[selected])}</div>
      <button class="map-info" data-do="details" data-id="${selected}">#${selected} ${p.name}　${p.price?meta:'查看详情'}${trap?' · '+R.CARDS[trap.type].name:''} ›</button>
      ${atlasKey(g)}`,false,'atlas-dialog');
  }
  function mission(g){
    const p=current(g),m=p.mission;
    if(!p.human)return;
    show('秘密任务',`<div class="goal">
        ${avatar(p.id)}<h3>${m.name}</h3><p>${m.description}</p>
        <strong>${m.done?'任务完成':R.missionProgress(g,p.id)}</strong>
      </div>
      <p>${m.done?'已领取':'完成后领取'}　${cash(m.reward)} ＋ ${R.CARDS[m.card].name}</p>${primary('close','知道了')}`);
  }
  function bag(g) {
    const p=current(g);
    const entries=Object.entries(R.CARDS).sort(([a],[b])=>Number(!!p.items[b])-Number(!!p.items[a]));
    show('道具包',`<p>掷骰前可以使用一张卡，点卡片查看效果。</p><div class="all-cards">
      ${entries.map(([type,c])=>`<button class="${p.items[type]?'':'depleted'}" data-do="item" data-type="${type}">
      ${itemIcon(type)}<b>${c.name}</b><span>${p.items[type]}</span></button>`).join('')}
      </div>`,false,'big-menu');
  }

  function item(g,type) {
    const p=current(g),card=R.CARDS[type], targets=R.itemTargets(g,type);
    const unavailable={
      heal:'入院后会在回合开始时提示出院。',pardon:'现在没有通缉值。',build:'需要未满级且未抵押的自有房产。',
      down:'对手没有可以降级的房产。',rent:'暂无可加租的自有房产。',swap:'需要在不同位置且能行动的对手。',
      guard:'守护效果还在。',shield:'免租效果还在。',clear:'道路上没有障碍。'
    };
    const intro=`<div class="explain ${type}">${itemIcon(type)}<p>${card.description}</p></div>`;
    const reason=!p.items[type]?'已用完，可在道具屋购买。':g.used?'本回合已使用一张卡。':unavailable[type]||'当前没有可选择的目标。';
    const list=targets.map(({n,label,hint})=>{
      const tile=METRO[n],player=['sleep','swap'].includes(type);
      if(player)label=NAMES[n];
      if(['bubble','block'].includes(type))hint+=tile.district?' · '+tile.district+'区':'';
      if(type==='warp')hint='直接抵达 · #'+tile.id;
      return `<button data-do="use" data-type="${type}" data-n="${n}">
      ${player?avatar(n):''}<b>${label}</b><small>${hint}</small></button>`;
    }).join('');
    const direct=targets.length===1&&targets[0].label==='立即使用';
    const choices=targets.length===0?`<p>${reason}</p>${primary('bag','返回道具包')}`:direct?
      `<button class="primary" data-do="use" data-type="${type}" data-n="0">使用并掷骰</button>`:
      `<h3>${type==='pick'?'选择步数':type==='warp'?'直接前往':'选择目标并掷骰'}</h3><div class="service-list ${type==='pick'?'pick-list':''}">${list}</div>`;
    show(card.name,intro+choices,false,targets.length>6?'big-menu':'');
  }
  function service(g){
    const choices=R.services(g),p=current(g);
    const summary=g.pending==='bank'?`存款 ${p.deposit}　贷款 ${p.loan}`:
      g.pending==='shop'?(g.daytime==='day'?'白天八折 · 限购一张':'每次到访限购一张'):
      g.pending==='fine'?'通缉值达到 3，选择一项处理方式':g.pending==='hospital'||g.pending==='detention'?statusLine(g,p.id):'选择目的地，抵达后结束本回合';
    const action=({n,label,hint})=>`<button data-do="service" data-n="${n}">${g.pending==='shop'&&n?itemIcon(Object.keys(R.CARDS)[n-1]):''}<b>${label}</b><small>${hint}</small></button>`;
    const exit=choices.find(c=>c.n===0);
    show(g.service,`<div class="service-head"><span>${summary}</span><b>${cash(p.coins)}</b></div>
      <div class="service-list">${choices.filter(c=>c.n!==0).map(action).join('')}</div>
      ${choices.length===1?'<p>当前没有其他可用选项。</p>':''}
      ${exit?`<button class="primary exit-menu" data-do="service" data-n="0">${exit.label} · ${exit.hint}</button>`:''}`,true,choices.length>5?'big-menu':'');
  }
  function tile(g,i,choosing,extra) {
    const t=METRO[i],l=g.lands[i],buying=l.owner===null,up=l.level+1;
    const owner=buying?'待售':NAMES[l.owner]+' · '+levels[l.level];
    const dist=t.price?METRO.filter(s=>s.district===t.district&&g.lands[s.id].owner===(l.owner??g.turn)).length:0;
    const info=t.price?`<div class="district" style="--dc:${t.color}">${icon('house')}${t.district}区 · ${owner}</div>
      <div class="stats">${choosing?
        data(buying?'购买小屋':'升级为'+levels[up],cash(buying?t.price:R.upgradeCost(g,i)))+
        data(buying?'每次租金':'升级后租金',(!buying?R.rent(g,i)+' → ':'')+cash(R.rent(g,i,up)))+
        data('可用金币',cash(current(g).coins)):
        data('地价',cash(t.price))+data(buying?'购入后租金':'当前租金',cash(R.rent(g,i)))+
        (l.mortgage?data('已抵押 · 暂停收租',cash(l.mortgage)):up<=5?data('升级费用',cash(R.upgradeCost(g,i))):'')}</div>
      <p>${l.doubled?'下次收租翻倍。':''}${R.isMonopoly(g,i)?'已集齐全区，地标租金翻倍！':`同区持有 ${dist}/4 处。集齐 2 处租金加 50%，集齐 4 处解锁地标，租金翻倍。`}</p>`:`<p>${about[t.type]}</p>`;
    const trap=g.traps[i];
    show(t.name,`${extra?'<p>'+extra+'</p>':''}${info}${trap?`<p>${NAMES[trap.owner]}放置了${R.CARDS[trap.type].name}</p>`:''}
      ${choosing?`<div class="actions"><button data-do="no">跳过</button>${primary('yes',buying?'购买地产':'确认升级')}</div>`:primary('close','知道了')}`,choosing);
  }

  function player(g,id){
    const p=g.players[id],own=METRO.filter(t=>g.lands[t.id].owner===id);
    const equity=own.reduce((sum,t)=>sum+t.price+(g.lands[t.id].level-1)*t.price/2-g.lands[t.id].mortgage,0);
    show(NAMES[id]+(p.human?'':' · '+p.personality),`${avatar(id)}<p>${statusLine(g,id)}</p>
    <div class="stats">${data('持有金币',cash(p.coins))}${data('地产净值',cash(equity))}${data('银行存款',cash(p.deposit))}${data('贷款余额',cash(p.loan))}${data('总资产',cash(R.worth(g,id)))}</div>
    <div class="properties">${own.map(t=>`<span class="tag" style="--dc:${t.color}">${t.name} · ${g.lands[t.id].level} 级${g.lands[t.id].mortgage?' · 抵押':''}</span>`).join('')||'还没有购入地产'}</div>
    <p>道具 ${count(p)} 张 · 通缉值 ${p.heat}/3</p>`);
  }


  function help(g) {
    show(maps[g.theme||g.map]+' · 玩法',`<div class="instructions">
    <h3>${modes[g.mode]}</h3>
    <p>${g.mode==='timed'?'第 '+g.rounds+' 轮结束时，总资产最高者获胜。':g.mode==='target'?'率先达到 50,000 总资产即可获胜。':'坚持到最后一人获胜，第 31 轮起逐轮增加城市管理费。'}总资产包括金币、存款和房产净值，扣除未还贷款。玩家须在付不起费用且现金、存款和可售地产都用尽时才会破产出局。资产归零本身不会淘汰玩家。只剩一名玩家时提前获胜。</p>
    <h3>走哪条路</h3><p>点 GO 掷骰子。在岔路口点箭头选择方向，不能原路折返。经过起点领 1,000 金币。右上角小地图可查看设施、陷阱和各家地产。点全图俯瞰城市，拖动旋转，滚轮或双指缩放。</p>
    <h3>地产与任务</h3><p>停在空地可以买地盖房，再次到访可以升级，从小屋升到摩天大楼共 5 级。同区拥有 2 处租金加 50%，集齐 4 处点亮地标，租金翻倍。点左上角旗帜查看个人任务，完成会获得金币和稀有卡。</p>
    <h3>道具与陷阱</h3><p>掷骰前可以从道具包里用一张卡。路障让经过的对手提前停下，泡泡陷阱只在对手刚好停下时生效。守护卡能挡一次恶作剧。${about.hospital}${about.police}</p>
    <h3>城市生活</h3><p>${about.chance}道具屋白天八折，黄昏搭车打七五折，夜晚星光节奖励增加。下雨时票价上浮 50%，雷雨可能停运。遇到彩虹每人都能领 300 金币。</p>
    <h3>星光银行</h3><p>${about.bank}</p></div>${primary('close','明白了')}`,false,'big-menu');
  }

  function hideRoute(){
    branchUI=null;el('.path-choice').hidden=true;
    el('.path-choice').replaceChildren();el('.signposts').replaceChildren();
  }
  function route(g,choices,screen) {
    const p=current(g),origin=METRO[p.pos];
    const directions=choices.map((id,i)=>{
      const tile=METRO[id],x=tile.x-origin.x,z=tile.z-origin.z;
      let end=tile,prev=origin;
      for(let n=1;n<g.remaining&&end.links.length===2&&!g.traps[end.id];n++){
        const t=METRO[end.links.find(j=>j!==prev.id)];
        prev=end;end=t;
      }
      const land=g.lands[end.id];
      const label=end.links.length>2&&Math.abs(end.x-origin.x)+Math.abs(end.z-origin.z)<g.remaining?'继续选路':g.traps[end.id]?R.CARDS[g.traps[end.id].type].name:
        end.type!=='property'?'':land.owner===null?'地价 '+end.price:land.owner===p.id?'自有地产':'租金 '+R.rent(g,end.id);
      return {id,dir:x>0?'东':x<0?'西':z>0?'南':'北',label,name:end.name,tint:['#09a5d0','#9751df','#e76629'][i]};
    });
    const attrs=d=>`data-do="branch" data-id="${d.id}" style="--tint:${d.tint}"`;
    const bar=el('.path-choice'),signs=el('.signposts');
    bar.innerHTML=`<strong>选择路线 · 还剩 ${g.remaining} 步</strong><div>${directions.map(d=>
      `<button ${attrs(d)}><b>${d.dir} · ${d.name}</b>${d.label?'<small>'+d.label+'</small>':''}</button>`).join('')}</div>`;
    bar.hidden=false;
    signs.innerHTML=directions.map(d=>`<button ${attrs(d)} aria-label="向${d.dir}走"><svg viewBox="0 0 44 44"><path fill="white" d="M22 4L40 24H29V38H15V24H4Z"/></svg></button>`).join('');
    branchUI={signs,screen,from:p.pos};reposition();
  }
  function reposition(){
    if(!branchUI)return;
    const {signs,screen,from}=branchUI,o=screen(from);
    for(const btn of signs.children){
      const dest=screen(Number(btn.dataset.id));
      const dx=dest.x-o.x,dy=dest.y-o.y;
      const length=Math.hypot(dx,dy);
      btn.hidden=length<27;
      btn.style.transform=`translate3d(${dest.x}px,${dest.y}px,0) translate(-50%,-50%) rotate(${Math.atan2(dx,-dy)}rad)`;
    }
  }
  function incident(messages){
    const note=el('#incident');
    note.hidden=!messages.length;
    note.innerHTML=messages.length?`<strong>★　城市奇遇　★</strong><b>${messages[0]}</b>${messages.length>1?'<span>'+messages.slice(1).join(' · ')+'</span>':''}`:'';
  }
  return {refresh,location,fullMap,mission,bag,item,service,tile,player,help,route,hideRoute,reposition,incident};
}


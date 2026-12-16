import {METRO} from './network.js';
import {itemTargets,CARDS,rent} from './metro-rules.js';
import {TILES,rent as oldRent} from './rules.js';
import {NAMES} from './board.js';
import {itemIcon} from './icons.js';

const prompts={
  build:'点自己的房子，免费升一级',rent:'点自己的房子，下次租金翻倍',
  down:'点对手的房子，降低一级',warp:'点要前往的公共设施',
  block:'点六格内的道路放置路障',bubble:'点六格内的道路放置泡泡',
  sleep:'点要暂停行动的对手所在格',swap:'点要交换位置的对手所在格'
};
export function makeTargeting(world,ui){
  const bar=document.createElement('section');
  bar.id='targeting';bar.hidden=true;document.body.append(bar);
  let selection=null;
  function start(g,type){
    if(!Object.hasOwn(prompts,type))return false;
    const metro=g.map==='metro',p=g.players[g.turn];
    const choices=metro?itemTargets(g,type):type==='build'&&p.items.build&&!g.used?
      g.lands.flatMap((l,n)=>l.owner===g.turn&&l.level<3?[{n}]:[]):[];
    if(!choices.length)return false;
    const people=type==='swap'||type==='sleep';
    const tileFor=c=>people?g.players[c.n].pos:c.n;
    const ids=[...new Set(choices.map(tileFor))];
    const name=CARDS[type].name;
    selection={g,type,choices,ids,people,tileFor,name,index:-1};
    ui.close();ui.say('');
    bar.innerHTML=`<div class="aim-title">${itemIcon(type)}<div><strong>${name} · ${ids.length} 处可选</strong><span>${prompts[type]}</span></div><button data-do="quitAim">取消</button></div>
      <div class="aim-controls"><button data-do="lessAim" aria-label="缩小">−</button><button data-do="fitAim">全图</button><button data-do="moreAim" aria-label="放大">＋</button><button data-do="nextAim">定位目标 ›</button></div>
      <div class="aim-tip" role="status">拖动地图 · 滚轮或双指缩放 · 点金圈选择</div>`;
    document.body.classList.add('aiming');bar.hidden=false;world.selectTargets(ids);
    return true;
  }
  function stop(){
    if(!selection)return;
    selection=null;bar.hidden=true;bar.replaceChildren();
    document.body.classList.remove('aiming');world.selectTargets(null);
  }
  function pick(i,person){
    const {g,type,choices,ids,people,tileFor,name}=selection;
    const metro=g.map==='metro',tile=(metro?METRO:TILES)[i];
    const matches=choices.filter(c=>tileFor(c)===i);
    if(!matches.length){
      bar.querySelector('.aim-tip').textContent='这里不能使用'+name+'，请选择金圈标记的位置';
      return;
    }
    selection.index=ids.indexOf(i);
    if(matches.length>1&&person===undefined){
      ui.show(tile.name+' · 选择对手',matches.map(c=>`<button class="setting" data-do="aimPerson" data-id="${i}" data-n="${c.n}">${NAMES[c.n]} ${g.players[c.n].guard?' · 守护中':''}</button>`).join(''));
      return;
    }
    const c=person===undefined?matches[0]:matches.find(m=>m.n===person);
    if(!c)return;
    const l=g.lands[i],rate=metro?rent:oldRent;
    let effect=c.hint||'';
    if(['build','down','rent'].includes(type)){
      const next=l.level+(type==='build'?1:type==='down'?-1:0);
      effect=NAMES[l.owner]+'的地产 · '+l.level+' 级'+(next===l.level?'':' → '+next+' 级')+
        '<br>租金 '+rate(g,i)+' → '+(type==='rent'?2:1)*rate(g,i,next)+' 金币';
      if(type==='down'&&g.players[l.owner].guard)effect+='<br>对方有守护卡，会抵消此次降级';
    }
    selection.pending=c.n;
    ui.show('确认使用'+name+'？',`<div class="explain">${itemIcon(type)}<p>${CARDS[type].description}</p></div>
      <h3 style="text-align:center">${people?NAMES[c.n]+' · ':''}${tile.name} #${i}</h3><p>${effect}</p>
      <div class="actions"><button data-do="close">重新选择</button><button class="primary" data-do="confirmAim">${type==='warp'?'确认前往':'确认并掷骰'}</button></div>`);
  }
  function action(cmd,id,n){
    switch(cmd){
      case 'quitAim':stop();break;
      case 'fitAim':world.fitTargets();break;
      case 'moreAim':world.magnify(1.4);break;
      case 'lessAim':world.magnify(1/1.4);break;
      case 'nextAim':{
        const s=selection;s.index=(s.index+1)%s.ids.length;
        const i=s.ids[s.index];world.focusTarget(i);
        bar.querySelector('.aim-tip').textContent='已定位 '+(s.g.map==='metro'?METRO:TILES)[i].name+' #'+i+' · 点击目标确认';
        break;
      }
      case 'aimPerson':pick(id,n);break;
      case 'close':ui.close();break;
      case 'confirmAim':{
        const {type,pending}=selection;
        if(pending===undefined||!ui.open)return;
        stop();ui.close();return {do:'use',type,n:pending};
      }
    }
  }
  return {start,pick,stop,action,get active(){return !!selection;}};
}

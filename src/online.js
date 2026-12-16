import {createClient} from '@supabase/supabase-js';
import {SUPABASE_URL,SUPABASE_KEY} from './supabase-config.js';
import {NAMES} from './board.js';
import {options,itemTargets,services,CARDS} from './metro-rules.js';

const defaults=NAMES.slice(),alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('');
const valid=s=>typeof s==='string'&&/^[\p{L}\p{M}\p{N} _-]{1,12}$/u.test(s)&&!!s.trim();
const moves=['roll','use','yes','no','branch','service'];
function legal(g,m){
  if(!g.players[g.turn].human)return false;
  switch(g.phase){
    case 'roll':return m.do==='roll'||(m.do==='use'&&typeof m.type==='string'&&Object.hasOwn(CARDS,m.type)&&itemTargets(g,m.type).some(t=>t.n===Number(m.n)));
    case 'moving':return m.do==='branch'&&options(g).includes(Number(m.id));
    case 'buy':case 'upgrade':return ['yes','no'].includes(m.do);
    case 'service':return m.do==='service'&&services(g).some(t=>t.n===Number(m.n));
    default:return false;
  }
}
export function online(ui,fresh,load,snapshot,dispatch,catchUp,home){
  let db,r,timer;
  const badge=document.createElement('button');
  badge.id='roomStatus';badge.hidden=true;badge.dataset.do='netExit';document.body.append(badge);
  const field=id=>document.getElementById(id);
  let player;
  function identify(){player=sessionStorage.getItem('pocket-seat')||crypto.randomUUID();
  sessionStorage.setItem('pocket-seat',player);}
  function form(error=''){
    ui.show('在线联机',`<label>玩家昵称<input id="nickname" maxlength="12" placeholder="输入昵称，最多 12 个字"></label>
    <button class="primary" data-do="netCreate">创建房间</button>
    <label>房间码<input id="invite" maxlength="8" placeholder="输入 8 位房间码"></label>
    <button class="setting" data-do="netJoin">加入房间</button><p id="netError"></p>`,false,'online');
    field('nickname').value=localStorage.getItem('pocket-nick')||'';
    field('invite').value=sessionStorage.getItem('pocket-code')||'';
    field('netError').textContent=error;
  }
  function send(event,body={}){
    if(r?.connected)r.channel.send({type:'broadcast',event:'game',payload:{event,from:player,...body}});
  }
  function leave(error=''){
    if(!r)return;
    send('bye');clearInterval(timer);
    const old=r;r=null;db.removeChannel(old.channel);
    NAMES.splice(0,4,...defaults);badge.hidden=true;
    document.body.classList.remove('network','waiting');
    ui.close();home();if(error)form(error);
  }
  function openInvite(){
    const invite=new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase();
    if(invite?.length!==8||![...invite].every(c=>alphabet.includes(c))||r)return;
    form();
    field('invite').value=invite;
    field('nickname').focus();
  }
  async function shareRoom(share){
    const room=r;
    const url=new URL(location.protocol==='https:'?location.pathname:'https://joash89.github.io/starlight-monopoly/',location.href);
    url.hash='room='+room.code;
    const text='一起来玩《口袋奇旅》！房间码 '+room.code;
    const status=field('shareStatus');
    status.replaceChildren();
    if(share&&navigator.share){
      try{
        await navigator.share({title:'口袋奇旅',text,url:url.href});
        return;
      }catch(error){if(error.name==='AbortError')return;}
    }
    const value=share?text+' '+url.href:room.code;
    try{
      await navigator.clipboard.writeText(value);
      status.textContent=share?'已复制邀请和链接，粘贴给朋友吧！':'房间码已复制';
    }catch{
      if(!status.isConnected)return;
      const input=document.createElement('input');
      input.readOnly=true;
      input.value=value;
      status.textContent='请手动复制下方内容';
      status.append(input);
      input.select();
    }
  }
  function lobby(){
    const map=field('netMap')?.value||'metro';
    ui.show('房间 '+r.code,`<div class="inviteTools">
      <button data-do="netCopy"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1"/></svg>复制房间码</button>
      <button data-do="netShare"><svg viewBox="0 0 24 24"><path d="M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2"/></svg>分享邀请</button>
      </div><div id="shareStatus" role="status"></div><p>房间成员 · ${r.list.length}/4</p>
      ${r.list.map((p,i)=>`<div class="datum"><span>P${i+1}　${p.name}</span><b>${i?'':'房主 '}${p.id===player?'你':''}</b></div>`).join('')}
      ${r.host?'<select id="netMap"><option value="metro">星光都会</option><option value="lagoon">珊瑚群岛</option><option value="sky">云端天城</option></select><p>30 轮 · 空位由 CPU 补齐</p>':'<p>等待房主开始游戏</p>'}
      <div class="actions"><button data-do="netLeave">离开</button>${r.host?'<button class="primary" data-do="netStart" '+(r.list.length<2?'disabled':'')+'>开始对局</button>':''}</div>`,true,'online');
    if(field('netMap'))field('netMap').value=map;
  }
  function paint(){
    if(!r?.playing)return;
    const g=snapshot().g;
    document.body.classList.add('network');
    document.body.classList.toggle('waiting',g.turn!==r.seat||r.playback||r.pending||!r.connected);
    const absent=r.host&&r.list.slice(1).find(p=>Date.now()-r.seen.get(p.id)>18000);
    badge.hidden=false;
    badge.textContent='P'+(r.seat+1)+' · '+(!r.connected?'重连中':absent?'等待'+absent.name+'重连':r.pending?'同步中':g.phase==='over'?'已结束':g.turn===r.seat&&!r.playback?'轮到你':NAMES[g.turn]+' 行动中')+' ×';
  }
  // Keep the last decision snapshot for reconnects. Each cue is cumulative
  // so losing an intermediate message cannot skip a rule operation.
  function start(move){
    r.playback={move,seed:crypto.getRandomValues(new Uint32Array(1))[0],step:0};
    ui.close();paint();dispatch(move,r.playback.seed);
  }
  function cue(speed){
    if(!r?.host||!r.playback)return;
    r.playback.step++;
    r.playback.speed=speed;
    send('cue',{rev:r.rev,...r.playback});
  }
  function publish(){
    if(!r?.host)return;
    send('state',{list:r.list,rev:r.rev,data:r.data});
    if(r.playback)send('cue',{rev:r.rev,...r.playback});
  }
  function sync(){
    if(!r?.playing)return;
    if(r.host){
      r.playback=null;
      const {g,log}=snapshot();
      r.data=structuredClone({g,log:log.slice(-40)});r.rev++;publish();
    }
    paint();
  }
  function names(){
    r.seat=r.list.findIndex(p=>p.id===player);
    r.list.forEach((p,i)=>NAMES[i]=p.name);
  }
  function receive(m){
    if(!m||typeof m.from!=='string'||m.from===player)return;
    if(r.host){
      const seat=r.list.findIndex(p=>p.id===m.from);
      if(m.event==='hello'&&valid(m.name)&&/^[a-f0-9-]{36}$/.test(m.from)){
        if(seat<0){
          if(r.playing||r.list.length===4||r.list.some(p=>p.name===m.name)){
            send('reject',{to:m.from});return;
          }
          r.list.push({id:m.from,name:m.name});lobby();
        }
        r.seen.set(m.from,Date.now());publish();
      }else if(seat>0){
        r.seen.set(m.from,Date.now());
        if(m.event==='bye'&&!r.playing){r.list.splice(seat,1);lobby();publish();}
        if(m.event==='move'&&m.move&&m.rev===r.rev&&!r.playback&&r.data&&r.data.g.turn===seat&&legal(r.data.g,m.move)){
          start(m.move);
        }
      }
      return;
    }
    if(r.owner&&m.from!==r.owner)return;
    if(m.event==='cue'&&r.playing&&m.rev===r.rev){
      if(!Number.isInteger(m.seed)||!Number.isSafeInteger(m.step)||m.step<1||![1,2,4].includes(m.speed))return;
      if(!r.playback){
        if(!m.move||!legal(snapshot().g,m.move))return;
        r.pending=false;r.playback={seed:m.seed,step:1,speed:m.speed};
        ui.close();paint();dispatch(m.move,m.seed);
      }
      const play=r.playback;
      if(play.seed===m.seed&&m.step>play.step){
        play.speed=m.speed;
        play.step+=catchUp(Math.min(64,m.step-play.step));
      }
      return;
    }
    if(m.event==='reject'&&m.to===player)return leave('房间已开局、已满或昵称重复');
    if(m.event==='bye'&&r.owner)return leave('房主已离开');
    if(m.event==='ping'&&r.owner){
      r.last=Date.now();
      if(m.rev>r.rev)send('hello',{name:r.name});
      return;
    }
    if(m.event!=='state'||!Array.isArray(m.list)||m.list.length>4||!m.list.every(p=>valid(p?.name))||
      m.list[0]?.id!==m.from||!m.list.some(p=>p.id===player)||!Number.isSafeInteger(m.rev))return;
    r.owner=m.from;r.last=Date.now();
    if(!m.data){
      if(!r.playing){r.list=m.list;lobby();}
      return;
    }
    if(m.rev<=r.rev)return;
    const {g,log}=m.data;
    if(g?.map!=='metro'||g.players?.length!==4||g.lands?.length!==112||!Array.isArray(log)||
      /[<>&]|\\u00(?:3c|3e)/i.test(JSON.stringify(m.data)))return;
    r.playback=null;r.rev=m.rev;r.list=m.list;r.playing=true;r.pending=false;names();
    load(m.data,true);paint();
  }
  function connect(host){
    identify();
    const name=field('nickname').value.trim(),invite=host?code():field('invite').value.trim().toUpperCase();
    if(!valid(name))return field('netError').textContent='昵称可用中文、字母、数字、空格、下划线和短横线';
    if(invite.length!==8||![...invite].every(c=>alphabet.includes(c)))return field('netError').textContent='请输入正确的 8 位房间码';
    db??=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    localStorage.setItem('pocket-nick',name);sessionStorage.setItem('pocket-code',invite);
    const channel=db.channel('pocket-v1-'+invite);
    const room=r={host,channel,name,code:invite,list:[{id:player,name}],rev:0,last:Date.now(),seen:new Map()};
    ui.show('连接房间',`<p>${invite}</p><button class="primary" data-do="netLeave">取消</button>`,true);
    channel.on('broadcast',{event:'game'},({payload})=>{if(room===r)receive(payload);}).subscribe(status=>{
      if(room!==r)return;
      r.connected=status==='SUBSCRIBED';
      if(r.connected){
        r.last=Date.now();
        if(host){if(!r.playing)lobby();publish();}
        else send('hello',{name});
      }
      paint();
    });
    timer=setInterval(()=>{
      if(!r.connected&&Date.now()-r.last>20000)return leave('连接超时，请检查网络后重试');
      if(host){
        if(r.connected)r.last=Date.now();
        if(!r.playing){
          const count=r.list.length;
          r.list=r.list.filter((p,i)=>!i||Date.now()-r.seen.get(p.id)<18000);
          if(count!==r.list.length){lobby();publish();}
        }
        send('ping',{rev:r.rev});paint();
      }else{
        if(Date.now()-r.last>20000)return leave('房主暂时离线或房间码无效，请稍后重新加入');
        if(!r.owner)send('hello',{name});
        else if(r.pending)send('move',r.pending);
        else send('alive');
      }
    },2500);
  }
  function handle(m){
    if(m.do==='menu-online'){form();return true;}
    if(m.do==='netCreate'||m.do==='netJoin'){connect(m.do==='netCreate');return true;}
    if(!r)return false;
    if(!r.playing&&['netCopy','netShare'].includes(m.do)){shareRoom(m.do==='netShare');return true;}
    if(m.do==='netLeave'){leave();return true;}
    if(m.do==='netStart'&&r.host&&!r.playing&&r.list.length>=2){
      names();r.playing=true;document.body.classList.add('network');load(fresh(r.list.length,30,field('netMap').value));return true;
    }
    if(!r.playing)return true;
    if(['netExit','main-menu','setup'].includes(m.do)){
      ui.show('离开房间？',`<p>${r.host?'离开会结束所有人的对局。':'离开后可在本标签页用原房间码重连。'}</p><div class="actions"><button data-do="close">返回</button><button data-do="netLeave">离开</button></div>`);return true;
    }
    if(['save','load','new','config','previous','read','write'].includes(m.do))return true;
    if(!moves.includes(m.do)&&!['item','bag','mission'].includes(m.do))return false;
    if(snapshot().g.turn!==r.seat||r.playback||r.pending||!r.connected)return true;
    if(moves.includes(m.do)){
      if(!legal(snapshot().g,m))return true;
      if(r.host){start(m);return true;}
      ui.close();ui.metro.hideRoute();r.pending={move:m,rev:r.rev};paint();send('move',r.pending);return true;
    }
    return false;
  }
  return {cue,get inRoom(){return !!r;},get playback(){return r?.playback;},openInvite,handle,sync,paint,get active(){return !!r?.playing;},get seat(){return r?.seat;},get host(){return r?.host;}};
}

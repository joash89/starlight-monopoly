import * as R from './metro-rules.js';
import {METRO} from './network.js';
import {streetPath} from './journey.js';
import {NAMES} from './board.js';

// Only rule operations commit state. Any yield may be interrupted by a menu,
// a save, or a new game. A pending fork resumes from pos/prev/remaining.
export function makeMetroFlow({world,ui,record,refresh,say,showPayments,speed,chime}) {
  function* travel(g,from,kind) {
    const dest=g.players[g.turn].pos;
    if(from===dest)return;
    const rescue=kind==='hospital'||kind==='police';
    const ids=rescue||kind==='bus'||kind==='metro'?streetPath(from,dest):[from,dest];
    const points=ids.map(i=>world.spot(i));
    if(rescue){
      say(kind==='hospital'?'救护车赶来，送往'+METRO[dest].name:'前往'+METRO[dest].name);
      chime([554,739,554,739],.037,.135);
    }else{
      say('出发前往'+METRO[dest].name);chime([392,587,784,988]);
    }
    yield {time:(rescue?1480:890)+Math.min(1240,points.length*77),speedLimit:2.2,
      frame:f=>world.travel(kind,points,f)};
    world.stop();say('');
  }

  function* report(g,result,from,kind='warp',landing=false) {
    const p=g.players[g.turn];
    if(landing)record('抵达'+METRO[from].name);
    if(result.messages.length)record(result.messages.join(' · '));
    if(from!==p.pos){
      const destination=METRO[p.pos].type;
      if(p.hospital&&destination==='hospital')kind='hospital';
      if((p.heat>=3||p.detention||g.phase==='service')&&destination==='police'&&kind!=='warpCard')kind='police';
      yield* travel(g,from,kind);
    }
    refresh();
    if(result.event!==undefined&&result.messages.length){
      chime([523,784,1047],.039);
      ui.metro.incident(result.messages);
      yield {time:p.human?1550:920,speedLimit:2};
      ui.metro.incident([]);
    }
    if(result.payments.length)yield* showPayments(result);
    else if(result.messages.length&&result.event===undefined&&!(g.phase==='roll'&&result.messages.length===1&&result.messages[0].startsWith('使用'))){
      say(NAMES[p.id]+' · '+result.messages.join(' · '));
      yield {time:p.human?1160:775,speedLimit:2.6};
      say('');
    }
  }

  function* roll(g) {
    const p=g.players[g.turn], dice=R.roll(g);
    const total=dice.reduce((sum,n)=>sum+n,0);
    const desc=(g.used?R.CARDS[g.used].name+' · ':'')+total+' 步';
    record(desc);refresh();say(NAMES[p.id]+' · '+desc);
    ui.dice(dice,(p.human?540:380)/speed());
    chime([248,392,311,494,622],.04,.083);
    yield {time:p.human?910:670};
    ui.dice([]);say('');
  }

  function* walk(g,next) {
    const p=g.players[g.turn],start=world.position(),end=world.spot(next);
    end.y=.035;
    const heading=Math.atan2(end.x-start.x,end.z-start.z);
    if(speed()===1||g.remaining===1)chime([360+(g.remaining%8)*33],.034,.059);
    yield {time:p.human?222:155,frame:f=>{
      const pos=start.clone().lerp(end,f);
      pos.y+=Math.sin(f*Math.PI)*.38;world.walk(pos,heading,false,next);
    }};
    const result=R.step(g,next);
    const landing=g.phase!=='moving';
    if(p.pos===next)world.stop();
    if(landing||result.messages.length||result.payments.length||next!==p.pos){
      yield* report(g,result,next,'warp',landing);
    }else{
      ui.metro.location(g);
    }
  }

  // Run to the next human decision, never recurse across CPU turns.
  return function* run(g,input={}) {
    ui.metro.hideRoute();
    let showTurn=input.action===undefined;
    while(true){
      const p=g.players[g.turn],from=p.pos;
      switch(g.phase){
        case 'begin': {
          const result=R.begin(g);
          yield* report(g,result,from);
          break;
        }
        case 'roll': {
          if(p.human&&input.action!=='roll'&&input.action!=='use'){
            if(showTurn&&g.turn+g.round>1){chime([660,880]);say('轮到'+NAMES[g.turn]+'了',1100);}
            return;
          }
          if(!p.human){
            say(NAMES[p.id]+' · '+p.personality+'行动中');
            yield {time:619};say('');
          }
          const card=p.human?(input.action==='use'?input:null):R.cpuItem(g);
          if(card){
            const result=R.useItem(g,card.type,card.n);
            if(result.ok===false&&p.human){say('当前无法使用这张卡',1200);return;}
            if(result.ok!==false){
              chime([784,1046,1318],.038);
              yield* report(g,result,from,card.type==='warp'?'warpCard':'warp');
            }
          }
          if(g.phase==='roll')yield* roll(g);
          break;
        }
        case 'moving': {
          const choices=R.options(g);
          if(choices.length>1&&p.human&&!choices.includes(input.branch)){
            refresh();chime([698,880],.03);
            ui.metro.route(g,choices,world.screen);
            return;
          }
          const next=choices.length===1?choices[0]:p.human?input.branch:R.cpuStep(g);
          yield* walk(g,next);
          break;
        }
        case 'buy':
        case 'upgrade': {
          if(p.human&&input.action!=='yes'&&input.action!=='no'){
            yield {time:194};
            ui.tile(g,from,true);return;
          }
          const result=R.decide(g,p.human?input.action==='yes':R.cpuBuy(g));
          yield* report(g,result,from);break;
        }
        case 'service': {
          if(p.human&&input.action!=='service'){
            ui.metro.service(g);return;
          }
          const result=R.service(g,p.human?input.n:R.cpuService(g));
          yield* report(g,result,from,METRO[from].type);
          break;
        }
        case 'end': {
          const result=R.advance(g);
          say('');refresh();
          if(result?.messages?.length||result?.payments?.length)yield* report(g,result,g.players[g.turn].pos);
          showTurn=true;
          break;
        }
        case 'over':
          chime([392,523,659,784,1047],.075,.34);ui.finish(g);return;
        default: throw new Error('Unknown turn phase '+g.phase);
      }
      input={};
    }
  };
}

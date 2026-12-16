import * as T from 'three';
import {group,cyl,shade,pi} from './shapes.js';
import {board,center,COLORS} from './board.js';
import {town} from './town.js';
import {coast} from './coast.js';
import {createCharacter,animateCharacter} from './characters.js';
import {createCity,cityCenter} from './city.js';
import {createMetropolis,metroCenter} from './metropolis.js';
import {selectBoard} from './network.js';
import {createJourney,createWeather} from './journey.js';

function lighting(scene, shadows=false) {
  scene.add(new T.HemisphereLight(0xfffcfd,0xd4e3ff,1.81));
  const sun=new T.DirectionalLight(0xfff0db,2.08);
  sun.position.set(-5.5,10,4);
  if(shadows){
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.01,far:37});
    sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;
    sun.shadow.normalBias=.029;sun.shadow.radius=3.2;
  }
  scene.add(sun);
}
function createIsland() {
  const scene=new T.Scene();
  lighting(scene,true);
  const sea=coast(scene),park=town(scene),track=board(scene);
  return {scene,track,animate(t){sea(t);park(t);}};
}
function portraits(renderer) {
  const result=[],stage=new T.Scene(),camera=new T.OrthographicCamera(-.574,.574,.574,-.574,.1,20);
  camera.position.set(.59,3.35,4.31);camera.lookAt(0,.96,0);
  lighting(stage);renderer.setSize(192,192,false);
  for(let i=0;i<4;i++){
    const figure=createCharacter(i);stage.add(figure);renderer.render(stage,camera);
    result.push(renderer.domElement.toDataURL());stage.remove(figure);
  }
  return result;
}

export function makeWorld(canvas,marker,inspect,tick) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const faces=portraits(renderer);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const camera=new T.PerspectiveCamera(40,1,.3,145), team=group(null);
  const players=faces.map((_,id)=>{
    const model=createCharacter(id),piece=group(team);
    piece.add(model);model.position.y=.119;
    cyl(piece,COLORS[id],0,.055,0,.455,.108,.478,28);
    cyl(piece,'#fff8df',0,.119,0,.412,.037,.412,28);
    const shadow=shade(team,0,0,0,.766,.581,.48);
    return {model,piece,shadow};
  });
  let game,active=0,walking=null,zoom=1,angle=0,panX=0,panY=0;
  let width,height,screenScale,night=true,wide=false,progress=0,yaw=0,pitchBias=0;
  let level,city,island,journey,weather,map,theme;
  const boards=new Map();
  const vec=new T.Vector3(),dir=new T.Vector3(),target=new T.Vector3();
  const focus=new T.Vector3(),eye=new T.Vector3();
  const fill=new T.PointLight(0xffedd2,5.9,5.7,1.8);
  const spot=i=>map==='metro'?metroCenter(i):night?cityCenter(i):center(i);
  const clamp=T.MathUtils.clamp;
  function reset(){angle=0;zoom=1;panX=panY=pitchBias=0;clearHover();}
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    const mobile=width/height<1.07;
    const u=mobile?Math.min(width/396,height/700):Math.min(width/1320,height/741);
    document.documentElement.style.setProperty('--u',u+'px');
    document.body.classList.toggle('portrait',mobile);
    renderer.setPixelRatio(Math.min(Math.max(1.23,devicePixelRatio),2,Math.sqrt(3000000/(width*height))));
    renderer.setSize(width,height,false);
  }
  let ready=false;
  function project(dt){
    const close=night&&!wide, mobile=width<height*1.07;
    let fov,dist,tilt,desiredYaw;
    focus.set(0,0,0);
    if(close){
      const large=map==='metro';
      const pos=players[active].piece.position;
      const inside=large?clamp(1-Math.max(Math.abs(pos.x),Math.abs(pos.z))/14.25,0,1):0;
      tilt=clamp(.606+pitchBias+inside*.28,.35,1.32);
      // Face toward the outside of the city at the promenade, and keep
      // a stable street view near the centre of the grid.
      const cityYaw=Math.atan2(-pos.x*.77,-pos.z);
      desiredYaw=angle+(large?cityYaw:.657-progress*(2*pi/28));
      fov=mobile?50:39.4;
      dist=(mobile?16.2:15.2)/zoom;
      focus.copy(players[active].piece.position);focus.y=0;
      focus.x+=Math.sin(desiredYaw)*1.75;
      focus.z+=Math.cos(desiredYaw)*1.75;
    }else {
      tilt=night?1.176:clamp(Math.asin(Math.min(1.56*height/width,1)),.779,.895);
      desiredYaw=angle;
      const w=map==='metro'?34.2:night?20.3:16.35,h=map==='metro'?34.2:night?16.71:12.39;
      const dx=Math.abs(Math.cos(angle)),dz=Math.abs(Math.sin(angle));
      screenScale=Math.min(width/(w*dx+h*dz+2.12),height*(mobile?.65:.74)/((h*dx+w*dz)*Math.sin(tilt)+.54))*zoom;
      dist=map==='metro'?93:night?56:48;
      fov=2*Math.atan(height/(2*screenScale*dist))*180/pi;
      focus.y=night?-.47:-1.1;
    }
    if(!ready){yaw=desiredYaw;target.copy(focus);ready=true;}
    const factor=1-Math.exp(-Math.max(dt,.001)*(close?6.8:15));
    const offset=desiredYaw-yaw;
    yaw+=Math.atan2(Math.sin(offset),Math.cos(offset))*factor;
    target.lerp(focus,factor);
    dir.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
    camera.fov=fov;camera.aspect=width/height;
    camera.position.copy(dir).multiplyScalar(dist).add(target);
    camera.lookAt(target);
    if(!close)camera.position.add(eye.set(panX,panY,0).applyQuaternion(camera.quaternion));
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(night){
      fill.position.copy(players[active].piece.position);
      fill.position.x+=Math.sin(yaw)*1.21;fill.position.y+=2.725;fill.position.z+=Math.cos(yaw)*1.21;
    }
  }
  let savedView=null;
  const marks=group(null);
  const outline=new T.RingGeometry(.49,.64,32);
  const ink=new T.MeshBasicMaterial({color:0xffec52,depthTest:false,depthWrite:false,transparent:true});
  const border=new T.MeshBasicMaterial({color:0x6532aa,depthTest:false,depthWrite:false,transparent:true});
  function selectTargets(ids){
    if(!ids){
      if(!savedView)return;
      ({wide,zoom,angle,panX,panY,pitchBias}=savedView);
      savedView=null;marks.removeFromParent();marks.clear();ready=false;clearHover();return;
    }
    savedView={wide,zoom,angle,panX,panY,pitchBias};
    reset();wide=true;ready=false;level.scene.add(marks);
    for(const i of ids){
      const pin=group(marks);pin.position.copy(spot(i));pin.position.y=.12;
      for(const mat of [border,ink]){
        const circle=new T.Mesh(outline,mat);
        circle.rotation.x=-pi/2;circle.renderOrder=mat===ink?102:101;
        if(mat===border)circle.geometry=outer;
        pin.add(circle);
      }
    }
    if(ids.length===1)focusTarget(ids[0]);
  }
  const outer=new T.RingGeometry(.415,.72,32);
  function focusTarget(i){
    const v=spot(i);
    zoom=map==='metro'?2.65:1.7;panX=v.x;
    panY=-v.z*Math.sin(night?1.176:clamp(Math.asin(Math.min(1.56*height/width,1)),.779,.895));
  }
  const cast=new T.Raycaster(),mouse=new T.Vector2();
  function detect(e){
    mouse.set(2*e.clientX/width-1,1-2*e.clientY/height);
    cast.setFromCamera(mouse,camera);
    const hits=cast.intersectObjects(savedView&&level.track.houses?
      level.track.clickable.concat(level.track.houses.filter(Boolean)):level.track.clickable,!!savedView);
    if(savedView){
      for(const {object} of hits){
        let id,visible=true;
        for(let node=object;node;node=node.parent){
          if(!node.visible)visible=false;
          id??=node.userData.index;
        }
        if(visible&&id!==undefined)return id;
      }
      return -1;
    }
    return hits.find(({object:o})=>o.visible&&o.parent.visible)?.object.userData.index??-1;
  }
  function clearHover(){level?.track.highlight(-1);canvas.style.cursor='grab';}
  function magnify(amount){
    zoom=clamp(zoom*amount,night&&!wide?.66:1,savedView?4:2.13);
    if(!savedView&&zoom<1.01)panX=panY=0;
    clearHover();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();magnify(Math.exp(-e.deltaY*.0025));
  },{passive:false});
  let drag,pinch,down=new Map();
  const span=()=>{const [a,b]=[...down.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);};
  canvas.onpointerdown=e=>{
    down.set(e.pointerId,e);
    if(down.size===2){pinch=span();drag=null;}
    if(down.size===1)drag={x:e.clientX,y:e.clientY,angle,pitchBias,panX,panY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(down.has(e.pointerId))down.set(e.pointerId,e);
    if(down.size===2) {
      const current=span();
      if(pinch>1&&current>1)magnify(current/pinch);
      pinch=current;return;
    }
    if(!drag){
      if(e.pointerType!=='mouse'||!level)return;
      const i=detect(e);level.track.highlight(i);canvas.style.cursor=i<0?'grab':'pointer';return;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<5&&!drag.moved)return;
    drag.moved=true;clearHover();canvas.style.cursor='grabbing';
    if(night&&!wide){
      angle=drag.angle-dx*.005;pitchBias=clamp(drag.pitchBias+dy*.003,-.27,.69);
    }else if(savedView){
      panX=clamp(drag.panX-dx/screenScale,-18,18);panY=clamp(drag.panY+dy/screenScale,-18,18);
    }else if(zoom>1.01){
      panX=clamp(drag.panX-dx/screenScale,map==='metro'?-15:-7,map==='metro'?15:7);panY=clamp(drag.panY+dy/screenScale,map==='metro'?-14:-5.5,map==='metro'?14:5.5);
    }else angle=clamp(drag.angle-dx*.005,-.78,.78);
  };
  canvas.onpointerup=e=>{
    if(drag&&!drag.moved){const i=detect(e);if(i>=0)inspect(i);}
    down.delete(e.pointerId);drag=null;clearHover();
  };
  canvas.onpointercancel=e=>{down.delete(e.pointerId);drag=null;};
  canvas.onpointerleave=clearHover;
  canvas.ondblclick=()=>{if(!savedView)reset();};
  resize();window.addEventListener('resize',resize);
  function sync(g) {
    if(!level||map!==g.map||theme!==g.theme){
      theme=g.theme;selectBoard(theme);
      map=g.map;
      night=map!=='island';
      document.body.classList.toggle('metro',map==='metro');
      document.body.classList.toggle('island',!night);
      if(map==='metro'){
        if(!boards.has(theme)){
          const board=createMetropolis(theme);
          boards.set(theme,{board,journey:createJourney(board.scene),weather:createWeather(board.scene)});
        }
        ({board:level,journey,weather}=boards.get(theme));
      }
      if(map!=='metro')level=night?(city??=createCity()):(island??=createIsland());
      if(night)level.scene.add(fill);
      level.scene.add(team);
      wide=false;reset();ready=false;
    }
    if(g.turn!==active){
      panX=panY=0;if(zoom>1.3)zoom=1;
      const diff=Math.abs(g.players[g.turn].pos-progress);
      if(map==='metro'||Math.min(diff,28-diff)>3)ready=false;
    }
    game=g;active=g.turn;level.track.update(g);
    if(walking===null)progress=g.players[g.turn].pos;
    for(const p of g.players) {
      const {piece,shadow}=players[p.id];
      piece.visible=shadow.visible=!p.out;
      piece.rotation.z=0;
      if(p.out||walking===p.id)continue;
      const others=game.players.filter(o=>!o.out&&o.pos===p.pos);
      const size=others.length,idx=others.indexOf(p),owned=g.lands[p.pos].owner!==null;
      let pos=spot(p.pos),s=night?1.13:1.07;pos.y=.035;
      if(p.pos===0&&size>1) {
        const pending=others.filter(o=>o.id!==active);
        if(p.id!==active){
          const j=pending.indexOf(p);
          if(night){
            const v=[[-7.968,-4.65],[-9.26,-5.087],[-6.024,-6.43]][j];
            pos.x+=v[0]+6.8;pos.y=-.162;pos.z+=v[1]+5.1;s=.915;
          }else{
            pos.set(-6.14+(j-(pending.length-1)/2)*1.116,-.222,7.11);s=1.03;
          }
        }
      }else{
        if(owned&&!night){pos.x-=.465;pos.z+=.48;s=.95;}
        if(size>1){
          pos.x=spot(p.pos).x+(idx%2-.5)*.844;
          pos.z+=size<3?.11:Math.floor(idx/2)*.73-.238;
          s=size<3?.824:.679;
        }
      }
      piece.scale.setScalar(s);
      piece.position.copy(pos);shadow.position.copy(pos);shadow.position.y+=.006;
      shadow.scale.set(.78*s,.64*s,1);
    }
  }
  function walk(pos,heading,air,step) {
    walking=active;progress=step;
    const {piece,shadow}=players[active];
    piece.position.copy(pos);piece.rotation.y=heading;piece.scale.setScalar(1.02);
    shadow.position.set(pos.x,.055,pos.z);shadow.visible=!air;
  }
  let lastFrame=0;
  function draw(ms) {
    requestAnimationFrame(draw);
    if(!game||document.hidden||ms-lastFrame<15.5)return;
    const dt=Math.min(.1,(ms-lastFrame)*.001);lastFrame=ms;
    const t=ms*.001;tick(ms);
    project(dt);level.animate(t,camera,yaw);
    if(map==='metro')weather(game,target,dt,wide);
    players.forEach(({model,piece},i)=>{
      animateCharacter(model,t,walking===i,i===active);
      if(walking!==i)piece.rotation.y=yaw+(i===active?.213:.036);
    });
    const pawn=players[active].piece;
    vec.copy(pawn.position);vec.y+=1.61*pawn.scale.x;
    vec.project(camera);
    const px=(vec.x+1)*width/2,py=(1-vec.y)*height/2;
    marker.style.transform='translate3d('+px+'px,'+(py-5+Math.sin(t*4)*3)+'px,0) translate(-50%,-100%)';
    marker.hidden=!pawn.visible||game.phase==='over';
    renderer.render(level.scene,camera);
  }
  requestAnimationFrame(draw);
  function screen(i){
    const v=spot(i);v.y=.12;v.project(camera);
    return {x:(v.x+1)*width/2,y:(1-v.y)*height/2};
  }
  function travel(kind,points,t) {
    walking=active;
    const {piece,shadow}=players[active];shadow.visible=false;
    journey.travel(kind,points,t,piece,yaw);
  }
  return {selectTargets,focusTarget,magnify,fitTargets:reset,faces,sync,walk,spot,screen,travel,stop(){journey?.reset();walking=null;sync(game);},reset(){wide=false;reset();ready=false;},
    overview(){const toggle=night?!wide:zoom<=1.01;reset();if(night)wide=toggle;else if(toggle)zoom=1.52;ready=false;return toggle;},
    load(g){journey?.reset();walking=null;wide=false;ready=false;reset();sync(g);},
    position(){return players[active].piece.position.clone();}};
}

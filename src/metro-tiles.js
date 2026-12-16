import * as T from 'three';
import {group,box,ball,cyl,mesh,batch,pi,tau,canvasTexture,random} from './shapes.js';
import {METRO} from './network.js';
import {COLORS} from './board.js';
import {facility,estate} from './facilities.js';
import {paving,surface} from './metro-blocks.js';

const size=1.9;
export function metroCenter(i) {
  const t=METRO[i];
  return new T.Vector3((t.x-7.5)*size,0,(t.z-7.5)*size);
}

const styles={
  start:['#ff6550','起点','➜'], gift:['#e65293','礼物',''], shop:['#15c5d8','道具屋',''],
  hospital:['#fa5362','医院','✚'], police:['#4675ea','警局','★'], bank:['#f6a912','银行','$'],
  metro:['#19a9b6','地铁','M'], bus:['#47bd75','巴士',''], airport:['#5079f7','机场','✈'],
  park:['#3bc669','公园',''], chance:['#9960f4','机会','?'], festival:['#feaf08','星光节','★'],
};
const paints=new Map();
function art(key,w,h,draw){
  if(!paints.has(key))paints.set(key,new T.MeshBasicMaterial({map:canvasTexture(w,h,draw),alphaTest:.48}));
  return paints.get(key);
}
function label(c,text,x,y,font,ink='#fff7cd',border='#46214f70'){
  c.font='900 '+font+'px "PingFang SC",system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle=border;c.lineWidth=font*.116;c.lineJoin='round';c.strokeText(text,x,y);
  c.fillStyle=ink;c.fillText(text,x,y);
}
function tileArt(type){
  return art(type,256,256,c=>{
    const [color,name,icon]=styles[type];
    const rect=(x,y,w,h,r,fill)=>{
      c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    };
    rect(0,0,256,256,34,color);
    const tint=c.createLinearGradient(0,0,0,256);
    tint.addColorStop(0,'#ffffff62');tint.addColorStop(1,'#ffffff00');
    rect(0,0,256,256,34,tint);c.strokeStyle='#fffbdda6';c.lineWidth=6;c.stroke();
    c.shadowColor='#37227b6e';c.shadowBlur=9;c.shadowOffsetY=6;
    const white='#fffce6';
    if(type==='gift'||type==='shop'){
      rect(67,71,122,73,5,white);rect(55,59,146,32,5,'#ff4f66');rect(114,55,28,89,0,'#ff4f66');
      c.lineWidth=13;c.strokeStyle='#ffce2d';
      for(const x of [102,154]){c.beginPath();c.ellipse(x,46,26,13,x===102?.53:-.53,0,tau);c.stroke();}
    }else if(type==='park'){
      rect(114,104,27,46,6,'#ffda8c');
      for(const [x,y,r] of [[128,57,39],[91,91,32],[165,91,32],[128,79,45]]){
        c.fillStyle=white;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
        c.shadowBlur=c.shadowOffsetY=0;
      }
    }else if(type==='bus'){
      rect(57,23,142,113,21,white);rect(72,38,112,55,10,'#267c91');
      for(const x of [85,171]){
        rect(x-11,130,22,22,5,white);rect(x-11,107,22,12,6,'#f58829');
      }
    }else label(c,icon,128,76,126,white,'#ffffff00');
    label(c,name,128,193,47);
  });
}
function roadPaint(beach,sky) {
  const rng=random(713);
  const map=canvasTexture(256,256,c=>{
    c.beginPath();c.roundRect(0,0,256,256,35);c.clip();
    c.fillStyle=sky?'#6675c4':beach?'#a45f36':'#747c94';c.fillRect(0,0,256,256);
    c.save();c.translate(128,128);c.rotate(beach?0:pi/4);
    for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++){
      c.beginPath();c.roundRect(j*103+(i%2)*51.5,i*44,102,43,4);
      c.fillStyle=sky?['#9baff9','#98cdf5','#b2befb'][Math.floor(rng()*3)]:beach?['#ffca80','#efab60','#f7b86a'][Math.floor(rng()*3)]:['#8c96af','#8e98b1','#939bb3'][Math.floor(rng()*3)];c.fill();
    }
    c.restore();c.beginPath();c.roundRect(2,2,252,252,35);c.strokeStyle='#b5bbd7';c.lineWidth=4;c.stroke();
    for(const x of [37,139]){
      c.beginPath();c.roundRect(x,107,79,41,8);c.fillStyle='#f5fdff';c.fill();
    }
  });
  return new T.MeshLambertMaterial({map,alphaTest:.45,emissive:beach?'#442210':'#373f5d'});
}
function saleArt(price){
  return art('sell-'+price,256,192,c=>{
    c.fillStyle='#ffedc7';c.fillRect(0,0,256,192);
    c.strokeStyle='#b98655';c.lineWidth=5;c.beginPath();c.roundRect(7,7,242,178,11);c.stroke();
    label(c,'出售',128,62,72,'#55352c','#55352c32');
    label(c,price,148,141,56,'#734024','#723d2812');
    c.fillStyle='#f3ab18';c.beginPath();c.arc(64,141,19,0,tau);c.fill();
    c.beginPath();c.arc(64,141,12,0,tau);c.strokeStyle='#fff278';c.stroke();
  });
}
const frames=new Map();
function saleSign(tile){
  if(!frames.has(tile.color)){
    const post=group();
    box(post,'#d8a168',0,.379,0,.119,.814,.108,.02);
    box(post,'#ffeac0',0,.949,0,1.022,.799,.103,.048);
    box(post,tile.color,0,1.341,0,.957,.074,.123,.025);
    batch(post);
    frames.set(tile.color,post);
  }
  const sign=frames.get(tile.color).clone();
  const plaque=mesh(sign,new T.PlaneGeometry(.954,.717),saleArt(tile.price),0,.949,.058);
  plaque.castShadow=false;plaque.userData.index=tile.id;
  return {sign,plaque};
}
function tag(type){
  const mat=art(type,256,98,c=>{
    c.fillStyle=type==='抵押'?'#635576':'#eb5841';c.beginPath();c.roundRect(0,0,256,98,22);c.fill();
    c.lineWidth=8;c.strokeStyle='#ffeab2';c.stroke();label(c,type,128,46,61);
  });
  return new T.Mesh(new T.PlaneGeometry(.989,.378),mat);
}

const candy=new T.MeshBasicMaterial({vertexColors:true});
const trapModels=new Map();
function makeTrap(type,owner){
  const key=type+owner;
  if(trapModels.has(key))return trapModels.get(key).clone();
  const model=group(), trim=group(model);
  if(type==='block'){
    for(const s of [-1,1]){
      box(trim,'#26336d',s*.546,.109,0,.27,.186,.611,.045);
      box(trim,'#ff9120',s*.546,.466,0,.119,.733,.123,.025);
      ball(trim,COLORS[owner],s*.546,.871,0,.108,.108,.108,8);
    }
    box(trim,'#ff7843',0,.492,0,1.483,.371,.132,.031);
    for(let i=-2;i<=2;i++)box(trim,'#fff2b3',i*.282,.492,.071,.138,.362,.021,.009).rotation.z=-.434;
  }else{
    const material=new T.MeshPhongMaterial({color:COLORS[owner],emissive:0x2885bb,
      shininess:95,specular:0xffffff,transparent:true,opacity:.57,depthWrite:false});
    for(const [x,y,z,r] of [[0,.544,0,.497],[-.512,.984,.1,.181],[.493,1.051,.007,.12]]){
      const bubble=ball(model,material,x,y,z,r,r,r,20);bubble.castShadow=false;
      ball(trim,'#e8fbff',x-r*.31,y+r*.5,z+r*.77,r*.139,r*.188,r*.069,8).rotation.z=-.67;
    }
    for(const [x,y] of [[.494,.672],[-.367,.275],[.127,1.188]]){
      for(const a of [0,pi/2])ball(trim,'#fff5b0',x,y,.307,.032,.108,.035,8).rotation.z=a;
    }
  }
  batch(trim,false).material=candy;
  trapModels.set(key,model);
  return model.clone();
}

export function metroTrack(scene,wash,light,theme){
  const beach=theme==='lagoon',sky=theme==='sky';
  const clickable=[], bases=group(), plots=[], facilities=[], specials=[], traps=new Map();
  const road=roadPaint(beach,sky), stone=new T.MeshStandardMaterial({map:sky?paving('#c6c3f7','#e2e4ff','#a09cd9',5):beach?paving('#eac487','#ffdc98','#dba269',5):paving('#b99487','#be998e','#986e68',9)});
  const boundaries=group();
  for(const tile of METRO){
    const {type,id,dx,dz}=tile,{x,z}=metroCenter(id), property=type==='property';
    const paint=property?(sky?'#755fc6':beach?'#915334':'#34446c'):styles[type][0];
    box(bases,paint,x,-.203,z,1.861,.402,1.861,.177);
    box(bases,property?(sky?'#fff0af':beach?'#ffdfad':'#939dbb'):paint,x,-.063,z,1.851,.126,1.851,.061);
    const top=surface(scene,property?road:tileArt(type),x,.009,z,1.831,1.831);
    top.userData.index=id;clickable.push(top);
    if(property)top.rotation.y=dx?pi/2:0;
    else{specials.push(top);wash(scene,x,-.323,z,paint,3.83,3.83,.521);}
    if(!dx&&!dz)continue;
    const lx=x+dx*size,lz=z+dz*size;
    const rot=Math.atan2(-dx,-dz);
    if(!property){
      const b=facility(type);b.position.set(lx,-.354,lz);b.rotation.y=rot;
      b.scale.setScalar(.934);scene.add(b);facilities.push(b);
      b.userData.index=id;b.children[0].userData.index=id;clickable.push(...b.children);
      wash(scene,lx,-.332,lz,paint,3.3,3.3,.31);
      continue;
    }
    box(boundaries,'#fff0dd',lx,-.273,lz,1.847,.236,1.855,.106);
    const floor=surface(scene,stone,lx,-.148,lz,1.713,1.716);
    floor.userData.index=id;clickable.push(floor);
    const {sign,plaque}=saleSign(tile);
    sign.position.set(lx,-.146,lz);scene.add(sign);clickable.push(plaque);
    plots.push({tile,rot,sign,floor,hash:'',model:null,flag:null});
  }
  for(const object of [bases,boundaries]){
    scene.add(object);batch(object,false);
  }
  const cursor=group(scene);
  for(const v of [-.861,.861]){
    box(cursor,'#ffe477',v,0,0,.083,.078,1.827);
    box(cursor,'#ffe477',0,0,v,1.827,.078,.083);
  }
  batch(cursor,false).material=candy;
  cursor.visible=false;
  function refreshPlot(entry,g){
    const {tile,rot,sign}=entry,i=tile.id;
    const {level,owner,doubled,mortgage}=g.lands[i];
    const complete=owner!==null&&METRO.every(t=>tile.district!==t.district||g.lands[t.id].owner===owner);
    const hash=[owner,level,!!mortgage,doubled,complete].join(':');
    if(hash===entry.hash)return;
    entry.hash=hash;
    if(entry.model){
      for(const child of entry.model.children)clickable.splice(clickable.indexOf(child),1);
      scene.remove(entry.model);entry.model=null;
      if(entry.flag){scene.remove(entry.flag);entry.flag.geometry.dispose();entry.flag=null;}
    }
    if(owner===null)return;
    const model=entry.model=estate(level,COLORS[owner],complete,!!mortgage);
    model.position.copy(sign.position);model.rotation.y=rot;
    model.userData.index=i;model.children[0].userData.index=i;clickable.push(...model.children);
    scene.add(model);
    if(mortgage||doubled){
      const flag=entry.flag=tag(mortgage?'抵押':'双租');
      const bounds=new T.Box3().setFromObject(model,true);
      flag.position.copy(model.position);flag.position.y=bounds.max.y+.214;scene.add(flag);
    }
  }
  return {
    clickable,
    highlight(id){
      cursor.visible=id>=0;
      if(id>=0)cursor.position.copy(metroCenter(id)).y=.071;
    },
    update(g){
      light(g.daytime,g.weather);
      for(const plot of plots)refreshPlot(plot,g);
      for(const [i,model] of traps){
        const trap=g.traps?.[i];
        if(!trap||model.userData.code!==trap.type+trap.owner){scene.remove(model);traps.delete(i);}
      }
      for(const [i,trap] of Object.entries(g.traps||{})){
        if(traps.has(i))continue;
        const model=makeTrap(trap.type,trap.owner);
        model.position.copy(metroCenter(i));model.userData.code=trap.type+trap.owner;
        scene.add(model);traps.set(i,model);
      }
    },
    animate(t,yaw,near,obstructs,wide){
      for(const tile of specials)tile.rotation.y=Math.round(yaw/(pi/2))*(pi/2);
      for(const {model,flag,sign} of plots){
        const visible=near(sign,3.85);
        sign.visible=!model&&visible&&!obstructs(sign.position,1.24,.465);
        if(sign.visible)sign.rotation.y=yaw;
        if(model){
          model.visible=visible&&!obstructs(model.position,3.4,.804);
          if(flag){flag.visible=model.visible;flag.rotation.y=yaw;}
        }
      }
      for(const b of facilities)b.visible=near(b,3.22)&&!obstructs(b.position,2.868,.872);
      for(const model of traps.values()){
        model.rotation.y=yaw;
        model.position.y=model.userData.code.startsWith('bubble')?.105+.087*Math.sin(t*2.74):.015;
      }
    },
  };
}

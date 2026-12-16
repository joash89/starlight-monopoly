import * as T from 'three';
import {group,mesh,cyl,box,pi,tau,batch,canvasTexture,random,shade} from './shapes.js';
import {center,COLORS} from './board.js';
import {TILES} from './rules.js';
import {palace} from './palace.js';
import {streetLamp,garden,bench} from './street.js';
import {createFountain,updateFountain} from './fountain.js';

const rnd=random(533);
const marble='#e3decb',navy='#34446c';
const specials={
  start:['#ff6550','起点','➜'],gift:['#15c5d8','道具','✦'],chance:['#9960f4','奇遇','?'],
  festival:['#ffb21b','星光节','★'],airship:['#5079f7','飞艇','✈']
};
export const cityCenter=i=>center((50-i)%28);

const side=i=>i<8?0:i<14?1:i<22?2:3;
const sideAngle=i=>-side(i)*pi/2;

function pavement(size,c1,c2,grout,d=12) {
  const tex=canvasTexture(size,size,ctx=>{
    ctx.fillStyle=grout;ctx.fillRect(0,0,size,size);
    const u=size/d;
    for(let x=0;x<d;x++)for(let y=0;y<d;y++){
      ctx.fillStyle=rnd()<.5?c1:c2;
      ctx.fillRect(x*u+.7,y*u+.7,u-1.3,u-1.3);
    }
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
}
function surface(p,map,x,y,z,w,d,repeat,rz=0){
  const copy=map.clone();copy.repeat.set(w/repeat,d/repeat);
  const m=mesh(p,new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:copy}),x,y,z);
  m.rotation.order='YXZ';m.rotation.set(-pi/2,rz,0);m.castShadow=false;return m;
}
function glow(x,y,z,color,w,h,root,strength=.35) {
  const map=glow.map??=canvasTexture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#ffffff');g.addColorStop(.48,'#ffffff6a');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const m=mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:strength}),x,y,z);
  m.castShadow=false;m.rotation.x=-pi/2;
}
function cityBlocks(scene) {
  const decor=group(scene), buildings=[];
  const paving=pavement(1024,'#c5bec2','#bdb6c1','#928992',12);
  const lawn=pavement(512,'#438358','#417956','#42805b',10);
  const street=pavement(512,'#586385','#586385','#525b76',4);
  surface(scene,street,0,-.47,0,130,130,4);
  surface(scene,paving,0,-.379,0,21.02,17.55,4.2);
  surface(scene,paving,0,-.358,0,12.42,8.98,10.1);
  box(decor,'#af9db0',0,-.481,0,21.2,.196,17.73,.09);
  box(decor,'#9b98ac',0,-.411,0,12.58,.101,9.04,.05);
  function put(g,x,z,a=0,base=-.38){g.position.set(x,base,z);g.rotation.y=a;scene.add(g);return g;}
  function lamp(x,z,angle=0){put(streetLamp(),x,z,angle);}
  for(let k=0;k<4;k++) {
    const r=-k*pi/2, base=group(scene,0,0,0,r),edges=group(decor,0,0,0,r);
    const edge=k%2===0?8.87:10.6;
    for(let i=-23;i<=23;i++){
      box(edges,'#e8e3cc',i*1.01,-.456,-edge-1.58,.516,.015,.084,0);
      box(edges,'#ddd7cb',i*.46,-.389,-edge,.441,.15,.098,.014);
    }
    const end=k%2===0?9.83:8.162;
    for(let v=0;v<8;v++)for(let sign of [-1,1]){
      box(edges,'#fff9db',end*sign,-.454,-edge-.26-v*.367,1.07,.015,.196,0);
    }
    surface(base,lawn,0,-.458,-edge-10.81,66,15,8);
    surface(base,paving,0,-.44,-edge-3.6,26,.912,5);
    const sizes=k%2?[[-6.88,9.23],[3.1,10.45],[11.21,5.2]]:[[-6.23,10.47],[5.5,12.08]];
    for(let j=0;j<sizes.length;j++){
      const [dx,w]=sizes[j],z=-edge-5.48;
      const b=palace(w,k===3&&j===1?0:(k+j)%3);
      b.scale.y=.871;b.position.set(dx,-.43,z);base.add(b);
      buildings.push({b,k});
      glow(dx,-.416,z+1.8,'#ffa55c',w*1.27,5,base,.5);
      glow(dx,-.401,z+4.4,'#bf7970',w*.96,6.4,base,.41);
    }
    for(let i=-2;i<=2;i++){
      const b=palace(10,Math.abs(i+k)%3);b.scale.y=.85+rnd()*.65;
      b.position.set(i*10.6,-.439,-edge-14.94);base.add(b);
    }
  }
  for(const sign of [-1,1]){
    for(const x of [-6.66,.16,6.86])lamp(x,sign*8.23);
    for(const z of [-6.32,.03,4.85])lamp(sign*9.97,z,pi/2);
    for(const x of [-3.17,3.1])put(bench(),x,sign*8.18,sign===1?pi:0);
    for(const z of [-2.6,2.6])put(bench(),sign*9.94,z,-sign*pi/2);
    for(const dx of [-1,1]){
      put(garden(2.48,2.22),dx*8.853,sign*7.081,0);
      put(garden(4.91,3.43),dx*15.01,sign*13.6,0,-.441);
    }
  }
  for(const [x,z] of [[-7.968,-4.65],[-9.26,-5.087],[-6.024,-6.43]]) {
    cyl(decor,'#c4bacc',x,-.278,z,.48,.199,.529,24);
    cyl(decor,'#81708a',x,-.327,z,.52,.078,.53,24);
  }
  // An open plaza with a low formal garden on the far side.
  const fountain=put(createFountain(),-2.433,-1.21,0,-.343);
  glow(-2.43,-.322,-1.21,'#46a4ff',8.4,8.4,scene,.69);
  glow(-2.43,-.306,-1.21,'#57fbff',6.22,6.2,scene,.34);
  for(const [x,z,r] of [[-2.44,2.17,pi],[-5.35,-1.4,pi/2],[.58,-1.176,-pi/2],[2.74,3.26,0]])put(bench(),x,z,r,-.348);
  put(garden(3.24,2.32),3.59,-2.019,0,-.363);
  put(garden(2.77,1.94),3.75,1.175,0,-.36);
  lamp(1.13,2.51);lamp(-4.94,2.392);lamp(1.04,-3.09);
  // A compass rose set into the stone plaza.
  const compass=group(decor,-2.44,-.348,-1.21);
  for(let i=0;i<64;i++){
    const a=group(compass,0,0,0,tau*i/64);
    box(a,i%2?'#d5cebd':'#88809e',0,0,2.697,.248,.01,.279,.005);
  }
  batch(decor);
  return (t,camera)=>{
    updateFountain(fountain,t);
    for(const {b,k} of buildings){
      const d=[-camera.position.z,camera.position.x,camera.position.z,-camera.position.x][k];
      b.visible=d<9.1;
    }
  };
}

function darkPavers() {
  return canvasTexture(256,256,c=>{
    c.beginPath();c.roundRect(0,0,256,256,39);c.clip();
    c.fillStyle='#727a94';c.fillRect(0,0,256,256);
    c.save();c.translate(128,128);c.rotate(pi/4);
    for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
      const x=j*103+(i%2)*51.5,y=i*44;
      c.fillStyle=['#8c96af','#909ab2','#98a1ba'][Math.floor(rnd()*3)];
      c.fillRect(x,y,102,43);
    }
    c.restore();
    c.beginPath();c.roundRect(2,2,252,252,39);c.strokeStyle='#b5b9cb';c.lineWidth=5;c.stroke();
    for(const x of [41,140]){
      c.beginPath();c.roundRect(x,108,75,39,7);c.fillStyle='#f6ffff';c.fill();
    }
  });
}
function specialMap(type) {
  return canvasTexture(256,256,c=>{
    const [col,name,symbol]=specials[type];
    c.beginPath();c.roundRect(0,0,256,256,38);c.fillStyle=col;c.fill();c.clip();
    const v=c.createLinearGradient(0,0,0,256);v.addColorStop(0,'#ffffff60');v.addColorStop(1,'#ffffff00');
    c.fillStyle=v;c.fillRect(0,0,256,256);
    c.lineWidth=5;c.strokeStyle='#fff8c7';c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.shadowColor='#45288555';c.shadowBlur=9;c.shadowOffsetY=6;
    if(type==='gift'){
      c.fillStyle='#fffdef';c.fillRect(67,71,122,73);
      c.fillStyle='#ff4f66';c.fillRect(55,59,146,32);c.fillRect(114,55,28,89);
      c.lineWidth=13;c.strokeStyle='#ffce2d';
      for(let x of [102,154]){c.beginPath();c.ellipse(x,46,26,13,x===102?.53:-.53,0,tau);c.stroke();}
    }else{
      c.font='900 126px system-ui, sans-serif';c.fillStyle='#fffce6';c.fillText(symbol,128,80);
    }
    c.font='900 48px system-ui,sans-serif';c.strokeStyle='#53325775';c.lineWidth=6;c.strokeText(name,128,194);c.fillStyle='#fff6d4';c.fillText(name,128,194);
  });
}
function signMap(tile) {
  return canvasTexture(256,192,c=>{
    c.fillStyle='#fff4d6';c.fillRect(0,0,256,192);
    c.strokeStyle='#9e7247';c.lineWidth=5;c.beginPath();c.roundRect(6,6,244,180,10);c.stroke();
    c.fillStyle='#563a34';c.font='1000 73px system-ui, sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText('出售',128,63);
    c.font='900 53px system-ui';c.fillStyle='#7a482e';c.fillText(tile.price,149,141);
    c.fillStyle='#f3ab18';c.beginPath();c.arc(66,141,19,0,tau);c.fill();
    c.beginPath();c.arc(66,141,12,0,tau);c.strokeStyle='#fff278';c.stroke();
  });
}
const litWindows=new T.MeshBasicMaterial({vertexColors:true});
function ownedHouse(l) {
  const h=group(null);
  const col=COLORS[l.owner],height=.64+l.level*.34;
  box(h,'#f7e7c8',0,height*.5,0,1.27,height,1.17,.05);
  box(h,col,0,height+.04,0,1.436,.126,1.29);
  cyl(h,col,0,height+.308,0,.965,.43,.617,4).rotation.y=pi/4;
  box(h,'#ffe4ae',0,height+.546,0,.921,.076,.956);
  for(let side=0;side<4;side++){
    const wall=group(h,0,0,0,side*pi/2);
    for(let x of [-.39,0,.39]){
      for(let v=0;v<l.level;v++){
        const y=height-.27-.35*v;
        box(wall,navy,x,y,.604,.246,.311,.096);
        box(wall,x?'#ffcd51':'#ffbd29',x,y,.668,.185,.23,.038);
        box(wall,marble,x,y,.69,.019,.228,.012);
      }
    }
    box(wall,col,0,.213,.637,1.36,.352,.116);
  }
  batch(h);
  const windows=group(h);
  for(let s=0;s<4;s++){
    const wall=group(windows,0,0,0,s*pi/2);
    for(let x of [-.39,0,.39])for(let v=0;v<l.level;v++){
      box(wall,x?'#ffcc56':'#ffed99',x,height-.27-.35*v,.69,.157,.207,.008,0);
    }
  }
  const glass=batch(windows,false);
  glass.material=litWindows;
  return h;
}
function track(scene) {
  const bases=group(scene),clickable=[],lots=[],state=[],houses=[],boards=[];
  const road=new T.MeshLambertMaterial({map:darkPavers(),alphaTest:.5,emissive:'#373f5d'});
  const tilePlane=new T.PlaneGeometry(1.642,1.642);
  const stone=pavement(256,'#b99487','#bd998e','#986e68',9);
  TILES.forEach((tile,i)=>{
    const {x,z}=cityCenter(i),r=sideAngle(i);
    const p=group(bases,x,0,z,r);
    const col=tile.price?navy:specials[tile.type][0];
    box(p,col,0,-.205,0,1.668,.405,1.668,.2);
    box(p,tile.price?'#919dbc':col,0,-.057,0,1.666,.119,1.666,.054);
    const top=mesh(scene,tilePlane,tile.price?road:new T.MeshBasicMaterial({map:specialMap(tile.type),alphaTest:.4}),x,.006,z);
    top.rotation.order='YXZ';top.rotation.set(-pi/2,r,0);top.castShadow=false;
    top.userData.index=i;clickable.push(top);
    if(!tile.price){
      glow(x,-.32,z,col,3.46,3.46,scene,.52);
      return;
    }
    const lot=group(scene,x,-.38,z,r);lots[i]=lot;
    const curb=group(lot,0,0,-1.753);
    box(curb,'#ffeedc',0,.103,0,1.68,.235,1.851,.116);
    batch(curb);
    const lotFloor=surface(lot,stone,0,.226,-1.753,1.545,1.706,1.51);
    lotFloor.userData.index=i;clickable.push(lotFloor);
    const sign=group(lot,0,.239,-1.746);
    box(sign,'#d19f69',0,.379,0,.108,.793,.11,.018);
    box(sign,'#ffeac0',0,.929,0,.957,.764,.098,.047);
    box(sign,tile.color,0,1.302,0,.877,.06,.113,.025);
    batch(sign);
    const mat=new T.MeshBasicMaterial({map:signMap(tile),color:0xe5dccc});
    const plaque=mesh(sign,new T.PlaneGeometry(.891,.669),mat,0,.936,.061);
    plaque.userData.index=i;plaque.castShadow=false;clickable.push(plaque);
    shade(lot,0,.23,-1.753,.624,.334);
    boards[i]=sign;
    state[i]='null:0';
  });
  batch(bases);
  const cursor=group(scene);
  for(const v of [-.783,.783]){
    box(cursor,'#ffdb3f',v,0,0,.075,.09,1.659);
    box(cursor,'#ffdb3f',0,0,v,1.659,.09,.075);
  }
  batch(cursor,false);cursor.visible=false;
  return {
    clickable,houses,
    highlight(i){cursor.visible=i>=0;if(i>=0)cursor.position.copy(cityCenter(i)).y=.07;},
    update(g) {
      g.lands.forEach((l,i)=>{
        if(!lots[i])return;
        const next=l.owner+':'+l.level;
        if(next===state[i])return;
        state[i]=next;
        if(houses[i]){houses[i].traverse(child=>child.geometry?.dispose());lots[i].remove(houses[i]);houses[i]=null;}
        boards[i].visible=l.owner===null;
        if(l.owner!==null){
          const h=ownedHouse(l);h.position.set(0,.234,-1.741);lots[i].add(h);h.userData.index=i;houses[i]=h;
        }
      });
    },
    face(yaw){
      boards.forEach((s,i)=>s.rotation.y=yaw-sideAngle(i));
    }
  };
}

export function createCity() {
  const scene=new T.Scene();
  scene.background=new T.Color(0x40447a);
  scene.fog=new T.FogExp2(0x3b3571,.012);
  scene.add(new T.HemisphereLight(0xb1baff,0xaa76b6,.93));
  const sun=new T.DirectionalLight(0xffdbbf,.98);sun.position.set(-7,15,8);
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.1,far:52});
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.034;sun.shadow.radius=2.3;
  scene.add(sun);
  const rim=new T.DirectionalLight(0x6b70ff,.89);rim.position.set(4,8,-9);scene.add(rim);
  const blocks=cityBlocks(scene);
  const tiles=track(scene);
  return {scene,track:tiles,animate(t,camera,yaw){blocks(t,camera);tiles.face(yaw);}};
}


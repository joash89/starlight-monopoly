import * as T from 'three';
import {group,box,ball,cyl,rod,ring,batch,pi,tau} from './shapes.js';
import {streetLamp,garden,bench} from './street.js';
import {palace} from './palace.js';
import {createFountain,updateFountain} from './fountain.js';
import {createBoat,createLighthouse,createFerrisWheel,animateWheel} from './landmarks.js';

const gold='#efaa50', ivory='#ffe9bd', iron='#63485e', slate='#394789';
const lantern=new T.MeshBasicMaterial({vertexColors:true});
function sculpture(parent) {
  const model=group(parent), stone=group(model), lit=group(model);
  return {model,stone,lit,finish(){
    batch(stone);batch(lit,false).material=lantern;
  }};
}

// Tapered trusses, two galleries and a revolving observation light.
function spire(p) {
  const {model,stone,lit,finish}=sculpture(p);
  const floors=[[.23,1.23],[1.47,.684],[2.37,.331],[4.48,.108]];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    box(stone,ivory,sx*1.23,.125,sz*1.23,.516,.25,.516,.041);
  }
  for(let i=0;i<4;i++){
    const side=group(stone,0,0,0,i*pi/2), light=group(lit,0,0,0,i*pi/2);
    for(let j=1;j<floors.length;j++){
      const [y,r]=floors[j-1], [top,w]=floors[j];
      const at=(side,t)=>{
        const z=r+(w-r)*t;
        return [z*side,y+t*(top-y),z];
      };
      rod(side,iron,at(1,0),at(1,1),j===1?.136:.09,j===1?.09:.052);
      rod(light,'#ffbc42',at(.924,0),at(.924,1),.047,.026,6);
      const count=j===3?5:3;
      for(let n=0;n<count;n++){
        const a=n/count, b=(n+1)/count;
        for(const s of [-1,1]){
          const inner=j===1?.65-a*.485:0;
          rod(side,gold,at(s,a),at(s*inner,b),.033,.033,5);
          rod(side,iron,at(s*inner,a),at(s,b),.027,.027,5);
        }
      }
    }
  }
  for(const [y,r] of floors.slice(1)){
    const w=2*r+.37;
    box(stone,iron,0,y,0,w,.153,w,.042);
    box(lit,'#ffad1d',0,y+.069,0,w+.008,.038,w+.008,0);
    box(stone,gold,0,y+.141,0,w+.019,.066,w+.019);
  }
  cyl(stone,slate,0,4.807,0,.243,.361,.161);
  cyl(stone,gold,0,5.18,0,.053,.71,.011);
  ball(lit,'#fff1aa',0,5.48,0,.067,.084,.067,8);
  finish();
  const beacon=group(model,0,4.872,0);
  box(beacon,'#fbfdff',0,0,0,.163,.124,.631,.021);
  batch(beacon,false).material=lantern;
  return t=>{beacon.rotation.y=t*1.33;};
}

function clockTower(p) {
  const {stone,lit,finish}=sculpture(p);
  for(const [y,w,h,c] of [[.09,2.31,.18,iron],[.22,2.12,.15,ivory],[1.34,1.551,2.2,'#bd8568'],
    [2.443,1.925,.151,ivory],[2.57,1.712,.123,gold],[3.238,1.615,1.232,slate],[3.88,1.93,.15,ivory]]){
    box(stone,c,0,y,0,w,h,w,.032);
  }
  for(let i=0;i<4;i++){
    const side=group(stone,0,0,0,i*pi/2), light=group(lit,0,0,0,i*pi/2);
    for(const x of [-.485,0,.485]){
      box(side,iron,x,1.328,.79,.285,1.6,.033,.008);
      for(let j=0;j<3;j++)box(light,'#ffcd65',x,.799+j*.527,.823,.208,.447,.028,0);
    }
    box(side,ivory,.783,1.366,.773,.144,2.19,.154,.02);
    cyl(light,'#ffe99f',0,3.227,.824,.476,.061,.476,32).rotation.x=pi/2;
    ring(side,gold,0,3.227,.844,.486,.049,false);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      box(side,iron,.384*Math.sin(a),3.227+.384*Math.cos(a),.867,.038,.096,.022,0).rotation.z=-a;
    }
    box(side,iron,-.096,3.289,.881,.053,.283,.039,0).rotation.z=.933;
    box(side,iron,.121,3.34,.881,.041,.386,.039,0).rotation.z=-.811;
    ball(side,iron,0,3.227,.898,.053,.053,.027,8);
  }
  cyl(stone,slate,0,4.353,0,1.304,.802,.41,4).rotation.y=pi/4;
  cyl(stone,gold,0,4.773,0,.365,.114,.36,8);
  cyl(stone,slate,0,5.044,0,.328,.477,.026,8);
  ball(lit,'#ffda66',0,5.314,0,.076,.092,.076,8);
  finish();
}

// A kinetic brass armillary sphere for the observatory square.
function observatory(p) {
  const {model,stone,lit,finish}=sculpture(p);
  for(const [y,r,h,c] of [[.09,1.889,.18,slate],[.235,1.741,.133,ivory],[.389,1.587,.175,gold],[.581,1.3,.245,slate]]){
    cyl(stone,c,0,y,0,r,h,r*.99,24);
  }
  ring(lit,'#ffdc87',0,.505,0,1.313,.041);
  ring(stone,gold,0,2.17,0,1.422,.065,false,48);
  ball(lit,'#fff6b3',0,2.17,0,.537,.537,.537,24);
  finish();
  const orbit=group(model,0,2.17,0);
  for(let j=0;j<3;j++){
    const m=group(orbit,0,0,0,j*pi/3);
    m.rotation.order='YXZ';m.rotation.z=.46+j*.32;
    const r=.837+j*.194;
    ring(m,gold,0,0,0,r,.029,true,48);
    ball(m,['#f99849','#30c7f8','#f04d92'][j],r,0,0,.152,.152,.152,12);
  }
  batch(orbit);
  return t=>{orbit.rotation.y=t*.416;};
}

function business(p) {
  const {stone,lit,finish}=sculpture(p);
  for(const s of [-1,1]){
    const x=s*.908;
    cyl(stone,slate,x,.173,0,.862,.346,.815,8);
    for(let i=0;i<9;i++){
      const y=.344+i*.405,r=i<6?.727:.687-(i-6)*.088;
      cyl(stone,'#2e6d97',x,y+.194,0,r,.395,r,8);
      cyl(stone,ivory,x,y+.362,0,r+.046,.08,r+.023,8);
      for(let j=0;j<8;j++){
        const a=tau*(j+.5)/8, distance=r*.93;
        const glass=group(lit,x,y+.147,0,a);
        box(glass,(j+i*3)%7===1?'#ffce71':(i+j)%4?'#4eb8f2':'#4671bb',0,0,distance,r*.575,.19,.015,0);
      }
    }
    cyl(stone,slate,x,4.2,0,.453,.429,.273,8);
    cyl(lit,'#5edfff',x,4.55,0,.25,.359,.039,8);
    cyl(stone,gold,x,4.942,0,.039,.62,.021,6);
    ball(lit,'#ff3148',x,5.245,0,.059,.059,.059,6);
  }
  for(const y of [1.852,2.143])box(stone,ivory,0,y,0,1.23,.088,.491,.017);
  box(lit,'#ffda8f',0,2,0,1.19,.214,.432,0);
  finish();
}

function carousel(p) {
  const {model,stone,lit,finish}=sculpture(p);
  cyl(stone,slate,0,.13,0,1.889,.26,1.81,32);
  cyl(stone,'#ffa84a',0,.321,0,1.783,.153,1.775,32);
  cyl(stone,'#c92e58',0,1.132,0,.565,1.571,.421,16);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    const wedge=group(stone,0,0,0,a);
    const cone=new T.CylinderGeometry(.215,1.961,.896,3,1,false,0,tau/16);
    const fabric=new T.Mesh(cone,new T.MeshBasicMaterial({color:i%2?'#f74161':ivory}));
    fabric.position.y=2.372;wedge.add(fabric);
    const lamp=group(lit,0,0,0,a);
    ball(lamp,'#ffeb87',0,1.891,1.875,.101,.101,.101,8);
  }
  for(const y of [.226,1.82,1.951])ring(lit,'#ffc926',0,y,0,y<1?1.854:1.912,.041,true,48);
  cyl(stone,gold,0,1.872,0,1.904,.139,1.90,32);
  cyl(stone,gold,0,3,0,.044,.55,.036,8);
  ball(stone,gold,0,2.882,0,.208,.208,.208);
  box(stone,'#f93b4a',.247,3.107,0,.436,.3,.045,.02);
  finish();
  const seats=group(model);
  for(let i=0;i<7;i++){
    const horse=group(seats,0,0,0,tau*i/7);
    const coat=[ivory,'#9f4d39','#fca465'][i%3];
    cyl(horse,gold,0,1.104,1.232,.029,1.51,.029,8);
    ball(horse,coat,0,.905,1.232,.335,.145,.143,10);
    ball(horse,coat,.232,1.059,1.232,.108,.241,.107,8).rotation.z=-.331;
    ball(horse,coat,.339,1.203,1.232,.14,.111,.083,8);
    ball(horse,'#512740',.374,1.227,1.314,.022,.022,.022,6);
    box(horse,'#df4e5c',-.052,1.016,1.232,.203,.124,.309,.036);
    for(const sign of [-1,1]){
      rod(horse,coat,[.157*sign,.848,1.232],[.286*sign,.579,1.232],.057,.035);
    }
  }
  batch(seats);
  return t=>{seats.rotation.y=t*.355;};
}

function harbour(p){
  const {stone,lit,finish}=sculpture(p);
  cyl(stone,ivory,0,.105,0,2.351,.21,2.379,36);
  cyl(lit,'#298bc8',0,.221,0,2.225,.042,2.225,36);
  for(const r of [1.176,1.835,2.095])ring(lit,'#5ccde6',0,.238,0,r,.012,true,48);
  ball(lit,'#ffed95',-.614,2.58,0,.324,.148,.324,16);
  finish();
  const tower=createLighthouse(), boat=createBoat();
  p.add(tower,boat);tower.position.set(-.614,.235,0);boat.scale.setScalar(.68);
  return t=>{
    const a=t*.257;
    boat.position.set(Math.sin(a)*1.516,.267+.031*Math.sin(3*t),Math.cos(a)*1.516);
    boat.rotation.y=a;
    boat.rotation.z=Math.cos(t*2.248)*.041;
  };
}

function promenadeWheel(p) {
  const wheel=createFerrisWheel();
  p.add(wheel);wheel.scale.setScalar(.927);wheel.rotation.y=-.53;
  const lights=group(wheel.children[1]);
  for(let i=0;i<40;i++){
    const a=i*tau/40;
    ball(lights,i%2?'#ffdb47':'#fff5a3',Math.cos(a)*1.87,Math.sin(a)*1.87,.376,.058,.058,.058,6);
  }
  batch(lights,false).material=lantern;
  // The gondolas counter-rotate independently of the rim.
  return t=>{animateWheel(wheel,t);lights.rotation.z=0;};
}

// The north and west edges of each square can have occupied lots. Decorations
// stay in the free centre or against the opposite edge of their own square.
export function plazas(scene,wash){
  const squares=[];
  const at=(parent,model,x,z,a=0,s=1)=>{
    parent.add(model);model.position.set(x,0,z);model.rotation.y=a;model.scale.setScalar(s);return model;
  };
  function square(i,x,z,h,r,tint,build){
    const root=group(scene,(i%3-1)*9.5,-.35,(Math.floor(i/3)-1)*9.5);
    const hero=group(root,x,0,z);
    const animate=build(hero);
    wash(root,x,.038,z,tint,6.6,6.6,.49);
    squares.push({root,hero,animate,h,r});
    return root;
  }
  const first=square(0,-.352,-.731,2.21,2.29,'#3d94ff',p=>{
    const water=createFountain();p.add(water);
    const mosaic=group(p);
    for(let j=0;j<64;j++){
      const tile=group(mosaic,0,0,0,tau*j/64);
      box(tile,j%2?'#e6dbce':'#7d849c',0,.006,2.692,.247,.017,.291,0);
    }
    batch(mosaic,false);
    wash(p,0,.029,0,'#4eaaff',8.31,8.31,.55);
    return t=>updateFountain(water,t);
  });
  at(first,bench(),-3.357,-.583,pi/2);at(first,bench(),2.888,-.697,-pi/2);
  at(first,bench(),-.46,2.612,pi);
  at(first,streetLamp(),-3.02,2.822,0);
  at(first,streetLamp(),3.144,-2.913,0);
  at(first,garden(2.23,2.15),2.43,2.382,0,.81);
  square(1,.74,0,3.69,1.65,'#ffb962',observatory);
  square(2,.53,.05,4.62,1.97,'#ff58cb',promenadeWheel);
  square(3,0,.815,3.36,2.832,'#ff9850',p=>{
    at(p,palace(7.46),0,0,0,.742);
  });
  square(4,.74,.748,5.55,1.41,'#ff9228',spire);
  square(5,.83,.751,5.319,1.56,'#269bf8',business);
  square(6,-.109,.81,3.314,1.237,'#32befa',harbour);
  square(7,.659,.839,5.369,1.41,'#ff9966',clockTower);
  square(8,.67,.78,3.268,1.967,'#ff7456',carousel);
  for(let i=1;i<9;i++){
    const p=squares[i].root;
    at(p,streetLamp(),3.306,-1.245,pi/2,.92);
    if(i<3)at(p,garden(3.788,1.57),.27,-2.911,0,.913);
    if(i===3||i===6)at(p,streetLamp(),-3.289,1.46,pi/2,.94);
    if(i!==3&&i!==6)at(p,garden(1.36,2.676),-1.057,2.206,0,.839);
    at(p,bench(),1.084,3.388,pi,.86);
    at(p,bench(),3.313,1.32,-pi/2,.87);
  }
  const center=new T.Vector3();
  return (t,near,obstructs)=>{
    for(const {root,hero,animate,h,r} of squares){
      root.visible=near(root,6.31);
      if(!root.visible)continue;
      hero.getWorldPosition(center);
      hero.visible=!obstructs(center,h,r);
      if(hero.visible)animate?.(t);
    }
  };
}
